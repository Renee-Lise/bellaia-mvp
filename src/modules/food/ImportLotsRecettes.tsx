"use client";
// ═══════════════════════════════════════════════════════════
// Lots de recettes structurés — complément de l'Atelier d'import (même espace, même table food_recettes).
// Sources acceptées : lot préparé (JSON), tableau (CSV exporté d'Excel), texte dicté (micro du clavier iPhone).
// Aperçu obligatoire → contrôles (produits exclus, points à vérifier, lacunes) → doublons → import idempotent
// en BROUILLON PRIVÉ (RLS fondatrice). Aucune IA, aucun prix, aucune publication, aucun catalogue modifié.
// Si les recettes existantes ne peuvent pas être lues, l'import est bloqué (jamais de doublon « à l'aveugle »).
// ═══════════════════════════════════════════════════════════
import React, { useRef, useState } from "react";
import { getRecettesFoodAvecDiagnostic } from "./foodApi";
import { lireLot, depuisCSV, depuisTexte, planImport, versRecette, mettreAEchelle, type Lot, type Decision, type Existante } from "./lotsRecettes";
import { executerImport } from "./importExecution";
import { ideeVariante, sourceDe } from "./bibliothequeCulinaire";
import type { Recette } from "./foodTypes";

const SA = "system-ui, -apple-system, sans-serif";
const C = { card: "rgba(255,255,255,0.05)", ligne: "rgba(255,255,255,0.12)", texte: "#f1ece0", doux: "rgba(241,236,224,0.62)", or: "#c9a96e", ok: "#4ade80", rouge: "#f87171", orange: "#fb923c" };
const bouton = (fort = false, c = C.or): React.CSSProperties => ({ minHeight: 48, padding: "10px 12px", borderRadius: 12, border: `1px solid ${fort ? c : C.ligne}`, background: fort ? `${c}22` : C.card, color: fort ? c : C.texte, fontSize: 14, fontWeight: 800, fontFamily: SA, cursor: "pointer" });
const carte: React.CSSProperties = { background: C.card, border: `1px solid ${C.ligne}`, borderRadius: 14, padding: 12 };
const ACTIONS: Record<Decision["action"], [string, string]> = { creer: ["À créer (brouillon)", C.ok], deja_importee: ["Déjà importée", C.doux], rattacher: ["Rattachée sans écrasement", "#7dd3fc"], idee_variante: ["Idée de variante", C.or], a_arbitrer: ["Doublon à arbitrer", C.orange], refusee: ["Refusée (non éligible)", C.rouge] };
const LIMITE = 1000; // même limite que la lecture des recettes (foodApi)

