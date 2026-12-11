"use client";
// ═══════════════════════════════════════════════════════════
// Panier Bella'Secret Home — src/app/bsh/espace/panier/PanierClient.tsx (refonte du 12/12/2026)
//
// Anomalie corrigée : les fiches étaient embarquées depuis la table privée `stocks`, fermée aux clientes ;
// le panier paraissait vide. Les fiches viennent désormais du catalogue public (statut commercial, jamais
// de quantité de stock) — cf. ../catalogueEspace.ts.
// Parcours complet : quantités, suppression, taille, statuts (Épuisé bloquant ; Sur commande et Précommande
// signalés), code de réduction, mode de règlement, validation par le serveur (prix relus), confirmation,
// paiement en ligne SumUp facultatif (montant calculé par le serveur), lien vers l'historique.
// ═══════════════════════════════════════════════════════════
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { BSH_PALETTE as C, BSH_FONT_DISPLAY as DISPLAY, BSH_FONT_BODY as BODY } from "../../bshTokens";
import { useBshEspace, espaceFetch } from "../useBshEspace";
import { lireAvecCatalogue } from "../catalogueEspace";
import QuantityStepper from "../../QuantityStepper";
import type { ProduitBSH } from "../../boutique/getProduits";
import { normaliserStatut, LIBELLES_STATUT, couleursStatut } from "@/lib/statutCommercial";
import { taillesDe, mentionStatut, MODES_REGLEMENT, modesDisponibles, type ModeReglement } from "@/modules/boutique/commandeBsh";

interface LignePanier { id: string; quantite: number; stock_id: string; stocks: ProduitBSH | null }
type Confirmation = { reference: string; total: number; remise: number; codeReduction: string | null; mode: ModeReglement; lignes: { libelle: string; qte: number; total: number; mention: string | null }[] };

const uid = () => (typeof crypto !== "undefined" && (crypto as any).randomUUID ? (crypto as any).randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c: any) => (c ^ (Math.random() * 16) >> (c / 4)).toString(16)));
const formatPrix = (v: number) => v.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });

