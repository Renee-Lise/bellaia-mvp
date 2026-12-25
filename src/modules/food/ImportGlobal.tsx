"use client";
// ═══════════════════════════════════════════════════════════
// Import global de la bibliothèque culinaire — UN fichier (paquet global) ou plusieurs fichiers mélangés,
// UN aperçu, UNE confirmation. Recettes en brouillon privé, rattachements sans écrasement, idées (variantes,
// adaptations) et veille dans l'espace séparé. Bloqué si les recettes existantes ne peuvent pas être lues.
// ═══════════════════════════════════════════════════════════
import React, { useRef, useState } from "react";
import { getRecettesFoodAvecDiagnostic } from "./foodApi";
import { lireFichier, reunir, planGlobal, texteUnivers, type Paquet, type PlanGlobal } from "./bibliothequeCulinaire";
import { executerImport } from "./importExecution";
import { lireMemoire } from "./inspirationLocale";
import type { Decision } from "./lotsRecettes";
import type { Recette } from "./foodTypes";

const SA = "system-ui, -apple-system, sans-serif";
const C = { card: "rgba(255,255,255,0.05)", ligne: "rgba(255,255,255,0.12)", texte: "#f1ece0", doux: "rgba(241,236,224,0.62)", or: "#c9a96e", ok: "#4ade80", rouge: "#f87171", orange: "#fb923c", bleu: "#7dd3fc" };
const bouton = (fort = false, c = C.or): React.CSSProperties => ({ minHeight: 48, padding: "10px 12px", borderRadius: 12, border: `1px solid ${fort ? c : C.ligne}`, background: fort ? `${c}22` : C.card, color: fort ? c : C.texte, fontSize: 14, fontWeight: 800, fontFamily: SA, cursor: "pointer" });
const carte: React.CSSProperties = { background: C.card, border: `1px solid ${C.ligne}`, borderRadius: 14, padding: 12 };
const LIMITE = 1000;
const LIB: Record<Decision["action"], [string, string]> = { creer: ["À créer (brouillon privé)", C.ok], rattacher: ["Rattachées sans écrasement", C.bleu], idee_variante: ["Idées de variante", C.or],
  a_arbitrer: ["Doublons à arbitrer", C.orange], refusee: ["Refusées (non éligibles)", C.rouge], deja_importee: ["Déjà importées", C.doux] };
const BOISSON_LIB: Record<string, string> = { mocktail: "cocktails sans alcool", smoothie: "smoothie(s)", milkshake: "milkshake(s)", boisson: "boisson(s)", jus: "jus", cocktail: "cocktails", the_glace: "thé(s) glacé(s)" };

