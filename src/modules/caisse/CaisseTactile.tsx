"use client";
// Bellaïa Caisse — écran tactile (iPhone, iPad). Encaissement espèces avec rendu de monnaie, carte (TPE externe), chèque,
// virement, paiements mixtes ; annulation par vente inverse ; clôture avec comptage et écart. Logiciel NON CERTIFIÉ (NF525).
// Sans la migration 0165 : mode ENTRAÎNEMENT clairement signalé, aucune vente enregistrée.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { IconeSignature, SIG } from "../signature/IconeSignature";
import { ajouter, retirer, totaux, regler, creerVente, annuler, cloturer, repartirRendu, numeroVente, ticketTexte, LIBELLE_REGIME_TVA, type RegimeTva, centimesDe, euros, LIBELLE_MODE, MENTION_TICKET,
  type Article, type Ligne, type Paiement, type ModePaiement, type Vente } from "./regles";
import { CAISSE_REELLE_AUTORISEE } from "@/design/premium";
import CourrierFiscal from "./CourrierFiscal";
import { POLES, chargerArticles, sessionOuverte, ouvrirSession, ventesSession, cloturerSession, rangDuJour, enregistrerVente, CaisseIndisponible, type Pole, type Session } from "./donnees";

const uid = () => (typeof crypto !== "undefined" && (crypto as any).randomUUID ? (crypto as any).randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
// Régime de TVA : « à confirmer » tant que l'expert-comptable ou le SIE n'a pas répondu par écrit (docs/caisse/DOSSIER_FISCAL_CAISSE.md).
const REGIME_TVA: RegimeTva = "a_confirmer";
const bouton = (actif = false): React.CSSProperties => ({ minHeight: 48, padding: "0 16px", borderRadius: 14, border: `1px solid ${actif ? SIG.or : SIG.ligneForte}`, background: actif ? SIG.or : "transparent", color: actif ? SIG.nuit : SIG.ivoire, fontFamily: SIG.sans, fontSize: 15, fontWeight: 600, cursor: "pointer" });
const carte: React.CSSProperties = { borderRadius: 18, background: SIG.nuit2, border: `1px solid ${SIG.ligne}`, padding: 14 };

export default function CaisseTactile() {
  const [pole, setPole] = useState<Pole>("FOOD");
  const [articles, setArticles] = useState<Article[]>([]); const [sansPrix, setSansPrix] = useState<string[]>([]);
  const [session, setSession] = useState<Session | null>(null); const [entrainement, setEntrainement] = useState(false);
  // Pourquoi l'entraînement : base sans 0165, production sans GO, ou choix de la fondatrice (toujours possible).
  const [raisonEntr, setRaisonEntr] = useState<"base" | "production" | "choix" | null>(null); const [choixEntr, setChoixEntr] = useState(!CAISSE_REELLE_AUTORISEE);
  const [ventes, setVentes] = useState<Vente[]>([]); const [panier, setPanier] = useState<Ligne[]>([]);
  const [recherche, setRecherche] = useState(""); const [categorie, setCategorie] = useState<string>("");
  const [ecran, setEcran] = useState<"vente" | "reglement" | "ticket" | "journal" | "cloture">("vente");
  const [paiements, setPaiements] = useState<Paiement[]>([]); const [mode, setMode] = useState<ModePaiement>("especes"); const [saisie, setSaisie] = useState("");
  const [ticket, setTicket] = useState<Vente | null>(null); const [message, setMessage] = useState(""); const [charge, setCharge] = useState(true);
  const [fond, setFond] = useState("100"); const [compte, setCompte] = useState(""); const [commentaire, setCommentaire] = useState("");

  const charger = useCallback(async () => {
    setCharge(true); setMessage(""); setPanier([]); setEcran("vente");
    try { const a = await chargerArticles(pole); setArticles(a.articles); setSansPrix(a.sansPrix); } catch (e: any) { setArticles([]); setMessage(`Articles illisibles : ${String(e?.message || e).slice(0, 90)}`); }
    const entrainer = (r: "base" | "production" | "choix") => { setEntrainement(true); setRaisonEntr(r); setSession({ id: "entrainement", pole, fond_centimes: 0, ouverte_le: new Date().toISOString(), statut: "ouverte" }); setVentes([]); };
    if (!CAISSE_REELLE_AUTORISEE || choixEntr) { entrainer(CAISSE_REELLE_AUTORISEE ? "choix" : "production"); setCharge(false); return; }
    try { const s = await sessionOuverte(pole); setEntrainement(false); setRaisonEntr(null); setSession(s); setVentes(s ? await ventesSession(s.id) : []); }
    catch (e) { if (e instanceof CaisseIndisponible) { setRaisonEntr("base"); setEntrainement(true); setSession({ id: "entrainement", pole, fond_centimes: 0, ouverte_le: new Date().toISOString(), statut: "ouverte" }); setVentes([]); } else setMessage(`Caisse illisible : ${String((e as any)?.message || e).slice(0, 90)}`); }
    setCharge(false);
  }, [pole, choixEntr]);
  useEffect(() => { charger(); }, [charger]);

  const T = useMemo(() => totaux(panier), [panier]);
  const R = useMemo(() => regler(T.total_centimes, paiements), [T.total_centimes, paiements]);
  const categories = useMemo(() => [...new Set(articles.map(a => a.categorie || "Autres"))].sort(), [articles]);
  const visibles = articles.filter(a => (!categorie || (a.categorie || "Autres") === categorie) && (!recherche || a.nom.toLowerCase().includes(recherche.toLowerCase())));
  const annulees = useMemo(() => new Set(ventes.filter(v => v.annule_vente_id).map(v => v.annule_vente_id as string)), [ventes]);

  const ajouterPaiement = (montant: number | null) => {
    if (montant == null || montant <= 0) { setMessage("Montant invalide."); return; }
    setMessage(""); setPaiements(p => [...p, mode === "especes" ? { mode, montant_centimes: montant, donne_centimes: montant } : { mode, montant_centimes: montant }]); setSaisie("");
  };
  const valider = async () => {
    if (!session) return;
    const maintenant = new Date(); let rang = 1;
    try { rang = entrainement ? ventes.length + 1 : await rangDuJour(maintenant); } catch { /* rang par défaut */ }
    const v = creerVente(panier, paiements, pole, uid(), numeroVente(maintenant, rang), maintenant);
    if ("erreur" in v) { setMessage(v.erreur); return; }
    try { const enr = entrainement ? v : { ...v, ...(await enregistrerVente(session.id, v)) }; setVentes(l => [...l, enr]); setTicket(enr); setPanier([]); setPaiements([]); setEcran("ticket"); }
    catch (e: any) { setMessage(`Vente NON enregistrée : ${String(e?.message || e).slice(0, 120)}. Rien n'a été encaissé dans Bellaïa.`); }
  };
  const annulerVente = async (v: Vente) => {
    if (!session || !confirm(`Annuler la vente ${v.numero} (${euros(v.total_centimes)}) ? Une vente inverse sera créée ; rien n'est effacé.`)) return;
    const maintenant = new Date(); let rang = ventes.length + 1;
    try { if (!entrainement) rang = await rangDuJour(maintenant); } catch { /* rang par défaut */ }
    const a = annuler(v, uid(), numeroVente(maintenant, rang), maintenant, annulees);
    if ("erreur" in a) { setMessage(a.erreur); return; }
    try { const enr = entrainement ? a : { ...a, ...(await enregistrerVente(session.id, a)) }; setVentes(l => [...l, enr]); setTicket(enr); setEcran("ticket"); }
    catch (e: any) { setMessage(`Annulation NON enregistrée : ${String(e?.message || e).slice(0, 120)}`); }
  };
  const ouvrir = async () => {
    const f = centimesDe(fond); if (f == null) { setMessage("Fond de caisse invalide."); return; }
    try { const s = await ouvrirSession(pole, f); setSession(s); setVentes([]); setMessage(""); } catch (e: any) { setMessage(`Ouverture impossible : ${String(e?.message || e).slice(0, 120)}`); }
  };
  const fermer = async () => {
    if (!session) return; const c = centimesDe(compte || "0"); if (c == null) { setMessage("Montant compté invalide."); return; }
    if (entrainement) { setMessage("Mode entraînement : clôture simulée, rien n'est enregistré."); return; }
    try { const s = await cloturerSession(session.id, c, commentaire); setMessage(`Caisse clôturée : attendu ${euros(s.attendu_centimes || 0)}, compté ${euros(s.compte_centimes || 0)}, écart ${euros(s.ecart_centimes || 0)}.`); setSession(null); setVentes([]); setCompte(""); setEcran("vente"); }
    catch (e: any) { setMessage(`Clôture impossible : ${String(e?.message || e).slice(0, 120)}`); }
  };
  const partager = async (texte: string) => {
    try { if ((navigator as any).share) await (navigator as any).share({ title: "Ticket", text: texte }); else { await navigator.clipboard.writeText(texte); setMessage("Ticket copié."); } } catch { /* annulé par l'utilisatrice */ }
  };

  const enseigne = POLES.find(p => p.code === pole)!.libelle;
  const Z = session ? cloturer(session.fond_centimes, ventes, centimesDe(compte || "0") ?? 0) : null;

  return <div data-test="caisse" style={{ minHeight: "100%", background: SIG.nuit, color: SIG.ivoire, padding: "16px 14px 140px", fontFamily: SIG.sans }}>
    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
      <IconeSignature nom="pilotage" taille={24} />
      <div style={{ fontFamily: SIG.serif, fontSize: 26, flex: 1 }}>Bellaïa Caisse</div>
      {POLES.map(p => <button key={p.code} data-test={`caisse-pole-${p.code}`} onClick={() => setPole(p.code)} style={{ ...bouton(pole === p.code), minHeight: 40, fontSize: 13 }}>{p.libelle}</button>)}
    </div>
    {entrainement && <div data-test="caisse-entrainement" style={{ marginTop: 12, padding: "10px 14px", borderRadius: 12, background: "rgba(232,194,122,0.12)", border: "1px solid rgba(232,194,122,0.4)", color: "#e8c27a", fontSize: 13.5 }}>
      <strong>MODE ENTRAÎNEMENT</strong> — {raisonEntr === "production" ? "les encaissements réels ne sont pas encore autorisés en production." : raisonEntr === "choix" ? "choisi par vous." : "la caisse n'est pas encore installée sur cette base (migration 0165)."} Aucune vente n'est enregistrée : ni stock, ni comptabilité, ni fidélité, ni chiffre d'affaires.</div>}
    {CAISSE_REELLE_AUTORISEE && <button data-test="caisse-bascule-entrainement" onClick={() => setChoixEntr(v => !v)} style={{ ...bouton(choixEntr), marginTop: 8, minHeight: 40, fontSize: 13 }}>{choixEntr ? "Quitter l'entraînement" : "Passer en mode entraînement"}</button>}
    <div style={{ marginTop: 8, fontSize: 12, color: SIG.tresDoux }}>{MENTION_TICKET}</div>
    <details data-test="caisse-courrier" style={{ marginTop: 8 }}><summary style={{ fontSize: 13, color: SIG.or, cursor: "pointer" }}>Préparer le courrier au comptable ou au service des impôts</summary><CourrierFiscal /></details>
    {message && <div data-test="caisse-message" role="status" style={{ marginTop: 10, padding: "10px 14px", borderRadius: 12, background: SIG.nuit3, border: `1px solid ${SIG.ligneForte}`, fontSize: 14 }}>{message}</div>}
    {charge && <div style={{ marginTop: 20, color: SIG.doux }}>Chargement…</div>}

    {!charge && !session && <div data-test="caisse-ouverture" style={{ ...carte, marginTop: 16 }}>
      <div style={{ fontFamily: SIG.serif, fontSize: 20 }}>Ouvrir la caisse {enseigne}</div>
      <label style={{ display: "block", marginTop: 10, fontSize: 13, color: SIG.doux }}>Fond de caisse (€)
        <input data-test="caisse-fond" inputMode="decimal" value={fond} onChange={e => setFond(e.target.value)} style={{ display: "block", marginTop: 6, width: 160, minHeight: 48, fontSize: 18, borderRadius: 12, border: `1px solid ${SIG.ligneForte}`, background: SIG.nuit3, color: SIG.ivoire, padding: "0 12px" }} /></label>
      <button data-test="caisse-ouvrir" onClick={ouvrir} style={{ ...bouton(true), marginTop: 12 }}>Ouvrir</button>
    </div>}

    {!charge && session && <>
      <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
        {(["vente", "journal", "cloture"] as const).map(e => <button key={e} data-test={`caisse-onglet-${e}`} onClick={() => setEcran(e)} style={{ ...bouton(ecran === e || (e === "vente" && (ecran === "reglement" || ecran === "ticket"))), minHeight: 40, fontSize: 13.5 }}>{e === "vente" ? "Vente" : e === "journal" ? `Journal (${ventes.length})` : "Clôture"}</button>)}
        <div style={{ marginLeft: "auto", fontSize: 12.5, color: SIG.tresDoux, alignSelf: "center" }}>Fond {euros(session.fond_centimes)} · ouverte le {new Date(session.ouverte_le).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</div>
      </div>

      {ecran === "vente" && <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr)", gap: 14, marginTop: 14 }}>
        <div style={carte}>
          <input data-test="caisse-recherche" placeholder="Rechercher un article" value={recherche} onChange={e => setRecherche(e.target.value)} style={{ width: "100%", boxSizing: "border-box", minHeight: 44, borderRadius: 12, border: `1px solid ${SIG.ligne}`, background: SIG.nuit3, color: SIG.ivoire, padding: "0 12px", fontSize: 16 }} />
          <div style={{ display: "flex", gap: 6, overflowX: "auto", marginTop: 10, paddingBottom: 4 }}>
            <button onClick={() => setCategorie("")} style={{ ...bouton(!categorie), minHeight: 36, fontSize: 12.5, whiteSpace: "nowrap" }}>Tout</button>
            {categories.map(c => <button key={c} onClick={() => setCategorie(c)} style={{ ...bouton(categorie === c), minHeight: 36, fontSize: 12.5, whiteSpace: "nowrap" }}>{c}</button>)}
          </div>
          <div data-test="caisse-articles" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 8, marginTop: 10 }}>
            {visibles.map(a => <button key={a.id} data-test="caisse-article" onClick={() => setPanier(p => ajouter(p, a))} style={{ minHeight: 76, borderRadius: 14, border: `1px solid ${SIG.ligne}`, background: SIG.nuit3, color: SIG.ivoire, textAlign: "left", padding: 10, cursor: "pointer" }}>
              <div style={{ fontSize: 13.5, lineHeight: 1.25 }}>{a.nom}</div><div style={{ marginTop: 6, color: SIG.or, fontWeight: 700 }}>{euros(a.prix_centimes)}</div></button>)}
            {!visibles.length && <div style={{ color: SIG.doux, fontSize: 13.5 }}>Aucun article vendable{sansPrix.length ? "" : " dans ce pôle"}.</div>}
          </div>
          {sansPrix.length > 0 && <div style={{ marginTop: 8, fontSize: 12, color: SIG.tresDoux }}>{sansPrix.length} article(s) sans prix validé, non proposés à la vente : {sansPrix.slice(0, 5).join(", ")}{sansPrix.length > 5 ? "…" : ""}</div>}
        </div>
        <div data-test="caisse-panier" style={carte}>
          <div style={{ fontFamily: SIG.serif, fontSize: 20 }}>Panier</div>
          {panier.map(l => <div key={l.article.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 0", borderTop: `1px solid ${SIG.ligne}` }}>
            <div style={{ flex: 1, fontSize: 14 }}>{l.article.nom}</div>
            <button aria-label="Retirer un" onClick={() => setPanier(p => retirer(p, l.article.id))} style={{ ...bouton(), minHeight: 40, width: 44, padding: 0 }}>−</button>
            <div style={{ width: 28, textAlign: "center" }}>{l.quantite}</div>
            <button aria-label="Ajouter un" onClick={() => setPanier(p => ajouter(p, l.article))} style={{ ...bouton(), minHeight: 40, width: 44, padding: 0 }}>+</button>
            <div style={{ width: 80, textAlign: "right", fontWeight: 600 }}>{euros(l.article.prix_centimes * l.quantite)}</div>
          </div>)}
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, fontSize: 20, fontWeight: 700 }}><span>Total</span><span data-test="caisse-total">{euros(T.total_centimes)}</span></div>
          <div style={{ fontSize: 12, color: SIG.tresDoux }}>{REGIME_TVA === "appliquee" ? <>{T.tva.map(x => `TVA ${String(x.taux).replace(".", ",")} % : ${euros(x.tva_centimes)}`).join(" · ")}{T.tva_non_renseignee_centimes ? ` · TVA non renseignée sur ${euros(T.tva_non_renseignee_centimes)}` : ""}</> : LIBELLE_REGIME_TVA[REGIME_TVA]}</div>
          <button data-test="caisse-encaisser" disabled={!panier.length} onClick={() => { setPaiements([]); setMode("especes"); setEcran("reglement"); }} style={{ ...bouton(true), width: "100%", marginTop: 12, minHeight: 56, fontSize: 17, opacity: panier.length ? 1 : 0.5 }}>Encaisser {euros(T.total_centimes)}</button>
        </div>
      </div>}

      {ecran === "reglement" && <div data-test="caisse-reglement" style={{ ...carte, marginTop: 14 }}>
        <div style={{ fontFamily: SIG.serif, fontSize: 22 }}>Règlement — {euros(T.total_centimes)}</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
          {(["especes", "carte", "cheque", "virement"] as ModePaiement[]).map(m => <button key={m} data-test={`caisse-mode-${m}`} onClick={() => setMode(m)} style={bouton(mode === m)}>{LIBELLE_MODE[m]}</button>)}
        </div>
        {mode === "carte" && <div style={{ marginTop: 8, fontSize: 12.5, color: SIG.tresDoux }}>Carte : encaissée sur votre terminal de paiement. Le terminal SumUp n'est pas encore relié à Bellaïa : saisissez le montant accepté par le terminal.</div>}
        {R.reste_centimes > 0 && <><div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
          <button data-test="caisse-montant-exact" onClick={() => ajouterPaiement(R.reste_centimes)} style={bouton()}>Montant exact {euros(R.reste_centimes)}</button>
          {mode === "especes" && [500, 1000, 2000, 5000].filter(v => v >= R.reste_centimes).slice(0, 3).map(v => <button key={v} data-test={`caisse-billet-${v}`} onClick={() => ajouterPaiement(v)} style={bouton()}>{euros(v)}</button>)}
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          <input data-test="caisse-saisie" inputMode="decimal" placeholder="Autre montant (€)" value={saisie} onChange={e => setSaisie(e.target.value)} style={{ flex: 1, minWidth: 0, minHeight: 48, fontSize: 18, borderRadius: 12, border: `1px solid ${SIG.ligneForte}`, background: SIG.nuit3, color: SIG.ivoire, padding: "0 12px" }} />
          <button onClick={() => ajouterPaiement(centimesDe(saisie))} style={{ ...bouton(), flexShrink: 0 }}>Ajouter</button>
        </div></>}
        {paiements.map((p, i) => <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderTop: `1px solid ${SIG.ligne}`, marginTop: i ? 0 : 10 }}>
          <span>{LIBELLE_MODE[p.mode]}{p.mode === "especes" ? " (reçu)" : ""}</span><span>{euros(p.montant_centimes)} <button onClick={() => setPaiements(l => l.filter((_, j) => j !== i))} style={{ marginLeft: 8, background: "none", border: "none", color: SIG.rose, cursor: "pointer" }}>retirer</button></span></div>)}
        <div style={{ marginTop: 10, fontSize: 18 }}>{R.reste_centimes > 0 ? <>Reste à payer : <b data-test="caisse-reste">{euros(R.reste_centimes)}</b></> : R.rendu_centimes > 0 ? <>Rendu : <b data-test="caisse-rendu">{euros(R.rendu_centimes)}</b></> : "Réglé"}</div>
        {R.rendu_centimes > 0 && <div data-test="caisse-coupures" style={{ marginTop: 4, fontSize: 13, color: SIG.doux }}>À rendre : {repartirRendu(R.rendu_centimes).map(c => `${c.nombre} × ${euros(c.valeur)}`).join(" + ")}</div>}
        {R.erreur && <div style={{ marginTop: 6, color: SIG.rose, fontSize: 13.5 }}>{R.erreur}</div>}
        <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
          <button onClick={() => setEcran("vente")} style={bouton()}>Retour</button>
          <button data-test="caisse-valider" disabled={!R.valide} onClick={valider} style={{ ...bouton(true), flex: 1, minHeight: 56, opacity: R.valide ? 1 : 0.5 }}>Valider la vente</button>
        </div>
      </div>}

      {ecran === "ticket" && ticket && <div data-test="caisse-ticket" style={{ ...carte, marginTop: 14 }}>
        <pre style={{ whiteSpace: "pre-wrap", fontFamily: "ui-monospace, Menlo, monospace", fontSize: 13, lineHeight: 1.5, margin: 0 }}>{ticketTexte(ticket, enseigne, REGIME_TVA)}</pre>
        {entrainement && <div style={{ marginTop: 8, color: "#e8c27a", fontSize: 13 }}>Mode entraînement : ce ticket n'est pas enregistré.</div>}
        <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
          <button onClick={() => partager(ticketTexte(ticket, enseigne, REGIME_TVA))} style={bouton()}>Partager ou copier</button>
          <button onClick={() => window.print()} style={bouton()}>Imprimer</button>
          <button data-test="caisse-nouvelle-vente" onClick={() => setEcran("vente")} style={{ ...bouton(true), flex: 1 }}>Nouvelle vente</button>
        </div>
      </div>}

      {ecran === "journal" && <div data-test="caisse-journal" style={{ ...carte, marginTop: 14 }}>
        {!ventes.length && <div style={{ color: SIG.doux }}>Aucune vente dans cette session.</div>}
        {[...ventes].reverse().map(v => <div key={v.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 0", borderTop: `1px solid ${SIG.ligne}` }}>
          <div style={{ flex: 1 }}><div style={{ fontSize: 14 }}>{v.numero}{v.annule_vente_id ? " · annulation" : annulees.has(v.id) ? " · annulée" : ""}</div>
            <div style={{ fontSize: 12, color: SIG.tresDoux }}>{new Date(v.cree_le).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })} · {v.paiements.map(p => LIBELLE_MODE[p.mode]).join(" + ")}</div></div>
          <div style={{ fontWeight: 600, color: v.total_centimes < 0 ? SIG.rose : SIG.ivoire }}>{euros(v.total_centimes)}</div>
          {v.total_centimes > 0 && !annulees.has(v.id) && <button onClick={() => annulerVente(v)} style={{ ...bouton(), minHeight: 36, fontSize: 12.5 }}>Annuler</button>}
        </div>)}
      </div>}

      {ecran === "cloture" && Z && <div data-test="caisse-cloture" style={{ ...carte, marginTop: 14 }}>
        <div style={{ fontFamily: SIG.serif, fontSize: 22 }}>Clôture de la caisse</div>
        <div style={{ marginTop: 8, fontSize: 14, lineHeight: 1.7 }}>
          Ventes : {Z.ventes} · annulations : {Z.annulations}<br />Chiffre d'affaires : <b>{euros(Z.chiffre_affaires_centimes)}</b><br />
          {Z.par_mode.map(m => <span key={m.mode}>{LIBELLE_MODE[m.mode]} : {euros(m.montant_centimes)}<br /></span>)}
          Espèces attendues dans le tiroir : <b data-test="caisse-attendu">{euros(Z.especes_attendues_centimes)}</b> (fond {euros(session.fond_centimes)} inclus)</div>
        <label style={{ display: "block", marginTop: 10, fontSize: 13, color: SIG.doux }}>Espèces comptées (€)
          <input data-test="caisse-compte" inputMode="decimal" value={compte} onChange={e => setCompte(e.target.value)} style={{ display: "block", marginTop: 6, width: 180, minHeight: 48, fontSize: 18, borderRadius: 12, border: `1px solid ${SIG.ligneForte}`, background: SIG.nuit3, color: SIG.ivoire, padding: "0 12px" }} /></label>
        {compte && <div data-test="caisse-ecart" style={{ marginTop: 8, fontSize: 16, color: Z.ecart_centimes === 0 ? "#9fd4ad" : SIG.rose }}>Écart : {euros(Z.ecart_centimes)} ({Z.statut === "juste" ? "caisse juste" : Z.statut === "excedent" ? "excédent" : "manquant"})</div>}
        <input placeholder="Commentaire (facultatif)" value={commentaire} onChange={e => setCommentaire(e.target.value)} style={{ marginTop: 10, width: "100%", boxSizing: "border-box", minHeight: 44, borderRadius: 12, border: `1px solid ${SIG.ligne}`, background: SIG.nuit3, color: SIG.ivoire, padding: "0 12px", fontSize: 15 }} />
        <button data-test="caisse-cloturer" onClick={fermer} style={{ ...bouton(true), marginTop: 12, width: "100%", minHeight: 52 }}>Clôturer la caisse</button>
        <div style={{ marginTop: 8, fontSize: 12, color: SIG.tresDoux }}>Le montant attendu et l'écart définitifs sont calculés par la base au moment de la clôture.</div>
      </div>}
    </>}
  </div>;
}
