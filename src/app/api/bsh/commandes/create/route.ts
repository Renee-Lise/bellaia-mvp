// POST /api/bsh/commandes/create : validation du panier Bella'Secret Home (12/12/2026).
// • Identité prise du jeton (jamais du corps) ; une cliente non connectée ne commande pas.
// • Articles, prix et statuts RELUS dans la projection publique du catalogue (0164) : jamais de prix, de
//   quantité de stock ni de donnée interne venant du navigateur ou renvoyée au navigateur.
// • Réduction vérifiée et comptée par la base ; double envoi neutralisé par idempotency_key.
// • La commande est enregistrée en BROUILLON (la fondatrice confirme) ; le paiement en ligne passe ensuite
//   par /api/payments/sumup/create-checkout (source « commande »), qui relit ce montant serveur.
// • Les articles commandés sont retirés du panier de CETTE cliente seulement.
import { NextRequest, NextResponse } from "next/server";
import { envoyerPushFondatrice } from "@/lib/pushSend";
import { verifierCommande, MESSAGES_REFUS, MODES_REGLEMENT, carteEnLigneBshAutorisee, type ProduitPublic } from "@/modules/boutique/commandeBsh";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: NextRequest) {
  const { createClient } = await import("@supabase/supabase-js");
  const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!; const SB_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return NextResponse.json({ error: "Commande indisponible : configuration serveur incomplète." }, { status: 503 });

  const jeton = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!jeton || jeton === SB_ANON) return NextResponse.json({ error: "Connectez-vous pour commander.", code: "NON_CONNECTE" }, { status: 401 });
  const sbAuth = createClient(SB_URL, SB_ANON, { global: { headers: { Authorization: `Bearer ${jeton}` } } });
  const { data: { user } } = await sbAuth.auth.getUser();
  if (!user) return NextResponse.json({ error: "Session expirée : reconnectez-vous.", code: "NON_CONNECTE" }, { status: 401 });

  let body: any; try { body = await req.json(); } catch { return NextResponse.json({ error: "Demande invalide." }, { status: 400 }); }
  const idempotence = typeof body?.idempotency_key === "string" && UUID.test(body.idempotency_key) ? body.idempotency_key : null;
  if (!idempotence) return NextResponse.json({ error: "Demande invalide (identifiant d'envoi manquant)." }, { status: 400 });

  // Service role : lecture de la projection PUBLIQUE et écriture de la commande de cette cliente uniquement.
  const SB = createClient(SB_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

  // Double envoi : la même clé renvoie la commande déjà créée (si elle appartient bien à cette cliente).
  const { data: deja } = await SB.from("bellaia_commandes").select("id,reference,total,lignes,created_by").eq("idempotency_key", idempotence).maybeSingle();
  if (deja) {
    if (deja.created_by !== user.id) return NextResponse.json({ error: "Demande invalide." }, { status: 409 });
    return NextResponse.json({ ok: true, dejaEnregistree: true, commandeId: deja.id, reference: deja.reference, total: Number(deja.total), lignes: deja.lignes });
  }

  const ids = Array.isArray(body?.lignes) ? Array.from(new Set(body.lignes.map((l: any) => String(l?.stock_id || "")).filter((x: string) => UUID.test(x)))).slice(0, 30) : [];
  const { data: produits, error: eCat } = await SB.from("catalogue_public_stocks").select("id,nom,univers,prix_vente,statut_commercial,tailles").in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  if (eCat) return NextResponse.json({ error: "Catalogue indisponible pour le moment. Réessayez." }, { status: 503 });
  const v = verifierCommande(body?.lignes, (produits || []) as ProduitPublic[], body?.mode_reglement);
  if ("refus" in v) return NextResponse.json({ error: MESSAGES_REFUS[v.refus], refus: v.refus, stock_id: v.stock_id ?? null }, { status: 422 });
  const mode = MODES_REGLEMENT.find(m => m.valeur === body.mode_reglement)!;
  if (mode.valeur === "carte_en_ligne" && !carteEnLigneBshAutorisee()) return NextResponse.json({ error: "Le paiement par carte en ligne n'est pas encore ouvert pour cette boutique : choisissez le virement ou le règlement au retrait.", refus: "MODE_INDISPONIBLE" }, { status: 409 });

  const { data: profil } = await SB.from("profiles").select("prenom,nom").eq("id", user.id).maybeSingle();
  const clientNom = (typeof body?.client_nom === "string" && body.client_nom.trim() ? body.client_nom.trim() : [profil?.prenom, profil?.nom].filter(Boolean).join(" ")).slice(0, 80) || "Cliente BSH";
  const clientTel = typeof body?.client_tel === "string" && /^[+0-9 ().-]{6,20}$/.test(body.client_tel.trim()) ? body.client_tel.trim() : null;

  let reference = `BSH-${Date.now()}`;
  try { const r = await SB.rpc("prochaine_reference", { p_prefixe: "BSH" }); if (typeof r.data === "string" && r.data) reference = r.data; } catch { /* référence de secours */ }

  let remiseCentimes = 0, remiseLibelle: string | null = null, codeApplique: string | null = null;
  if (typeof body?.code_reduction === "string" && body.code_reduction.trim()) {
    const { data: red, error: eRed } = await SB.rpc("reduction_consommer", { p_code: body.code_reduction.trim().slice(0, 40), p_univers: "BSH", p_montant_centimes: Math.round(v.total * 100), p_client: user.id, p_commande_ref: reference });
    if (eRed) return NextResponse.json({ error: "Réduction indisponible pour le moment." }, { status: 503 });
    if (!red?.valide) return NextResponse.json({ error: red?.message || "Code de réduction invalide.", refus: "REDUCTION_INVALIDE" }, { status: 409 });
    remiseCentimes = Number(red.remise_centimes) || 0; remiseLibelle = red.libelle || null; codeApplique = red.code || null;
  }
  const total = (Math.round(v.total * 100) - remiseCentimes) / 100;
  const avecDelai = v.lignes.some(l => l.mention);

  const { data: cmd, error } = await SB.from("bellaia_commandes").insert({
    bu: "BSH", reference, client_nom: clientNom, client_tel: clientTel, statut: "BROUILLON",
    total, acompte: 0, acompte_paye: false, solde: total, total_avant_remise: v.total,
    remise_montant: remiseCentimes / 100, remise_libelle: remiseLibelle, reduction_code: codeApplique,
    date_commande: new Date().toISOString().slice(0, 10), lignes: v.lignes,
    notes: `Commande boutique BSH · règlement : ${mode.libelle}${avecDelai ? " · contient des articles sur commande ou en précommande" : ""}`,
    created_by: user.id, idempotency_key: idempotence,
  }).select("id,reference,total").single();
  if (error || !cmd) {
    if (error?.code === "23505") {
      const { data: e2 } = await SB.from("bellaia_commandes").select("id,reference,total,lignes,created_by").eq("idempotency_key", idempotence).maybeSingle();
      if (e2 && e2.created_by === user.id) return NextResponse.json({ ok: true, dejaEnregistree: true, commandeId: e2.id, reference: e2.reference, total: Number(e2.total), lignes: e2.lignes });
    }
    return NextResponse.json({ error: "La commande n'a pas pu être enregistrée. Votre panier est conservé." }, { status: 500 });
  }

  // Panier : seuls les articles commandés, et seulement ceux de cette cliente.
  await SB.from("panier_items").delete().eq("user_id", user.id).in("stock_id", v.lignes.map(l => l.stock_id));

  try {
    let notifRef = `NOTIF-${Date.now()}`;
    const r = await SB.rpc("prochaine_reference", { p_prefixe: "NOTIF" }); if (typeof r.data === "string" && r.data) notifRef = r.data;
    await SB.from("notifications").insert({ reference: notifRef, pole: "BSH", type_notification: "nouvelle_commande", titre: `Nouvelle commande BSH — ${cmd.reference}`,
      message: `${clientNom} · ${Number(cmd.total).toFixed(2).replace(".", ",")} € · ${mode.libelle}\n${v.lignes.map(l => `${l.libelle} ×${l.qte}`).join(", ")}`,
      canal: "interne", statut: "a_envoyer", source_table: "bellaia_commandes", source_id: cmd.id });
  } catch { /* notification non bloquante */ }
  envoyerPushFondatrice({ titre: `Nouvelle commande BSH — ${cmd.reference}`, message: `${clientNom} · ${Number(cmd.total).toFixed(2).replace(".", ",")} €`, url: "/", tag: "nouvelle_commande_bsh" }).catch(() => {});

  return NextResponse.json({ ok: true, commandeId: cmd.id, reference: cmd.reference, total: Number(cmd.total), totalAvantRemise: v.total, remise: remiseCentimes / 100, remiseLibelle, codeReduction: codeApplique, lignes: v.lignes, mode: mode.valeur });
}
