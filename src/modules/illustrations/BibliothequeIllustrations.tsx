"use client";
// Bibliothèque centralisée d'illustrations — APERÇU PRIVÉ (/apercu/illustrations).
// Tant que la migration 0176 n'est pas appliquée (GO spécifique), rien n'est enregistré : l'import fonctionne en mémoire.
import React, { useMemo, useState } from "react";
import { IconeSignature } from "../signature/IconeSignature";
import { CATEGORIES, LIBELLE_STATUT, LIBELLE_DROITS, CADRE_MIN_MM, DPI_MIN, chercher, synthese, controleImpression, importerLot, pxNecessaires, type Illustration, type Usage, type Categorie, type Statut, type MetaImport } from "./bibliotheque";
import { ILLUSTRATIONS_INITIALES, USAGES_INITIAUX } from "./registreInitial";

const C = { fond: "#0e1229", carte: "#151a36", ligne: "rgba(222,199,150,0.2)", or: "#dec796", texte: "#f8f3ea", doux: "rgba(248,243,234,0.66)", rose: "#e9c6cb", vert: "#7fd6a0", rouge: "#f3a1a1" };
const COUL: Record<Statut, string> = { a_produire: C.doux, brouillon: "#9fb7ff", pilote: C.or, validee: C.vert, refusee: C.rouge, archivee: C.doux };
const champ: React.CSSProperties = { minHeight: 44, borderRadius: 12, border: `1px solid ${C.ligne}`, background: "#0b0f22", color: C.texte, padding: "0 12px", font: "15px system-ui", boxSizing: "border-box" };
const bouton: React.CSSProperties = { minHeight: 44, padding: "0 16px", borderRadius: 999, border: `1px solid ${C.or}`, background: "transparent", color: C.texte, font: "500 14px system-ui", cursor: "pointer" };

async function lireImage(f: File): Promise<{ largeur: number; hauteur: number; sha: string }> {
  const buf = await f.arrayBuffer();
  const sha = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", buf))).map(b => b.toString(16).padStart(2, "0")).join("");
  const url = URL.createObjectURL(f);
  const dims = await new Promise<{ largeur: number; hauteur: number }>((ok, ko) => { const i = new Image(); i.onload = () => ok({ largeur: i.naturalWidth, hauteur: i.naturalHeight }); i.onerror = () => ko(new Error("image illisible")); i.src = url; });
  URL.revokeObjectURL(url);
  return { ...dims, sha }; // dimensions D'ORIGINE du fichier : aucune mise à l'échelle
}

