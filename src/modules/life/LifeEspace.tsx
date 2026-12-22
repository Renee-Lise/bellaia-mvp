"use client";
// Bellaïa Life — espace personnel et familial de la fondatrice (22/12/2026) : ma journée, famille, budget personnel,
// courses, routines, démarches ; l'agenda reste celui de Bellaïa (lien). Données privées : compte (0182) ou appareil.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { direBellaia, interrompreBellaia, deverrouillerBellaia } from "@/lib/voix/syntheseVocale";
import { sbSelect, sbInsert, sbUpdate, sbDelete } from "../events/eventsAtelierLib";
import {
  ESPACES_LIFE, JOURS_COURTS, MOMENTS, RAYONS, SABBAT, bilanBudget, demarchesTriees, doublonCourse, euros, groupesCourses,
  jourGuyane, joursRoutine, phraseJour, prochainsRendezVous, routinesDuJour, syntheseJour, valider,
  type ElementLife, type EspaceLife,
} from "./regles";
import { ajouter, charger, modifier, supprimer, transfererVersCompte, type ApiLife, type ModeLife } from "./stockage";

const API: ApiLife = { select: sbSelect, insert: (t, r) => sbInsert(t, r), update: sbUpdate, remove: sbDelete };
const stock = () => { try { return typeof window !== "undefined" ? window.localStorage : null; } catch { return null; } };
type Onglet = "jour" | EspaceLife;