export default function ImportLotsRecettes() {
  const [ouvert, setOuvert] = useState(false);
  const [lots, setLots] = useState<Lot[]>([]);
  const [plan, setPlan] = useState<Decision[] | null>(null);
  const [blocage, setBlocage] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [dicte, setDicte] = useState("");
  const [occupe, setOccupe] = useState(false);
  const [detail, setDetail] = useState<string | null>(null);
  const [portions, setPortions] = useState<Record<string, number>>({});
  const [existantes, setExistantes] = useState<Recette[]>([]);
  const refJson = useRef<HTMLInputElement>(null), refCsv = useRef<HTMLInputElement>(null);

  async function analyser(nouveaux: Lot[]) {
    setOccupe(true); setMessage(null);
    const tous = [...lots.filter(l => !nouveaux.some(n => n.lot === l.lot)), ...nouveaux];
    const { recettes, diagnostic } = await getRecettesFoodAvecDiagnostic();
    const bloc = diagnostic ? `Recettes existantes indisponibles (${diagnostic.slice(0, 120)}) : import bloqué pour éviter tout doublon.`
      : recettes.length >= LIMITE ? `Plus de ${LIMITE} recettes : contrôle des doublons incomplet, import bloqué.` : null;
    const exist: Existante[] = recettes.map(r => ({ id: r.id, nom: r.nom, statut: r.statut, tags: r.tags, notes: r.notes, ingredients: r.ingredients }));
    setExistantes(recettes); setLots(tous); setPlan(planImport(tous, exist)); setBlocage(bloc); setOccupe(false);
  }
  async function fichiers(fs: FileList | null, type: "json" | "csv") {
    if (!fs?.length) return;
    try {
      const lus: Lot[] = [];
      for (const f of Array.from(fs)) { const t = await f.text(); lus.push(type === "json" ? lireLot(t) : depuisCSV(t, f.name.replace(/\.[^.]+$/, "").slice(0, 20).toUpperCase())); }
      await analyser(lus);
    } catch (e: any) { setMessage(`Fichier refusé : ${e?.message || e}`); }
  }
  async function analyserDicte() {
    try { const r = depuisTexte(dicte, `DICTEE-${new Date().toISOString().slice(0, 16).replace(/\D/g, "")}`); await analyser([{ lot: "DICTEE", recettes: [r] }]); }
    catch (e: any) { setMessage(`Texte refusé : ${e?.message || e}`); }
  }
  async function importer() {
    if (!plan || blocage) return;
    const a = plan.filter(d => d.action === "creer"), ra = plan.filter(d => d.action === "rattacher"), va = plan.filter(d => d.action === "idee_variante");
    if (!(a.length + ra.length + va.length) || !window.confirm(`Importer ${a.length} fiche(s) en brouillon privé « à valider »${ra.length ? `, rattacher ${ra.length} fiche(s) existante(s) sans écrasement` : ""}${va.length ? `, garder ${va.length} variante(s) comme idée(s)` : ""} ? Rien ne sera publié ni mis en vente.`)) return;
    setOccupe(true);
    const idees = va.map(d => { const s = sourceDe(lots, d.ref)!; const de = sourceDe(lots, d.variante_de || ""); return ideeVariante(s.r, s.lot, { ref: d.variante_de || "", titre: de?.r.titre || d.variante_de || "" }); });
    const b = await executerImport(plan, lots, existantes, idees.length ? { idees, veille: [] } : undefined);
    setOccupe(false);
    setMessage(`${b.crees} fiche(s) créée(s) en brouillon privé${b.rattachees ? `, ${b.rattachees} rattachement(s)` : ""}${b.idees ? `, ${b.idees} idée(s) de variante` : ""}${b.echecs.length ? ` · ${b.echecs.length} échec(s) : ${b.echecs.slice(0, 3).join(" ; ")}` : ""}. Nouvelle vérification…`);
    await analyser([]);
  }

  const compte = (a: Decision["action"]) => plan?.filter(d => d.action === a).length || 0;
  if (!ouvert) return <button data-testid="lots-ouvrir" style={{ ...bouton(), width: "100%", textAlign: "left" }} onClick={() => setOuvert(true)}>🧾 Lots de recettes structurés<br /><span style={{ fontSize: 11, color: C.doux, fontWeight: 600 }}>lot préparé, tableau Excel (CSV), texte dicté · aperçu, contrôles, doublons</span></button>;

  return (
    <div data-testid="lots-recettes" style={{ ...carte, display: "flex", flexDirection: "column", gap: 10, fontFamily: SA, color: C.texte }}>
      <b>🧾 Lots de recettes structurés</b>
      <div style={{ fontSize: 12, color: C.doux, lineHeight: 1.5 }}>Import en brouillon privé uniquement. Porc, alcool, canard et foie gras sont refusés ; vanille, gélatine, vinaigres, sauces et décors sont signalés « à vérifier ». Quantités, rendements, prix et conservations inconnus restent inconnus.</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <button data-testid="lots-json" style={bouton()} disabled={occupe} onClick={() => refJson.current?.click()}>Lot préparé (JSON)</button>
        <button data-testid="lots-csv" style={bouton()} disabled={occupe} onClick={() => refCsv.current?.click()}>Tableau (CSV, Excel)</button>
      </div>
      <input ref={refJson} data-testid="lots-json-input" type="file" multiple hidden accept=".json,application/json" onChange={e => { fichiers(e.target.files, "json"); e.target.value = ""; }} />
      <input ref={refCsv} data-testid="lots-csv-input" type="file" multiple hidden accept=".csv,text/csv" onChange={e => { fichiers(e.target.files, "csv"); e.target.value = ""; }} />
      <div style={{ fontSize: 11, color: C.doux }}>Excel : Fichier › Exporter › CSV, colonnes titre ; composant ; ingredient ; quantite ; unite. Photos et PDF : boutons de l'atelier ci-dessus (transcription manuelle, sans IA payante).</div>
      <textarea data-testid="lots-dicte" value={dicte} onChange={e => setDicte(e.target.value)} rows={4} placeholder={"Texte dicté : titre, puis « 200 g de farine », « 3 œufs »…, puis « Étapes » et une étape par ligne"} style={{ background: "rgba(255,255,255,0.07)", border: `1px solid ${C.ligne}`, borderRadius: 10, padding: 10, color: "#fff", fontSize: 16, fontFamily: SA, width: "100%", boxSizing: "border-box" }} />
      <button data-testid="lots-dicte-analyser" style={bouton()} disabled={occupe || !dicte.trim()} onClick={analyserDicte}>Analyser le texte dicté</button>
      {message && <div data-testid="lots-message" style={{ fontSize: 13, color: C.orange }}>{message}</div>}
      {occupe && <div style={{ fontSize: 13, color: C.doux }}>Vérification…</div>}

      {plan && (<>
        <div data-testid="lots-resume" style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {(Object.keys(ACTIONS) as Decision["action"][]).map(a => <span key={a} style={{ fontSize: 12, border: `1px solid ${ACTIONS[a][1]}`, color: ACTIONS[a][1], borderRadius: 99, padding: "3px 9px" }}>{ACTIONS[a][0]} : {compte(a)}</span>)}
        </div>
        {blocage && <div data-testid="lots-blocage" style={{ fontSize: 13, color: C.rouge }}>{blocage}</div>}
        <button data-testid="lots-importer" style={bouton(true, C.ok)} disabled={occupe || !!blocage || !(compte("creer") + compte("rattacher") + compte("idee_variante"))} onClick={importer}>Importer {compte("creer")} fiche(s) en brouillon privé{compte("rattacher") ? ` · ${compte("rattacher")} rattachement(s)` : ""}</button>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 520, overflowY: "auto" }}>
          {plan.map((d, i) => {
            const [lib, coul] = ACTIONS[d.action];
            const lot = lots.find(l => l.recettes.some(r => r.ref_import === d.ref)); const r = lot?.recettes.find(x => x.ref_import === d.ref);
            const fiche = r && lot ? versRecette(r, lot.lot) : null; const p = portions[d.ref];
            const ech = fiche && p ? mettreAEchelle(fiche as any, p) : null;
            return (
              <div key={d.ref + i} data-testid={`lot-${d.ref}`} style={{ border: `1px solid ${C.ligne}`, borderRadius: 10, padding: 8, fontSize: 13 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, cursor: "pointer" }} onClick={() => setDetail(detail === d.ref ? null : d.ref)}>
                  <span><b>{d.titre}</b> <span style={{ color: C.doux, fontSize: 11 }}>{d.ref}</span></span><span style={{ color: coul, fontSize: 12, whiteSpace: "nowrap" }}>{lib}</span>
                </div>
                <div style={{ fontSize: 11, color: C.doux }}>{d.motif}</div>
                {d.constats.filter(c => c.niveau !== "lacune").map((c, k) => <div key={k} style={{ fontSize: 12, color: c.niveau === "exclu" ? C.rouge : C.orange }}>{c.niveau === "exclu" ? "⛔" : "⚠"} {c.message}{c.ingredient ? ` — ${c.ingredient}` : ""}</div>)}
                {detail === d.ref && fiche && (
                  <div data-testid="lot-detail" style={{ marginTop: 6, display: "flex", flexDirection: "column", gap: 4 }}>
                    {d.constats.filter(c => c.niveau === "lacune").map((c, k) => <div key={k} style={{ fontSize: 12, color: C.doux }}>• {c.message}</div>)}
                    <label style={{ fontSize: 12 }}>Portions souhaitées : <input data-testid="lot-portions" type="number" min={1} value={p || ""} onChange={e => setPortions({ ...portions, [d.ref]: Number(e.target.value) || 0 })} style={{ width: 70, fontSize: 16 }} /></label>
                    {ech && !ech.calculable && <div data-testid="lot-echelle-motif" style={{ fontSize: 12, color: C.orange }}>{ech.motif}</div>}
                    {(ech?.lignes || (fiche.ingredients || []).map(x => ({ nom: x.nom, unite: x.unite, quantite: /INCONNUE/.test(x.notes || "") ? null : x.quantite }))).map((l, k) =>
                      <div key={k} style={{ fontSize: 12 }}>{l.quantite == null ? <span style={{ color: C.orange }}>? (inconnue)</span> : `${l.quantite} ${l.unite}`} — {l.nom}</div>)}
                  </div>)}
              </div>);
          })}
        </div>
      </>)}
    </div>
  );
}
