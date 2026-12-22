"use client";
// Éditions › Pédagogie › Mon grand cahier GS-CP (14/12/2026).
// Trois vues : Atelier (fondatrice : statut, compétence, contrôle, publication manuelle), Famille/enseignant
// (recherche, filtres, favoris, PDF complet et fiche A4) et Enfant (une activité à la fois, grandes cibles tactiles,
// consigne lue à voix haute par la synthèse de l'appareil si elle existe, retour encourageant, jamais de corrigé).
// Les données viennent de /api/pedago/gscp (liste blanche) ; la vérification se fait sur le serveur.
import React, { useEffect, useMemo, useState } from "react";
import { direBellaia } from "@/lib/voix/syntheseVocale";
import { DOMAINES, LIBELLE_DOMAINE, PARCOURS, STATUTS_FICHE, transitionFiche, type StatutFiche } from "./regles";

type Exercice = { id: string; numero: number; type: string; consigne: string; mode: "interactif" | "adulte" | "observation" | "pdf"; donnees: any };
type Fiche = { id: string; niveau: string; titre: string; domaine_editorial: string; domaines: string[]; competence: string | null; ordre: number; statut: StatutFiche; exercices: Exercice[]; controle?: any[] };
type Vue = "atelier" | "famille" | "enfant";

const C = { fond: "#1a1118", carte: "rgba(255,255,255,0.05)", ligne: "rgba(255,255,255,0.14)", texte: "#f3ece6", doux: "rgba(243,236,230,0.7)", or: "#d6b46a", vert: "#8fd3a6", rouge: "#f0a08a" };
const jeton = () => { try { return localStorage.getItem("bellaia_token") || ""; } catch { return ""; } };
const LS_FAV = "bellaia_gscp_favoris";
const lireFav = (): string[] => { try { return JSON.parse(localStorage.getItem(LS_FAV) || "[]"); } catch { return []; } };
const LIB_STATUT: Record<StatutFiche, string> = { brouillon: "Brouillon", a_controler: "À contrôler", a_corriger: "À corriger", valide: "Validée", publie: "Publiée", archive: "Archivée" };
const LIB_MODE = { interactif: "Sur l'écran", adulte: "Avec l'adulte", observation: "Observée par l'adulte", pdf: "Sur la fiche imprimée" };

async function api(chemin: string, init?: RequestInit) {
  const r = await fetch(chemin, { ...init, headers: { Authorization: `Bearer ${jeton()}`, "Content-Type": "application/json" }, cache: "no-store" });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok, statut: r.status, j };
}