export default function LifeEspace({ onPage }: { onPage?: (p: string) => void }) {
  const [onglet, setOnglet] = useState<Onglet>("jour");
  const [mode, setMode] = useState<ModeLife | "chargement">("chargement");
  const [depuis, setDepuis] = useState<string | null>(null);
  const [aTransferer, setATransferer] = useState(0);
  const [els, setEls] = useState<ElementLife[]>([]);
  const [msg, setMsg] = useState("");
  const [lecture, setLecture] = useState(false);
  const jeton = useRef(0);
  const jour = jourGuyane();

  const recharger = async () => {
    const r = await charger(API, stock());
    setMode(r.mode); setEls(r.elements); setDepuis(r.depuis); setATransferer(r.locauxATransferer);
  };
  useEffect(() => { recharger(); return () => { interrompreBellaia(); }; }, []);

  const synthese = useMemo(() => syntheseJour(els, jour), [els, jour]);
  const ecrit = mode === "compte" || mode === "appareil";

  const creer = async (e: Omit<ElementLife, "id">) => {
    const err = valider(e); if (err.length) { setMsg(err.join(" ")); return false; }
    try { const n = await ajouter(API, stock(), mode as ModeLife, e); setEls(l => [...l, n]); setMsg("Enregistré."); return true; }
    catch (x: any) { setMsg(String(x?.message || "Enregistrement impossible (droits ou réseau). Rien n'a été modifié.")); return false; }
  };
  const changer = async (id: string, patch: Partial<ElementLife>) => {
    try { await modifier(API, stock(), mode as ModeLife, id, patch); setEls(l => l.map(x => (x.id === id ? { ...x, ...patch } : x))); }
    catch (x: any) { setMsg(String(x?.message || "Modification impossible (droits ou réseau).")); }
  };
  const retirer = async (id: string) => {
    try { await supprimer(API, stock(), mode as ModeLife, id); setEls(l => l.filter(x => x.id !== id)); }
    catch (x: any) { setMsg(String(x?.message || "Suppression impossible (droits ou réseau).")); }
  };
  const transferer = async () => {
    try { const n = await transfererVersCompte(API, stock(), els); setMsg(`${n} élément(s) transféré(s) sur votre compte.`); await recharger(); }
    catch { setMsg("Transfert impossible pour le moment : vos saisies restent sur cet appareil."); }
  };
  const ecouter = () => {
    if (lecture) { jeton.current++; interrompreBellaia(); setLecture(false); return; }
    deverrouillerBellaia(); const j = ++jeton.current; setLecture(true);
    direBellaia(phraseJour(synthese), { ton: "explication", surFin: () => { if (jeton.current === j) setLecture(false); } })
      .then(r => { if (r.statut === "indisponible" || r.statut === "synthese_absente") { setLecture(false); setMsg(r.motif + " Le résumé reste affiché."); } });
  };

  const carte: React.CSSProperties = { border: "1px solid rgba(201,162,39,.35)", borderRadius: 16, padding: 14, marginTop: 10 };
  const champ: React.CSSProperties = { minHeight: 44, borderRadius: 10, padding: "0 10px", fontSize: 16, maxWidth: "100%" };
  const bouton: React.CSSProperties = { minHeight: 44, borderRadius: 999, padding: "0 14px" };

  return <div data-test="life" style={{ maxWidth: 760, margin: "0 auto", padding: "4px 0 40px", overflowX: "hidden" }}>
    <div style={{ fontSize: 22, fontWeight: 700, color: "#c9a227" }}>Bellaïa Life</div>
    <div style={{ fontSize: 13, opacity: .75 }}>Ma vie personnelle et familiale : journée, famille, budget du foyer, courses, routines, démarches</div>
    {mode === "chargement" && <div role="status" style={carte}>Chargement…</div>}
    {mode === "appareil" && <div data-test="life-appareil" role="status" style={carte}>Enregistré <b>sur cet appareil seulement</b> : la synchronisation avec votre compte attend l'application de la migration 0182 (votre autorisation). Rien n'est envoyé ailleurs.</div>}
    {mode === "hors_ligne" && <div data-test="life-hors-ligne" role="status" style={carte}>Hors ligne : dernières données connues{depuis ? ` du ${new Date(depuis).toLocaleString("fr-FR")}` : " (aucune sur cet appareil)"}. Les modifications reprendront une fois connectée.</div>}
    {mode === "compte" && aTransferer > 0 && <div data-test="life-transfert" style={carte}>{aTransferer} saisie(s) faite(s) sur cet appareil avant la synchronisation. <button data-test="life-transferer" style={bouton} onClick={transferer}>Les transférer sur mon compte</button></div>}

    <nav role="tablist" aria-label="Rubriques Life" style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 12 }}>
      {([["jour", "Ma journée"], ...ESPACES_LIFE.map(e => [e.id, e.libelle])] as [Onglet, string][]).map(([id, lib]) =>
        <button key={id} role="tab" aria-selected={onglet === id} data-test={`life-onglet-${id}`} onClick={() => { setOnglet(id); setMsg(""); }}
          style={{ ...bouton, fontWeight: onglet === id ? 700 : 400, border: onglet === id ? "2px solid #c9a227" : "1px solid rgba(201,162,39,.35)" }}>{lib}</button>)}
      <button data-test="life-agenda" style={bouton} onClick={() => onPage?.("calendrier")}>Agenda</button>
    </nav>
    {msg && <div data-test="life-msg" role="status" style={{ marginTop: 8, fontSize: 14 }}>{msg}</div>}

    {onglet === "jour" && <div data-test="life-jour" style={carte}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <b>Ma journée · {new Date(jour + "T12:00:00Z").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}</b>
        <button data-test="life-ecouter" aria-pressed={lecture} style={bouton} onClick={ecouter}>{lecture ? "Arrêter" : "Écouter Bellaïa"}</button>
      </div>
      <p data-test="life-phrase" style={{ marginBottom: 0 }}>{phraseJour(synthese)}</p>
      {synthese.routines.length > 0 && <ul style={{ paddingLeft: 18 }}>{synthese.routines.map(r => <li key={r.id}><label><input type="checkbox" data-test={`life-jour-routine-${r.id}`} disabled={!ecrit} checked={r.faite} onChange={() => changer(r.id, { donnees: { ...r.donnees, faitLe: r.faite ? null : jour } })}/> {r.donnees?.moment ? r.donnees.moment + " · " : ""}{r.titre}</label></li>)}</ul>}
    </div>}

    {onglet === "famille" && <Famille els={els} jour={jour} ecrit={ecrit} creer={creer} changer={changer} retirer={retirer} s={{ carte, champ, bouton }}/>}
    {onglet === "budget" && <Budget els={els} jour={jour} ecrit={ecrit} creer={creer} retirer={retirer} s={{ carte, champ, bouton }}/>}
    {onglet === "courses" && <Courses els={els} ecrit={ecrit} creer={creer} changer={changer} retirer={retirer} setMsg={setMsg} s={{ carte, champ, bouton }}/>}
    {onglet === "routines" && <Routines els={els} jour={jour} ecrit={ecrit} creer={creer} retirer={retirer} s={{ carte, champ, bouton }}/>}
    {onglet === "demarches" && <Demarches els={els} jour={jour} ecrit={ecrit} creer={creer} changer={changer} retirer={retirer} s={{ carte, champ, bouton }}/>}
  </div>;
}

