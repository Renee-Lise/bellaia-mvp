"use client";
// ═══════════════════════════════════════════════════════════
// Bellaïa Library — bibliothèque éditoriale (espace fondatrice).
// Données RÉELLES lues avec le compte connecté : histoires_tomes, histoires_scenes, collections.
// Aucun ouvrage inventé ; les contenus 18+ ne sont jamais chargés ici sans majorité vérifiée (règles.ts).
// Coupure réseau : dernières données connues affichées, datées.
// ═══════════════════════════════════════════════════════════
import React, { useEffect, useMemo, useState } from "react";
import { sbSelect, sbRpc } from "../events/eventsAtelierLib";
import { rapprocher, sections, avancementReel, arbitragesOuverts, type Fiche as FicheSync, type Signalement } from "./synchro";
import { STATUTS, avancement, basculerFavori, consulte, filtrer, libelleStatut, lirePrefs, ranger, reprendre, tableauDeBord, visible, type Ouvrage, type Prefs, type Filtres } from "./regles";

const C = { carte: "rgba(255,255,255,0.05)", ligne: "rgba(255,255,255,0.12)", texte: "#f1ece0", doux: "rgba(241,236,224,0.65)", or: "#c9a96e", ok: "#4ade80", orange: "#fb923c", rouge: "#f87171" };
const SA = "system-ui, -apple-system, sans-serif";
const btn = (a = false, c = C.or): React.CSSProperties => ({ minHeight: 44, padding: "8px 12px", borderRadius: 10, border: `1px solid ${a ? c : C.ligne}`, background: a ? `${c}22` : C.carte, color: a ? c : C.texte, fontWeight: 700, fontSize: 13, fontFamily: SA, cursor: "pointer", flexShrink: 0 });
const champ: React.CSSProperties = { background: "rgba(255,255,255,0.07)", border: `1px solid ${C.ligne}`, borderRadius: 10, padding: "9px 10px", color: "#fff", fontSize: 16, fontFamily: SA, width: "100%", boxSizing: "border-box" };
const carte: React.CSSProperties = { background: C.carte, border: `1px solid ${C.ligne}`, borderRadius: 14, padding: 14 };
const TEINTES: Record<string, string> = { "ti-colibri": "#2f9e72", "le-ptit-lion": "#d4943a", "family-legacy": "#6b5fb5", "maman-femme-cheffe": "#b5527a", "papa-homme-leader": "#3d7ab5" };
const CLE_CACHE = "bellaia_library_cache";

/** Ouvre l'atelier d'écriture d'une fiche (« studio:<id> » ou « histoires:<id> »), éventuellement sur un onglet. */
type OuvrirAtelier = (atelier: string, onglet?: string) => void;
const atelierParDefaut: OuvrirAtelier = (atelier, onglet) => {
  const [type, id] = atelier.split(":");
  if (type === "studio") window.location.href = `/apercu/secret-stories?oeuvre=${encodeURIComponent(id)}${onglet ? `&onglet=${onglet}` : ""}`;
};