export default function CahierGSCP({ vueInitiale }: { vueInitiale?: Vue }) {
  const [fiches, setFiches] = useState<Fiche[] | null>(null);
  const [fondatrice, setFondatrice] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [vue, setVue] = useState<Vue>(vueInitiale || "famille");
  const [niveau, setNiveau] = useState(""); const [domaine, setDomaine] = useState(""); const [statut, setStatut] = useState(""); const [q, setQ] = useState("");
  const [favoris, setFavoris] = useState<string[]>([]); const [seulFav, setSeulFav] = useState(false);
  const [ouverte, setOuverte] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  // Vues Famille et Enfant : fiches PUBLIÉES seulement ; la fondatrice peut prévisualiser les brouillons, signalés comme tels (22/12).
  const [apercuBrouillons, setApercuBrouillons] = useState(false);

  const charger = async () => {
    const { ok, j } = await api("/api/pedago/gscp");
    if (!ok) { setErreur(j?.error || "Cahier indisponible pour le moment."); setFiches(null); return; }
    setErreur(null); setFiches(j.fiches || []); setFondatrice(!!j.fondatrice); if (j.fondatrice && !vueInitiale) setVue(v => v === "famille" ? "atelier" : v); // fondatrice : Atelier (statuts visibles) par défaut
    if (j.fondatrice && !vueInitiale) setVue("atelier");
  };
  useEffect(() => { setFavoris(lireFav()); charger(); }, []);

  const liste = useMemo(() => (fiches || []).filter(f =>
    (vue === "atelier" || f.statut === "publie" || apercuBrouillons) && (!niveau || f.niveau === niveau) && (!domaine || f.domaines.includes(domaine)) && (!statut || f.statut === statut) &&
    (!seulFav || favoris.includes(f.id)) &&
    (!q || (f.titre + " " + f.id + " " + f.domaine_editorial).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").includes(q.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")))), [fiches, niveau, domaine, statut, q, seulFav, favoris, vue, apercuBrouillons]);

  const basculerFav = (id: string) => { const n = favoris.includes(id) ? favoris.filter(x => x !== id) : [...favoris, id]; setFavoris(n); try { localStorage.setItem(LS_FAV, JSON.stringify(n)); } catch { /* favoris non mémorisés */ } };
  const ouvrirPdf = async (param: string) => {
    setMsg("Préparation du fichier…");
    const { ok, j } = await api(`/api/pedago/gscp/fichier?${param}`);
    if (!ok || !j?.url) { setMsg(j?.error || "Fichier indisponible."); return; }
    setMsg(null); window.open(j.url, "_blank", "noopener");
  };
  const changerFiche = async (id: string, maj: { statut?: string; competence?: string }) => {
    const { ok, j } = await api("/api/pedago/gscp", { method: "PATCH", body: JSON.stringify({ id, ...maj }) });
    setMsg(ok ? `Fiche ${id} : ${maj.statut ? LIB_STATUT[maj.statut as StatutFiche] : "compétence enregistrée"}.` : (j?.error || "Modification refusée."));
    if (ok) charger();
  };

  const sel: React.CSSProperties = { minHeight: 44, borderRadius: 12, background: C.fond, color: C.texte, border: `1px solid ${C.ligne}`, padding: "0 10px", fontSize: 15, flex: "1 1 140px", maxWidth: "100%" };
  const btn = (actif = false): React.CSSProperties => ({ minHeight: 44, padding: "0 14px", borderRadius: 999, border: actif ? "none" : `1px solid ${C.ligne}`, background: actif ? C.or : "transparent", color: actif ? "#1a1118" : C.texte, fontWeight: 600, fontSize: 14 });
  const carte: React.CSSProperties = { background: C.carte, border: `1px solid ${C.ligne}`, borderRadius: 16, padding: 14, marginTop: 10 };

  const fiche = ouverte ? (fiches || []).find(f => f.id === ouverte) || null : null;
  const nbPubliees = (fiches || []).filter(f => f.statut === "publie").length;

  return <div data-test="gscp" style={{ maxWidth: 760, margin: "0 auto", color: C.texte, fontFamily: "Montserrat, Inter, system-ui, sans-serif", padding: "4px 0 40px", overflowX: "hidden" }}>
    <div style={{ fontSize: 22, fontWeight: 700, color: C.or }}>Mon grand cahier GS-CP</div>
    <div style={{ fontSize: 13, color: C.doux, marginTop: 2 }}>Éditions › Pédagogie › GS-CP</div>
    <div role="tablist" aria-label="Vues du cahier" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
      {fondatrice && <button role="tab" aria-selected={vue === "atelier"} data-test="gscp-vue-atelier" style={btn(vue === "atelier")} onClick={() => { setVue("atelier"); setOuverte(null); }}>Atelier</button>}
      <button role="tab" aria-selected={vue === "famille"} data-test="gscp-vue-famille" style={btn(vue === "famille")} onClick={() => { setVue("famille"); setOuverte(null); }}>Famille et enseignant</button>
      <button role="tab" aria-selected={vue === "enfant"} data-test="gscp-vue-enfant" style={btn(vue === "enfant")} onClick={() => setVue("enfant")}>Enfant</button>
    </div>
    {fondatrice && <div data-test="gscp-apercu" style={{ ...carte, borderColor: C.or, fontSize: 13 }}>Aperçu fondatrice : {fiches?.length ?? 0} fiches importées, {nbPubliees} publiée(s). Rien n'est visible des autres comptes tant que vous ne publiez pas.</div>}
    {erreur && <div data-test="gscp-erreur" role="alert" style={{ ...carte, borderColor: C.rouge }}>{erreur}</div>}
    {msg && <div data-test="gscp-message" role="status" style={{ ...carte, borderColor: C.or }}>{msg}</div>}
    {fondatrice && vue !== "atelier" && <label data-test="gscp-apercu-brouillons" style={{ ...carte, display: "flex", gap: 10, alignItems: "center", fontSize: 13.5 }}><input type="checkbox" checked={apercuBrouillons} onChange={e => setApercuBrouillons(e.target.checked)} style={{ width: 22, height: 22 }} />Prévisualiser les brouillons (invisibles des familles et des enfants)</label>}
    {fiches && !erreur && (fiches.length === 0 || (vue !== "atelier" && !liste.length && !q && !niveau && !domaine && !seulFav)) && <div data-test="gscp-vide" style={carte}>Aucune fiche publiée pour le moment.</div>}

    {fiches && fiches.length > 0 && vue !== "enfant" && !fiche && <>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
        <input data-test="gscp-recherche" aria-label="Rechercher une fiche" placeholder="Rechercher (titre, numéro)" value={q} onChange={e => setQ(e.target.value)} style={{ ...sel, flex: "2 1 200px" }} />
        <select data-test="gscp-filtre-niveau" aria-label="Niveau" value={niveau} onChange={e => setNiveau(e.target.value)} style={sel}><option value="">Tous les niveaux</option>{PARCOURS.map(p => <option key={p.code} value={p.code}>{p.libelle}</option>)}</select>
        <select data-test="gscp-filtre-domaine" aria-label="Domaine" value={domaine} onChange={e => setDomaine(e.target.value)} style={sel}><option value="">Tous les domaines</option>{DOMAINES.map(d => <option key={d} value={d}>{LIBELLE_DOMAINE[d]}</option>)}</select>
        {vue === "atelier" && <select data-test="gscp-filtre-statut" aria-label="Statut" value={statut} onChange={e => setStatut(e.target.value)} style={sel}><option value="">Tous les statuts</option>{STATUTS_FICHE.map(s => <option key={s} value={s}>{LIB_STATUT[s]}</option>)}</select>}
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
        <button data-test="gscp-favoris" style={btn(seulFav)} onClick={() => setSeulFav(!seulFav)}>★ Favoris ({favoris.length})</button>
        <button data-test="gscp-pdf-complet" style={btn()} onClick={() => ouvrirPdf("cahier=complet")}>Cahier complet (PDF)</button>
        {vue === "atelier" && <button data-test="gscp-pdf-corriges" style={btn()} onClick={() => ouvrirPdf("cahier=corriges")}>Guide adulte et corrigés</button>}
      </div>
      <div data-test="gscp-compte" style={{ fontSize: 13, color: C.doux, marginTop: 10 }}>{liste.length} fiche(s)</div>
      <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
        {liste.map(f => <li key={f.id} data-test={`gscp-fiche-${f.id}`} style={{ ...carte, display: "flex", alignItems: "center", gap: 10 }}>
          <button aria-label={`Ouvrir la fiche ${f.id}`} onClick={() => setOuverte(f.id)} style={{ flex: 1, minWidth: 0, textAlign: "left", background: "none", border: "none", color: C.texte, padding: 0, minHeight: 44 }}>
            <div style={{ fontSize: 12, color: C.or }}>{f.id} · {f.niveau}{vue === "atelier" || f.statut !== "publie" ? ` · ${LIB_STATUT[f.statut]}${vue !== "atelier" ? " (aperçu, non visible des familles)" : ""}` : ""}</div>
            <div style={{ fontWeight: 600, overflowWrap: "anywhere" }}>{f.titre}</div>
            <div style={{ fontSize: 12, color: C.doux }}>{f.domaines.map(d => LIBELLE_DOMAINE[d as keyof typeof LIBELLE_DOMAINE] || d).join(" · ")}</div>
          </button>
          <button aria-label={favoris.includes(f.id) ? "Retirer des favoris" : "Ajouter aux favoris"} aria-pressed={favoris.includes(f.id)} onClick={() => basculerFav(f.id)} style={{ ...btn(favoris.includes(f.id)), padding: "0 12px" }}>★</button>
        </li>)}
      </ul>
    </>}

    {fiche && vue !== "enfant" && <div data-test="gscp-detail" style={carte}>
      <button style={btn()} onClick={() => setOuverte(null)}>← Retour à la liste</button>
      <div style={{ fontSize: 12, color: C.or, marginTop: 12 }}>Fiche {fiche.id} · {fiche.niveau} · {LIB_STATUT[fiche.statut]}</div>
      <div style={{ fontSize: 19, fontWeight: 700 }}>{fiche.titre}</div>
      <div style={{ fontSize: 13, color: C.doux }}>{fiche.domaine_editorial}</div>
      <div data-test="gscp-competence" style={{ fontSize: 13, marginTop: 8 }}>Compétence : {fiche.competence || <i style={{ color: C.rouge }}>à renseigner (programmes en vigueur) avant publication</i>}</div>
      <ol style={{ paddingLeft: 20 }}>{fiche.exercices.map(e => <li key={e.id} style={{ marginTop: 6 }}><span>{e.consigne}</span> <span style={{ fontSize: 12, color: C.doux }}>({LIB_MODE[e.mode]})</span></li>)}</ol>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button data-test="gscp-pdf-fiche" style={btn(true)} onClick={() => ouvrirPdf(`fiche=${fiche.id}`)}>Fiche A4 (PDF)</button>
        <button style={btn()} onClick={() => { setVue("enfant"); }}>Faire l'activité</button>
      </div>
      {vue === "atelier" && <div data-test="gscp-circuit" style={{ marginTop: 14, borderTop: `1px solid ${C.ligne}`, paddingTop: 10 }}>
        <label style={{ fontSize: 13, color: C.doux }} htmlFor="gscp-comp">Compétence visée (vérifiée sur Éduscol ou le BO)</label>
        <CompetenceEditable valeur={fiche.competence || ""} onEnregistrer={v => changerFiche(fiche.id, { competence: v })} sel={sel} btn={btn} />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
          {STATUTS_FICHE.filter(s => s !== fiche.statut && transitionFiche(fiche.statut, s, true)).map(s =>
            <button key={s} data-test={`gscp-statut-${s}`} style={btn(s === "publie")} onClick={() => changerFiche(fiche.id, { statut: s })}>{s === "publie" ? "Publier (manuel)" : `Passer à « ${LIB_STATUT[s]} »`}</button>)}
        </div>
      </div>}
    </div>}

    {vue === "enfant" && liste.length > 0 && <VueEnfant fiches={fiche ? [fiche] : liste} carte={carte} btn={btn} />}
  </div>;
}