type S = { carte: React.CSSProperties; champ: React.CSSProperties; bouton: React.CSSProperties };
type Creer = (e: Omit<ElementLife, "id">) => Promise<boolean>;
const nouv = (espace: EspaceLife, titre: string, donnees: Record<string, any>, echeance: string | null = null): Omit<ElementLife, "id"> => ({ espace, titre: titre.trim(), donnees, echeance, statut: "actif" });
const Retirer = ({ id, retirer, ecrit, s }: { id: string; retirer: (id: string) => void; ecrit: boolean; s: S }) =>
  <button data-test={`life-retirer-${id}`} disabled={!ecrit} aria-label="Retirer" style={{ ...s.bouton, padding: "0 10px" }} onClick={() => retirer(id)}>✕</button>;

function Famille({ els, jour, ecrit, creer, changer, retirer, s }: { els: ElementLife[]; jour: string; ecrit: boolean; creer: Creer; changer: (id: string, p: Partial<ElementLife>) => void; retirer: (id: string) => void; s: S }) {
  const [nom, setNom] = useState(""); const [role, setRole] = useState("enfant"); const [classe, setClasse] = useState("");
  const [rdv, setRdv] = useState<Record<string, { date: string; libelle: string }>>({});
  const membres = els.filter(e => e.espace === "famille");
  const prochains = prochainsRendezVous(els, jour, 30);
  return <div data-test="life-famille" style={s.carte}>
    <b>Famille</b><div style={{ fontSize: 13, opacity: .75 }}>Données privées, visibles par vous seule. Saisissez le strict nécessaire.</div>
    {prochains.length > 0 && <div data-test="life-rdv-prochains" style={{ marginTop: 8 }}>{prochains.map((r, i) => <div key={i}>📅 {r.date.split("-").reverse().join("/")} · {r.libelle} ({r.membre})</div>)}</div>}
    {membres.map(m => <div key={m.id} data-test={`life-membre-${m.id}`} style={{ borderTop: "1px solid rgba(201,162,39,.2)", marginTop: 8, paddingTop: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><span><b>{m.titre}</b> · {m.donnees?.role || "—"}{m.donnees?.classe ? " · " + m.donnees.classe : ""}</span><Retirer id={m.id} retirer={retirer} ecrit={ecrit} s={s}/></div>
      {(m.donnees?.rdv || []).map((r: any, i: number) => <div key={i} style={{ fontSize: 14 }}>{r.date.split("-").reverse().join("/")} · {r.libelle}</div>)}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
        <input type="date" aria-label="Date du rendez-vous" data-test={`life-rdv-date-${m.id}`} style={s.champ} value={rdv[m.id]?.date || ""} onChange={e => setRdv(x => ({ ...x, [m.id]: { ...(x[m.id] || { libelle: "" }), date: e.target.value } }))}/>
        <input placeholder="Rendez-vous (école, santé…)" data-test={`life-rdv-libelle-${m.id}`} style={s.champ} value={rdv[m.id]?.libelle || ""} onChange={e => setRdv(x => ({ ...x, [m.id]: { ...(x[m.id] || { date: "" }), libelle: e.target.value } }))}/>
        <button data-test={`life-rdv-ajouter-${m.id}`} disabled={!ecrit || !rdv[m.id]?.date || !rdv[m.id]?.libelle?.trim()} style={s.bouton} onClick={() => { const r = rdv[m.id]; changer(m.id, { donnees: { ...m.donnees, rdv: [...(m.donnees?.rdv || []), { date: r.date, libelle: r.libelle.trim() }].sort((a: any, b: any) => a.date.localeCompare(b.date)) } }); setRdv(x => ({ ...x, [m.id]: { date: "", libelle: "" } })); }}>Ajouter</button>
      </div>
    </div>)}
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
      <input placeholder="Prénom" data-test="life-famille-nom" style={s.champ} value={nom} onChange={e => setNom(e.target.value)}/>
      <select aria-label="Rôle" data-test="life-famille-role" style={s.champ} value={role} onChange={e => setRole(e.target.value)}><option value="enfant">Enfant</option><option value="adulte">Adulte</option></select>
      <input placeholder="Classe / école (facultatif)" data-test="life-famille-classe" style={s.champ} value={classe} onChange={e => setClasse(e.target.value)}/>
      <button data-test="life-famille-ajouter" disabled={!ecrit} style={s.bouton} onClick={async () => { if (await creer(nouv("famille", nom, { role, classe: classe.trim() || undefined, rdv: [] }))) { setNom(""); setClasse(""); } }}>Ajouter</button>
    </div>
  </div>;
}

function Budget({ els, jour, ecrit, creer, retirer, s }: { els: ElementLife[]; jour: string; ecrit: boolean; creer: Creer; retirer: (id: string) => void; s: S }) {
  const [mois, setMois] = useState(jour.slice(0, 7));
  const [sens, setSens] = useState("depense"); const [lib, setLib] = useState(""); const [mt, setMt] = useState(""); const [cat, setCat] = useState(""); const [rec, setRec] = useState(false);
  const b = bilanBudget(els, mois);
  const lignes = els.filter(e => e.espace === "budget" && (e.donnees?.sens === "plafond" || e.donnees?.recurrent || e.donnees?.mois === mois));
  return <div data-test="life-budget" style={s.carte}>
    <b>Budget personnel du foyer</b><div style={{ fontSize: 13, opacity: .75 }}>Séparé des comptes professionnels de Bella'Studio : rien n'est repris de la comptabilité, rien n'y est envoyé.</div>
    <label style={{ display: "block", marginTop: 8 }}>Mois <input type="month" data-test="life-budget-mois" style={s.champ} value={mois} onChange={e => setMois(e.target.value)}/></label>
    <div data-test="life-budget-bilan" style={{ marginTop: 8 }}>Revenus {euros(b.revenus)} · Dépenses {euros(b.depenses)} · <b>Reste {euros(b.reste)}</b></div>
    {b.alertes.map((a, i) => <div key={i} data-test="life-budget-alerte" role="alert" style={{ color: "#e07a5f" }}>⚠ {a}</div>)}
    {b.parCategorie.length > 0 && <ul style={{ paddingLeft: 18 }}>{b.parCategorie.map(c => <li key={c.categorie}>{c.categorie} : {euros(c.depense)}{c.plafond != null ? ` / plafond ${euros(c.plafond)}` : ""}</li>)}</ul>}
    {lignes.map(l => <div key={l.id} style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 14 }}><span>{l.donnees.sens === "revenu" ? "＋" : l.donnees.sens === "plafond" ? "⊟" : "－"} {l.titre} · {euros(Number(l.donnees.montant) || 0)}{l.donnees.categorie ? " · " + l.donnees.categorie : ""}{l.donnees.recurrent ? " · chaque mois" : ""}</span><Retirer id={l.id} retirer={retirer} ecrit={ecrit} s={s}/></div>)}
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
      <select aria-label="Type" data-test="life-budget-sens" style={s.champ} value={sens} onChange={e => setSens(e.target.value)}><option value="depense">Dépense</option><option value="revenu">Revenu</option><option value="plafond">Plafond de catégorie</option></select>
      <input placeholder="Libellé" data-test="life-budget-libelle" style={s.champ} value={lib} onChange={e => setLib(e.target.value)}/>
      <input placeholder="Montant (€)" inputMode="decimal" data-test="life-budget-montant" style={s.champ} value={mt} onChange={e => setMt(e.target.value)}/>
      <input placeholder="Catégorie (courses, école…)" data-test="life-budget-categorie" style={s.champ} value={cat} onChange={e => setCat(e.target.value)}/>
      {sens !== "plafond" && <label style={{ alignSelf: "center" }}><input type="checkbox" data-test="life-budget-recurrent" checked={rec} onChange={e => setRec(e.target.checked)}/> chaque mois</label>}
      <button data-test="life-budget-ajouter" disabled={!ecrit} style={s.bouton} onClick={async () => { if (await creer(nouv("budget", lib || cat || sens, { sens, montant: Number(String(mt).replace(",", ".")), categorie: cat.trim() || undefined, mois: sens === "plafond" || rec ? undefined : mois, recurrent: sens !== "plafond" && rec }))) { setLib(""); setMt(""); } }}>Ajouter</button>
    </div>
  </div>;
}