export default function BellaiaLibrary({ majeurVerifie = false, onOuvrirAtelier = atelierParDefaut }: { majeurVerifie?: boolean; onOuvrirAtelier?: OuvrirAtelier }) {
  const [ouvrages, setOuvrages] = useState<Ouvrage[] | null>(null);
  const [adultes, setAdultes] = useState<FicheSync[]>([]);
  const [signalements, setSignalements] = useState<Signalement[]>([]);
  const [arbitrages, setArbitrages] = useState<Map<string, { id: string; sujet: string; priorite: number }[]>>(new Map());
  const [accesAdulte, setAccesAdulte] = useState<"inconnu" | "refuse" | "ok" | "preparation">("inconnu");
  const [collections, setCollections] = useState<any[]>([]);
  const [horsLigne, setHorsLigne] = useState<string | null>(null);
  const [f, setF] = useState<Filtres>({ tri: "titre" });
  const [affichage, setAffichage] = useState<"couvertures" | "liste">("couvertures");
  const [prefs, setPrefs] = useState<Prefs>(() => { try { return lirePrefs(window.localStorage); } catch { return lirePrefs(null); } });
  const [fiche, setFiche] = useState<Ouvrage | null>(null);
  const majPrefs = (p: Prefs) => { setPrefs(p); try { localStorage.setItem("bellaia_library", JSON.stringify(p)); } catch { /* stockage indisponible */ } };

  useEffect(() => { (async () => {
    try {
      const [tomes, scenes, colls] = await Promise.all([
        sbSelect<any>("histoires_tomes", "select=id,identifiant,titre,collection,collection_titre,serie,espace,numero,volume,synopsis,etat_editorial,publie,couverture_chemin,couverture_etat,audio_chemin,audio_etat,video_chemin,video_etat,updated_at"),
        sbSelect<any>("histoires_scenes", "select=tome_id,texte"),
        sbSelect<any>("collections", "select=nom,pole,public_cible,actif").catch(() => []),
      ]);
      const stat = new Map<string, { mots: number; nb: number }>();
      for (const sc of scenes) { const x = stat.get(sc.tome_id) || { mots: 0, nb: 0 }; x.nb++; x.mots += String(sc.texte || "").trim() ? String(sc.texte).trim().split(/\s+/).length : 0; stat.set(sc.tome_id, x); }
      // Œuvres du studio adulte : chargées SEULEMENT pour une personne du studio ET majeure vérifiée (jamais mises en cache).
      let oeuvres: any[] = [], chapO: any[] = [], fichiersO: any[] = [], arbs: any[] = [];
      const statO = new Map<string, { mots: number; nb: number }>();
      let studioOk = false, majeur = majeurVerifie;
      try { studioOk = (await sbRpc<boolean>("ss_studio", {})) === true; if (studioOk && !majeur) majeur = (await sbRpc<boolean>("ss_est_adulte", {})) === true; } catch { studioOk = false; }
      if (studioOk && majeur) {
        try {
          [oeuvres, chapO] = await Promise.all([sbSelect<any>("ss_oeuvres", "select=*"), sbSelect<any>("ss_chapitres", "select=oeuvre_id,statut,texte")]);
          for (const c of chapO) { const x = statO.get(c.oeuvre_id) || { mots: 0, nb: 0 }; x.nb++; x.mots += String(c.texte || "").trim() ? String(c.texte).trim().split(/\s+/).length : 0; statO.set(c.oeuvre_id, x); }
          [fichiersO, arbs] = await Promise.all([sbSelect<any>("ss_fichiers", "select=oeuvre_id,type_fichier,statut").catch(() => []), sbSelect<any>("ss_arbitrages", "select=id,oeuvre_id,sujet,statut,priorite").catch(() => [])]);
          setAccesAdulte("ok");
        } catch { setAccesAdulte("preparation"); oeuvres = []; chapO = []; }
      } else setAccesAdulte(studioOk ? "refuse" : "inconnu");
      const r = rapprocher(tomes, oeuvres, { tomes: stat, oeuvres: statO });
      const sec = sections(r.fiches, { studio: studioOk, majeur });
      const l = sec.generale.map(fi => ({ ...fi, _uuid: fi.source_id }));
      const ad = sec.adulte.map(fi => fi.source === "studio_adulte" ? { ...fi, reel: avancementReel({ mots: fi.mots, objectif: fi.objectif_mots, chapitres: chapO.filter(c => c.oeuvre_id === fi.source_id), fichiers: fichiersO.filter(x => x.oeuvre_id === fi.source_id), couverture: fi.couverture, couverture_validee: !!oeuvres.find(o => o.id === fi.source_id)?.couverture_validee, duree_audio_s: oeuvres.find(o => o.id === fi.source_id)?.duree_audio_s, publie: fi.publie }) } : fi);
      // Les signalements visant une œuvre adulte ne sont montrés qu'à qui voit la section adulte.
      setOuvrages(l); setAdultes(ad); setSignalements(sec.adulte.length ? r.signalements : r.signalements.filter(x => !x.fiche.startsWith("ss:") && l.some(f => f.id === x.fiche || f.source_id === x.fiche)));
      setArbitrages(arbitragesOuverts(arbs)); setCollections(colls); setHorsLigne(null);
      try { localStorage.setItem(CLE_CACHE, JSON.stringify({ le: new Date().toISOString(), l, colls })); } catch { /* stockage indisponible */ }
    } catch {
      let c: any = null; try { c = JSON.parse(localStorage.getItem(CLE_CACHE) || "null"); } catch { /* illisible */ }
      if (c?.l) { setOuvrages(c.l); setCollections(c.colls || []); setHorsLigne(c.le); } else { setOuvrages([]); setHorsLigne("inconnu"); }
    }
  })(); }, []);

  const lecteur = { espace: "fondatrice" as const, majeur_verifie: majeurVerifie };
  const visibles = useMemo(() => (ouvrages || []).filter(o => visible(o, lecteur)), [ouvrages, majeurVerifie]);
  const liste = useMemo(() => filtrer(visibles, f), [visibles, f]);
  const tb = useMemo(() => tableauDeBord(visibles), [visibles]);
  const parId = (id: string) => visibles.find(o => o.id === id);
  if (ouvrages === null) return <div style={{ color: C.doux, padding: 30, textAlign: "center", fontFamily: SA }}>Chargement de la bibliothèque…</div>;
  if (fiche) return <Fiche o={fiche} prefs={prefs} majPrefs={majPrefs} retour={() => setFiche(null)} onOuvrirAtelier={onOuvrirAtelier} arbitrages={(fiche as any).source === "studio_adulte" ? arbitrages.get((fiche as any).source_id) || [] : []} />;
  const ouvrir = (o: Ouvrage) => { majPrefs(consulte(prefs, o.id)); setFiche(o); };
  const enLecture = Object.keys(prefs.lecture).map(parId).filter(Boolean) as Ouvrage[];

  return (
    <div data-test="bellaia-library" style={{ fontFamily: SA, color: C.texte, display: "flex", flexDirection: "column", gap: 12, maxWidth: 960, margin: "0 auto" }}>
      <div style={{ ...carte, background: "linear-gradient(135deg, rgba(201,169,110,0.2), rgba(47,158,114,0.18))" }}>
        <div style={{ fontSize: 21, fontWeight: 900 }}>📖 Bellaïa Library</div>
        <div data-test="lib-tableau" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))", gap: 8, marginTop: 10 }}>
          {([["Ouvrages", tb.total], ["Collections", tb.collections], ["Mots écrits", tb.mots.toLocaleString("fr-FR")], ["Avancement moyen", `${tb.avancementMoyen} %`], ["Sans couverture", tb.sansCouverture], ["Bloqués", tb.bloques]] as [string, any][]).map(([l, v]) =>
            <div key={l} style={{ background: "rgba(0,0,0,0.2)", borderRadius: 10, padding: 8 }}><div style={{ fontSize: 10, color: C.doux, textTransform: "uppercase" }}>{l}</div><div style={{ fontSize: 18, fontWeight: 900 }}>{v}</div></div>)}
        </div>
      </div>
      {horsLigne && <div data-test="lib-hors-ligne" style={{ ...carte, borderColor: `${C.orange}66`, fontSize: 13 }}>⚠️ Connexion impossible : {horsLigne === "inconnu" ? "aucune donnée enregistrée sur cet appareil." : `dernières données connues (${new Date(horsLigne).toLocaleString("fr-FR")}).`}</div>}
      {signalements.length > 0 && <details data-test="lib-signalements" style={{ ...carte, borderColor: `${C.orange}55` }}><summary style={{ cursor: "pointer", fontWeight: 800, minHeight: 32 }}>⚠️ {signalements.length} point(s) de synchronisation à vérifier (rien n'est supprimé)</summary>
        {signalements.map((x, i) => <div key={i} style={{ fontSize: 12.5, padding: "6px 0", borderTop: `1px solid ${C.ligne}`, overflowWrap: "anywhere" }}><b>{x.titre}</b> — {x.motif}</div>)}</details>}
      {adultes.length > 0 && <div data-test="lib-adulte" style={{ ...carte, borderColor: "rgba(181,82,122,0.55)" }}>
        <div style={{ fontWeight: 900 }}>🔒 After Dark · studio (18+) — section séparée</div>
        <div style={{ fontSize: 12, color: C.doux, margin: "4px 0 8px" }}>Visible uniquement par le studio et une personne majeure vérifiée. Jamais mêlé aux ouvrages jeunesse ni conservé sur l'appareil.</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 8 }}>
          {adultes.map(o => { const ar = arbitrages.get(o.source_id) || []; return <button key={o.id} data-test={`lib-adulte-${o.source_id}`} onClick={() => setFiche(o)} style={{ ...carte, padding: 10, textAlign: "left", color: C.texte, cursor: "pointer", minHeight: 44 }}>
            <div style={{ fontWeight: 800, overflowWrap: "anywhere" }}>{o.titre}</div>
            <div style={{ fontSize: 11.5, color: C.doux }}>{libelleStatut(o.statut)} · {o.reel ? `${o.reel.pourcent} % réel` : `${avancement(o)} %`}</div>
            {ar.length > 0 && <div style={{ fontSize: 11.5, color: C.orange, marginTop: 4 }}>⚖️ {ar.length} arbitrage(s) ouvert(s)</div>}
          </button>; })}
        </div>
      </div>}
      {accesAdulte === "preparation" && <div data-test="lib-adulte-preparation" style={{ fontSize: 12, color: C.doux }}>🛠 Œuvres du studio adulte : disponibles après l'activation de Secret Stories (migration 0129).</div>}
      {!majeurVerifie && <div style={{ fontSize: 12, color: C.doux }}>🔒 Espace After Dark (18+) séparé : ses ouvrages ne s'affichent qu'après vérification de la majorité, jamais avec la jeunesse.</div>}
      {enLecture.length > 0 && <Rangee titre="▶ Reprendre la lecture" l={enLecture} ouvrir={ouvrir} test="lib-reprendre" />}
      {prefs.recents.length > 0 && <Rangee titre="🕘 Consultés récemment" l={prefs.recents.map(parId).filter(Boolean) as Ouvrage[]} ouvrir={ouvrir} test="lib-recents" />}
      {prefs.favoris.length > 0 && <Rangee titre="★ Favoris" l={prefs.favoris.map(parId).filter(Boolean) as Ouvrage[]} ouvrir={ouvrir} test="lib-favoris" />}
      {Object.entries(prefs.etageres).map(([nom, ids]) => <Rangee key={nom} titre={`📚 ${nom}`} l={ids.map(parId).filter(Boolean) as Ouvrage[]} ouvrir={ouvrir} test={`lib-etagere-${nom}`} />)}
      <input data-test="lib-recherche" style={champ} placeholder="Rechercher un titre, une collection, un résumé…" value={f.q || ""} onChange={e => setF({ ...f, q: e.target.value })} />
      <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2 }}>
        <button style={btn(!f.collection)} onClick={() => setF({ ...f, collection: undefined })}>Toutes</button>
        {Array.from(new Set(visibles.map(o => o.collection))).map(c => <button key={c} data-test={`lib-coll-${c}`} style={btn(f.collection === c, TEINTES[c] || C.or)} onClick={() => setF({ ...f, collection: c })}>{visibles.find(o => o.collection === c)?.collection_titre}</button>)}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 6 }}>
        <select data-test="lib-statut" style={champ} value={f.statut || ""} onChange={e => setF({ ...f, statut: e.target.value || undefined })}><option value="">Tous les statuts</option>{STATUTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <select style={champ} value={f.public || ""} onChange={e => setF({ ...f, public: e.target.value || undefined })}><option value="">Tous les publics</option><option value="jeunesse">Jeunesse</option><option value="tout_public">Tout public</option></select>
        <select data-test="lib-tri" style={champ} value={f.tri} onChange={e => setF({ ...f, tri: e.target.value as any })}><option value="titre">Tri : collection et tome</option><option value="date">Tri : date</option><option value="avancement">Tri : avancement</option></select>
        <button data-test="lib-bloques" style={btn(!!f.bloques, C.orange)} onClick={() => setF({ ...f, bloques: !f.bloques })}>⛔ Bloqués ({tb.bloques})</button>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span data-test="lib-nb" style={{ fontSize: 12, color: C.doux }}>{liste.length} ouvrage(s)</span>
        <div style={{ display: "flex", gap: 6 }}><button data-test="lib-aff-couvertures" style={btn(affichage === "couvertures")} onClick={() => setAffichage("couvertures")}>▦</button><button data-test="lib-aff-liste" style={btn(affichage === "liste")} onClick={() => setAffichage("liste")}>☰</button></div>
      </div>
      {affichage === "couvertures" ? (
        <div data-test="lib-grille" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: 10 }}>
          {liste.map(o => <Couverture key={o.id} o={o} onClick={() => ouvrir(o)} favori={prefs.favoris.includes(o.id)} />)}
        </div>
      ) : (
        <div data-test="lib-liste" style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {liste.map(o => (
            <button key={o.id} onClick={() => ouvrir(o)} style={{ ...carte, padding: 10, textAlign: "left", color: C.texte, cursor: "pointer", display: "flex", justifyContent: "space-between", gap: 8 }}>
              <span><b>{o.titre}</b><br /><span style={{ fontSize: 12, color: C.doux }}>{o.collection_titre}{o.tome ? ` · tome ${o.tome}` : ""} · {libelleStatut(o.statut)}</span></span>
              <span style={{ fontWeight: 900, color: C.or }}>{avancement(o)} %</span>
            </button>))}
        </div>)}
      {liste.length === 0 && <div style={{ ...carte, color: C.doux }}>Aucun ouvrage ne correspond.</div>}
      <div style={{ fontSize: 12, color: C.doux }}>Collections enregistrées : {collections.map(c => c.nom).join(" · ") || "—"}. Les collections sans tome enregistré (ex. « Mon Grand Voyage à Travers la Bible ») n'ont encore aucun ouvrage dans la base : rien n'est inventé.</div>
    </div>
  );
}