function CompetenceEditable({ valeur, onEnregistrer, sel, btn }: { valeur: string; onEnregistrer: (v: string) => void; sel: React.CSSProperties; btn: (a?: boolean) => React.CSSProperties }) {
  const [v, setV] = useState(valeur); useEffect(() => setV(valeur), [valeur]);
  return <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
    <input id="gscp-comp" data-test="gscp-competence-saisie" value={v} onChange={e => setV(e.target.value)} style={{ ...sel, flex: "3 1 220px" }} />
    <button data-test="gscp-competence-enregistrer" style={btn()} onClick={() => onEnregistrer(v)}>Enregistrer</button>
  </div>;
}

/** Vue enfant : une activité à la fois. Vérification par le serveur ; retour encourageant ; jamais la bonne réponse affichée. */
function VueEnfant({ fiches, carte, btn }: { fiches: Fiche[]; carte: React.CSSProperties; btn: (a?: boolean) => React.CSSProperties }) {
  const activites = useMemo(() => fiches.flatMap(f => f.exercices.map(e => ({ f, e }))), [fiches]);
  const [i, setI] = useState(0);
  const [retour, setRetour] = useState<{ ok: boolean | null; texte: string } | null>(null);
  const a = activites[Math.min(i, activites.length - 1)];
  useEffect(() => { setRetour(null); }, [i]);
  if (!a) return null;
  const lire = () => { void direBellaia(a.e.consigne, { ton: "explication" }); };
  const verifier = async (reponse: unknown) => {
    const { ok, j } = await api("/api/pedago/gscp/verifier", { method: "POST", body: JSON.stringify({ exercice: a.e.id, reponse }) });
    if (!ok) { setRetour({ ok: null, texte: j?.error || "Vérification indisponible : demande à l'adulte." }); return; }
    if (!j.resultat) { setRetour({ ok: null, texte: "Montre ton travail à l'adulte." }); return; }
    const bons = j.resultat.filter(Boolean).length, total = j.resultat.length;
    setRetour(j.etat === "reussi" ? { ok: true, texte: "Bravo, c'est réussi !" } : { ok: false, texte: total > 1 ? `${bons} sur ${total} : regarde encore les autres, tu peux réessayer.` : "Presque ! Regarde encore et réessaie." });
  };
  return <div data-test="gscp-enfant" style={{ ...carte, padding: 18 }}>
    <div style={{ fontSize: 12, color: C.doux }}>Fiche {a.f.id} · activité {i + 1} sur {activites.length}</div>
    <div style={{ display: "flex", gap: 10, alignItems: "flex-start", marginTop: 8 }}>
      <div data-test="gscp-consigne" style={{ flex: 1, fontSize: 22, fontWeight: 700, lineHeight: 1.3 }}>{a.e.consigne}</div>
      <button aria-label="Écouter la consigne" data-test="gscp-ecouter" style={{ ...btn(), padding: "0 14px", fontSize: 20 }} onClick={lire}>🔊</button>
    </div>
    <div style={{ marginTop: 14 }}><Activite key={a.e.id} e={a.e} onValider={verifier} btn={btn} /></div>
    {retour && <div data-test="gscp-retour" role="status" aria-live="polite" style={{ marginTop: 14, fontSize: 20, fontWeight: 700, color: retour.ok ? C.vert : retour.ok === false ? C.or : C.texte }}>{retour.texte}</div>}
    <div style={{ display: "flex", justifyContent: "space-between", marginTop: 16, gap: 8 }}>
      <button style={btn()} disabled={i === 0} onClick={() => setI(i - 1)}>← Avant</button>
      <button data-test="gscp-suivant" style={btn(true)} disabled={i >= activites.length - 1} onClick={() => setI(i + 1)}>Suivant →</button>
    </div>
  </div>;
}

