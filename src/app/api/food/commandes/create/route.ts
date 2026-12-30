import { NextRequest, NextResponse } from "next/server";
import { envoyerPushFondatrice } from "@/lib/pushSend";
import {
  MAX_QTE_LIGNE, MAX_LIGNES, BASES_FRITES_VALIDES, BASES_LABELS,
  verifierHorairesEtJour, verifierSuspension,
} from "@/lib/foodCommandeRegles";
// Offre du jour (24/11) : un produit ou un menu absent de l'offre PUBLIÉE de la date n'est jamais commandable.
import { dateCayenne, controlerLigne, controlerSauce, estElementProduit, cleProduit, type ElementOffre } from "@/modules/food/offreFood";

// ══════════════════════════════════════════════════════════
// CRÉATION DE COMMANDE — Bella'Food (ClientFood)
// src/app/api/food/commandes/create/route.ts
//
// Durci suite au relevé de Renée-Lise (7 points, avant tout test de
// commande réelle) — chaque section ci-dessous correspond à l'un
// d'eux :
//   1. Identité du client — jamais depuis le corps de la requête.
//   2. Clé service-role — usage serveur strictement scopé.
//   3. Quantités — bornées, rejet si invalides/excessives.
//   4. Frites maison — base obligatoire et valide.
//   5. Horaires/jours fermés/quotas — migration 0078, no-op tant que
//      non configurés (jamais de règle inventée).
//   6. Disponibilité/prix — déjà en place, reconfirmé ligne par ligne.
//   7. Doublons/double envoi — idempotency_key (migration 0078).
//
// Les règles pures (horaires/jour/quantités/base) vivent dans
// src/lib/foodCommandeRegles.ts, sans dépendance Supabase/Next —
// testées isolément (voir scripts/test-food-commande-regles.mjs),
// cette route les applique contre la base réelle.
// ══════════════════════════════════════════════════════════