function Courses({ els, ecrit, creer, changer, retirer, setMsg, s }: { els: ElementLife[]; ecrit: boolean; creer: Creer; changer: (id: string, p: Partial<ElementLife>) => void; retirer: (id: string) => void; setMsg: (m: string) => void; s: S }) {
  const [art, setArt] = useState(""); const [rayon, setRayon] = useState<string>("Épicerie"); const [qte, setQte] = useState("");
  const groupes = groupesCourses(els); const achetes = els.filter(e => e.espace === "courses" && e.statut === "fait");
  return <div data-test="life-courses" style={s.carte}>
    <b>Courses</b>
    {groupes.map(g => <div key={g.rayon} style={{ marginTop: 8 }}><div style={{ fontWeight: 600 }}>{g.rayon}</div>
      {g.articles.map(a => <div key={a.id} style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><label style={{ textDecoration: a.statut === "fait" ? "line-through" : "none" }}><input type="checkbox" data-test={`life-course-${a.id}`} disabled={!ecrit} checked={a.statut === "fait"} onChange={() => changer(a.id, { statut: a.statut === "fait" ? "actif" : "fait" })}/> {a.titre}{a.donnees?.quantite ? " · " + a.donnees.quantite : ""}</label><Retirer id={a.id} retirer={retirer} ecrit={ecrit} s={s}/></div>)}
    </div>)}
    {achetes.length > 0 && <button data-test="life-courses-vider" disabled={!ecrit} style={{ ...s.bouton, marginTop: 8 }} onClick={() => achetes.forEach(a => retirer(a.id))}>Retirer les {achetes.length} article(s) achetés</button>}
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
      <input placeholder="Article" data-test="life-courses-article" style={s.champ} value={art} onChange={e => setArt(e.target.value)}/>
      <input placeholder="Quantité" data-test="life-courses-quantite" style={{ ...s.champ, width: 110 }} value={qte} onChange={e => setQte(e.target.value)}/>
      <select aria-label="Rayon" data-test="life-courses-rayon" style={s.champ} value={rayon} onChange={e => setRayon(e.target.value)}>{RAYONS.map(r => <option key={r}>{r}</option>)}</select>
      <button data-test="life-courses-ajouter" disabled={!ecrit} style={s.bouton} onClick={async () => { if (doublonCourse(els, art)) { setMsg(`« ${art.trim()} » est déjà sur la liste.`); return; } if (await creer(nouv("courses", art, { rayon, quantite: qte.trim() || undefined }))) { setArt(""); setQte(""); } }}>Ajouter</button>
    </div>
  </div>;
}