const grosBouton = (actif: boolean): React.CSSProperties => ({ minWidth: 56, minHeight: 56, borderRadius: 14, fontSize: 24, fontWeight: 700, border: `2px solid ${actif ? C.or : C.ligne}`, background: actif ? "rgba(214,180,106,0.25)" : "transparent", color: C.texte });
const champ: React.CSSProperties = { width: 72, minHeight: 52, fontSize: 22, textAlign: "center", borderRadius: 12, border: `1px solid ${C.ligne}`, background: C.fond, color: C.texte };

/** Rendu d'une activité. Toute interaction se fait par toucher ou clavier (alternative au glisser-déposer). */
function Activite({ e, onValider, btn }: { e: Exercice; onValider: (r: unknown) => void; btn: (a?: boolean) => React.CSSProperties }) {
  const [rep, setRep] = useState<any>(null);
  const d = e.donnees;
  const valider = <button data-test="gscp-valider" style={{ ...btn(true), marginTop: 14 }} onClick={() => onValider(rep)}>J'ai fini</button>;
  if (e.mode !== "interactif") return <div data-test="gscp-hors-ecran" style={{ fontSize: 16, lineHeight: 1.5 }}>{e.mode === "pdf" ? "Cette activité se fait sur la fiche imprimée." : e.mode === "adulte" ? "Fais cette activité avec l'adulte : il lit ou dicte, tu réponds." : "Fais cette activité sur papier ; l'adulte regarde ton travail."}</div>;
  switch (e.type) {
    case "selection": { const s: number[] = rep || []; let k = 0;
      return <div role="group" aria-label="Grille">{(d as string[][]).map((l, li) => <div key={li} style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>{l.map(x => { const n = ++k; return <button key={n} aria-pressed={s.includes(n)} data-test={`gscp-case-${n}`} style={grosBouton(s.includes(n))} onClick={() => setRep(s.includes(n) ? s.filter(y => y !== n) : [...s, n])}>{x}</button>; })}</div>)}{valider}</div>; }
    case "association": { const r: Record<string, string> = rep || {}; const [g, setG] = [rep?.__g, (v: string | undefined) => setRep({ ...r, __g: v })];
      return <div><div style={{ fontSize: 14, color: C.doux }}>Touche un élément à gauche, puis celui qui va avec à droite.</div>
        <div style={{ display: "flex", gap: 16, marginTop: 8 }}>
          <div style={{ display: "grid", gap: 8 }}>{d.gauche.map((x: string) => <button key={x} aria-pressed={g === x} style={grosBouton(g === x)} onClick={() => setG(x)}>{x}{r[x] ? ` → ${r[x]}` : ""}</button>)}</div>
          <div style={{ display: "grid", gap: 8 }}>{d.droite.map((x: string) => <button key={x} style={grosBouton(false)} onClick={() => g && setRep({ ...r, [g]: x, __g: undefined })}>{x}</button>)}</div>
        </div><button data-test="gscp-valider" style={{ ...btn(true), marginTop: 14 }} onClick={() => { const { __g, ...pur } = r; onValider(pur); }}>J'ai fini</button></div>; }
    case "comparaison": { const r: string[] = rep || [];
      return <div>{(d as number[][]).map((x, k) => <div key={k} style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8, fontSize: 22 }}><span>{x[0]}</span>{["<", "=", ">"].map(sg => <button key={sg} aria-pressed={r[k] === sg} style={grosBouton(r[k] === sg)} onClick={() => { const n = r.slice(); n[k] = sg; setRep(n); }}>{sg}</button>)}<span>{x[1]}</span></div>)}{valider}</div>; }
    case "determinant": { const r: string[] = rep || [];
      return <div>{(d as string[]).map((m, k) => <div key={k} style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8, fontSize: 20 }}>{["un", "une"].map(x => <button key={x} aria-pressed={r[k] === x} style={{ ...grosBouton(r[k] === x), fontSize: 18 }} onClick={() => { const n = r.slice(); n[k] = x; setRep(n); }}>{x}</button>)}<span>{m}</span></div>)}{valider}</div>; }
    case "ordre_syllabes": case "ordre_phrase": case "ordre_nombres": { const r: any[][] = rep || (d as any[][]).map(() => []);
      return <div><div style={{ fontSize: 14, color: C.doux }}>Touche les morceaux dans le bon ordre.</div>{(d as any[][]).map((morceaux, k) => <div key={k} style={{ marginTop: 10 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{morceaux.map((m, j) => <button key={j} disabled={r[k].length >= morceaux.length || r[k].filter(x => x === m).length >= morceaux.filter(x => x === m).length} style={{ ...grosBouton(false), fontSize: 18 }} onClick={() => { const n = r.map(x => x.slice()); n[k].push(m); setRep(n); }}>{m}</button>)}</div>
        <div style={{ marginTop: 6, minHeight: 28, fontSize: 20 }}>{r[k].join(e.type === "ordre_syllabes" ? "" : " ")} {r[k].length > 0 && <button style={{ ...btn(), minHeight: 32 }} onClick={() => { const n = r.map(x => x.slice()); n[k] = []; setRep(n); }}>Effacer</button>}</div></div>)}
        <button data-test="gscp-valider" style={{ ...btn(true), marginTop: 14 }} onClick={() => onValider(e.type === "ordre_nombres" ? r : r.map(x => x.join(e.type === "ordre_syllabes" ? "" : " ")))}>J'ai fini</button></div>; }
    case "dizaines_unites": { const r: string[][] = rep || (d as number[]).map(() => ["", ""]);
      return <div>{(d as number[]).map((n, k) => <div key={k} style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8, fontSize: 18, flexWrap: "wrap" }}><b style={{ width: 40 }}>{n}</b>
        <input aria-label={`Dizaines de ${n}`} inputMode="numeric" style={champ} value={r[k][0]} onChange={ev => { const x = r.map(y => y.slice()); x[k][0] = ev.target.value; setRep(x); }} /> dizaines
        <input aria-label={`Unités de ${n}`} inputMode="numeric" style={champ} value={r[k][1]} onChange={ev => { const x = r.map(y => y.slice()); x[k][1] = ev.target.value; setRep(x); }} /> unités</div>)}{valider}</div>; }
    case "suite_numerique": { const r: string[][] = rep || (d as string[][]).map(l => l.slice());
      return <div>{r.map((l, k) => <div key={k} style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>{l.map((v, j) => (d as string[][])[k][j] !== "" ? <b key={j} style={{ ...champ, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{v}</b> :
        <input key={j} aria-label={`Nombre manquant ${j + 1}`} inputMode="numeric" style={champ} value={v} onChange={ev => { const x = r.map(y => y.slice()); x[k][j] = ev.target.value; setRep(x); }} />)}</div>)}{valider}</div>; }
    default: {
      // Une réponse par élément (calcul, dés, doubles, compléments, compter, lettre manquante, monnaie…).
      const elements: any[] = Array.isArray(d) ? d : [];
      const r: string[] = rep || elements.map(() => "");
      const libelle = (x: any) => e.type === "calcul" ? `${x[0]} ${x[2]} ${x[1]} =` : e.type === "des" ? `⚀ ${x[0]} + ${x[1]} =` : e.type === "double" ? `${x[0]} + ${x[1]} =` : e.type === "complement" ? `${x[0]} + ? = ${x[1]}` : e.type === "monnaie_jeu" ? `${x.join(" € + ")} € =` : String(x);
      const numerique = !["lettre_manquante", "lettres_manquantes"].includes(e.type);
      return <div>{elements.map((x, k) => <div key={k} style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8, fontSize: 20, flexWrap: "wrap" }}><span style={{ overflowWrap: "anywhere" }}>{libelle(x)}</span>
        <input aria-label={`Réponse ${k + 1}`} data-test={`gscp-saisie-${k}`} inputMode={numerique ? "numeric" : "text"} autoCapitalize="none" style={champ} value={r[k]} onChange={ev => { const n = r.slice(); n[k] = ev.target.value; setRep(n); }} /></div>)}{valider}</div>;
    }
  }
}
