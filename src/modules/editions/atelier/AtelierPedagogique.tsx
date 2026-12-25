"use client";
// ═══════════════════════════════════════════════════════════
// Bella'Studio Éditions › Atelier de production pédagogique (09/12/2026)
//   Accueil      : tableau de production (statuts, rappels d'échéance, doublons, informations manquantes,
//                  classements à confirmer, collections incomplètes, packs proposés, quota, liste à produire)
//   Idées        : boîte à idées (écrite ou dictée, photos, liens, fichiers, exemples, demandes) ; la fondatrice
//                  transforme une idée en mission (consignes, références, échéance, priorité)
//   Bibliothèque : recherche, filtres (niveau, cycle, matière, support, statut, collection), miniatures,
//                  aperçu privé, fiche, duplication, conformité Mo Ti-Péyi, circuit de production
//   Importer     : PDF multipages, ZIP, Word, images ; extraction sûre, découpage, empreintes, versions, quota, reprise
//   Missions     : consignes (lecture à voix haute sur l'appareil), corrections, Voice Studio
// Droits : uniquement ceux de la base (RLS 0159) ; validation, publication et archivage réservés à la fondatrice.
// Séparation stricte : aucune collection BSH, secrète ou adulte n'est lue, importée ni affichée ici.
// Aucun service payant : dictée et lecture à voix haute du téléphone, pdf.js et pdf-lib dans le navigateur.
// ═══════════════════════════════════════════════════════════
import React, { useEffect, useMemo, useRef, useState } from "react";
import { sbSelect, sbInsert } from "../../events/eventsAtelierLib";
import { direBellaia } from "../../../lib/voix/syntheseVocale";
import { mesAcces, aPerm, sha256 as sha256Blob, type Acces } from "../../equipe/equipeLib";
import { NIVEAUX, MATIERES, SUPPORTS, CIRCUIT, REGLES_MTP, libelleNiveau, libelleMatiere, libelleSupport, libelleStatut, cycleDe, suivantsPermis, transitionPermise, classer,
  infosManquantes, doublons, collectionsIncompletes, packsProposes, quota, droitsSource, reglesApplicables, conformiteManquante, rappels, productionsARealiser, texteListeProductions, type Statut } from "./regles";
import { collectionInterdite, resteAFaire, cheminStockage, typeDe, type Plan } from "./importLib";
import OngletGabarits from "./OngletGabarits";
import { lireRessourcesTolerant, lireIdees, lireMissions, preparer, planPour, executer, lireJournal, deposer, lien, majRessource, majIdee, creerIdee, miniature } from "./donnees";

const T = { fond: "#faf6ef", carte: "#fff", texte: "#1c2246", doux: "rgba(28,34,70,0.64)", ligne: "rgba(28,34,70,0.13)", or: "#a8843f", rouge: "#b4523f", vert: "#3f7d5b", bleu: "#2f5d8a", violet: "#6b4f9a" };
const SA = "-apple-system, system-ui, sans-serif", SERIF = "Georgia, 'Iowan Old Style', serif";
const carte: React.CSSProperties = { background: T.carte, border: `1px solid ${T.ligne}`, borderRadius: 16, padding: 14, marginBottom: 12 };
const bouton = (plein = true, c = T.texte): React.CSSProperties => ({ minHeight: 46, padding: "10px 15px", borderRadius: 23, border: plein ? "none" : `1px solid ${T.ligne}`, background: plein ? c : "#fff", color: plein ? "#fff" : T.texte, fontSize: 15, fontWeight: 650, fontFamily: SA, cursor: "pointer" });
const champ: React.CSSProperties = { width: "100%", boxSizing: "border-box", minHeight: 46, borderRadius: 12, border: `1px solid ${T.ligne}`, padding: "10px 12px", fontSize: 16, fontFamily: SA, background: "#fff", color: T.texte };
const lib: React.CSSProperties = { fontSize: 13, fontWeight: 700, color: T.doux, margin: "10px 0 4px" };
const COULEUR_STATUT: Record<string, string> = { idee: "#8a8f9e", a_etudier: T.bleu, a_produire: T.violet, en_cours: T.or, a_corriger: T.rouge, a_valider: "#c0703a", valide: T.vert, pret_publier: "#2d7a6f", publie: "#1f5f3f", archive: "#6d6d6d" };
const Puce = ({ s }: { s?: string | null }) => <span style={{ display: "inline-block", padding: "3px 9px", borderRadius: 12, fontSize: 12, fontWeight: 700, color: "#fff", background: COULEUR_STATUT[String(s)] || "#999" }}>{libelleStatut(s)}</span>;
const dateFr = (d?: string | null) => d ? new Date(String(d).slice(0, 10) + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "—";
const PRIO: [string, string][] = [["urgente", "Urgente"], ["haute", "Haute"], ["normale", "Normale"], ["basse", "Basse"]];
const PRIO_MISSION: Record<string, number> = { urgente: 1, haute: 1, normale: 2, basse: 3 };
const lireFichier = (f: File) => f.arrayBuffer().then(b => new Uint8Array(b));
type Onglet = "accueil" | "idees" | "bibliotheque" | "importer" | "missions" | "gabarits";

// ── Dictée (reconnaissance vocale de l'appareil, gratuite) et lecture à voix haute ──
function useDictee(onTexte: (t: string) => void) {
  const rec = useRef<any>(null); const [actif, setActif] = useState(false); const [erreur, setErreur] = useState("");
  const dispo = typeof window !== "undefined" && !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
  const basculer = () => {
    if (actif) { rec.current?.stop(); return; }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setErreur("La dictée n'est pas disponible dans ce navigateur : touchez le micro du clavier de l'iPhone pour dicter."); return; }
    const r = new SR(); r.lang = "fr-FR"; r.continuous = true; r.interimResults = false;
    r.onresult = (e: any) => { let t = ""; for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) t += e.results[i][0].transcript; if (t) onTexte(t.trim()); };
    r.onerror = (e: any) => setErreur(e?.error === "not-allowed" ? "Micro refusé : autorisez le micro dans Réglages › Safari." : "Dictée interrompue. Réessayez.");
    r.onend = () => setActif(false);
    rec.current = r; setErreur(""); r.start(); setActif(true);
  };
  return { dispo, actif, erreur, basculer };
}
function lireAVoixHaute(texte: string) {
  if (typeof window === "undefined" || !window.speechSynthesis) return false;
  // Voix unique de Bellaïa (service central). Voix indisponible : la raison est affichée, jamais un échec silencieux.
  void direBellaia(texte, { ton: "explication" }).then(r => { if (r.statut === "indisponible" || r.statut === "synthese_absente") window.alert(r.motif); });
  return true;
}

/** Ouvre un fichier privé : l'onglet est ouvert pendant le geste (Safari bloque window.open après une attente), puis reçoit le lien signé. */
async function ouvrirPrive(chemin: string | null | undefined, echec: (t: string) => void) {
  const w = typeof window !== "undefined" ? window.open("", "_blank") : null;
  const u = await lien(chemin);
  if (u && w) { try { w.opener = null; } catch {} w.location.href = u; return; }
  if (w) w.close();
  if (u) window.location.assign(u); else echec("Fichier indisponible (droits ou fichier manquant).");
}