function Couverture({ o, onClick, favori }: { o: Ouvrage; onClick: () => void; favori: boolean }) {
  const c = TEINTES[o.collection] || "#8a6d3b";
  return (
    <button data-test={`lib-ouvrage-${o.id}`} onClick={onClick} style={{ border: "none", padding: 0, background: "none", cursor: "pointer", textAlign: "left", color: C.texte, fontFamily: SA }}>
      <div style={{ aspectRatio: "2 / 3", borderRadius: 10, background: `linear-gradient(160deg, ${c}, ${c}66 70%, #120c10)`, padding: 10, display: "flex", flexDirection: "column", justifyContent: "space-between", boxShadow: "0 4px 14px rgba(0,0,0,0.35)", position: "relative" }}>
        <div style={{ fontSize: 10, fontWeight: 800, opacity: 0.85, textTransform: "uppercase" }}>{o.collection_titre}{o.tome ? ` · ${o.tome}` : ""}</div>
        <div style={{ fontSize: 13, fontWeight: 900, lineHeight: 1.2 }}>{o.titre}</div>
        {favori && <span style={{ position: "absolute", top: 6, right: 8 }}>★</span>}
        <div style={{ height: 4, borderRadius: 4, background: "rgba(0,0,0,0.3)" }}><div style={{ width: `${avancement(o)}%`, height: 4, borderRadius: 4, background: "#fff" }} /></div>
      </div>
      <div style={{ fontSize: 11, color: C.doux, marginTop: 4 }}>{libelleStatut(o.statut)}{o.blocages.length ? " · ⛔" : ""}</div>
    </button>
  );
}