export async function POST(req: NextRequest) {
  const { createClient } = await import("@supabase/supabase-js");
  const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const SB_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  // ── 1. Identité du client — vérifiée depuis le token, jamais
  // acceptée telle quelle depuis le corps de la requête. Une
  // commande peut rester anonyme (pas de session), mais si un
  // identifiant est utilisé, c'est forcément celui, vérifié, du
  // compte connecté.
  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.replace("Bearer ", "").trim();
  let clientIdVerifie: string | null = null;
  if (token) {
    const sbAuth = createClient(SB_URL, SB_ANON, { global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: { user } } = await sbAuth.auth.getUser();
    clientIdVerifie = user?.id || null;
  }

  // ── 2. Clé service-role — usage serveur uniquement, jamais
  // exposée ; limitée aux tables strictement nécessaires à cette
  // route (catalogue en lecture, commandes/notifications en
  // écriture scopée bu='FOOD'), jamais de requête arbitraire
  // construite depuis une entrée du client.
  const SB = createClient(SB_URL, process.env.SUPABASE_SERVICE_ROLE_KEY || SB_ANON);

  let body: any;
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: "Body JSON invalide." }, { status: 400 }); }

  const { lignes, clientNom, clientTel, dateLivraison, notes, idempotencyKey, codeReduction } = body;

  if (!clientNom?.trim()) {
    return NextResponse.json({ error: "Nom du client manquant." }, { status: 400 });
  }

  // ── 7. Doublons/double envoi — une tentative déjà enregistrée
  // avec cette clé renvoie la commande existante au lieu d'en créer
  // une deuxième (double clic, retry réseau après un succès non reçu).
  if (idempotencyKey) {
    const { data: existante } = await SB
      .from("bellaia_commandes")
      .select("id, reference, total, lignes")
      .eq("idempotency_key", idempotencyKey)
      .maybeSingle();
    if (existante) {
      return NextResponse.json({
        ok: true, commandeId: existante.id, reference: existante.reference, total: parseFloat(existante.total),
        lignes: typeof existante.lignes === "string" ? JSON.parse(existante.lignes) : existante.lignes,
        dejaEnregistree: true,
      });
    }
  }

  // ── 3. Quantités — bornées pour empêcher une commande excessive
  // ou invalide (qte non entière, nulle/négative, ou un panier
  // anormalement long).
  if (!Array.isArray(lignes) || lignes.length === 0) {
    return NextResponse.json({ error: "Panier vide." }, { status: 400 });
  }
  if (lignes.length > MAX_LIGNES) {
    return NextResponse.json({ error: `Panier trop long (${MAX_LIGNES} lignes maximum).` }, { status: 400 });
  }

  // ── 5. Pause d'urgence / jours fermés / horaires / quotas —
  // migrations 0078 et 0079. La pause d'urgence (commandes_suspendues)
  // s'applique qu'elle soit "actif" ou non ; le reste (jours/horaires/
  // quota) ne s'applique que si la fondatrice a activé le planning.
  // Tant que rien n'est configuré, aucune commande n'est bloquée :
  // rien n'est inventé ici.
  const { data: horaires } = await SB.from("food_horaires_config").select("*").maybeSingle();

  const erreurSuspension = verifierSuspension(horaires);
  if (erreurSuspension) return NextResponse.json({ error: erreurSuspension }, { status: 409 });

  if (horaires?.actif) {
    const erreurHoraires = verifierHorairesEtJour(horaires, dateLivraison);
    if (erreurHoraires) return NextResponse.json({ error: erreurHoraires }, { status: 409 });

    if (horaires.quota_commandes_jour != null && dateLivraison) {
      const { count } = await SB
        .from("bellaia_commandes")
        .select("id", { count: "exact", head: true })
        .eq("bu", "FOOD")
        .eq("date_livraison", dateLivraison)
        .neq("statut", "ANNULE");
      if ((count || 0) >= horaires.quota_commandes_jour) {
        return NextResponse.json({ error: "Le quota de commandes pour cette date de livraison est atteint. Choisissez une autre date." }, { status: 409 });
      }
    }
  }

  // ── 4 & 6. Reprix­age, disponibilité, et cohérence des options
  // (base Frites maison) — depuis la base, jamais depuis le client.
  // Allergènes repris des fiches (produit + recette liée), TELS QU'ÉCRITS ;
  // un produit sans information est marqué « à vérifier » — jamais
  // considéré comme sans allergène.
  const lignesVerifiees: { libelle: string; qte: number; prixUnitaire: number; total: number; allergenes: string[]; allergenesAVerifier: boolean; ref?: string }[] = [];

  // ── Offre du jour : seule l'offre publiée pour la date (Guyane) est commandable ──
  const aujourdhuiGuyane = dateCayenne();
  const dateOffre = typeof dateLivraison === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateLivraison) ? dateLivraison : aujourdhuiGuyane;
  if (dateOffre < aujourdhuiGuyane) return NextResponse.json({ error: "Cette date est passée : l'offre n'est plus disponible.", code: "OFFRE_EXPIREE" }, { status: 409 });
  const { data: journees } = await SB.from("food_menu_jour").select("items, statut, date").eq("date", dateOffre).eq("statut", "publie");
  const offre: ElementOffre[] = (journees || []).flatMap((j: any) => Array.isArray(j.items) ? j.items.filter(estElementProduit) : []);
  if (!offre.length) return NextResponse.json({ error: "Aucune offre n'est publiée pour cette date : rien n'est commandable.", code: "AUCUNE_OFFRE" }, { status: 409 });
  const dejaCommande: Record<string, number> = {};
  if (offre.some(i => i.quantite != null)) {
    const { data: cmds } = await SB.from("bellaia_commandes").select("lignes").eq("bu", "FOOD").eq("date_livraison", dateOffre).neq("statut", "ANNULE");
    for (const c of cmds || []) { const ls = typeof c.lignes === "string" ? (() => { try { return JSON.parse(c.lignes); } catch { return []; } })() : c.lignes; for (const l of Array.isArray(ls) ? ls : []) if (l?.ref) dejaCommande[l.ref] = (dejaCommande[l.ref] || 0) + (Number(l.qte) || 0); }
  }
  const ambiguAllergene = /(à déterminer|a determiner|inconnu|à vérifier|a verifier|selon (composition|fabrication))/i;
  const allergenesDe = async (produit: any): Promise<{ allergenes: string[]; ficheValidee: boolean } | { erreur: string }> => {
    let al: string[] = Array.isArray(produit.allergenes) ? produit.allergenes.filter(Boolean) : [];
    if (produit.recette_id) { const { data: rec } = await SB.from("food_recettes").select("allergenes").eq("id", produit.recette_id).maybeSingle(); if (Array.isArray(rec?.allergenes)) al = [...al, ...rec!.allergenes.filter(Boolean)]; }
    al = Array.from(new Set(al.map((a: string) => String(a).trim()).filter(Boolean)));
    const { data: valides } = await SB.rpc("food_allergenes_valides", { p_produit: produit.id });
    const ficheValidee = Array.isArray(valides); if (ficheValidee) al = (valides as string[]).filter(Boolean);
    if (!ficheValidee && (al.length === 0 || al.some(a => ambiguAllergene.test(a)))) return { erreur: `« ${produit.nom} » : fiche produit en cours de finalisation (informations allergènes obligatoires manquantes). Ce produit ne peut pas encore être commandé.` };
    return { allergenes: al, ficheValidee };
  };

  for (const l of lignes) {
    const idBrut = String(l?.id || "");
    // Entier strict : « 1.5 » ou « 2abc » sont refusés (parseInt les aurait tronqués en silence).
    const qte = typeof l?.qte === "number" || (typeof l?.qte === "string" && /^\d+$/.test(l.qte.trim())) ? Number(l.qte) : NaN;
    if (!Number.isInteger(qte)) {
      return NextResponse.json({ error: `Quantité invalide (1 à ${MAX_QTE_LIGNE} par produit).` }, { status: 400 });
    }
    if (!idBrut || !Number.isFinite(qte) || qte < 1 || qte > MAX_QTE_LIGNE) {
      return NextResponse.json({ error: `Quantité invalide (1 à ${MAX_QTE_LIGNE} par produit).` }, { status: 400 });
    }
    if (idBrut.startsWith("menu::")) {
      const cleM = idBrut.slice(6);
      const dec = controlerLigne(offre, { cleMenu: cleM, qte }, dejaCommande[cleM] || 0);
      if ("erreur" in dec) return NextResponse.json({ error: dec.erreur, code: "HORS_OFFRE" }, { status: 409 });
      if (!(typeof dec.prix === "number" && dec.prix > 0)) return NextResponse.json({ error: `Menu « ${dec.element.nom} » sans prix : non commandable.` }, { status: 409 });
      let alM: string[] = [];
      for (const c of dec.element.composition || []) {
        const { data: pc } = await SB.from("catalogue_produits").select("id, nom, statut, disponible, allergenes, recette_id").eq("id", c.produit_id).eq("business_unit", "FOOD").single();
        // Un produit rendu indisponible (disponible = false) bloque aussi le menu qui le contient.
        if (!pc || pc.statut !== "actif" || pc.disponible === false) return NextResponse.json({ error: `Menu « ${dec.element.nom} » : un élément n'est plus disponible.` }, { status: 409 });
        const a = await allergenesDe(pc); if ("erreur" in a) return NextResponse.json({ error: a.erreur, code: "ALLERGENES_MANQUANTS" }, { status: 409 });
        alM = [...alM, ...a.allergenes];
      }
      dejaCommande[cleM] = (dejaCommande[cleM] || 0) + qte;
      lignesVerifiees.push({ libelle: `Menu « ${dec.element.nom} » (${(dec.element.composition || []).map(c => c.nom).join(" + ")})`, qte, prixUnitaire: dec.prix, total: parseFloat((dec.prix * qte).toFixed(2)), allergenes: Array.from(new Set(alM)), allergenesAVerifier: false, ref: cleM });
      continue;
    }
    const [produitId, varianteId, baseId] = idBrut.split("::");

    if (baseId && !BASES_FRITES_VALIDES.includes(baseId)) {
      return NextResponse.json({ error: "Option de base invalide." }, { status: 400 });
    }

    const { data: produit } = await SB
      .from("catalogue_produits")
      .select("id, nom, prix, statut, visible_client, disponible, allergenes, recette_id, metadata")
      .eq("id", produitId)
      .eq("business_unit", "FOOD")
      .single();

    if (!produit || produit.statut !== "actif" || !produit.visible_client || !produit.disponible) {
      return NextResponse.json({ error: `Produit indisponible : ${produit?.nom || produitId}. Rafraîchissez le catalogue et réessayez.` }, { status: 409 });
    }

    const decision = controlerLigne(offre, { produitId, qte }, dejaCommande[cleProduit(produitId)] || 0);
    if ("erreur" in decision) return NextResponse.json({ error: `« ${produit.nom} » : ${decision.erreur}`, code: "HORS_OFFRE" }, { status: 409 });
    const sauceChoisie = typeof l?.sauce === "string" ? l.sauce.slice(0, 60) : null;
    const sauceOk = controlerSauce(produit, sauceChoisie);
    if (!sauceOk.ok) return NextResponse.json({ error: sauceOk.erreur }, { status: 400 });

    // "Frites maison" exige une base valide — sans base, la commande
    // serait ambiguë pour la préparation (rejet plutôt que supposer
    // une base par défaut jamais demandée au client).
    if (produit.nom === "Frites maison" && !baseId) {
      return NextResponse.json({ error: "Choisissez une base (manioc, patate douce, plantain ou pomme de terre) pour les Frites maison." }, { status: 400 });
    }

    let prixReel: number | null = null;
    let libelle = produit.nom;

    if (varianteId) {
      const { data: variante } = await SB
        .from("catalogue_variantes")
        .select("id, nom, prix, disponible")
        .eq("id", varianteId)
        .eq("produit_id", produitId)
        .single();
      if (!variante || !variante.disponible || variante.prix == null) {
        return NextResponse.json({ error: `Option indisponible pour : ${produit.nom}. Rafraîchissez le catalogue et réessayez.` }, { status: 409 });
      }
      prixReel = parseFloat(variante.prix);
      const baseLabel = baseId ? BASES_LABELS[baseId] : null;
      libelle = `${produit.nom}${baseLabel ? ` (${baseLabel})` : ""} — ${variante.nom}`;
    } else {
      if (produit.prix == null) {
        return NextResponse.json({ error: `${produit.nom} n'a pas de prix défini et ne peut pas être commandé en ligne.` }, { status: 409 });
      }
      prixReel = parseFloat(produit.prix);
    }
    // Prix du jour fixé dans l'offre (sans variante choisie) : il prime sur le prix du catalogue
    if (!varianteId && decision.prix != null) prixReel = decision.prix;
    if (sauceChoisie) libelle += ` — sauce ${sauceChoisie} (incluse)`;

    const infosAl = await allergenesDe(produit);
    if ("erreur" in infosAl) return NextResponse.json({ error: infosAl.erreur, code: "ALLERGENES_MANQUANTS" }, { status: 409 });
    const allergenes = infosAl.allergenes; const ficheValidee = infosAl.ficheValidee;
    dejaCommande[cleProduit(produitId)] = (dejaCommande[cleProduit(produitId)] || 0) + qte;
    lignesVerifiees.push({ libelle, qte, prixUnitaire: prixReel!, total: parseFloat((prixReel! * qte).toFixed(2)), allergenes, allergenesAVerifier: !ficheValidee && allergenes.length === 0, ref: cleProduit(produitId) });
  }

  const totalAvantRemise = parseFloat(lignesVerifiees.reduce((s, l) => s + l.total, 0).toFixed(2));
  const allergenesCommande = Array.from(new Set(lignesVerifiees.flatMap(l => l.allergenes)));
  const allergenesAVerifier = lignesVerifiees.some(l => l.allergenesAVerifier);

  // Référence — même RPC que le reste de l'app (ref_compteurs).
  let reference = `FOOD-${Date.now()}`;
  try {
    const r = await SB.rpc("prochaine_reference", { p_prefixe: "FOOD" });
    if (r.data && typeof r.data === "string") reference = r.data;
  } catch {}

  // Réduction — validée et consommée PAR LE SERVEUR (code, univers,
  // période, minimum, utilisations) ; jamais un montant du navigateur.
  let remiseCentimes = 0; let remiseLibelle: string | null = null; let codeApplique: string | null = null;
  if (typeof codeReduction === "string" && codeReduction.trim()) {
    const { data: red, error: errRed } = await SB.rpc("reduction_consommer", {
      p_code: codeReduction.trim().slice(0, 40), p_univers: "FOOD", p_montant_centimes: Math.round(totalAvantRemise * 100), p_client: clientIdVerifie, p_commande_ref: reference,
    });
    if (errRed) return NextResponse.json({ error: "Réduction indisponible pour le moment." }, { status: 503 });
    if (!red?.valide) return NextResponse.json({ error: red?.message || "Code de réduction invalide.", code: "REDUCTION_INVALIDE" }, { status: 409 });
    remiseCentimes = Number(red.remise_centimes) || 0; remiseLibelle = red.libelle || null; codeApplique = red.code || null;
  }
  const total = parseFloat(((Math.round(totalAvantRemise * 100) - remiseCentimes) / 100).toFixed(2));

  // Enregistrement (bellaia_commandes, migration 0069) — statut
  // BROUILLON comme avant, la fondatrice fait avancer le statut.
  // Un conflit sur idempotency_key (requête en double arrivée en
  // parallèle, entre la vérification ci-dessus et cet insert) est
  // traité comme un succès — on relit la ligne existante plutôt que
  // de renvoyer une erreur au client.
  const { data: cmd, error } = await SB
    .from("bellaia_commandes")
    .insert({
      bu: "FOOD",
      reference,
      client_nom: clientNom.trim(),
      client_tel: clientTel || null,
      statut: "BROUILLON",
      total,
      acompte: Math.round(total * 0.3),
      date_commande: new Date().toISOString().split("T")[0],
      date_livraison: dateLivraison || dateOffre,
      lignes: JSON.stringify(lignesVerifiees),
      total_avant_remise: totalAvantRemise,
      remise_montant: remiseCentimes / 100,
      remise_libelle: remiseLibelle,
      reduction_code: codeApplique,
      allergenes: allergenesCommande,
      allergenes_a_verifier: allergenesAVerifier,
      notes: notes || null,
      created_by: clientIdVerifie,
      idempotency_key: idempotencyKey || null,
    })
    .select("id, reference, total")
    .single();

  if (error || !cmd) {
    if (idempotencyKey && error?.code === "23505") {
      const { data: existante } = await SB.from("bellaia_commandes").select("id, reference, total, lignes").eq("idempotency_key", idempotencyKey).maybeSingle();
      if (existante) {
        return NextResponse.json({
          ok: true, commandeId: existante.id, reference: existante.reference, total: parseFloat(existante.total),
          lignes: typeof existante.lignes === "string" ? JSON.parse(existante.lignes) : existante.lignes,
          dejaEnregistree: true,
        });
      }
    }
    return NextResponse.json({ error: "La commande n'a pas pu être enregistrée." }, { status: 500 });
  }

  // Notification interne — badge 🔔 en-tête fondatrice, non bloquant.
  try {
    let notifRef = `NOTIF-${Date.now()}`;
    const rRef = await SB.rpc("prochaine_reference", { p_prefixe: "NOTIF" });
    if (rRef.data && typeof rRef.data === "string") notifRef = rRef.data;
    await SB.from("notifications").insert({
      reference: notifRef,
      pole: "FOOD",
      type_notification: "nouvelle_commande",
      titre: `Nouvelle commande Food — ${cmd.reference}`,
      message: `Client : ${clientNom.trim()}${clientTel ? " · " + clientTel : ""}\nTotal : ${cmd.total.toFixed(2)}€${remiseCentimes ? ` (réduction ${codeApplique} −${(remiseCentimes / 100).toFixed(2)}€)` : ""}\n${lignesVerifiees.map(l => l.libelle + " ×" + l.qte).join(", ")}\nAllergènes : ${allergenesCommande.length ? allergenesCommande.join(", ") : "—"}${allergenesAVerifier ? " ⚠️ à vérifier pour certains produits" : ""}`,
      canal: "interne",
      statut: "a_envoyer",
      client_tel: clientTel || null,
      source_table: "bellaia_commandes",
      source_id: cmd.id,
    });
  } catch {}

  // Push — best-effort, ne bloque jamais la réponse.
  envoyerPushFondatrice({
    titre: `Nouvelle commande Food — ${cmd.reference}`,
    message: `${clientNom.trim()} · ${cmd.total.toFixed(2)}€`,
    url: "/",
    tag: "nouvelle_commande_food",
  }).catch(() => {});

  return NextResponse.json({ ok: true, commandeId: cmd.id, reference: cmd.reference, total: cmd.total, lignes: lignesVerifiees,
    totalAvantRemise, remise: remiseCentimes / 100, remiseLibelle, codeReduction: codeApplique, allergenes: allergenesCommande, allergenesAVerifier });
}
