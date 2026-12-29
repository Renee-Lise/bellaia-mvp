// ═══════════════════════════════════════════════════════════
// Food › Pilotage des fiches : état réel de chaque recette, manques, validations, potentiel et rentabilité.
// Lecture seule, sauf les étiquettes de pilotage (ajout/retrait réversibles). Rien n'est publié, validé ni chiffré ici.
// Règle réseau : une panne n'est jamais affichée comme « 0 » ; les dernières données connues restent visibles, datées.
// ═══════════════════════════════════════════════════════════
import React, { useEffect, useMemo, useState } from "react";
import { sbFoodGetStrict, sbFoodPatch } from "./foodApi";
import { analyserRecette, ALLERGENES } from "../../lib/allergenes";
import {
  resumeDepuisDb, diagnostic, rubriquesDe, validationsNecessaires, potentielCommercial, rentabilite, tagsApres, csvPilotage, normaliser,
  ETATS, UNIVERS, RUBRIQUES, POTENTIELS, ETIQUETTES_PILOTAGE, ALTERNATIVES_GELATINE, contientGelatine,
  type LigneRecetteDb, type LigneCatalogueDb, type Etat, type Univers, type Potentiel, type EtiquettePilotage,
} from "./finalisationFiches";

const SA = "system-ui, -apple-system, sans-serif";
const C = { card: "rgba(255,255,255,0.05)", ligne: "rgba(255,255,255,0.12)", texte: "#f1ece0", doux: "rgba(241,236,224,0.62)", or: "#c9a96e", ok: "#4ade80", rouge: "#f87171", orange: "#fb923c" };
const bouton = (fort = false, c = C.or): React.CSSProperties => ({ minHeight: 44, padding: "8px 12px", borderRadius: 12, border: `1px solid ${fort ? c : C.ligne}`, background: fort ? `${c}22` : C.card, color: fort ? c : C.texte, fontSize: 14, fontWeight: 700, fontFamily: SA, cursor: "pointer" });
const champ: React.CSSProperties = { minHeight: 44, padding: "6px 8px", borderRadius: 10, border: `1px solid ${C.ligne}`, background: "rgba(0,0,0,0.25)", color: C.texte, fontSize: 16, fontFamily: SA, width: "100%", boxSizing: "border-box" };
const carte: React.CSSProperties = { background: C.card, border: `1px solid ${C.ligne}`, borderRadius: 14, padding: 12 };
const COULEUR_ETAT: Record<Etat, string> = { prete: C.ok, validee: C.ok, validation_finale: C.or, cout_a_calculer: C.or, attente_validation_sanitaire: C.orange, a_tester: C.or, complete_a_verifier: C.or, incomplete: C.doux, attente_validation_alimentaire: C.orange, archivee_non_eligible: C.rouge };
const CLE_CACHE = "bellaia:pilotageFiches:v1";
const COLONNES = "id,nom,statut,categorie,sous_cat,tags,ingredients,etapes,rendement,nb_parts,temps_prepa,temps_cuisson,temperature,conservation,allergenes,prix_revient,cout_matiere,prix_conseille,validee_le";
const pct = (n: number | null) => (n == null ? "—" : `${n.toLocaleString("fr-FR")} %`);
const eur = (n: number | null) => (n == null ? "—" : n.toLocaleString("fr-FR", { style: "currency", currency: "EUR" }));

type Donnees = { recettes: LigneRecetteDb[]; catalogue: LigneCatalogueDb[]; le: string };

