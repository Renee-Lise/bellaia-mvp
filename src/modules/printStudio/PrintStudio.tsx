"use client";
// ═══════════════════════════════════════════════════════════
// Bellaïa Print Studio — écran (Accueil → Création → Print Studio).
// Galerie par entreprise et collection, fiche de chaque support (aperçu, dimensions, catégorie, version,
// informations manquantes, statut), personnalisation des champs, variante, planche A4 et téléchargements.
// L'atelier papeterie Bella'Events reste l'éditeur libre (calques, déplacement, polices, médiathèque) : il est
// ouvert depuis ici pour les modifications graphiques. Les créations sont conservées sur l'appareil (aucune
// écriture en base sans migration autorisée). Un contrôle technique réussi n'est JAMAIS une validation graphique,
// ni une impression réelle.
// ═══════════════════════════════════════════════════════════
import React, { useEffect, useMemo, useState } from "react";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/pinyon-script/400.css";
import "@fontsource/montserrat/400.css";
import "@fontsource/montserrat/600.css";
import { rendreSupport, rendrePlanches, type Support } from "./svg";
import { controler, statutCalcule, LIBELLES_STATUT, type Statut } from "./qualite";
import { collectionBshSignature, collectionFideliteBsh, COFFRETS, supportsCoffret } from "./collections/bshSignature";
import { COLLECTIONS_POLES } from "./collections/poles";

type Collection = { cle: string; titre: string; version: string; supports: () => Support[] };
type Entreprise = { code: string; nom: string; adulte?: boolean; collections: Collection[] };

export const ENTREPRISES: Entreprise[] = [
  { code: "BSH", nom: "Bella'Secret Home", adulte: true, collections: [
    { cle: "bsh_signature", titre: "Signature (22 supports)", version: "v2", supports: collectionBshSignature },
    { cle: "bsh_fidelite", titre: "Cartes de fidélité (9)", version: "v2", supports: collectionFideliteBsh },
    ...COFFRETS.map(c => ({ cle: `bsh_coffret_${c.code}`, titre: `Coffret ${c.nom}${c.provisoire ? " (provisoire)" : ""}`, version: "v2", supports: () => supportsCoffret(c) })),
  ] },
  ...COLLECTIONS_POLES.map(p => ({ code: p.code, nom: p.titre.split(" — ")[0], collections: [{ cle: p.code.toLowerCase(), titre: p.titre.split(" — ")[1] || p.titre, version: "v1", supports: p.supports }] })),
];

const C = { fond: "#0f0a10", carte: "rgba(255,255,255,0.05)", ligne: "rgba(255,255,255,0.12)", texte: "#f3ece6", doux: "rgba(243,236,230,0.62)", or: "#d6b46a", rouge: "#f08a8a", vert: "#8fd3a6", ambre: "#e8c27a" };
const SA = "Montserrat, Inter, system-ui, sans-serif";
const COULEUR_STATUT: Record<Statut, string> = { brouillon: C.doux, a_completer: C.rouge, a_verifier: C.ambre, valide: C.vert, pret_a_imprimer: C.vert, archive: C.doux };
const CLE_CREATIONS = "bellaia_print_studio_creations_v1";

type Creation = { id: string; base: string; nom: string; entreprise: string; valeurs: Record<string, string>; cree_le: string };
function lireCreations(): Creation[] { try { return JSON.parse(localStorage.getItem(CLE_CREATIONS) || "[]"); } catch { return []; } }
function ecrireCreations(l: Creation[]) { try { localStorage.setItem(CLE_CREATIONS, JSON.stringify(l)); } catch { /* stockage indisponible : la création reste en mémoire */ } }

/** Applique les valeurs saisies aux champs d'un support (sans toucher au dessin du modèle). */
export function personnaliser(s: Support, valeurs: Record<string, string>): Support {
  return { ...s, champs: s.champs.map(c => (valeurs[c.cle] !== undefined ? { ...c, valeur: valeurs[c.cle] || null } : c)) };
}
export function statutDe(s: Support): Statut { return statutCalcule(controler(s), "a_verifier"); }