function Rangee({ titre, l, ouvrir, test }: { titre: string; l: Ouvrage[]; ouvrir: (o: Ouvrage) => void; test: string }) {
  if (!l.length) return null;
  return (<div data-test={test}><div style={{ fontWeight: 800, marginBottom: 6 }}>{titre}</div>
    <div style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 4 }}>{l.map(o => <div key={o.id} style={{ width: 110, flexShrink: 0 }}><Couverture o={o} onClick={() => ouvrir(o)} favori={false} /></div>)}</div></div>);
}

function Fiche({ o, prefs, majPrefs, retour, onOuvrirAtelier, arbitrages }: { o: Ouvrage & { _uuid?: string; source?: string; atelier?: string; reel?: any }; prefs: Prefs; majPrefs: (p: Prefs) => void; retour: () => void; onOuvrirAtelier: OuvrirAtelier; arbitrages: { id: string; sujet: string; priorite: number }[] }) {
  const [scenes, setScenes] = useState<any[] | null>(null);
  const [lecture, setLecture] = useState<number | null>(null);
  const [etagere, setEtagere] = useState("");
  useEffect(() => { if (!o._uuid || o.source === "studio_adulte") { setScenes([]); return; } sbSelect<any>("histoires_scenes", `tome_id=eq.${o._uuid}&select=ordre,titre,texte,statut&order=ordre.asc`).then(setScenes).catch(() => setScenes([])); }, [o._uuid]);
  const reel = o.reel || (scenes ? avancementReel({ mots: o.mots, objectif: o.objectif_mots, chapitres: scenes.map(s => ({ statut: s.statut === "valide" ? "valide" : s.statut === "a_relire" ? "a_relire" : "brouillon" })), couverture: o.couverture, audio: o.audio, publie: o.publie }) : null);
  const lire = (i: number) => { setLecture(i); majPrefs(reprendre(prefs, o.id, i)); };
  const champs: [string, React.ReactNode][] = [["Collection", o.collection_titre], ["Série", o.serie || "—"], ["Tome", o.tome ?? "—"], ["Public", o.public === "jeunesse" ? "Jeunesse" : o.public === "adulte" ? "Adulte (18+)" : "Tout public"],
    ["Statut", libelleStatut(o.statut)], ["Chantiers en cours", o.chantiers.length ? o.chantiers.join(", ") : "—"], ["Avancement", `${avancement(o)} %`], ["Mots", o.mots.toLocaleString("fr-FR")], ["Scènes", o.scenes],
    ["Couverture", o.couverture ? "Enregistrée" : "Absente"], ["Audio", o.audio ? "Fichier enregistré" : "Absent"], ["Vidéo", o.video ? "Fichier enregistré" : "Absente"], ["Prochaine action", o.prochaine_action || "—"],
    ["Blocages", o.blocages.join(" ; ") || "Aucun"], ["Dernière mise à jour", o.maj ? new Date(o.maj).toLocaleDateString("fr-FR") : "—"]];
  if (lecture !== null && scenes) {
    const s = scenes[lecture];
    return (
      <div data-test="lib-lecture" style={{ fontFamily: SA, color: C.texte, maxWidth: 720, margin: "0 auto", display: "flex", flexDirection: "column", gap: 10 }}>
        <button style={btn()} onClick={() => setLecture(null)}>‹ Fiche</button>
        <div style={{ fontSize: 12, color: C.doux }}>{o.titre} · scène {lecture + 1} / {scenes.length}</div>
        <div style={{ background: "#fffaf0", color: "#222", borderRadius: 14, padding: 18, fontFamily: "Georgia, serif", fontSize: 18, lineHeight: 1.6, whiteSpace: "pre-wrap" }}><b>{s?.titre}</b>{"\n\n"}{s?.texte || "(texte non encore saisi)"}</div>
        <div style={{ display: "flex", justifyContent: "space-between" }}><button style={btn()} disabled={lecture === 0} onClick={() => lire(lecture - 1)}>‹ Précédente</button><button data-test="lib-suivante" style={btn(true)} disabled={lecture >= scenes.length - 1} onClick={() => lire(lecture + 1)}>Suivante ›</button></div>
      </div>);
  }
  return (
    <div data-test="lib-fiche" style={{ fontFamily: SA, color: C.texte, maxWidth: 760, margin: "0 auto", display: "flex", flexDirection: "column", gap: 10 }}>
      <button data-test="lib-retour" style={btn()} onClick={retour}>‹ Bibliothèque</button>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <div style={{ width: 130 }}><Couverture o={o} onClick={() => {}} favori={prefs.favoris.includes(o.id)} /></div>
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ fontSize: 20, fontWeight: 900 }}>{o.titre}</div>
          <div style={{ fontSize: 13, color: C.doux, marginTop: 4 }}>{o.resume || "Résumé non renseigné."}</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
            <button data-test="lib-favori" style={btn(prefs.favoris.includes(o.id))} onClick={() => majPrefs(basculerFavori(prefs, o.id))}>{prefs.favoris.includes(o.id) ? "★ Favori" : "☆ Favori"}</button>
            <button data-test="lib-lire" style={btn(true, C.ok)} disabled={!scenes?.length} onClick={() => lire(prefs.lecture[o.id] ?? 0)}>{prefs.lecture[o.id] != null ? "▶ Reprendre la lecture" : "📖 Lire"}{scenes ? ` (${scenes.length} scène${scenes.length > 1 ? "s" : ""})` : ""}</button>
          </div>
          <div style={{ display: "flex", gap: 6, marginTop: 8 }}><input style={{ ...champ, fontSize: 14 }} placeholder="Ranger sur une étagère…" value={etagere} onChange={e => setEtagere(e.target.value)} /><button style={btn()} disabled={!etagere.trim()} onClick={() => { majPrefs(ranger(prefs, etagere.trim(), o.id)); setEtagere(""); }}>Ranger</button></div>
        </div>
      </div>
      <div style={{ ...carte, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 8 }}>
        {champs.map(([l, v]) => <div key={l}><div style={{ fontSize: 10, color: C.doux, textTransform: "uppercase" }}>{l}</div><div style={{ fontSize: 14 }}>{v}</div></div>)}
      </div>
      {reel && <div data-test="lib-reel" style={carte}>
        <div style={{ fontWeight: 800 }}>Avancement réel : {reel.pourcent} % <span style={{ fontSize: 11.5, color: C.doux, fontWeight: 400 }}>(calculé depuis les preuves en base)</span></div>
        {reel.etapes.map((e: any) => <div key={e.cle} style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 12.5, padding: "4px 0", borderTop: `1px solid ${C.ligne}` }}><span style={{ minWidth: 0, overflowWrap: "anywhere" }}><b>{e.libelle}</b> · <span style={{ color: C.doux }}>{e.preuve}</span></span><span style={{ flex: "none", fontWeight: 800 }}>{Math.round(e.valeur * 100)} %</span></div>)}
      </div>}
      <div style={{ ...carte, display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ fontWeight: 800 }}>Atelier d'écriture</div>
        {o.source === "studio_adulte"
          ? <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}><button data-test="lib-atelier" style={btn(true)} onClick={() => onOuvrirAtelier(o.atelier || "")}>✍️ Ouvrir dans le Writing Studio</button>{arbitrages.length > 0 && <button data-test="lib-arbitrages" style={btn(false, C.orange)} onClick={() => onOuvrirAtelier(o.atelier || "", "arbitrages")}>⚖️ {arbitrages.length} arbitrage(s) ouvert(s)</button>}</div>
          : <div style={{ fontSize: 12.5, color: C.doux }}>Texte, scènes et versions : écran Histoires (gestion des tomes). Chaque modification de scène y est conservée en version après la migration 0130.</div>}
        {arbitrages.map(a => <div key={a.id} style={{ fontSize: 12.5, overflowWrap: "anywhere" }}>• {a.sujet}</div>)}
      </div>
    </div>
  );
}