function Routines({ els, jour, ecrit, creer, retirer, s }: { els: ElementLife[]; jour: string; ecrit: boolean; creer: Creer; retirer: (id: string) => void; s: S }) {
  const [titre, setTitre] = useState(""); const [moment, setMoment] = useState<string>("matin"); const [jours, setJours] = useState<number[]>([1, 2, 3, 4, 5]); const [samedi, setSamedi] = useState(false);
  const toutes = els.filter(e => e.espace === "routines"); const aujourdhui = routinesDuJour(els, jour);
  return <div data-test="life-routines" style={s.carte}>
    <b>Routines</b><div style={{ fontSize: 13, opacity: .75 }}>Le samedi (sabbat) reste libre : il n'est retenu que si vous cochez « inclure le samedi ».</div>
    <div style={{ marginTop: 6 }}>Aujourd'hui : {aujourdhui.length ? aujourdhui.map(r => r.titre).join(", ") : "aucune"}</div>
    {toutes.map(r => <div key={r.id} style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 14 }}><span>{r.titre} · {r.donnees?.moment} · {(r.donnees?.jours || []).map((j: number) => JOURS_COURTS[j]).join(" ")}</span><Retirer id={r.id} retirer={retirer} ecrit={ecrit} s={s}/></div>)}
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
      <input placeholder="Routine (devoirs, bain…)" data-test="life-routine-titre" style={s.champ} value={titre} onChange={e => setTitre(e.target.value)}/>
      <select aria-label="Moment" data-test="life-routine-moment" style={s.champ} value={moment} onChange={e => setMoment(e.target.value)}>{MOMENTS.map(m => <option key={m}>{m}</option>)}</select>
    </div>
    <div role="group" aria-label="Jours" style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 6 }}>
      {[1, 2, 3, 4, 5, 0].map(j => <label key={j} style={{ minHeight: 44, display: "flex", alignItems: "center", gap: 4 }}><input type="checkbox" data-test={`life-routine-jour-${j}`} checked={jours.includes(j)} onChange={() => setJours(x => x.includes(j) ? x.filter(y => y !== j) : [...x, j])}/>{JOURS_COURTS[j]}</label>)}
      <label style={{ minHeight: 44, display: "flex", alignItems: "center", gap: 4 }}><input type="checkbox" data-test="life-routine-samedi" checked={samedi} onChange={e => setSamedi(e.target.checked)}/>inclure le samedi</label>
    </div>
    <button data-test="life-routine-ajouter" disabled={!ecrit} style={{ ...s.bouton, marginTop: 6 }} onClick={async () => { if (await creer(nouv("routines", titre, { moment, jours: joursRoutine(samedi ? [...jours, SABBAT] : jours, samedi) }))) setTitre(""); }}>Ajouter</button>
  </div>;
}