function telecharger(nom: string, contenu: string, type = "image/svg+xml") {
  const url = URL.createObjectURL(new Blob([contenu], { type }));
  const a = document.createElement("a"); a.href = url; a.download = nom; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function Apercu({ s, largeurPx }: { s: Support; largeurPx: number }) {
  const svg = useMemo(() => rendreSupport(s).replace(/width="[0-9.]+mm" height="[0-9.]+mm"/, `width="${largeurPx}" height="${Math.round(largeurPx * s.hauteur / s.largeur)}"`), [s, largeurPx]);
  return <div style={{ lineHeight: 0, borderRadius: s.forme === "rond" ? "50%" : 4, overflow: "hidden", boxShadow: "0 6px 18px rgba(0,0,0,0.35)" }} dangerouslySetInnerHTML={{ __html: svg }} />;
}
function Puce({ st }: { st: Statut }) {
  return <span data-test={`ps-statut-${st}`} style={{ fontSize: 11, padding: "2px 9px", borderRadius: 999, border: `1px solid ${COULEUR_STATUT[st]}66`, color: COULEUR_STATUT[st], fontFamily: SA, whiteSpace: "nowrap" }}>{LIBELLES_STATUT[st]}</span>;
}

export default function PrintStudio({ onPage }: { onPage?: (p: string) => void }) {
  const [ent, setEnt] = useState(ENTREPRISES[0].code);
  const E = ENTREPRISES.find(e => e.code === ent)!;
  const [colCle, setColCle] = useState(E.collections[0].cle);
  const col = E.collections.find(c => c.cle === colCle) || E.collections[0];
  const supports = useMemo(() => col.supports(), [col]);
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [valeurs, setValeurs] = useState<Record<string, Record<string, string>>>({});
  const [planche, setPlanche] = useState<{ id: string; q: number }[]>([]);
  const [creations, setCreations] = useState<Creation[]>(() => (typeof window === "undefined" ? [] : lireCreations()));
  const [message, setMessage] = useState("");
  const [vue, setVue] = useState<"galerie" | "planche" | "creations">("galerie");
  const [demandeVocale, setDemandeVocale] = useState<{ demande: string; commandes: boolean } | null>(null);
  // Demande vocale (« prépare les stickers BSH… ») transmise par Bellaïa Voice : entreprise ciblée, rien n'est imprimé.
  useEffect(() => { try { const v = JSON.parse(sessionStorage.getItem("bellaia_print_studio_cible") || "null"); sessionStorage.removeItem("bellaia_print_studio_cible");
    if (v && ENTREPRISES.some(e => e.code === v.entreprise)) { choisirEnt(v.entreprise); setDemandeVocale({ demande: String(v.demande || ""), commandes: !!v.commandes }); } } catch { /* rien */ } }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const tous = useMemo(() => new Map(ENTREPRISES.flatMap(e => e.collections.flatMap(c => c.supports().map(s => [s.id, s] as const)))), []);
  const choisirEnt = (code: string) => { setEnt(code); const e = ENTREPRISES.find(x => x.code === code)!; setColCle(e.collections[0].cle); setOuvert(null); };
  const sel = ouvert ? personnaliser(supports.find(s => s.id === ouvert)!, valeurs[ouvert] || {}) : null;
  const flash = (m: string) => { setMessage(m); setTimeout(() => setMessage(""), 3500); };

  const variante = (s: Support) => {
    const c: Creation = { id: Math.random().toString(36).slice(2, 10), base: s.id, nom: `${s.nom} — variante`, entreprise: s.marque, valeurs: valeurs[s.id] || {}, cree_le: new Date().toISOString() };
    const l = [c, ...creations]; setCreations(l); ecrireCreations(l); flash("Variante enregistrée sur cet appareil (statut inchangé : à vérifier).");
  };
  const ajouterPlanche = (s: Support) => { setPlanche(p => { const i = p.findIndex(x => x.id === s.id); if (i >= 0) { const n = [...p]; n[i] = { ...n[i], q: n[i].q + 1 }; return n; } return [...p, { id: s.id, q: s.forme === "rond" ? 6 : 2 }]; }); flash("Ajouté à la planche A4."); };
  const pagesPlanche = useMemo(() => {
    const cmd = planche.map(p => ({ support: personnaliser(tous.get(p.id)!, valeurs[p.id] || {}), quantite: p.q })).filter(x => x.support);
    return cmd.length ? rendrePlanches(cmd, { largeur: 210, hauteur: 297 }, { traitsCoupe: true, titre: "Bellaïa Print Studio — planche A4" }) : null;
  }, [planche, tous, valeurs]);

  const bouton = (fort = false): React.CSSProperties => ({ minHeight: 42, padding: "0 14px", borderRadius: 12, border: `1px solid ${fort ? C.or : C.ligne}`, background: fort ? `${C.or}22` : "transparent", color: fort ? C.or : C.texte, fontFamily: SA, fontSize: 13 });

  return <div data-test="print-studio" style={{ minHeight: "100%", background: C.fond, color: C.texte, padding: "16px 14px 60px", fontFamily: SA }}>
    <div style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: 28, lineHeight: 1.1 }}>Print Studio</div>
    <div style={{ fontSize: 12.5, color: C.doux, marginTop: 4 }}>Étiquettes, stickers, cartes et packaging. Statuts issus des contrôles automatiques : ni validation graphique, ni impression réelle.</div>

    <div role="tablist" style={{ display: "flex", gap: 8, overflowX: "auto", marginTop: 14, paddingBottom: 4 }}>
      {ENTREPRISES.map(e => <button key={e.code} data-test={`ps-ent-${e.code}`} onClick={() => choisirEnt(e.code)} style={{ ...bouton(e.code === ent), whiteSpace: "nowrap" }}>{e.nom}</button>)}
    </div>
    {E.adulte && <div data-test="ps-adulte" style={{ marginTop: 8, fontSize: 12, color: C.ambre }}>Univers réservé aux adultes, séparé des collections jeunesse. Extérieur des colis toujours neutre.</div>}

    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12, alignItems: "center" }}>
      <select data-test="ps-collection" value={col.cle} onChange={e => { setColCle(e.target.value); setOuvert(null); }} style={{ minHeight: 42, borderRadius: 12, background: C.carte, color: C.texte, border: `1px solid ${C.ligne}`, padding: "0 10px", fontFamily: SA, fontSize: 13, maxWidth: "100%" }}>
        {E.collections.map(c => <option key={c.cle} value={c.cle}>{c.titre}</option>)}
      </select>
      {(["galerie", "planche", "creations"] as const).map(v => <button key={v} data-test={`ps-vue-${v}`} onClick={() => setVue(v)} style={bouton(vue === v)}>{v === "galerie" ? "Galerie" : v === "planche" ? `Planche A4${planche.length ? ` (${planche.reduce((a, p) => a + p.q, 0)})` : ""}` : `Mes créations (${creations.length})`}</button>)}
      {onPage && <button data-test="ps-atelier" onClick={() => onPage("atelier_papeterie")} style={bouton()}>Éditeur libre (atelier papeterie)</button>}
      {onPage && <button data-test="ps-illustrations" onClick={() => onPage("illustrations")} style={bouton()}>Bibliothèque d'illustrations</button>}
    </div>
    {demandeVocale && <div data-test="ps-demande-vocale" style={{ marginTop: 10, padding: "10px 12px", borderRadius: 12, border: `1px solid ${C.ligne}`, fontSize: 12.5, color: C.doux }}>
      Demande vocale : « {demandeVocale.demande} ». Les modèles de {E.nom} sont ouverts ; choisissez les supports puis « Ajouter à la planche A4 ». Rien n'est imprimé ni commandé automatiquement.
      {demandeVocale.commandes && <div style={{ marginTop: 6, color: C.ambre }}>La préparation automatique à partir des commandes n'est pas encore reliée : mission technique à prévoir.</div>}</div>}
    {message && <div data-test="ps-message" style={{ marginTop: 10, fontSize: 13, color: C.vert }}>{message}</div>}

    {vue === "galerie" && !sel && <div data-test="ps-galerie" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 14, marginTop: 16 }}>
      {supports.map(s => { const st = statutDe(personnaliser(s, valeurs[s.id] || {})); return <button key={s.id} data-test={`ps-support-${s.id}`} onClick={() => setOuvert(s.id)} style={{ background: C.carte, border: `1px solid ${C.ligne}`, borderRadius: 14, padding: 10, color: C.texte, textAlign: "left", display: "flex", flexDirection: "column", gap: 8, alignItems: "center" }}>
        <Apercu s={s} largeurPx={s.largeur >= s.hauteur ? 130 : Math.round(130 * s.largeur / s.hauteur)} />
        <div style={{ fontSize: 12.5, width: "100%" }}>{s.nom}</div>
        <div style={{ display: "flex", justifyContent: "space-between", width: "100%", gap: 6, alignItems: "center" }}><span style={{ fontSize: 11, color: C.doux }}>{s.largeur} × {s.hauteur} mm</span><Puce st={st} /></div>
      </button>; })}
    </div>}

    {vue === "galerie" && sel && (() => { const an = controler(sel), st = statutDe(sel); return <div data-test="ps-fiche" style={{ marginTop: 16 }}>
      <button onClick={() => setOuvert(null)} style={bouton()}>← Retour à la galerie</button>
      <div style={{ display: "flex", justifyContent: "center", marginTop: 14 }}><Apercu s={sel} largeurPx={Math.min(340, sel.largeur >= sel.hauteur ? 340 : Math.round(340 * sel.largeur / sel.hauteur))} /></div>
      <div style={{ marginTop: 14, padding: 14, borderRadius: 14, background: C.carte, border: `1px solid ${C.ligne}`, fontSize: 13, lineHeight: 1.6 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}><b style={{ fontSize: 15 }}>{sel.nom}</b><Puce st={st} /></div>
        <div style={{ color: C.doux }}>{E.nom} · {sel.collection} · {sel.largeur} × {sel.hauteur} mm · {sel.categorie.replace(/_/g, " ")} · version {col.version}</div>
        <div data-test="ps-manquants" style={{ marginTop: 8 }}>{an.length ? <><b>Informations manquantes ou à vérifier :</b><ul style={{ margin: "4px 0 0 18px", padding: 0 }}>{an.map((a, i) => <li key={i} style={{ color: a.gravite === "bloquant" ? C.rouge : C.ambre }}>{a.message}</li>)}</ul></> : <span style={{ color: C.vert }}>Aucune anomalie technique. Validation graphique et essai d'impression restent à faire.</span>}</div>
      </div>
      {sel.champs.length > 0 && <div data-test="ps-champs" style={{ marginTop: 14, padding: 14, borderRadius: 14, background: C.carte, border: `1px solid ${C.ligne}` }}>
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Personnalisation</div>
        {sel.champs.map(c => <label key={c.cle} style={{ display: "block", marginBottom: 10, fontSize: 12, color: C.doux }}>{c.libelle}{c.obligatoire ? " *" : ""}{c.source ? <span style={{ display: "block", fontSize: 11 }}>Source : {c.source}</span> : null}
          <input data-test={`ps-champ-${c.cle}`} value={(valeurs[sel.id] || {})[c.cle] ?? c.valeur ?? ""} onChange={e => setValeurs(v => ({ ...v, [sel.id]: { ...(v[sel.id] || {}), [c.cle]: e.target.value } }))}
            style={{ display: "block", width: "100%", marginTop: 4, minHeight: 42, borderRadius: 10, border: `1px solid ${C.ligne}`, background: "rgba(0,0,0,0.25)", color: C.texte, padding: "0 10px", fontSize: 16, fontFamily: SA, boxSizing: "border-box" }} /></label>)}
        <div style={{ fontSize: 11.5, color: C.doux }}>Aucune donnée n'est inventée : les mentions obligatoires (ingrédients, allergènes, dates, conservation) proviennent des fiches validées.</div>
      </div>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}>
        <button data-test="ps-svg" onClick={() => telecharger(`${sel.id}_${col.version}.svg`, rendreSupport(sel))} style={bouton(true)}>Télécharger le SVG modifiable</button>
        <button data-test="ps-imprimeur" onClick={() => telecharger(`${sel.id}_${col.version}_imprimeur.svg`, rendreSupport(sel, { fondPerdu: 3, traitsCoupe: true }))} style={bouton()}>Version imprimeur (fond perdu 3 mm, repères)</button>
        <button data-test="ps-planche" onClick={() => ajouterPlanche(sel)} style={bouton()}>Ajouter à la planche A4</button>
        <button data-test="ps-variante" onClick={() => variante(sel)} style={bouton()}>Créer une variante</button>
      </div>
    </div>; })()}

    {vue === "planche" && <div data-test="ps-vue-planche-contenu" style={{ marginTop: 16 }}>
      {!pagesPlanche ? <div style={{ color: C.doux, fontSize: 13 }}>Ajoutez des supports depuis leur fiche pour composer une planche A4 (impression à domicile, dimensions réelles).</div> : <>
        {planche.map(p => <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, fontSize: 13 }}>
          <span style={{ flex: 1 }}>{tous.get(p.id)?.nom}</span>
          <button onClick={() => setPlanche(l => l.map(x => x.id === p.id ? { ...x, q: Math.max(1, x.q - 1) } : x))} style={bouton()}>−</button><span>{p.q}</span>
          <button onClick={() => setPlanche(l => l.map(x => x.id === p.id ? { ...x, q: x.q + 1 } : x))} style={bouton()}>+</button>
          <button onClick={() => setPlanche(l => l.filter(x => x.id !== p.id))} style={bouton()}>Retirer</button></div>)}
        <div style={{ fontSize: 12, color: C.doux, margin: "6px 0 10px" }}>{pagesPlanche.pages.length} page(s) · taux d'utilisation {Math.round(pagesPlanche.planche.tauxUtilisation * 100)} %{pagesPlanche.planche.nonPlaces.length ? ` · non placés : ${pagesPlanche.planche.nonPlaces.map(n => n.id).join(", ")}` : ""}</div>
        {pagesPlanche.pages.map((pg, i) => <div key={i} style={{ marginBottom: 12, background: "#fff", borderRadius: 6, overflow: "hidden", maxWidth: 420 }} dangerouslySetInnerHTML={{ __html: pg.replace(/width="210mm" height="297mm"/, 'width="100%" height="auto"') }} />)}
        <button data-test="ps-planche-svg" onClick={() => pagesPlanche.pages.forEach((pg, i) => telecharger(`planche_A4_${i + 1}.svg`, pg))} style={bouton(true)}>Télécharger la planche (SVG, échelle réelle)</button>
      </>}
    </div>}

    {vue === "creations" && <div data-test="ps-creations" style={{ marginTop: 16, fontSize: 13 }}>
      {!creations.length ? <div style={{ color: C.doux }}>Aucune création enregistrée sur cet appareil.</div> : creations.map(c => <div key={c.id} style={{ padding: 12, borderRadius: 12, background: C.carte, border: `1px solid ${C.ligne}`, marginBottom: 8 }}>
        <div>{c.nom}</div><div style={{ fontSize: 11.5, color: C.doux }}>{c.entreprise} · créée le {new Date(c.cree_le).toLocaleDateString("fr-FR")} · conservée sur cet appareil</div></div>)}
    </div>}
  </div>;
}