export default function PanierClient() {
  const etat = useBshEspace();
  const [lignes, setLignes] = useState<LignePanier[] | null>(null);
  const [erreurLecture, setErreurLecture] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [tailles, setTailles] = useState<Record<string, string>>({});
  const [code, setCode] = useState(""); const [mode, setMode] = useState<ModeReglement | "">("");
  const [tel, setTel] = useState("");
  const [envoi, setEnvoi] = useState(false); const [message, setMessage] = useState("");
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [paiement, setPaiement] = useState("");
  const cleEnvoi = useRef<string>(uid());

  useEffect(() => { if (etat.statut === "connectee") charger(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [etat]);

  async function charger() {
    if (etat.statut !== "connectee") return;
    const l = await lireAvecCatalogue<{ id: string; quantite: number }>(etat.token, "panier_items", "id,quantite");
    if (l === null) { setErreurLecture(true); return; }
    setErreurLecture(false); setLignes(l as LignePanier[]);
  }

  const changerQuantite = async (ligne: LignePanier, delta: number) => {
    if (etat.statut !== "connectee" || busyId) return;
    setBusyId(ligne.id); setMessage("");
    const nouvelle = ligne.quantite + delta;
    if (nouvelle <= 0) {
      const res = await espaceFetch(etat.token, `panier_items?id=eq.${ligne.id}`, { method: "DELETE" });
      if (res.ok) setLignes(p => (p ? p.filter(l => l.id !== ligne.id) : p)); else setMessage("Suppression impossible pour le moment.");
    } else if (nouvelle <= 20) {
      const res = await espaceFetch(etat.token, `panier_items?id=eq.${ligne.id}`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ quantite: nouvelle, updated_at: new Date().toISOString() }) });
      if (res.ok) setLignes(p => (p ? p.map(l => (l.id === ligne.id ? { ...l, quantite: nouvelle } : l)) : p)); else setMessage("Modification impossible pour le moment.");
    }
    setBusyId(null);
  };

  const analyse = useMemo(() => {
    const ls = lignes || [];
    const commandables = ls.filter(l => l.stocks && normaliserStatut(l.stocks.statut_commercial) !== "epuise" && Number(l.stocks.prix_vente) > 0);
    const bloquantes = ls.filter(l => !commandables.includes(l));
    const taillesManquantes = commandables.filter(l => taillesDe(l.stocks!.tailles).length > 1 && !tailles[l.id]);
    const total = commandables.reduce((s, l) => s + Math.round(Number(l.stocks!.prix_vente) * 100) * l.quantite, 0) / 100;
    return { commandables, bloquantes, taillesManquantes, total, articles: commandables.reduce((s, l) => s + l.quantite, 0) };
  }, [lignes, tailles]);

  const valider = async () => {
    if (etat.statut !== "connectee" || envoi) return;
    if (!mode) { setMessage("Choisissez un mode de règlement."); return; }
    if (analyse.taillesManquantes.length) { setMessage("Choisissez une taille pour chaque article qui en propose."); return; }
    setEnvoi(true); setMessage("");
    try {
      const r = await fetch("/api/bsh/commandes/create", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${etat.token}` },
        body: JSON.stringify({ idempotency_key: cleEnvoi.current, mode_reglement: mode, code_reduction: code.trim() || undefined, client_tel: tel.trim() || undefined,
          lignes: analyse.commandables.map(l => ({ stock_id: l.stock_id, qte: l.quantite, taille: tailles[l.id] || null })) }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) { setMessage(d.error || "La commande n'a pas pu être enregistrée. Votre panier est conservé."); setEnvoi(false); return; }
      setConfirmation({ reference: d.reference, total: d.total, remise: d.remise || 0, codeReduction: d.codeReduction || null, mode, lignes: d.lignes || [] });
      cleEnvoi.current = uid();
      setLignes(p => (p ? p.filter(l => !analyse.commandables.includes(l)) : p));
    } catch { setMessage("Connexion impossible : votre commande n'est pas envoyée, votre panier est conservé."); }
    setEnvoi(false);
  };

  const payerEnLigne = async () => {
    if (etat.statut !== "connectee" || !confirmation) return;
    setPaiement("Ouverture du paiement sécurisé…");
    try {
      const r = await fetch("/api/payments/sumup/create-checkout", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${etat.token}` },
        body: JSON.stringify({ source: "commande", reference: confirmation.reference, option: "total" }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.url) { window.location.href = d.url; return; }
      setPaiement(`Paiement en ligne indisponible (${d.error || "service non joignable"}). Votre commande ${confirmation.reference} reste enregistrée : Bella'Studio vous proposera un autre moyen de règlement.`);
    } catch { setPaiement(`Paiement en ligne injoignable. Votre commande ${confirmation.reference} reste enregistrée.`); }
  };

  if (etat.statut === "chargement") return <EtatVide message="Chargement de votre panier…" />;
  if (etat.statut === "deconnectee") return (
    <div style={{ padding: "60px 22px", textAlign: "center", color: C.cream, fontFamily: BODY }}>
      <p style={{ fontSize: 14, lineHeight: 1.8, color: C.muted, marginBottom: 20 }}>Connectez-vous à votre compte Bellaïa pour voir votre panier BSH.</p>
      <Link href="/" style={bouton}>Se connecter</Link>
    </div>);
  if (etat.statut === "erreur") return <EtatVide message={`Un problème est survenu : ${etat.message}`} />;

  return (
    <div data-test="bsh-panier" style={{ display: "flex", flexDirection: "column", color: C.cream, fontFamily: BODY, fontWeight: 300, maxWidth: 560, margin: "0 auto" }}>
      <div style={{ background: `linear-gradient(160deg, ${C.plum} 0%, ${C.plumD} 60%, ${C.night} 100%)`, padding: "32px 22px 26px" }}>
        <span style={{ fontSize: 9, letterSpacing: "0.18em", color: C.gold, textTransform: "uppercase", display: "block", marginBottom: 10 }}>Mon espace BSH</span>
        <h1 style={{ fontFamily: DISPLAY, fontWeight: 500, fontSize: 22, margin: 0, color: C.cream }}>{confirmation ? "Commande enregistrée" : "Panier"}</h1>
        {!confirmation && analyse.articles > 0 && <div style={{ fontSize: 11, color: C.muted, marginTop: 6 }}>{analyse.articles} article{analyse.articles > 1 ? "s" : ""} — <span data-test="bsh-panier-total" style={{ color: C.goldL, fontWeight: 600 }}>{formatPrix(analyse.total)}</span></div>}
      </div>

      <div style={{ padding: "18px 22px 32px" }}>
        {confirmation ? <BlocConfirmation c={confirmation} paiement={paiement} onPayer={payerEnLigne} />
        : erreurLecture ? <EtatVide message="Lecture du panier impossible (réseau ou session). Rien n'a été supprimé : réessayez dans un instant." />
        : lignes === null ? <EtatVide message="Chargement de votre panier…" />
        : lignes.length === 0 ? (
          <div style={{ textAlign: "center", padding: "20px 0" }}>
            <p style={{ fontSize: 13, color: C.muted, lineHeight: 1.7, marginBottom: 18 }}>Votre panier est vide. Ajoutez des articles depuis la boutique.</p>
            <Link href="/bsh/boutique" style={bouton}>Découvrir la boutique</Link>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {lignes.map(l => {
              const p = l.stocks; const st = normaliserStatut(p?.statut_commercial); const liste = taillesDe(p?.tailles);
              const bloquee = !p || st === "epuise" || !(Number(p.prix_vente) > 0);
              return (
                <div key={l.id} data-test="bsh-panier-ligne" style={{ display: "flex", gap: 12, alignItems: "center", background: "rgba(46,26,46,0.5)", border: `1px solid ${bloquee ? "rgba(227,185,189,0.35)" : C.borderM}`, borderRadius: 4, padding: "12px 13px", opacity: bloquee ? 0.85 : 1 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {p?.categorie && <div style={{ fontSize: 8, color: "rgba(198,161,91,0.55)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 4 }}>{p.categorie}</div>}
                    <div style={{ fontFamily: DISPLAY, fontSize: 13, fontWeight: 600, color: C.cream, overflowWrap: "anywhere" }}>{p?.nom || "Article plus proposé en boutique"}</div>
                    {st && <span data-statut={st} style={{ display: "inline-block", marginTop: 4, fontSize: 10, fontWeight: 700, padding: "1px 7px", borderRadius: 99, background: couleursStatut(st).fond, color: couleursStatut(st).texte }}>{LIBELLES_STATUT[st]}</span>}
                    {mentionStatut(st) && <div style={{ fontSize: 10, color: C.muted, marginTop: 3 }}>{mentionStatut(st)}</div>}
                    {p && Number(p.prix_vente) > 0 ? (
                      <div style={{ fontSize: 11, color: C.goldL, fontWeight: 600, marginTop: 3 }}>{formatPrix(Number(p.prix_vente))}{l.quantite > 1 && <span style={{ color: C.muted, fontWeight: 300 }}> × {l.quantite} = {formatPrix(Number(p.prix_vente) * l.quantite)}</span>}</div>
                    ) : p ? <div style={{ fontSize: 10, color: "rgba(198,161,91,0.45)", fontStyle: "italic", marginTop: 3 }}>Prix à venir : non commandable pour l'instant</div> : null}
                    {bloquee && <div data-test="bsh-panier-bloquee" style={{ fontSize: 10, color: C.roseD, marginTop: 3 }}>{!p ? "Retirez-le de votre panier." : st === "epuise" ? "Épuisé : non inclus dans la commande." : ""}</div>}
                    {!bloquee && liste.length > 1 && (
                      <select aria-label={`Taille pour ${p!.nom}`} data-test="bsh-panier-taille" value={tailles[l.id] || ""} onChange={e => setTailles(t => ({ ...t, [l.id]: e.target.value }))}
                        style={{ marginTop: 6, background: C.night, color: C.cream, border: `1px solid ${tailles[l.id] ? C.borderM : C.gold}`, borderRadius: 2, padding: "6px 8px", fontSize: 12, fontFamily: BODY }}>
                        <option value="">Choisir une taille</option>{liste.map(t => <option key={t} value={t}>{t}</option>)}
                      </select>)}
                  </div>
                  <div style={{ width: 90, flexShrink: 0 }}>
                    <QuantityStepper quantite={l.quantite} busy={busyId === l.id} onDecrement={() => changerQuantite(l, -1)} onIncrement={() => changerQuantite(l, 1)} />
                  </div>
                </div>);
            })}

            {analyse.commandables.length > 0 && (
              <div data-test="bsh-panier-validation" style={{ marginTop: 14, padding: "16px 14px", border: `1px solid ${C.borderM}`, borderRadius: 4, background: "rgba(23,16,26,0.7)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontFamily: DISPLAY, fontSize: 16 }}><span>Total des articles</span><span style={{ color: C.goldL }}>{formatPrix(analyse.total)}</span></div>
                {analyse.bloquantes.length > 0 && <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>{analyse.bloquantes.length} article(s) non commandable(s) exclu(s) du total.</div>}
                <label style={libelle}>Code de réduction (vérifié à la validation)</label>
                <input data-test="bsh-panier-code" value={code} onChange={e => setCode(e.target.value)} maxLength={40} autoCapitalize="characters" style={champ} />
                <label style={libelle}>Téléphone (facultatif, pour le retrait ou la livraison)</label>
                <input value={tel} onChange={e => setTel(e.target.value)} inputMode="tel" maxLength={20} style={champ} />
                <div style={{ ...libelle, marginBottom: 6 }}>Mode de règlement</div>
                {modesDisponibles().map(m => (
                  <button key={m.valeur} data-test={`bsh-mode-${m.valeur}`} onClick={() => setMode(m.valeur)} aria-pressed={mode === m.valeur}
                    style={{ display: "block", width: "100%", textAlign: "left", marginBottom: 6, padding: "10px 12px", borderRadius: 3, border: `1px solid ${mode === m.valeur ? C.gold : C.borderM}`, background: mode === m.valeur ? "rgba(198,161,91,0.12)" : "transparent", color: C.cream, fontFamily: BODY, cursor: "pointer" }}>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>{m.libelle}</div><div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>{m.detail}</div>
                  </button>))}
                {message && <div role="alert" data-test="bsh-panier-message" style={{ fontSize: 12, color: C.roseD, margin: "8px 0" }}>{message}</div>}
                <button data-test="bsh-panier-valider" disabled={envoi} onClick={valider} style={{ ...bouton, width: "100%", marginTop: 8, border: "none", opacity: envoi ? 0.6 : 1, cursor: "pointer" }}>{envoi ? "Envoi…" : `Valider ma commande · ${formatPrix(analyse.total)}`}</button>
                <div style={{ fontSize: 10, color: C.muted, marginTop: 8, lineHeight: 1.5 }}>Le montant définitif est recalculé par Bella'Studio à partir du catalogue (réduction comprise). Rien n'est débité à cette étape.</div>
              </div>)}
          </div>
        )}
      </div>
    </div>
  );
}

function BlocConfirmation({ c, paiement, onPayer }: { c: Confirmation; paiement: string; onPayer: () => void }) {
  const m = MODES_REGLEMENT.find(x => x.valeur === c.mode);
  return (
    <div data-test="bsh-confirmation" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ fontSize: 13, lineHeight: 1.7 }}>Merci ! Votre commande <strong data-test="bsh-confirmation-ref" style={{ color: C.goldL }}>{c.reference}</strong> est enregistrée. Bella'Studio la confirme avant la préparation.</div>
      <div style={{ border: `1px solid ${C.borderM}`, borderRadius: 4, padding: "10px 12px" }}>
        {c.lignes.map((l, k) => <div key={k} style={{ fontSize: 12, display: "flex", justifyContent: "space-between", gap: 8, padding: "3px 0" }}><span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{l.libelle} ×{l.qte}{l.mention ? <span style={{ color: C.muted }}> · {l.mention}</span> : null}</span><span>{formatPrix(l.total)}</span></div>)}
        {c.remise > 0 && <div style={{ fontSize: 12, display: "flex", justifyContent: "space-between", color: C.goldL }}><span>Réduction {c.codeReduction}</span><span>−{formatPrix(c.remise)}</span></div>}
        <div style={{ fontFamily: DISPLAY, fontSize: 16, display: "flex", justifyContent: "space-between", marginTop: 6 }}><span>Total</span><span data-test="bsh-confirmation-total">{formatPrix(c.total)}</span></div>
      </div>
      <div style={{ fontSize: 12, color: C.muted }}>Règlement : {m?.libelle} — {m?.detail}</div>
      {c.mode === "carte_en_ligne" && <button data-test="bsh-payer" onClick={onPayer} style={{ ...bouton, border: "none", cursor: "pointer" }}>Payer {formatPrix(c.total)} par carte</button>}
      {paiement && <div role="status" data-test="bsh-paiement-message" style={{ fontSize: 12, color: C.roseD, lineHeight: 1.6 }}>{paiement}</div>}
      <Link href="/bsh/espace/commandes" data-test="bsh-voir-commandes" style={{ ...bouton, background: "transparent", color: C.gold, border: `1px solid ${C.gold}`, textAlign: "center" }}>Suivre mes commandes</Link>
    </div>
  );
}

const bouton: React.CSSProperties = { background: C.gold, borderRadius: 2, padding: "11px 20px", color: C.night, fontSize: 12, fontWeight: 500, letterSpacing: "0.06em", textDecoration: "none", display: "inline-block", fontFamily: BODY };
const libelle: React.CSSProperties = { display: "block", fontSize: 10, letterSpacing: "0.08em", textTransform: "uppercase", color: C.gold, marginTop: 12, marginBottom: 4 };
const champ: React.CSSProperties = { width: "100%", boxSizing: "border-box", background: C.night, color: C.cream, border: `1px solid ${C.borderM}`, borderRadius: 2, padding: "9px 10px", fontSize: 14, fontFamily: BODY };

function EtatVide({ message }: { message: string }) {
  return <div style={{ padding: "40px 22px", textAlign: "center", color: C.muted, fontFamily: BODY, fontSize: 13 }}>{message}</div>;
}