export default function AtelierPedagogique({ user, onVoiceStudio, onAtelierGS }: { user?: any; onVoiceStudio?: () => void; onAtelierGS?: () => void }) {
  const [acces, setAcces] = useState<Acces | null>(null);
  const [onglet, setOnglet] = useState<Onglet>("accueil");
  const [ressources, setRessources] = useState<any[] | null>(null);
  const [idees, setIdees] = useState<any[] | null>(null);
  const [missions, setMissions] = useState<any[]>([]);
  const [erreur, setErreur] = useState("");
  const [degrade, setDegrade] = useState(false);
  const [indisponible, setIndisponible] = useState(false);
  const [majLe, setMajLe] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const uid = user?.id;
  const f = !!acces?.fondatrice;
  const peut = (p: string) => aPerm(acces, p, "EDITIONS");
  const charger = async () => {
    try {
      // Boîte à idées (migration 0159) absente de la base : la bibliothèque et les missions restent lisibles, l'absence est dite.
      let ideesAbsentes = false;
      const [lu, i, m] = await Promise.all([lireRessourcesTolerant(), lireIdees().catch(() => { ideesAbsentes = true; return [] as any[]; }), lireMissions(uid, f)]);
      const r = lu.lignes; setDegrade(lu.schema !== "complet"); setIndisponible(false);
      setRessources(r.filter(x => !collectionInterdite(x.collection))); setIdees(i); setMissions(m); setErreur(ideesAbsentes ? "Boîte à idées indisponible sur cette base (migration 0159 non installée) : les idées ne sont pas enregistrées." : ""); setMajLe(new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }));
    } catch (e: any) {
      // Détail technique dans la console seulement ; à l'écran : « indisponible » et dernières données connues, jamais de zéros trompeurs.
      console.error("Atelier pédagogique : lecture impossible", e);
      setErreur(`Bibliothèque momentanément indisponible. ${majLe ? `Dernières données affichées : ${majLe}.` : "Aucune donnée connue sur cet appareil."}`);
      setIndisponible(true); setRessources(x => x || []); setIdees(x => x || []);
    }
  };
  useEffect(() => { mesAcces().then(setAcces); }, []);
  useEffect(() => { if (acces) charger(); }, [acces]);
  const flash = (t: string) => { setMessage(t); setTimeout(() => setMessage(""), 4000); };

  if (!acces || !ressources || !idees) return <div style={{ padding: 30, color: T.doux, fontFamily: SA }}>Préparation de l'atelier…</div>;
  const autorise = f || peut("editions.projets.collectifs") || peut("editions.fiches.creer") || peut("editions.ressources.consulter");
  if (!autorise) return <div style={{ ...carte, margin: 16, fontFamily: SA, color: T.texte }} data-testid="atelier-refus">L'atelier pédagogique est réservé à la fondatrice et à l'assistante éditoriale autorisée. Vos accès sont attribués par la fondatrice.</div>;

  const ONGLETS: [Onglet, string][] = [["accueil", "Tableau"], ["idees", "Idées"], ["bibliotheque", "Bibliothèque"], ["importer", "Importer"], ["missions", "Missions"], ["gabarits", "Gabarits et contrôle"]];
  return (
    <div style={{ background: T.fond, color: T.texte, fontFamily: SA, minHeight: "100%", borderRadius: 16 }} data-testid="atelier-pedagogique">
      <div style={{ padding: "14px 14px 4px" }}>
        <h1 style={{ fontFamily: SERIF, fontSize: 23, margin: 0 }}>Atelier pédagogique</h1>
        <div style={{ fontSize: 13.5, color: T.doux, marginTop: 3 }}>Bella'Studio Éditions jeunesse · {f ? "fondatrice" : "assistante éditoriale"} · sans IA payante</div>
      </div>
      <div role="tablist" style={{ display: "flex", gap: 6, overflowX: "auto", padding: "8px 12px 10px", borderBottom: `1px solid ${T.ligne}` }}>
        {ONGLETS.map(([k, l]) => <button key={k} role="tab" aria-selected={onglet === k} data-testid={`onglet-${k}`} onClick={() => setOnglet(k)} style={{ ...bouton(onglet === k), whiteSpace: "nowrap", flexShrink: 0 }}>{l}</button>)}
      </div>
      <div style={{ padding: "14px 12px 40px", maxWidth: 860, margin: "0 auto" }}>
        {erreur && <div style={{ ...carte, borderColor: T.rouge, color: T.rouge, fontSize: 14 }} role="alert">{erreur}</div>}
        {degrade && <div data-testid="atelier-degrade" style={{ ...carte, borderColor: T.doux, fontSize: 13.5 }} role="status">Atelier en lecture seule sur ce serveur : la migration 0159 (circuit de production, classement, boîte à idées) n'y est pas encore installée. {ressources.length} ressource(s) existante(s) affichée(s), sans modification.</div>}
        {onglet === "accueil" && indisponible && !majLe && <div data-testid="atelier-indisponible" style={{ ...carte, fontSize: 14 }}>Compteurs indisponibles : la lecture a échoué. Rien n'est compté à zéro par défaut.</div>}
        {onglet === "accueil" && !(indisponible && !majLe) && <Tableau ressources={ressources} idees={idees} missions={missions} f={f} ouvrir={setOnglet} />}
        {onglet === "idees" && <Idees idees={idees} f={f} uid={uid} peutCreer={f || peut("editions.projets.collectifs") || peut("editions.fiches.creer")} recharger={charger} flash={flash} />}
        {onglet === "bibliotheque" && <Bibliotheque ressources={ressources} f={f} uid={uid} peutModifier={f || peut("editions.brouillons.modifier")} peutCreer={f || peut("editions.fiches.creer")} recharger={charger} flash={flash} onAtelierGS={onAtelierGS} />}
        {onglet === "importer" && <Importer ressources={ressources} f={f} uid={uid} peutDeposer={f || peut("editions.fiches.creer")} recharger={charger} />}
        {onglet === "gabarits" && <OngletGabarits />}
        {onglet === "missions" && <Missions missions={missions} ressources={ressources} idees={idees} f={f} onVoiceStudio={onVoiceStudio} />}
      </div>
      {message && <div role="status" style={{ position: "fixed", left: 16, right: 16, bottom: 22, background: T.texte, color: "#fff", borderRadius: 14, padding: 12, fontSize: 14.5, zIndex: 60 }}>{message}</div>}
    </div>
  );
}

// ═══ Tableau de production ═══════════════════════════════
function Tableau({ ressources, idees, missions, f, ouvrir }: any) {
  const tous = useMemo(() => [...idees.map((x: any) => ({ ...x, _k: "idée" })), ...ressources.map((x: any) => ({ ...x, statut: x.statut_production, _k: "ressource" }))], [idees, ressources]);
  const parStatut = useMemo(() => Object.fromEntries(CIRCUIT.map(([s]) => [s, tous.filter((x: any) => x.statut === s).length])), [tous]);
  const fiches = ressources.filter((r: any) => r.type !== "archive" && r.type !== "original");
  const dbl = doublons(ressources); const manq = fiches.map((r: any) => ({ r, m: infosManquantes(r) })).filter((x: any) => x.m.length);
  const aConfirmer = fiches.filter((r: any) => r.classement?.a_valider);
  const incompl = collectionsIncompletes(ressources); const packs = f ? packsProposes(ressources) : [];
  const q = quota(ressources.reduce((s: number, r: any) => s + (Number(r.octets) || 0), 0), 0);
  const rap = rappels(tous); const prod = productionsARealiser(tous);
  const [copie, setCopie] = useState("");
  const tuile = (n: number, l: string, c: string, cible?: Onglet, id?: string) => <button data-testid={id} onClick={() => cible && ouvrir(cible)} style={{ ...carte, marginBottom: 0, textAlign: "left", cursor: cible ? "pointer" : "default", borderLeft: `5px solid ${c}` }}><div style={{ fontSize: 24, fontWeight: 800 }}>{n}</div><div style={{ fontSize: 13, color: T.doux }}>{l}</div></button>;
  return <>
    <div style={carte}>
      <div style={{ fontWeight: 750, marginBottom: 8 }}>Circuit de production</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(118px,1fr))", gap: 8 }} data-testid="compteurs-statuts">
        {CIRCUIT.map(([s, l]) => <div key={s} style={{ border: `1px solid ${T.ligne}`, borderRadius: 12, padding: "8px 10px", borderTop: `4px solid ${COULEUR_STATUT[s]}` }}><div style={{ fontSize: 20, fontWeight: 800 }}>{parStatut[s]}</div><div style={{ fontSize: 12.5, color: T.doux }}>{l}</div></div>)}
      </div>
      <div style={{ fontSize: 12.5, color: T.doux, marginTop: 8 }}>Idées et ressources confondues. Validé, Prêt à publier, Publié, Archivé, À produire et À corriger sont décidés par la fondatrice.</div>
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 8, marginBottom: 12 }}>
      {tuile(f ? tous.filter((x: any) => x.statut === "a_valider").length : tous.filter((x: any) => x.statut === "a_corriger").length, f ? "à valider par vous" : "corrections demandées", "#c0703a", "bibliotheque", "tuile-a-traiter")}
      {tuile(rap.length, "échéances à 7 jours ou dépassées", T.rouge, undefined, "tuile-echeances")}
      {tuile(dbl.length, "groupes de doublons", T.violet, "bibliotheque", "tuile-doublons")}
      {tuile(aConfirmer.length, "classements à confirmer", T.bleu, "bibliotheque", "tuile-a-confirmer")}
      {tuile(manq.length, "fiches incomplètes", T.or, "bibliotheque", "tuile-incompletes")}
      {tuile(missions.filter((m: any) => ["a_faire", "en_cours"].includes(m.statut)).length, "missions en cours", T.vert, "missions", "tuile-missions")}
    </div>
    <div style={carte} data-testid="rappels">
      <div style={{ fontWeight: 750, marginBottom: 6 }}>Rappels d'échéance</div>
      {rap.length === 0 ? <div style={{ color: T.doux, fontSize: 14 }}>Aucune échéance dans les 7 prochains jours.</div> : rap.map(({ element: x, etat, jours }: any, i: number) =>
        <div key={i} style={{ borderTop: `1px solid ${T.ligne}`, padding: "8px 0", display: "flex", justifyContent: "space-between", gap: 8, fontSize: 14.5 }}><span>{x.titre}</span><span style={{ color: etat === "en_retard" ? T.rouge : etat === "aujourdhui" ? "#c0703a" : T.doux, whiteSpace: "nowrap", fontWeight: 650 }}>{etat === "en_retard" ? `en retard de ${-jours} j` : etat === "aujourdhui" ? "aujourd'hui" : `dans ${jours} j`}</span></div>)}
    </div>
    <div style={carte} data-testid="productions">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}><div style={{ fontWeight: 750 }}>Productions à réaliser ({prod.length})</div>
        {prod.length > 0 && <button style={bouton(false)} onClick={async () => { const t = texteListeProductions(prod); try { await navigator.clipboard.writeText(t); setCopie("Liste copiée."); } catch { setCopie(t); } }}>Copier la liste</button>}</div>
      {copie && <div style={{ fontSize: 13, color: T.vert, whiteSpace: "pre-wrap", marginTop: 6 }}>{copie}</div>}
      {prod.slice(0, 12).map((x: any, i: number) => <div key={i} style={{ borderTop: `1px solid ${T.ligne}`, padding: "8px 0", display: "flex", justifyContent: "space-between", gap: 8, fontSize: 14.5 }}><span>{x.titre}</span><Puce s={x.statut} /></div>)}
    </div>
    {incompl.length > 0 && <div style={carte} data-testid="collections-incompletes"><div style={{ fontWeight: 750, marginBottom: 6 }}>Collections incomplètes</div>
      {incompl.map((c: any) => <div key={c.collection} style={{ fontSize: 14, padding: "4px 0" }}>{c.collection} : il manque {c.manquants.map((n: number) => String(n).padStart(2, "0")).join(", ")} (sur {c.total})</div>)}</div>}
    {dbl.length > 0 && <div style={carte} data-testid="liste-doublons"><div style={{ fontWeight: 750, marginBottom: 6 }}>Doublons (même empreinte numérique)</div>
      {dbl.map((g: any[], i: number) => <div key={i} style={{ fontSize: 14, padding: "4px 0" }}>{g.map(r => `${r.collection} › ${r.identifiant}`).join("  =  ")}</div>)}</div>}
    {f && <div style={carte} data-testid="packs"><div style={{ fontWeight: 750, marginBottom: 6 }}>Packs commerciaux proposés</div>
      {packs.length === 0 ? <div style={{ fontSize: 14, color: T.doux }}>Aucun regroupement possible : il faut au moins 5 ressources validées d'un même niveau et d'une même matière.</div>
        : packs.map((p: any) => <div key={p.titre} style={{ fontSize: 14.5, padding: "4px 0" }}>• {p.titre} <span style={{ color: T.doux }}>(proposition, aucun prix fixé)</span></div>)}</div>}
    <div style={{ ...carte, fontSize: 13.5, color: q.alerte ? T.rouge : T.doux }} data-testid="quota">Stockage de l'atelier : {q.message}</div>
  </>;
}