function Demarches({ els, jour, ecrit, creer, changer, retirer, s }: { els: ElementLife[]; jour: string; ecrit: boolean; creer: Creer; changer: (id: string, p: Partial<ElementLife>) => void; retirer: (id: string) => void; s: S }) {
  const [titre, setTitre] = useState(""); const [ech, setEch] = useState(""); const [org, setOrg] = useState(""); const [pieces, setPieces] = useState("");
  const liste = demarchesTriees(els, jour);
  const lib: Record<string, string> = { en_retard: "En retard", aujourdhui: "Aujourd'hui", cette_semaine: "Cette semaine", plus_tard: "Plus tard", sans_date: "Sans date" };
  return <div data-test="life-demarches" style={s.carte}>
    <b>Démarches</b>
    {liste.map(d => <div key={d.id} data-test={`life-demarche-${d.id}`} style={{ borderTop: "1px solid rgba(201,162,39,.2)", marginTop: 8, paddingTop: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><span><b>{d.titre}</b>{d.donnees?.organisme ? " · " + d.donnees.organisme : ""}</span><Retirer id={d.id} retirer={retirer} ecrit={ecrit} s={s}/></div>
      <div data-test={`life-demarche-urgence-${d.id}`} style={{ fontSize: 13, color: d.urgence === "en_retard" ? "#e07a5f" : undefined }}>{lib[d.urgence]}{d.echeance ? " · échéance " + d.echeance.split("-").reverse().join("/") : ""}</div>
      {Array.isArray(d.donnees?.pieces) && d.donnees.pieces.length > 0 && <div style={{ fontSize: 13 }}>Pièces : {d.donnees.pieces.join(", ")}</div>}
      <button data-test={`life-demarche-faite-${d.id}`} disabled={!ecrit} style={{ ...s.bouton, marginTop: 4 }} onClick={() => changer(d.id, { statut: "fait" })}>Marquer comme faite</button>
    </div>)}
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
      <input placeholder="Démarche (CAF, école, impôts…)" data-test="life-demarche-titre" style={s.champ} value={titre} onChange={e => setTitre(e.target.value)}/>
      <input type="date" aria-label="Échéance" data-test="life-demarche-echeance" style={s.champ} value={ech} onChange={e => setEch(e.target.value)}/>
      <input placeholder="Organisme (facultatif)" data-test="life-demarche-organisme" style={s.champ} value={org} onChange={e => setOrg(e.target.value)}/>
      <input placeholder="Pièces à fournir, séparées par des virgules" data-test="life-demarche-pieces" style={s.champ} value={pieces} onChange={e => setPieces(e.target.value)}/>
      <button data-test="life-demarche-ajouter" disabled={!ecrit} style={s.bouton} onClick={async () => { if (await creer(nouv("demarches", titre, { organisme: org.trim() || undefined, pieces: pieces.split(",").map(p => p.trim()).filter(Boolean) }, ech || null))) { setTitre(""); setEch(""); setOrg(""); setPieces(""); } }}>Ajouter</button>
    </div>
  </div>;
}