export default function PilotageFiches() {
  const [d, setD] = useState<Donnees | null>(() => { try { const c = localStorage.getItem(CLE_CACHE); return c ? JSON.parse(c) : null; } catch { return null; } });
  const [erreur, setErreur] = useState<string | null>(null);
  const [chargement, setChargement] = useState(false);
  const [q, setQ] = useState(""); const [univers, setUnivers] = useState<Univers | "">(""); const [rubrique, setRubrique] = useState(""); const [etat, setEtat] = useState<Etat | "">(""); const [potentiel, setPotentiel] = useState<Potentiel | "">(""); const [enVente, setEnVente] = useState(false);
  const [limite, setLimite] = useState(40); const [ouvert, setOuvert] = useState<string | null>(null); const [choix, setChoix] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null); const [action, setAction] = useState<EtiquettePilotage>("pilotage:priorite");

  async function charger() {
    setChargement(true); setErreur(null);
    try {
      const [r, c] = await Promise.all([sbFoodGetStrict<LigneRecetteDb>("food_recettes", `select=${COLONNES}&order=nom.asc&limit=2000`), sbFoodGetStrict<LigneCatalogueDb>("catalogue_produits", "select=recette_id,visible_client,prix,metadata&recette_id=not.is.null&limit=2000")]);
      if (!r.ok || !c.ok) { setErreur(`Données indisponibles (${!r.ok ? "recettes" : "catalogue"} : ${(!r.ok ? r.statut : c.statut) || "serveur injoignable"}). Les dernières données connues restent affichées ; rien n'a été modifié.`); return; }
      const n: Donnees = { recettes: r.lignes, catalogue: c.lignes, le: new Date().toISOString() };
      setD(n); try { localStorage.setItem(CLE_CACHE, JSON.stringify(n)); } catch { /* stockage plein : sans incidence */ }
    } catch { setErreur("Serveur injoignable : les dernières données connues restent affichées."); }
    finally { setChargement(false); }
  }
  useEffect(() => { charger(); }, []);

  const lignes = useMemo(() => (d?.recettes || []).map(row => {
    const r = resumeDepuisDb(row, d!.catalogue); const g = diagnostic(r); const rub = rubriquesDe(r);
    const uni = Array.from(new Set(rub.map(x => x.univers)));
    const prod = d!.catalogue.filter(p => p.recette_id === row.id);
    const prixCat = prod.find(p => p.visible_client && typeof p.prix === "number")?.prix ?? null;
    const masque = prod.find(p => p.metadata?.masquage)?.metadata?.masquage?.motif || null;
    return { row, r, g, rub, uni, pot: potentielCommercial(r, g, uni.length), rent: rentabilite(row, prixCat), masque };
  }).sort((a, b) => a.g.priorite - b.g.priorite || a.row.nom.localeCompare(b.row.nom, "fr")), [d]);

  const filtrees = useMemo(() => { const n = normaliser(q).trim(); return lignes.filter(l =>
    (!n || normaliser(l.row.nom).includes(n)) && (!univers || l.uni.includes(univers)) && (!rubrique || l.rub.some(x => x.cle === rubrique))
    && (!etat || l.g.etat === etat) && (!potentiel || l.pot.niveau === potentiel) && (!enVente || l.r.enVente)); }, [lignes, q, univers, rubrique, etat, potentiel, enVente]);
  const compte = useMemo(() => { const c: Record<string, number> = {}; for (const l of lignes) c[l.g.etat] = (c[l.g.etat] || 0) + 1; return c; }, [lignes]);

  async function etiqueter(ajouter: boolean) {
    const cibles = lignes.filter(l => choix.includes(l.row.id));
    if (!cibles.length) return;
    if (!window.confirm(`${ajouter ? "Ajouter" : "Retirer"} l'étiquette « ${ETIQUETTES_PILOTAGE[action]} » sur ${cibles.length} recette(s) ? Aucune autre donnée n'est modifiée ; l'opération est réversible.`)) return;
    let ok = 0, ko = 0, inchange = 0;
    for (const l of cibles) {
      const t = tagsApres(l.row.tags, action, ajouter);
      if (!t) { inchange++; continue; }
      const res = await sbFoodPatch("food_recettes", l.row.id, { tags: t });
      if (res.ok) { ok++; l.row.tags = t; } else ko++;
    }
    setMessage(`${ok} recette(s) mise(s) à jour, ${inchange} déjà dans cet état${ko ? `, ${ko} échec(s) (rien d'autre modifié)` : ""}.`);
    setChoix([]); if (ok) charger();
  }
  function exporter() {
    const contenu = csvPilotage(filtrees.map(l => ({ id: l.row.id, nom: l.row.nom, univers: l.uni, rubriques: l.rub.map(x => x.libelle), ...l.g, potentiel: POTENTIELS[l.pot.niveau], marge: l.rent.margePct == null ? l.rent.raison : pct(l.rent.margePct) })));
    const url = URL.createObjectURL(new Blob(["\ufeff" + contenu], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = `pilotage-fiches-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  const allergenesSuspectes = (row: LigneRecetteDb) => {
    const ings = (Array.isArray(row.ingredients) ? row.ingredients : []).map((i: any) => ({ nom: typeof i === "object" ? String(i?.nom || "") : String(i) }));
    const a = analyserRecette(ings);
    return a.allergenes.filter(x => x.raisons.some(m => /évoque/.test(m))).map(x => ALLERGENES.find(y => y.code === x.code)?.libelle || x.code);
  };

  return (
    <div data-testid="pilotage-fiches" style={{ fontFamily: SA, color: C.texte, display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ fontSize: 13, color: C.doux, lineHeight: 1.5 }}>État réel de chaque fiche technique : première étape non franchie, sans rien supposer. Lecture seule ; seules les étiquettes de pilotage peuvent être ajoutées ou retirées. Aucune publication, aucune validation automatique, aucun prix inventé.</div>
      {erreur && <div data-testid="pilotage-erreur" style={{ ...carte, borderColor: C.orange, color: C.orange, fontSize: 13 }}>⚠️ {erreur}</div>}
      {d && <div style={{ fontSize: 12, color: C.doux }}>Données du {new Date(d.le).toLocaleString("fr-FR")} · {lignes.length} recettes {chargement ? "· actualisation…" : ""} <button style={{ ...bouton(), minHeight: 32, padding: "2px 10px", fontSize: 12 }} onClick={charger}>Actualiser</button></div>}
      {!d && !erreur && <div style={carte}>Chargement…</div>}

      <div data-testid="pilotage-synthese" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 8 }}>
        {(Object.keys(ETATS) as Etat[]).map(e => <button key={e} data-testid={`pilotage-etat-${e}`} onClick={() => setEtat(etat === e ? "" : e)} style={{ ...carte, textAlign: "left", cursor: "pointer", borderColor: etat === e ? COULEUR_ETAT[e] : C.ligne }}>
          <div style={{ fontSize: 22, fontWeight: 800, color: COULEUR_ETAT[e] }}>{d ? compte[e] || 0 : "—"}</div><div style={{ fontSize: 12, color: C.doux }}>{ETATS[e]}</div></button>)}
      </div>

      <div style={{ ...carte, display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))", gap: 8 }}>
        <input data-testid="pilotage-recherche" style={champ} placeholder="Rechercher une recette" value={q} onChange={e => setQ(e.target.value)} />
        <select data-testid="pilotage-univers" style={champ} value={univers} onChange={e => { setUnivers(e.target.value as any); setRubrique(""); }}><option value="">Tous les univers</option>{(Object.keys(UNIVERS) as Univers[]).map(u => <option key={u} value={u}>{UNIVERS[u]}</option>)}</select>
        <select data-testid="pilotage-rubrique" style={champ} value={rubrique} onChange={e => setRubrique(e.target.value)}><option value="">Toutes les rubriques</option>{RUBRIQUES.filter(x => !univers || x.univers === univers).map(x => <option key={x.cle} value={x.cle}>{UNIVERS[x.univers]} · {x.libelle}</option>)}</select>
        <select data-testid="pilotage-filtre-etat" style={champ} value={etat} onChange={e => setEtat(e.target.value as any)}><option value="">Tous les états</option>{(Object.keys(ETATS) as Etat[]).map(x => <option key={x} value={x}>{ETATS[x]}</option>)}</select>
        <select data-testid="pilotage-potentiel" style={champ} value={potentiel} onChange={e => setPotentiel(e.target.value as any)}><option value="">Tout potentiel</option>{(Object.keys(POTENTIELS) as Potentiel[]).map(x => <option key={x} value={x}>{POTENTIELS[x]}</option>)}</select>
        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14 }}><input type="checkbox" checked={enVente} onChange={e => setEnVente(e.target.checked)} /> Déjà en vente</label>
      </div>

      <div style={{ ...carte, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        <span style={{ fontSize: 13, color: C.doux }}>{filtrees.length} résultat(s) · {choix.length} sélectionnée(s)</span>
        <button style={bouton()} onClick={() => setChoix(Array.from(new Set([...choix, ...filtrees.slice(0, limite).map(l => l.row.id)])))}>Tout sélectionner (affichées)</button>
        {choix.length > 0 && <button style={bouton()} onClick={() => setChoix([])}>Désélectionner</button>}
        <select data-testid="pilotage-action" style={{ ...champ, width: "auto" }} value={action} onChange={e => setAction(e.target.value as EtiquettePilotage)}>{(Object.keys(ETIQUETTES_PILOTAGE) as EtiquettePilotage[]).map(k => <option key={k} value={k}>{ETIQUETTES_PILOTAGE[k]}</option>)}</select>
        <button data-testid="pilotage-ajouter" style={bouton(true)} disabled={!choix.length} onClick={() => etiqueter(true)}>Étiqueter</button>
        <button data-testid="pilotage-retirer" style={bouton()} disabled={!choix.length} onClick={() => etiqueter(false)}>Retirer l'étiquette</button>
        <button data-testid="pilotage-export" style={bouton()} onClick={exporter}>⬇︎ Exporter (CSV)</button>
      </div>
      {message && <div data-testid="pilotage-message" style={{ ...carte, borderColor: C.ok, color: C.ok, fontSize: 13 }}>{message}</div>}

      {filtrees.slice(0, limite).map(l => {
        const o = ouvert === l.row.id; const etiquettes = (l.row.tags || []).filter(t => t.startsWith("pilotage:"));
        return <div key={l.row.id} data-testid="pilotage-ligne" style={{ ...carte, borderLeft: `4px solid ${COULEUR_ETAT[l.g.etat]}` }}>
          <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
            <input type="checkbox" aria-label={`Sélectionner ${l.row.nom}`} style={{ width: 22, height: 22, marginTop: 2 }} checked={choix.includes(l.row.id)} onChange={e => setChoix(e.target.checked ? [...choix, l.row.id] : choix.filter(x => x !== l.row.id))} />
            <button onClick={() => setOuvert(o ? null : l.row.id)} style={{ flex: 1, textAlign: "left", background: "none", border: "none", color: C.texte, padding: 0, cursor: "pointer", fontFamily: SA }}>
              <div style={{ fontWeight: 800, fontSize: 15 }}>{l.row.nom}{l.g.base ? <span style={{ color: C.doux, fontWeight: 400 }}> · base</span> : null}{l.r.enVente ? <span style={{ color: C.ok, fontWeight: 400 }}> · en vente</span> : null}{l.masque ? <span style={{ color: C.orange, fontWeight: 400 }}> · masquée</span> : null}</div>
              <div style={{ fontSize: 12, color: C.doux, marginTop: 2 }}>{l.uni.map(u => UNIVERS[u]).join(", ") || "Univers à définir"} · {l.rub.map(x => x.libelle).join(", ") || l.row.categorie || "catégorie à définir"}</div>
              <div style={{ fontSize: 13, marginTop: 4 }}><span style={{ color: COULEUR_ETAT[l.g.etat], fontWeight: 700 }}>{ETATS[l.g.etat]}</span> · priorité {l.g.priorite} · potentiel {POTENTIELS[l.pot.niveau].toLowerCase()} · {l.rent.statut === "calculee" ? `marge ${pct(l.rent.margePct)}` : `rentabilité : ${l.rent.raison}`}</div>
              {etiquettes.length > 0 && <div style={{ fontSize: 12, color: C.or, marginTop: 2 }}>{etiquettes.map(t => ETIQUETTES_PILOTAGE[t as EtiquettePilotage] || t).join(" · ")}</div>}
            </button>
          </div>
          {o && <div data-testid="pilotage-detail" style={{ marginTop: 10, fontSize: 13, lineHeight: 1.55, display: "grid", gap: 6 }}>
            {l.masque && <div style={{ color: C.orange }}>Masquée du catalogue client : {l.masque} (réversible).</div>}
            <div><b>Informations manquantes :</b> {l.g.manques.join(", ") || "aucune"}</div>
            <div><b>Validations nécessaires :</b><ol style={{ margin: "4px 0 0 18px", padding: 0 }}>{validationsNecessaires(l.g).map(v => <li key={v}>{v}</li>)}</ol></div>
            {l.g.restrictions.length > 0 && <div style={{ color: C.orange }}><b>Restrictions :</b> {l.g.restrictions.map(x => x.motif).join(" ; ")}</div>}
            {l.g.risque && <div><b>Point sanitaire :</b> {l.g.risque}</div>}
            {contientGelatine(l.r.texte) && <div data-testid="pilotage-gelatine"><b>Alternatives à la gélatine (à tester, aucun remplacement automatique) :</b><ul style={{ margin: "4px 0 0 18px", padding: 0 }}>{ALTERNATIVES_GELATINE.map(a => <li key={a.nom}>{a.nom} — {a.usage} ; {a.attention}</li>)}</ul></div>}
            <div><b>Potentiel commercial :</b> {POTENTIELS[l.pot.niveau]} — {l.pot.raison}</div>
            <div><b>Coût et rentabilité :</b> coût/portion {eur(l.rent.coutPortion)} · prix {eur(l.rent.prixVente)} · {l.rent.margePct == null ? `non calculable (${l.rent.raison})` : `marge ${pct(l.rent.margePct)} (${l.rent.raison})`}</div>
            <div><b>Allergènes enregistrés :</b> {(l.row.allergenes || []).join(", ") || "aucun confirmé"} · <b>suspectés d'après les noms d'ingrédients (à confirmer) :</b> {allergenesSuspectes(l.row).join(", ") || "aucun repéré — ce n'est pas une absence vérifiée"}</div>
          </div>}
        </div>;
      })}
      {filtrees.length > limite && <button style={bouton()} onClick={() => setLimite(limite + 40)}>Afficher 40 de plus ({filtrees.length - limite} restantes)</button>}
    </div>
  );
}