// ═══ Boîte à idées ═══════════════════════════════════════
function Idees({ idees, f, uid, peutCreer, recharger, flash }: any) {
  const vide = { titre: "", contenu: "", liens: "", niveau: "", matiere: "", type_support: "", priorite: "normale", echeance: "", nature: "" };
  const [form, setForm] = useState<any>(vide); const [fichiers, setFichiers] = useState<File[]>([]); const [dicte, setDicte] = useState(false);
  const [envoi, setEnvoi] = useState(false); const [err, setErr] = useState(""); const [filtre, setFiltre] = useState("actives"); const [mission, setMission] = useState<any>(null);
  const d = useDictee(t => { setDicte(true); setForm((x: any) => ({ ...x, contenu: (x.contenu ? x.contenu + " " : "") + t, titre: x.titre || t.split(/[.!?]/)[0].slice(0, 80) })); });
  const liens = form.liens.split(/\s+/).filter((l: string) => /^https?:\/\//i.test(l));
  const enregistrer = async () => {
    if (!form.titre.trim()) { setErr("Donnez un titre à l'idée (une phrase suffit)."); return; }
    setEnvoi(true); setErr("");
    try {
      const pj: any[] = [];
      for (const fi of fichiers) {
        const o = await lireFichier(fi); const type = typeDe(fi.name) || fi.type;
        if (!type || o.length > 50 * 1024 ** 2) { setErr(`« ${fi.name} » : type non accepté ou plus de 50 Mo.`); setEnvoi(false); return; }
        const sha = await sha256Blob(new Blob([o as any])); const chemin = cheminStockage(uid, "idees", sha, fi.name);
        await deposer(chemin, o, type); pj.push({ nom: fi.name, chemin, type, octets: o.length, sha256: sha });
      }
      const source = form.nature || (dicte ? "dictee" : fichiers.some(x => x.type.startsWith("image/")) ? "photo" : fichiers.length ? "fichier" : liens.length && !form.contenu.trim() ? "lien" : "texte");
      await creerIdee({ titre: form.titre.trim().slice(0, 200), contenu: form.contenu.trim() || null, source, liens, fichiers: pj, niveau: form.niveau || null, matiere: form.matiere || null, type_support: form.type_support || null, priorite: form.priorite, echeance: form.echeance || null });
      setForm(vide); setFichiers([]); setDicte(false); flash("Idée enregistrée."); await recharger();
    } catch (e: any) { setErr(`Enregistrement impossible : ${String(e?.message || e).slice(0, 120)}`); }
    setEnvoi(false);
  };
  const changer = async (x: any, vers: Statut) => { try { await majIdee(x.id, { statut: vers }); flash(`« ${x.titre} » : ${libelleStatut(vers)}.`); await recharger(); } catch (e: any) { flash(`Refusé : ${String(e?.message || e).slice(0, 120)}`); } };
  const liste = idees.filter((x: any) => filtre === "toutes" ? true : filtre === "actives" ? !["publie", "archive"].includes(x.statut) : x.statut === filtre);
  const sel = (k: string, opts: readonly (readonly [string, string])[], vide = "—") => <select style={champ} value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })} data-testid={`idee-${k}`}><option value="">{vide}</option>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;
  return <>
    {peutCreer && <div style={carte} data-testid="form-idee">
      <div style={{ fontWeight: 750, fontSize: 17 }}>Nouvelle idée</div>
      <div style={{ fontSize: 13.5, color: T.doux, marginTop: 2 }}>Écrivez ou dictez. Une photo, un lien ou un fichier peuvent suffire.</div>
      <button onClick={d.basculer} data-testid="dicter-idee" style={{ ...bouton(true, d.actif ? T.rouge : T.violet), width: "100%", marginTop: 10, fontSize: 17, minHeight: 56 }}>{d.actif ? "■ Arrêter la dictée" : "🎙 Dicter mon idée"}</button>
      {d.erreur && <div style={{ fontSize: 13.5, color: T.rouge, marginTop: 6 }}>{d.erreur}</div>}
      <div style={lib}>Titre</div><input style={champ} value={form.titre} onChange={e => setForm({ ...form, titre: e.target.value })} placeholder="Ex. Fiche compter jusqu'à 10 avec des mangues" data-testid="idee-titre" />
      <div style={lib}>Description, consignes, exemple</div><textarea style={{ ...champ, minHeight: 100 }} value={form.contenu} onChange={e => setForm({ ...form, contenu: e.target.value })} data-testid="idee-contenu" />
      <div style={lib}>Liens (Pinterest, Instagram, sites)</div><textarea style={{ ...champ, minHeight: 50 }} value={form.liens} onChange={e => setForm({ ...form, liens: e.target.value })} placeholder="https://…" data-testid="idee-liens" />
      {liens.map((l: string) => { const dr = droitsSource(l); return <div key={l} style={{ fontSize: 13, color: dr.categorie === "inspiration" ? T.rouge : T.doux, marginTop: 4 }} data-testid="droits-lien">{dr.message}</div>; })}
      <div style={lib}>Photos, captures, PDF, ZIP, Word</div>
      <input type="file" multiple accept="image/*,.pdf,.zip,.doc,.docx" onChange={e => setFichiers([...(e.target.files || [])])} style={{ fontSize: 15 }} data-testid="idee-fichiers" />
      {fichiers.length > 0 && <div style={{ fontSize: 13, color: T.doux, marginTop: 4 }}>{fichiers.length} fichier(s) : {fichiers.map(x => x.name).join(", ")}</div>}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <div><div style={lib}>Niveau</div>{sel("niveau", NIVEAUX.map(n => [n.code, `${libelleNiveau(n.code)} (${n.age})`] as const))}</div>
        <div><div style={lib}>Matière</div>{sel("matiere", MATIERES)}</div>
        <div><div style={lib}>Support</div>{sel("type_support", SUPPORTS)}</div>
        <div><div style={lib}>Nature</div>{sel("nature", [["exemple", "Exemple d'exercice"], ["demande", "Demande de création ou d'amélioration"]], "Idée")}</div>
        <div><div style={lib}>Priorité</div><select style={champ} value={form.priorite} onChange={e => setForm({ ...form, priorite: e.target.value })}>{PRIO.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
        <div><div style={lib}>Échéance</div><input type="date" style={champ} value={form.echeance} onChange={e => setForm({ ...form, echeance: e.target.value })} /></div>
      </div>
      {err && <div style={{ color: T.rouge, fontSize: 14, marginTop: 8 }} role="alert">{err}</div>}
      <button disabled={envoi} onClick={enregistrer} style={{ ...bouton(), width: "100%", marginTop: 12 }} data-testid="enregistrer-idee">{envoi ? "Enregistrement…" : "Enregistrer l'idée"}</button>
    </div>}
    <div style={{ display: "flex", gap: 6, overflowX: "auto", marginBottom: 10 }}>
      {[["actives", "En cours"], ["toutes", "Toutes"], ...CIRCUIT].map(([k, l]) => <button key={k} onClick={() => setFiltre(k)} style={{ ...bouton(filtre === k), minHeight: 38, padding: "6px 12px", fontSize: 13.5, whiteSpace: "nowrap", flexShrink: 0 }}>{l}</button>)}
    </div>
    {liste.length === 0 && <div style={{ ...carte, color: T.doux }}>Aucune idée dans cette vue.</div>}
    {liste.map((x: any) => <div key={x.id} style={carte} data-testid="carte-idee">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start" }}><div style={{ fontWeight: 700, fontSize: 16 }}>{x.titre}</div><Puce s={x.statut} /></div>
      <div style={{ fontSize: 13, color: T.doux, marginTop: 4 }}>{({ dictee: "Dictée", photo: "Photo", lien: "Lien", fichier: "Fichier", exemple: "Exemple d'exercice", demande: "Demande", texte: "Écrite" } as any)[x.source]} · priorité {x.priorite}{x.echeance ? ` · échéance ${dateFr(x.echeance)}` : ""}{x.niveau ? ` · ${libelleNiveau(x.niveau)}` : ""}{x.matiere ? ` · ${libelleMatiere(x.matiere)}` : ""}</div>
      {x.contenu && <div style={{ fontSize: 14.5, marginTop: 6, whiteSpace: "pre-wrap" }}>{x.contenu}</div>}
      {(x.liens || []).map((l: string) => <div key={l} style={{ fontSize: 13.5, marginTop: 4 }}><a href={l} target="_blank" rel="noopener noreferrer" style={{ color: T.bleu, wordBreak: "break-all" }}>{l}</a><div style={{ color: droitsSource(l).categorie === "inspiration" ? T.rouge : T.doux, fontSize: 12.5 }}>{droitsSource(l).message}</div></div>)}
      {(x.fichiers || []).length > 0 && <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>{x.fichiers.map((p: any) => <button key={p.chemin} style={{ ...bouton(false), minHeight: 38, fontSize: 13.5 }} onClick={() => ouvrirPrive(p.chemin, flash)}>📎 {p.nom}</button>)}</div>}
      {x.mission_id && <div style={{ fontSize: 13, color: T.vert, marginTop: 6 }}>Transformée en mission éditoriale.</div>}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
        {suivantsPermis(x.statut, f).map((v: Statut) => <button key={v} style={{ ...bouton(false), minHeight: 40, fontSize: 13.5 }} onClick={() => changer(x, v)} data-testid={`idee-vers-${v}`}>→ {libelleStatut(v)}</button>)}
        {f && !x.mission_id && ["idee", "a_etudier"].includes(x.statut) && <button style={{ ...bouton(true, T.violet), minHeight: 40, fontSize: 13.5 }} onClick={() => setMission(x)} data-testid="transformer-mission">Transformer en mission</button>}
      </div>
      {!f && suivantsPermis(x.statut, false).length === 0 && !["publie", "archive"].includes(x.statut) && <div style={{ fontSize: 12.5, color: T.doux, marginTop: 6 }}>La suite de cette idée est décidée par la fondatrice.</div>}
      {mission?.id === x.id && <FormMission idee={x} fermer={() => setMission(null)} recharger={recharger} flash={flash} />}
    </div>)}
  </>;
}