export default function ImportGlobal() {
  const [ouvert, setOuvert] = useState(false);
  const [paquet, setPaquet] = useState<Paquet | null>(null);
  const [plan, setPlan] = useState<PlanGlobal | null>(null);
  const [existantes, setExistantes] = useState<Recette[]>([]);
  const [blocage, setBlocage] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false);
  const [vue, setVue] = useState<Decision["action"] | null>(null);
  const ref = useRef<HTMLInputElement>(null);

  async function analyser(p: Paquet) {
    setOccupe(true);
    const { recettes, diagnostic } = await getRecettesFoodAvecDiagnostic();
    setBlocage(diagnostic ? `Recettes existantes indisponibles (${diagnostic.slice(0, 120)}) : import bloqué pour éviter tout doublon.`
      : recettes.length >= LIMITE ? `Plus de ${LIMITE} recettes : contrôle des doublons incomplet, import bloqué.` : null);
    setExistantes(recettes); setPaquet(p);
    setPlan(planGlobal(p, recettes.map(r => ({ id: r.id, nom: r.nom, statut: r.statut, tags: r.tags, notes: r.notes, ingredients: r.ingredients })), lireMemoire()));
    setOccupe(false);
  }
  async function fichiers(fs: FileList | null) {
    if (!fs?.length) return; setMessage(null);
    const lus: Paquet[] = []; const refus: string[] = [];
    for (const f of Array.from(fs)) { try { lus.push(lireFichier(await f.text())); } catch (e: any) { refus.push(`${f.name} : ${e?.message || e}`); } }
    if (refus.length) setMessage(`Fichier(s) refusé(s) : ${refus.join(" ; ")}`);
    if (lus.length) await analyser(reunir(paquet ? [paquet, ...lus] : lus));
  }
  async function toutImporter() {
    if (!plan || !paquet || blocage) return;
    const c = plan.compteurs;
    const resume = `${c.creer} fiche(s) en brouillon privé, ${c.rattacher} rattachement(s) sans écrasement, ${c.ideesNouvelles} idée(s) et ${c.veilleNouvelle} observation(s) de veille`;
    if (!window.confirm(`Importer : ${resume} ?\n\nRien n'est publié, aucun prix ni catalogue n'est modifié. Les refusées et les doublons à arbitrer ne sont pas importés.`)) return;
    setOccupe(true);
    const nouvellesIdees = plan.idees.filter(i => !lireMemoire().idees.some(x => x.ref === i.ref));
    const b = await executerImport(plan.decisions, paquet.lots, existantes, { idees: nouvellesIdees, veille: plan.veille });
    setMessage(`${b.crees} fiche(s) créée(s), ${b.rattachees} rattachement(s), ${b.idees} idée(s) et ${b.veille} observation(s) ajoutée(s)${b.copieLocale ? "" : " (copie locale impossible : stockage plein ou privé)"}${b.serveur === "enregistre" ? " · idées et veille enregistrées sur votre espace privé (serveur)" : b.serveur === "copie_appareil" ? ` · idées et veille gardées sur cet appareil (${b.raisonServeur}), envoi à la prochaine ouverture` : ""}${b.rattachementsNonFaits.length ? ` · rattachements NON faits : ${b.rattachementsNonFaits.join(", ")}` : ""}${b.echecs.length ? ` · ${b.echecs.length} échec(s) : ${b.echecs.slice(0, 3).join(" ; ")}` : ""}. Nouvelle vérification…`);
    setOccupe(false); await analyser(paquet);
  }

  if (!ouvert) return <button data-testid="global-ouvrir" style={{ ...bouton(true), width: "100%", textAlign: "left" }} onClick={() => setOuvert(true)}>📦 Import global de la bibliothèque culinaire<br /><span style={{ fontSize: 11, color: C.doux, fontWeight: 600 }}>un seul fichier · un aperçu · une confirmation (recettes, idées, veille)</span></button>;
  const c = plan?.compteurs;
  return (
    <div data-testid="import-global" style={{ ...carte, display: "flex", flexDirection: "column", gap: 10, fontFamily: SA, color: C.texte }}>
      <b>📦 Import global de la bibliothèque culinaire</b>
      <div style={{ fontSize: 12, color: C.doux, lineHeight: 1.5 }}>Choisissez le paquet global (ou tous vos fichiers à la fois). Recettes en brouillon privé « à valider », fiches existantes jamais écrasées, idées et veille dans leur espace séparé. Aucune publication.</div>
      <button data-testid="global-choisir" style={bouton()} disabled={occupe} onClick={() => ref.current?.click()}>Choisir le fichier (JSON)</button>
      <input ref={ref} data-testid="global-input" type="file" multiple hidden accept=".json,application/json" onChange={e => { fichiers(e.target.files); e.target.value = ""; }} />
      {message && <div data-testid="global-message" style={{ fontSize: 13, color: C.orange }}>{message}</div>}
      {occupe && <div style={{ fontSize: 13, color: C.doux }}>Vérification…</div>}
      {plan && c && (<>
        <div data-testid="global-resume" style={{ ...carte, fontSize: 13, lineHeight: 1.7 }}>
          <div><b>{c.sources}</b> fiche(s) source(s) dans {paquet?.lots.length} lot(s)</div>
          {(Object.keys(LIB) as Decision["action"][]).map(a => { const v = c[a]; return v ? <div key={a} style={{ color: LIB[a][1], cursor: "pointer" }} onClick={() => setVue(vue === a ? null : a)}>{LIB[a][0]} : <b>{v}</b> ›</div> : null; })}
          <div style={{ color: C.or }}>Adaptations originales proposées (fiches refusées, sources intactes) : <b>{c.adaptations}</b></div>
          <div>Idées : <b>{c.ideesNouvelles}</b> nouvelle(s) ({c.ideesFichiers} des fichiers + variantes et adaptations ; {c.ideesDeja} déjà présente(s))</div>
          <div>Veille : <b>{c.veilleNouvelle}</b> nouvelle(s) observation(s) ({c.veilleDeja} déjà présente(s)) — prix de tiers, jamais vos tarifs</div>
        </div>
        <div data-testid="global-univers" style={{ fontSize: 12, color: C.doux }}>Univers des fiches à créer : {texteUnivers(plan.univers)}.</div>
        {plan.boissons.total > 0 && <div data-testid="global-boissons" style={{ fontSize: 12, color: C.doux }}>Boissons à créer : {plan.boissons.total} ({Object.entries(plan.boissons.parCategorie).map(([k, v]) => `${v} ${BOISSON_LIB[k] || k}`).join(", ")}) · par lot : {Object.entries(plan.boissons.parLot).map(([k, v]) => `${k} ${v}`).join(", ")}.</div>}
        {blocage && <div data-testid="global-blocage" style={{ fontSize: 13, color: C.rouge }}>{blocage}</div>}
        <button data-testid="global-importer" style={bouton(true, C.ok)} disabled={occupe || !!blocage || !(c.creer + c.rattacher + c.ideesNouvelles + c.veilleNouvelle)} onClick={toutImporter}>
          Tout importer en une fois
        </button>
        {vue && <div data-testid="global-liste" style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 480, overflowY: "auto" }}>
          {plan.decisions.filter(d => d.action === vue).map(d => (
            <div key={d.ref} data-testid={`global-${d.ref}`} style={{ border: `1px solid ${C.ligne}`, borderRadius: 10, padding: 8, fontSize: 13 }}>
              <b>{d.titre}</b> <span style={{ color: C.doux, fontSize: 11 }}>{d.ref}</span>
              <div style={{ fontSize: 11, color: C.doux }}>{d.motif}</div>
              {d.comparaison && <div style={{ fontSize: 11, color: C.bleu }}>Comparaison : {d.comparaison.communs.length} ingrédient(s) commun(s){d.comparaison.seulementSource.length ? ` · la source ajoute ${d.comparaison.seulementSource.join(", ")}` : ""}{d.comparaison.seulementExistante.length ? ` · seulement dans la fiche : ${d.comparaison.seulementExistante.join(", ")}` : ""} · quantités : source {d.comparaison.quantitesSource}, fiche {d.comparaison.quantitesExistante}</div>}
              {d.constats.filter(x => x.niveau !== "lacune").slice(0, 4).map((x, k) => <div key={k} style={{ fontSize: 11, color: x.niveau === "exclu" ? C.rouge : C.orange }}>{x.niveau === "exclu" ? "⛔" : "⚠"} {x.message}{x.ingredient ? ` — ${x.ingredient}` : ""}</div>)}
              {d.action === "refusee" && plan.idees.find(i => i.ref === `ADA-${d.ref}`) && <div style={{ fontSize: 11, color: C.ok }}>Adaptation proposée : {plan.idees.find(i => i.ref === `ADA-${d.ref}`)!.titre}</div>}
            </div>))}
        </div>}
      </>)}
    </div>
  );
}