export default function BibliothequeIllustrations() {
  const [bib, setBib] = useState<Illustration[]>(ILLUSTRATIONS_INITIALES);
  const [usages] = useState<Usage[]>(USAGES_INITIAUX);
  const [q, setQ] = useState(""); const [cat, setCat] = useState<Categorie | "">(""); const [st, setSt] = useState<Statut | "">("");
  const [sel, setSel] = useState<string | null>(null);
  const [imp, setImp] = useState<{ nom: string; categorie: Categorie; source: string; droits: string; mots: string }>({ nom: "", categorie: "fruits", source: "", droits: "droits_non_verifies", mots: "" });
  const [rapport, setRapport] = useState<string>("");
  const liste = useMemo(() => chercher(bib, q, cat, st), [bib, q, cat, st]);
  const s = synthese(bib);
  const ill = bib.find(i => i.id === sel) || null;

  const importer = async (fichiers: FileList | null) => {
    if (!fichiers || !fichiers.length) return;
    const lot: MetaImport[] = [];
    for (const f of Array.from(fichiers)) {
      try { const d = await lireImage(f); lot.push({ nom: fichiers.length === 1 && imp.nom ? imp.nom : f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "), categorie: imp.categorie, mots_cles: imp.mots.split(",").map(x => x.trim()).filter(Boolean), fichier: f.name, sha256: d.sha, largeur_px: d.largeur, hauteur_px: d.hauteur, source: imp.source, droits: imp.droits }); }
      catch { lot.push({ nom: f.name, categorie: imp.categorie, fichier: f.name, sha256: "", largeur_px: 0, hauteur_px: 0, source: imp.source, droits: imp.droits }); }
    }
    const r = importerLot(bib, lot, "fondatrice", new Date().toISOString().slice(0, 10));
    setBib(r.bibliotheque);
    setRapport(`${r.ajoutees.length} ajoutée(s), ${r.versions.length} nouvelle(s) version(s), ${r.refusees.length} refusée(s)${r.refusees.length ? " : " + r.refusees.map(x => `${x.nom} (${x.motifs.join(" ; ")})`).join(" — ") : ""}. Aperçu : rien n'est enregistré.`);
  };

  return (
    <div data-testid="ill-bib" style={{ minHeight: "100dvh", background: C.fond, color: C.texte, font: "15px system-ui", padding: "calc(env(safe-area-inset-top,0px) + 16px) 16px 40px", boxSizing: "border-box" }}>
      <div style={{ maxWidth: 760, margin: "0 auto" }}>
        <div style={{ font: "600 11px system-ui", letterSpacing: "0.2em", color: C.or }}>BELLA'STUDIO ÉDITIONS</div>
        <h1 style={{ margin: "4px 0 2px", font: "500 30px Georgia, serif" }}>Bibliothèque d'illustrations</h1>
        <p data-testid="ill-avertissement" style={{ margin: 0, color: C.doux, fontSize: 13 }}>Aperçu privé · migration 0176 non appliquée : rien n'est enregistré. Aucune illustration n'est validée.</p>

        <div data-testid="ill-synthese" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8, marginTop: 14 }}>
          {([["Total", s.total], ["À produire", s.a_produire], ["Pilotes", s.pilote], ["Brouillons", s.brouillon], ["Validées", s.validee], ["Refusées", s.refusee]] as [string, number][]).map(([l, v]) => (
            <div key={l} style={{ background: C.carte, border: `1px solid ${C.ligne}`, borderRadius: 14, padding: "10px 12px" }}><div style={{ fontSize: 12, color: C.doux }}>{l}</div><div style={{ font: "500 22px Georgia, serif" }}>{v}</div></div>
          ))}
        </div>

        <div style={{ display: "grid", gap: 8, marginTop: 14 }}>
          <input data-testid="ill-recherche" aria-label="Rechercher" placeholder="Rechercher : nom, mot-clé, identifiant…" value={q} onChange={e => setQ(e.target.value)} style={champ} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <select data-testid="ill-filtre-cat" aria-label="Catégorie" value={cat} onChange={e => setCat(e.target.value as Categorie | "")} style={champ}><option value="">Toutes les catégories</option>{CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.libelle}</option>)}</select>
            <select data-testid="ill-filtre-statut" aria-label="Statut" value={st} onChange={e => setSt(e.target.value as Statut | "")} style={champ}><option value="">Tous les statuts</option>{(Object.keys(LIBELLE_STATUT) as Statut[]).map(k => <option key={k} value={k}>{LIBELLE_STATUT[k]}</option>)}</select>
          </div>
        </div>

        <ul data-testid="ill-liste" style={{ listStyle: "none", padding: 0, margin: "12px 0 0" }}>
          {liste.map(i => (
            <li key={i.id}><button data-testid={`ill-${i.id}`} onClick={() => setSel(sel === i.id ? null : i.id)} style={{ width: "100%", textAlign: "left", display: "flex", alignItems: "center", gap: 12, minHeight: 56, padding: "8px 12px", marginBottom: 6, borderRadius: 14, border: `1px solid ${sel === i.id ? C.or : C.ligne}`, background: C.carte, color: C.texte, cursor: "pointer" }}>
              <span style={{ width: 44, height: 44, borderRadius: 10, border: `1px dashed ${C.ligne}`, display: "grid", placeItems: "center", color: C.doux, flexShrink: 0 }}><IconeSignature nom="image" taille={20} /></span>
              <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontWeight: 600 }}>{i.nom}</span><span style={{ display: "block", fontSize: 12.5, color: C.doux }}>{i.id} · {CATEGORIES.find(c => c.id === i.categorie)?.libelle} · {i.versions.length} version(s)</span></span>
              <span data-statut={i.statut} style={{ fontSize: 12, color: COUL[i.statut], border: `1px solid ${COUL[i.statut]}`, borderRadius: 999, padding: "3px 8px", whiteSpace: "nowrap" }}>{LIBELLE_STATUT[i.statut]}</span>
            </button></li>
          ))}
          {!liste.length && <li style={{ color: C.doux, padding: 12 }}>Aucune illustration ne correspond.</li>}
        </ul>

        {ill && (
          <section data-testid="ill-detail" style={{ background: C.carte, border: `1px solid ${C.ligne}`, borderRadius: 16, padding: 14, marginTop: 8 }}>
            <h2 style={{ margin: 0, font: "500 22px Georgia, serif" }}>{ill.nom} <span style={{ fontSize: 13, color: C.doux }}>{ill.id}</span></h2>
            <div style={{ fontSize: 13, color: C.doux, marginTop: 4 }}>Mots-clés : {ill.mots_cles.join(", ") || "—"}</div>
            <h3 style={{ font: "600 13px system-ui", color: C.or, letterSpacing: "0.1em", margin: "14px 0 6px" }}>VERSIONS (aucune n'est supprimée)</h3>
            {ill.versions.map(v => (
              <div key={v.n} data-testid={`ill-version-${v.n}`} style={{ borderTop: `1px solid ${C.ligne}`, padding: "8px 0", fontSize: 13.5 }}>
                <b>v{v.n}</b> · <span style={{ color: COUL[v.statut] }}>{LIBELLE_STATUT[v.statut]}</span> · {v.largeur_px} × {v.hauteur_px} px · {LIBELLE_DROITS[v.droits]}
                <div style={{ color: C.doux }}>Source : {v.source}{v.note ? ` — ${v.note}` : ""}</div>
              </div>
            ))}
            <h3 style={{ font: "600 13px system-ui", color: C.or, letterSpacing: "0.1em", margin: "14px 0 6px" }}>UTILISATIONS ET CONTRÔLE À LA TAILLE RÉELLE</h3>
            {usages.filter(u => u.illustration_id === ill.id).map(u => {
              const meilleure = [...ill.versions].filter(v => v.statut !== "refusee").sort((a, b) => b.n - a.n)[0] || null;
              const ctl = controleImpression(meilleure, u);
              return (
                <div key={u.support_id} data-testid={`ill-usage-${u.support_id}`} style={{ borderTop: `1px solid ${C.ligne}`, padding: "8px 0", fontSize: 13.5 }}>
                  <b>{u.support_id}</b> ({u.support_type}, {u.etat_support}) · cadre {u.cadre_mm.l} × {u.cadre_mm.h} mm
                  <div data-ok={ctl.ok ? "1" : "0"} style={{ color: ctl.ok ? C.vert : C.rouge }}>{ctl.ok ? `Conforme (${ctl.dpi} dpi)` : ctl.motifs.join(" ; ")}</div>
                  <div style={{ color: C.doux, fontSize: 12.5 }}>Cadre conseillé ≥ {CADRE_MIN_MM[u.support_type]} mm, soit au moins {pxNecessaires(CADRE_MIN_MM[u.support_type])} px à {DPI_MIN} dpi.</div>
                </div>
              );
            })}
            <h3 style={{ font: "600 13px system-ui", color: C.or, letterSpacing: "0.1em", margin: "14px 0 6px" }}>HISTORIQUE</h3>
            {ill.historique.map((h, k) => <div key={k} style={{ fontSize: 13, color: C.doux }}>{h.le} — {h.action} ({h.par})</div>)}
            <p style={{ fontSize: 12.5, color: C.doux, marginTop: 10 }}>Remplacement dans les supports : seulement après validation par la fondatrice ; seuls les brouillons changent ; un support publié n'est jamais modifié silencieusement.</p>
          </section>
        )}

        <section data-testid="ill-import" style={{ background: C.carte, border: `1px solid ${C.ligne}`, borderRadius: 16, padding: 14, marginTop: 16 }}>
          <h2 style={{ margin: "0 0 8px", font: "500 20px Georgia, serif" }}>Importer une illustration ou un lot</h2>
          <div style={{ display: "grid", gap: 8 }}>
            <input aria-label="Nom (import individuel)" placeholder="Nom (pour un fichier seul)" value={imp.nom} onChange={e => setImp({ ...imp, nom: e.target.value })} style={champ} />
            <select aria-label="Catégorie d'import" value={imp.categorie} onChange={e => setImp({ ...imp, categorie: e.target.value as Categorie })} style={champ}>{CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.libelle}</option>)}</select>
            <input data-testid="ill-import-source" aria-label="Source" placeholder="Source (outil, auteur, date) — obligatoire" value={imp.source} onChange={e => setImp({ ...imp, source: e.target.value })} style={champ} />
            <select data-testid="ill-import-droits" aria-label="Droits d'utilisation" value={imp.droits} onChange={e => setImp({ ...imp, droits: e.target.value })} style={champ}>{Object.entries(LIBELLE_DROITS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
            <input aria-label="Mots-clés" placeholder="Mots-clés séparés par des virgules" value={imp.mots} onChange={e => setImp({ ...imp, mots: e.target.value })} style={champ} />
            <label style={{ ...bouton, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8 }}><IconeSignature nom="import" taille={18} />Choisir un ou plusieurs fichiers
              <input data-testid="ill-import-fichiers" type="file" accept="image/png,image/jpeg,image/webp,image/tiff" multiple style={{ display: "none" }} onChange={e => importer(e.target.files)} />
            </label>
          </div>
          {rapport && <p data-testid="ill-import-rapport" role="status" style={{ marginTop: 10, fontSize: 13.5 }}>{rapport}</p>}
          <p style={{ fontSize: 12.5, color: C.doux }}>Les dimensions lues sont celles du fichier d'origine. Une miniature (moins de 800 px) est refusée : jamais d'agrandissement artificiel.</p>
        </section>
      </div>
    </div>
  );
}