function FormMission({ idee, fermer, recharger, flash }: any) {
  const [m, setM] = useState({ consignes: idee.contenu || "", references: (idee.liens || []).join("\n"), echeance: idee.echeance || "", priorite: idee.priorite || "normale", assigne_a: "" });
  const [personnes, setPersonnes] = useState<any[]>([]); const [err, setErr] = useState(""); const [envoi, setEnvoi] = useState(false);
  useEffect(() => { sbSelect<any>("profiles", "role=in.(assistante,collaborateur)&select=id,prenom,nom&limit=50").then(setPersonnes).catch(() => setPersonnes([])); }, []);
  const creer = async () => {
    setEnvoi(true); setErr("");
    try {
      const details = [`[Atelier pédagogique] ${idee.titre}`, idee.niveau ? `Niveau : ${libelleNiveau(idee.niveau)}` : "", idee.matiere ? `Matière : ${libelleMatiere(idee.matiere)}` : "", idee.type_support ? `Support : ${libelleSupport(idee.type_support)}` : "",
        "", "Consignes :", m.consignes || "—", "", "Références :", m.references || "—", "", "Règles Mo Ti-Péyi : " + reglesApplicables(idee.matiere).map(k => REGLES_MTP.find(r => r[0] === k)?.[1]).join(" ; ")].filter((l, i) => l !== "" || i > 0).join("\n");
      const [cree] = await sbInsert<any>("bellaia_missions", { pole: "STUDIO", type: "creation", titre: `Éditions : ${idee.titre}`.slice(0, 200), details, priorite: PRIO_MISSION[m.priorite] || 2, echeance: m.echeance || null, assigne_a: m.assigne_a || null });
      if (idee.statut === "idee") await majIdee(idee.id, { statut: "a_etudier" });
      await majIdee(idee.id, { statut: "a_produire", mission_id: cree?.id || null, echeance: m.echeance || null, priorite: m.priorite });
      flash("Mission créée et idée passée à « À produire »."); fermer(); await recharger();
    } catch (e: any) { setErr(/univers|foreign key/i.test(String(e?.message)) ? "La base ne connaît pas encore le pôle de la mission (référentiel des pôles absent) : la mission n'a pas été créée." : `Mission non créée : ${String(e?.message || e).slice(0, 140)}`); }
    setEnvoi(false);
  };
  return <div style={{ borderTop: `1px solid ${T.ligne}`, marginTop: 10, paddingTop: 8 }} data-testid="form-mission">
    <div style={{ fontWeight: 700 }}>Mission éditoriale</div>
    <div style={lib}>Consignes</div><textarea style={{ ...champ, minHeight: 90 }} value={m.consignes} onChange={e => setM({ ...m, consignes: e.target.value })} data-testid="mission-consignes" />
    <div style={lib}>Références</div><textarea style={{ ...champ, minHeight: 50 }} value={m.references} onChange={e => setM({ ...m, references: e.target.value })} />
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
      <div><div style={lib}>Échéance</div><input type="date" style={champ} value={m.echeance} onChange={e => setM({ ...m, echeance: e.target.value })} data-testid="mission-echeance" /></div>
      <div><div style={lib}>Priorité</div><select style={champ} value={m.priorite} onChange={e => setM({ ...m, priorite: e.target.value })}>{PRIO.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
    </div>
    <div style={lib}>Confier à</div><select style={champ} value={m.assigne_a} onChange={e => setM({ ...m, assigne_a: e.target.value })} data-testid="mission-assignee"><option value="">Personne pour l'instant</option>{personnes.map(p => <option key={p.id} value={p.id}>{[p.prenom, p.nom].filter(Boolean).join(" ") || "Collaboratrice"}</option>)}</select>
    {err && <div style={{ color: T.rouge, fontSize: 14, marginTop: 8 }} role="alert">{err}</div>}
    <div style={{ display: "flex", gap: 8, marginTop: 10 }}><button disabled={envoi} style={bouton(true, T.violet)} onClick={creer} data-testid="creer-mission">{envoi ? "Création…" : "Créer la mission"}</button><button style={bouton(false)} onClick={fermer}>Annuler</button></div>
  </div>;
}

// ═══ Bibliothèque ════════════════════════════════════════
function Miniature({ chemin, titre }: { chemin?: string | null; titre: string }) {
  const [u, setU] = useState<string | null>(null);
  useEffect(() => { let vivant = true; if (chemin) lien(chemin).then(x => { if (vivant) setU(x); }); return () => { vivant = false; }; }, [chemin]);
  return <div style={{ aspectRatio: "0.72", background: "#f1ece2", borderRadius: 10, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", color: T.doux, fontSize: 30 }}>
    {u ? <img src={u} alt={`Miniature de ${titre}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} loading="lazy" /> : "📄"}</div>;
}
function Bibliotheque({ ressources, f, uid, peutModifier, peutCreer, recharger, flash, onAtelierGS }: any) {
  const [q, setQ] = useState(""); const [fl, setFl] = useState<any>({ niveau: "", cycle: "", matiere: "", type_support: "", statut: "", collection: "", aConfirmer: false, originaux: false });
  const [ouverte, setOuverte] = useState<any>(null); const [limite, setLimite] = useState(36);
  const collections = useMemo(() => [...new Set(ressources.map((r: any) => r.collection))].sort() as string[], [ressources]);
  const sa = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const liste = useMemo(() => ressources.filter((r: any) => {
    if (!fl.originaux && (r.type === "archive" || r.type === "original")) return false;
    if (fl.niveau && r.niveau !== fl.niveau) return false; if (fl.cycle && (r.cycle || cycleDe(r.niveau)) !== fl.cycle) return false;
    if (fl.matiere && r.matiere !== fl.matiere) return false; if (fl.type_support && r.type_support !== fl.type_support) return false;
    if (fl.statut && r.statut_production !== fl.statut) return false; if (fl.collection && r.collection !== fl.collection) return false;
    if (fl.aConfirmer && !r.classement?.a_valider) return false;
    if (q.trim()) { const s = sa(`${r.titre} ${r.identifiant} ${r.competence || ""} ${r.thematique || ""} ${r.collection} ${libelleMatiere(r.matiere)} ${libelleNiveau(r.niveau)} ${r.nom_original || ""}`); if (!sa(q).split(/\s+/).every(m => s.includes(m))) return false; }
    return true;
  }), [ressources, fl, q]);
  const sel = (k: string, opts: [string, string][], tous: string) => <select style={{ ...champ, minHeight: 42, fontSize: 15 }} value={fl[k]} onChange={e => { setFl({ ...fl, [k]: e.target.value }); setLimite(36); }} data-testid={`filtre-${k}`}><option value="">{tous}</option>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;
  if (ouverte) return <Fiche r={ressources.find((x: any) => x.id === ouverte.id) || ouverte} tous={ressources} f={f} uid={uid} peutModifier={peutModifier} peutCreer={peutCreer} fermer={() => setOuverte(null)} recharger={recharger} flash={flash} onAtelierGS={onAtelierGS} ouvrir={setOuverte} />;
  return <>
    <input style={champ} value={q} onChange={e => setQ(e.target.value)} placeholder="Rechercher : titre, compétence, thème, code…" data-testid="recherche" />
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 6, margin: "8px 0" }}>
      {sel("niveau", NIVEAUX.map(n => [n.code, libelleNiveau(n.code)]), "Tous niveaux")}
      {sel("cycle", [["1", "Cycle 1"], ["2", "Cycle 2"], ["3", "Cycle 3"], ["4", "Cycle 4"], ["lycée", "Lycée"]], "Tous cycles")}
      {sel("matiere", MATIERES.map(x => [x[0], x[1]]), "Toutes matières")}
      {sel("type_support", SUPPORTS.map(x => [x[0], x[1]]), "Tous supports")}
      {sel("statut", CIRCUIT.map(x => [x[0], x[1]]), "Tous statuts")}
      {sel("collection", collections.map(c => [c, c]), "Toutes collections")}
    </div>
    <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 14.5, minHeight: 40 }}><input type="checkbox" checked={fl.aConfirmer} onChange={e => setFl({ ...fl, aConfirmer: e.target.checked })} data-testid="filtre-a-confirmer" style={{ width: 22, height: 22 }} /> Classement à confirmer seulement</label>
    <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 14.5, minHeight: 40 }}><input type="checkbox" checked={fl.originaux} onChange={e => setFl({ ...fl, originaux: e.target.checked })} style={{ width: 22, height: 22 }} /> Afficher aussi les originaux et archives conservés</label>
    <div style={{ fontSize: 13.5, color: T.doux, margin: "4px 0 8px" }} data-testid="nb-resultats">{liste.length} ressource(s)</div>
    {liste.length === 0 && <div style={{ ...carte, color: T.doux }}>Aucune ressource ne correspond. Importez des fichiers depuis l'onglet « Importer ».</div>}
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 10 }}>
      {liste.slice(0, limite).map((r: any) => <button key={r.id} onClick={() => setOuverte(r)} data-testid="carte-ressource" style={{ ...carte, marginBottom: 0, padding: 8, textAlign: "left", cursor: "pointer", fontFamily: SA, color: T.texte }}>
        <Miniature chemin={r.apercu_chemin} titre={r.titre || r.identifiant} />
        <div style={{ fontWeight: 700, fontSize: 13.5, marginTop: 6, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.titre || r.identifiant}</div>
        <div style={{ fontSize: 12, color: T.doux }}>{libelleNiveau(r.niveau)} · {libelleMatiere(r.matiere).split(" ")[0]} · {libelleSupport(r.type_support)}</div>
        <div style={{ marginTop: 4, display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center" }}><Puce s={r.statut_production} />{r.classement?.a_valider && <span style={{ fontSize: 11.5, color: T.bleu, fontWeight: 700 }}>à confirmer</span>}{r.page ? <span style={{ fontSize: 11.5, color: T.doux }}>p. {r.page}</span> : null}</div>
      </button>)}
    </div>
    {liste.length > limite && <button style={{ ...bouton(false), width: "100%", marginTop: 10 }} onClick={() => setLimite(limite + 36)}>Afficher plus ({liste.length - limite} restantes)</button>}
  </>;
}

function Fiche({ r, tous, f, uid, peutModifier, peutCreer, fermer, recharger, flash, onAtelierGS, ouvrir }: any) {
  const modifiable = f || (peutModifier && r.depose_par === uid);
  const [m, setM] = useState<any>({ titre: r.titre || "", niveau: r.niveau || "", matiere: r.matiere || "", competence: r.competence || "", thematique: r.thematique || "", type_support: r.type_support || "", source_url: r.source_url || "", provenance: r.provenance || "" });
  const [correction, setCorrection] = useState(""); const [envoi, setEnvoi] = useState(false);
  const [conf, setConf] = useState<Record<string, boolean>>(r.classement?.conformite || {});
  useEffect(() => { setConf(r.classement?.conformite || {}); }, [r.id]);
  const manquantes = conformiteManquante(r.matiere, conf);
  const enfants = tous.filter((x: any) => x.original_id === r.id).sort((a: any, b: any) => (a.page || 0) - (b.page || 0));
  const parent = r.original_id ? tous.find((x: any) => x.id === r.original_id) : null;
  const versions = tous.filter((x: any) => x.collection === r.collection && x.id !== r.id && String(x.identifiant).replace(/-v\d+$/, "") === String(r.identifiant).replace(/-v\d+$/, ""));
  const im = infosManquantes({ ...r, ...m }); const dr = droitsSource(m.source_url);
  const faire = async (patch: any, ok: string) => { setEnvoi(true); try { await majRessource(r.id, patch); flash(ok); await recharger(); } catch (e: any) { flash(`Refusé : ${String(e?.message || e).slice(0, 140)}`); } setEnvoi(false); };
  const enregistrer = () => faire({ ...Object.fromEntries(Object.entries(m).map(([k, v]) => [k, (v as string).trim() || null])), cycle: cycleDe(m.niveau) }, "Fiche enregistrée.");
  const confirmerClassement = () => faire({ classement: { ...(r.classement || {}), a_valider: false, confirme_le: new Date().toISOString() }, niveau: m.niveau || null, matiere: m.matiere || null, type_support: m.type_support || null, cycle: cycleDe(m.niveau) }, "Classement confirmé.");
  const cocher = async (k: string, v: boolean) => {
    const avant = conf; const apres = { ...conf, [k]: v }; setConf(apres);
    try { await majRessource(r.id, { classement: { ...(r.classement || {}), conformite: apres } }); await recharger(); } catch (e: any) { setConf(avant); flash(`Refusé : ${String(e?.message || e).slice(0, 140)}`); }
  };
  const changer = (v: Statut) => {
    if (v === "valide" && manquantes.length) { flash(`Validation impossible : ${manquantes.length} règle(s) Mo Ti-Péyi non vérifiée(s).`); return; }
    if (v === "a_corriger") { if (!correction.trim()) { flash("Écrivez la correction demandée avant de renvoyer la fiche."); return; } return faire({ statut_production: v, note: `Correction demandée le ${new Date().toLocaleDateString("fr-FR")} : ${correction.trim()}` }, "Correction transmise à l'assistante."); }
    const patch: any = { statut_production: v };
    if (v === "publie" && f) patch.publication = "publie";
    return faire(patch, `Statut : ${libelleStatut(v)}.`);
  };
  const dupliquer = async () => {
    setEnvoi(true);
    try {
      const ids = new Set(tous.filter((x: any) => x.collection === r.collection).map((x: any) => x.identifiant)); let n = 1; while (ids.has(`${r.identifiant}-copie-${n}`)) n++;
      const { id, created_at, updated_at, depose_par, publication, original_id, page, classement, ...reste } = r;
      const [c] = await sbInsert<any>("editions_ressources", { ...reste, identifiant: `${r.identifiant}-copie-${n}`, titre: `${r.titre || r.identifiant} (copie ${n})`, statut_production: "en_cours", original_id: r.id, classement: { ...(classement || {}), conformite: {}, duplique_de: r.id }, note: `Copie de ${r.identifiant} à personnaliser.` });
      flash("Copie créée : personnalisez-la."); await recharger(); if (c) ouvrir(c);
    } catch (e: any) { flash(`Copie refusée : ${String(e?.message || e).slice(0, 140)}`); }
    setEnvoi(false);
  };
  const apercu = () => ouvrirPrive(r.stockage_chemin, flash);
  const sel = (k: string, opts: [string, string][]) => <select disabled={!modifiable} style={champ} value={m[k]} onChange={e => setM({ ...m, [k]: e.target.value })} data-testid={`fiche-${k}`}><option value="">—</option>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;
  const suivants = suivantsPermis(r.statut_production, f);
  return <div data-testid="fiche-ressource">
    <button onClick={fermer} style={{ ...bouton(false), marginBottom: 10 }}>‹ Bibliothèque</button>
    <div style={{ ...carte, display: "grid", gridTemplateColumns: "120px 1fr", gap: 12 }}>
      <Miniature chemin={r.apercu_chemin} titre={r.titre || r.identifiant} />
      <div><div style={{ fontFamily: SERIF, fontSize: 19 }}>{r.titre || r.identifiant}</div>
        <div style={{ fontSize: 13, color: T.doux, marginTop: 4 }}>{r.collection} › {r.identifiant}{r.version ? ` · version ${r.version}` : ""}{r.page ? ` · page ${r.page}` : ""}</div>
        <div style={{ marginTop: 6 }}><Puce s={r.statut_production} /> <span style={{ fontSize: 12.5, color: T.doux }}>· {r.publication === "publie" ? "publiée" : "privée (non publiée)"}</span></div>
        {r.stockage_chemin && <button style={{ ...bouton(true, T.bleu), marginTop: 8 }} onClick={apercu} data-testid="apercu">Voir le fichier</button>}</div>
    </div>
    {r.note && <div style={{ ...carte, borderColor: r.statut_production === "a_corriger" ? T.rouge : T.ligne }} data-testid="note-fiche"><div style={{ fontWeight: 700, marginBottom: 4 }}>{r.statut_production === "a_corriger" ? "Correction de la fondatrice" : "Note"}</div><div style={{ fontSize: 14.5, whiteSpace: "pre-wrap" }}>{r.note}</div>
      {r.statut_production === "a_corriger" && <button style={{ ...bouton(false), marginTop: 8 }} onClick={() => lireAVoixHaute(r.note)}>🔊 Écouter</button>}</div>}
    {r.classement?.a_valider && <div style={{ ...carte, borderColor: T.bleu }} data-testid="classement-a-confirmer"><div style={{ fontWeight: 700, color: T.bleu }}>Classement automatique à confirmer</div>
      <ul style={{ margin: "6px 0", paddingLeft: 18, fontSize: 13.5 }}>{(r.classement.raisons || []).map((x: string, i: number) => <li key={i}>{x}</li>)}{!(r.classement.raisons || []).length && <li>Aucun indice vérifiable dans le nom du fichier : complétez le niveau, la matière et le support.</li>}</ul>
      {modifiable && <button disabled={envoi} style={bouton(true, T.bleu)} onClick={confirmerClassement} data-testid="confirmer-classement">Confirmer le classement ci-dessous</button>}</div>}
    <div style={carte}>
      <div style={{ fontWeight: 750 }}>Fiche</div>
      <div style={lib}>Titre</div><input disabled={!modifiable} style={champ} value={m.titre} onChange={e => setM({ ...m, titre: e.target.value })} data-testid="fiche-titre" />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <div><div style={lib}>Niveau {m.niveau ? `· cycle ${cycleDe(m.niveau)} · ${NIVEAUX.find(n => n.code === m.niveau)?.age}` : ""}</div>{sel("niveau", NIVEAUX.map(n => [n.code, libelleNiveau(n.code)]))}</div>
        <div><div style={lib}>Matière</div>{sel("matiere", MATIERES.map(x => [x[0], x[1]]))}</div>
        <div><div style={lib}>Support</div>{sel("type_support", SUPPORTS.map(x => [x[0], x[1]]))}</div>
        <div><div style={lib}>Thématique</div><input disabled={!modifiable} style={champ} value={m.thematique} onChange={e => setM({ ...m, thematique: e.target.value })} /></div>
      </div>
      <div style={lib}>Compétence travaillée</div><input disabled={!modifiable} style={champ} value={m.competence} onChange={e => setM({ ...m, competence: e.target.value })} placeholder="Ex. dénombrer une quantité jusqu'à 10" data-testid="fiche-competence" />
      <div style={lib}>Source externe (lien) et droits d'utilisation</div><input disabled={!modifiable} style={champ} value={m.source_url} onChange={e => setM({ ...m, source_url: e.target.value })} placeholder="https://… (laisser vide si création interne)" />
      <div style={{ fontSize: 13, color: dr.categorie === "inspiration" ? T.rouge : T.doux, marginTop: 4 }}>{dr.message}</div>
      {m.source_url && <input disabled={!modifiable} style={{ ...champ, marginTop: 6 }} value={m.provenance} onChange={e => setM({ ...m, provenance: e.target.value })} placeholder="Licence, autrice, autorisation obtenue…" />}
      {im.length > 0 && <div style={{ fontSize: 13.5, color: T.or, marginTop: 8 }} data-testid="infos-manquantes">À compléter : {im.join(", ")}.</div>}
      {modifiable ? <button disabled={envoi} style={{ ...bouton(), marginTop: 10 }} onClick={enregistrer} data-testid="enregistrer-fiche">Enregistrer la fiche</button>
        : <div style={{ fontSize: 13, color: T.doux, marginTop: 8 }}>Lecture seule : seule la personne qui a déposé cette ressource, ou la fondatrice, peut la modifier.</div>}
    </div>
    <div style={carte} data-testid="conformite">
      <div style={{ fontWeight: 750 }}>Règles Mo Ti-Péyi ({reglesApplicables(r.matiere).length - manquantes.length}/{reglesApplicables(r.matiere).length})</div>
      <div style={{ fontSize: 12.5, color: T.doux, marginBottom: 4 }}>La validation reste impossible tant qu'une règle applicable n'est pas vérifiée.</div>
      {REGLES_MTP.filter(([k]) => reglesApplicables(r.matiere).includes(k)).map(([k, l]) => <label key={k} style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: 14, padding: "6px 0", borderTop: `1px solid ${T.ligne}` }}>
        <input type="checkbox" disabled={!modifiable} checked={!!conf[k]} onChange={e => cocher(k, e.target.checked)} style={{ width: 22, height: 22, flexShrink: 0 }} data-testid={`regle-${k}`} />{l}</label>)}
    </div>
    <div style={carte} data-testid="circuit-fiche">
      <div style={{ fontWeight: 750, marginBottom: 6 }}>Circuit de production</div>
      {f && suivants.includes("a_corriger" as Statut) && <><div style={lib}>Correction à transmettre (pour « À corriger »)</div><textarea style={{ ...champ, minHeight: 60 }} value={correction} onChange={e => setCorrection(e.target.value)} data-testid="texte-correction" /></>}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
        {(modifiable || f) && suivants.map((v: Statut) => <button key={v} disabled={envoi} style={{ ...bouton(v === "valide" || v === "publie", v === "valide" ? T.vert : v === "publie" ? "#1f5f3f" : T.texte), ...(v === "valide" || v === "publie" ? {} : bouton(false)), minHeight: 42, fontSize: 14 }} onClick={() => changer(v)} data-testid={`vers-${v}`}>→ {libelleStatut(v)}</button>)}
        {suivants.length === 0 && <div style={{ fontSize: 13.5, color: T.doux }}>La suite est décidée par la fondatrice{r.statut_production === "a_valider" ? " (validation en attente)" : ""}.</div>}
      </div>
      {!f && <div style={{ fontSize: 12.5, color: T.doux, marginTop: 6 }}>Vous transmettez votre travail avec « À valider ». Validation, publication et archivage sont réservés à la fondatrice.</div>}
    </div>
    <div style={carte}>
      <div style={{ fontWeight: 750, marginBottom: 6 }}>Créer à partir de cette fiche</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {peutCreer && <button disabled={envoi} style={bouton(false)} onClick={dupliquer} data-testid="dupliquer">Dupliquer pour personnaliser</button>}
        {f && onAtelierGS && <button style={bouton(false)} onClick={onAtelierGS}>Générateurs Mo Ti-Péyi (graphisme, cursive, nombres)</button>}
      </div>
      <div style={{ fontSize: 12.5, color: T.doux, marginTop: 6 }}>La copie garde le lien vers le fichier d'origine ; la nouvelle version du fichier s'importe ensuite (elle reçoit automatiquement le numéro de version suivant).</div>
    </div>
    {(parent || enfants.length > 0 || versions.length > 0) && <div style={carte} data-testid="liens-fiche">
      {parent && <div style={{ fontSize: 14 }}>Issue de : <button style={{ ...bouton(false), minHeight: 36, fontSize: 13 }} onClick={() => ouvrir(parent)}>{parent.titre || parent.identifiant}</button></div>}
      {enfants.length > 0 && <><div style={{ fontWeight: 700, margin: "6px 0" }}>{r.type === "archive" ? "Fichiers extraits" : r.type === "original" ? "Pages découpées" : "Copies"} ({enfants.length})</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{enfants.map((x: any) => <button key={x.id} style={{ ...bouton(false), minHeight: 36, fontSize: 13 }} onClick={() => ouvrir(x)}>{x.page ? `p. ${x.page}` : x.titre || x.identifiant}</button>)}</div></>}
      {versions.length > 0 && <div style={{ fontSize: 14, marginTop: 6 }}>Autres versions : {versions.map((x: any) => <button key={x.id} style={{ ...bouton(false), minHeight: 36, fontSize: 13, marginLeft: 4 }} onClick={() => ouvrir(x)}>v{x.version || "1"}</button>)}</div>}
    </div>}
  </div>;
}

// ═══ Import ══════════════════════════════════════════════
function Importer({ ressources, f, uid, peutDeposer, recharger }: any) {
  const [collection, setCollection] = useState("atelier-pedagogique"); const [decouper, setDecouper] = useState(true);
  const [etape, setEtape] = useState(""); const [plan, setPlan] = useState<Plan | null>(null); const [prog, setProg] = useState<{ fait: number; total: number; nom: string } | null>(null);
  const [bilan, setBilan] = useState<any>(null); const [err, setErr] = useState(""); const [journal, setJournal] = useState(lireJournal());
  const reprise = resteAFaire(journal);
  if (!peutDeposer) return <div style={carte}>L'import est réservé aux personnes autorisées à créer des fiches (permission « editions.fiches.creer »).</div>;
  const choisir = async (liste: FileList | null) => {
    setErr(""); setPlan(null); setBilan(null); if (!liste?.length) return;
    if (collectionInterdite(collection)) { setErr("Cette collection appartient à BSH Edit ou aux contenus adultes : import impossible dans l'atelier jeunesse."); return; }
    try {
      setEtape("Lecture des fichiers…");
      const entrees = []; for (const fi of [...liste]) entrees.push({ nom: fi.name, octets: await lireFichier(fi) });
      const { elements, refuses } = await preparer(entrees, { decouper }, setEtape);
      setPlan(planPour(elements, refuses, ressources, collection.trim())); setEtape("");
    } catch (e: any) { setErr(`Préparation impossible : ${String(e?.message || e).slice(0, 140)}`); setEtape(""); }
  };
  const lancer = async () => {
    if (!plan || !plan.quota.ok) return;
    setBilan(null); setProg({ fait: 0, total: plan.aDeposer.length, nom: "" });
    const r = await executer(plan, uid, collection.trim(), f, (fait, total, nom) => setProg({ fait, total, nom }));
    setBilan(r); setProg(null); setPlan(null); setJournal(lireJournal()); await recharger();
  };
  return <>
    {reprise && <div style={{ ...carte, borderColor: "#c0703a" }} data-testid="reprise-import"><div style={{ fontWeight: 700, color: "#c0703a" }}>Import à reprendre</div><div style={{ fontSize: 14, marginTop: 4 }}>{reprise.message}</div></div>}
    <div style={carte}>
      <div style={{ fontWeight: 750, fontSize: 17 }}>Importer des fichiers</div>
      <div style={{ fontSize: 13.5, color: T.doux, marginTop: 4 }}>PDF (même de plusieurs pages), archives ZIP, Word, photos. Tout reste privé jusqu'à la validation par la fondatrice.</div>
      <div style={lib}>Collection</div><input style={champ} value={collection} onChange={e => setCollection(e.target.value)} data-testid="import-collection" />
      {collectionInterdite(collection) && <div style={{ fontSize: 13.5, color: T.rouge, marginTop: 4 }}>Collection réservée à BSH Edit ou aux contenus adultes : refusée ici.</div>}
      <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 14.5, minHeight: 44, marginTop: 6 }}><input type="checkbox" checked={decouper} onChange={e => setDecouper(e.target.checked)} style={{ width: 22, height: 22 }} data-testid="import-decouper" /> Découper chaque PDF en fiches d'une page (l'original est conservé)</label>
      <input type="file" multiple accept=".pdf,.zip,.doc,.docx,image/png,image/jpeg,image/webp" onChange={e => choisir(e.target.files)} style={{ fontSize: 15, marginTop: 6 }} data-testid="import-fichiers" />
      {etape && <div style={{ fontSize: 14, color: T.bleu, marginTop: 8 }} data-testid="import-etape">{etape}</div>}
      {err && <div style={{ color: T.rouge, fontSize: 14, marginTop: 8 }} role="alert">{err}</div>}
    </div>
    {plan && <div style={carte} data-testid="plan-import">
      <div style={{ fontWeight: 750, marginBottom: 6 }}>Avant l'import</div>
      <div style={{ fontSize: 14.5, lineHeight: 1.6 }}>
        <div data-testid="plan-a-deposer">• {plan.aDeposer.length} fichier(s) à déposer ({(plan.octets / 1024 ** 2).toFixed(1).replace(".", ",")} Mo), dont {plan.aDeposer.filter(e => e.role === "page").length} page(s) découpée(s)</div>
        <div data-testid="plan-deja">• {plan.dejaPresents.length} déjà présent(s) dans la bibliothèque (même empreinte) : ignoré(s)</div>
        <div data-testid="plan-doublons">• {plan.doublonsLot.length} doublon(s) dans ce lot : ignoré(s)</div>
        <div data-testid="plan-refuses">• {plan.refuses.length} refusé(s)</div>
        <div>• {plan.aDeposer.filter(e => e.classement?.aValider).length} classement(s) à confirmer après l'import</div>
      </div>
      {plan.refuses.length > 0 && <details style={{ marginTop: 6 }}><summary style={{ fontSize: 14, cursor: "pointer" }}>Voir les fichiers refusés</summary>{plan.refuses.map((x, i) => <div key={i} style={{ fontSize: 13, color: T.doux }}>{x.chemin} : {x.raison}</div>)}</details>}
      <div style={{ fontSize: 13.5, color: plan.quota.ok ? (plan.quota.alerte ? "#c0703a" : T.doux) : T.rouge, marginTop: 8 }} data-testid="plan-quota">{plan.quota.message}</div>
      <button disabled={!plan.quota.ok || plan.aDeposer.length === 0} style={{ ...bouton(true, T.vert), width: "100%", marginTop: 10 }} onClick={lancer} data-testid="lancer-import">Lancer l'import ({plan.aDeposer.length})</button>
    </div>}
    {prog && <div style={carte} data-testid="progression-import"><div style={{ fontSize: 14.5 }}>Dépôt {prog.fait}/{prog.total} {prog.nom ? `· ${prog.nom}` : ""}</div>
      <div style={{ height: 10, background: "#eee", borderRadius: 5, marginTop: 8 }}><div style={{ height: 10, borderRadius: 5, background: T.vert, width: `${prog.total ? Math.round(prog.fait / prog.total * 100) : 0}%` }} /></div>
      <div style={{ fontSize: 12.5, color: T.doux, marginTop: 6 }}>Chaque fichier déposé est enregistré : en cas de coupure, relancez avec les mêmes fichiers, rien ne sera déposé deux fois.</div></div>}
    {bilan && <div style={{ ...carte, borderColor: bilan.erreurs.length ? T.rouge : T.vert }} data-testid="bilan-import"><div style={{ fontWeight: 700 }}>{bilan.deposes} fichier(s) déposé(s){bilan.erreurs.length ? `, ${bilan.erreurs.length} en erreur` : ""}.</div>
      {bilan.erreurs.map((x: any, i: number) => <div key={i} style={{ fontSize: 13, color: T.rouge }}>{x.chemin} : {x.raison}</div>)}
      <div style={{ fontSize: 13, color: T.doux, marginTop: 4 }}>Les fichiers sont au statut « À étudier », privés, dans la bibliothèque.</div></div>}
  </>;
}

// ═══ Missions (consignes, écoute, corrections, Voice Studio) ═══
function Missions({ missions, ressources, idees, f, onVoiceStudio }: any) {
  const ed = missions.filter((m: any) => String(m.details || "").startsWith("[Atelier pédagogique]") || String(m.titre || "").startsWith("Éditions"));
  const liste = f ? ed : missions;
  const aCorriger = [...ressources.filter((r: any) => r.statut_production === "a_corriger"), ...idees.filter((x: any) => x.statut === "a_corriger")];
  const STATUT_M: Record<string, string> = { a_faire: "À faire", en_cours: "En cours", a_valider: "À valider", fait: "Terminée", annule: "Annulée" };
  return <>
    {onVoiceStudio && <div style={carte}><div style={{ fontWeight: 750 }}>Écrire à voix haute</div>
      <div style={{ fontSize: 13.5, color: T.doux, margin: "4px 0 8px" }}>Histoires, exercices, consignes : dictez dans le Voice Studio, puis transmettez pour validation.</div>
      <button style={{ ...bouton(true, T.violet), width: "100%", minHeight: 56, fontSize: 17 }} onClick={onVoiceStudio} data-testid="ouvrir-voice-studio">🎙 Ouvrir le Voice Studio</button></div>}
    {!f && aCorriger.length > 0 && <div style={{ ...carte, borderColor: T.rouge }} data-testid="corrections"><div style={{ fontWeight: 750, color: T.rouge, marginBottom: 6 }}>Corrections demandées ({aCorriger.length})</div>
      {aCorriger.map((x: any) => <div key={x.id} style={{ borderTop: `1px solid ${T.ligne}`, padding: "8px 0" }}><div style={{ fontWeight: 650 }}>{x.titre || x.identifiant}</div>{x.note && <div style={{ fontSize: 14, whiteSpace: "pre-wrap" }}>{x.note}</div>}
        {x.note && <button style={{ ...bouton(false), minHeight: 38, fontSize: 13.5, marginTop: 4 }} onClick={() => lireAVoixHaute(x.note)}>🔊 Écouter</button>}</div>)}</div>}
    <div style={carte} data-testid="liste-missions">
      <div style={{ fontWeight: 750, marginBottom: 6 }}>{f ? "Missions éditoriales de l'atelier" : "Mes missions"} ({liste.length})</div>
      {liste.length === 0 && <div style={{ fontSize: 14, color: T.doux }}>{f ? "Aucune mission créée depuis l'atelier. Transformez une idée en mission depuis l'onglet « Idées »." : "Aucune mission pour l'instant."}</div>}
      {liste.map((m: any) => <div key={m.id} style={{ borderTop: `1px solid ${T.ligne}`, padding: "10px 0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><div style={{ fontWeight: 650 }}>{m.titre}</div><span style={{ fontSize: 12.5, color: T.doux, whiteSpace: "nowrap" }}>{STATUT_M[m.statut] || m.statut}</span></div>
        <div style={{ fontSize: 13, color: T.doux }}>{m.echeance ? `Échéance ${dateFr(m.echeance)}` : "Sans échéance"}{m.priorite === 1 ? " · prioritaire" : ""}</div>
        {m.details && <details style={{ marginTop: 4 }}><summary style={{ fontSize: 14, cursor: "pointer" }}>Consignes</summary><div style={{ fontSize: 14, whiteSpace: "pre-wrap", marginTop: 4 }}>{m.details}</div></details>}
        {m.commentaire_fondatrice && <div style={{ fontSize: 14, marginTop: 4, color: T.rouge }}>Retour de la fondatrice : {m.commentaire_fondatrice}</div>}
        <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
          {m.details && <button style={{ ...bouton(false), minHeight: 40, fontSize: 14 }} onClick={() => { if (!lireAVoixHaute(`${m.titre}. ${m.details}${m.commentaire_fondatrice ? ". Retour de la fondatrice : " + m.commentaire_fondatrice : ""}`)) alert("La lecture à voix haute n'est pas disponible sur cet appareil."); }} data-testid="ecouter-consignes">🔊 Écouter les consignes</button>}
          {typeof window !== "undefined" && window.speechSynthesis && <button style={{ ...bouton(false), minHeight: 40, fontSize: 14 }} onClick={() => window.speechSynthesis.cancel()}>■ Arrêter</button>}
        </div>
      </div>)}
      {!f && <div style={{ fontSize: 12.5, color: T.doux, marginTop: 6 }}>Pour signaler l'avancement ou joindre un fichier à une mission, utilisez « Mes missions » de votre espace.</div>}
    </div>
  </>;
}
