"use client";
// ═══════════════════════════════════════════════════════════
// Atelier culinaire — « Idées et veille » : espace DISTINCT des recettes.
//  • Idées à développer (génoises, briochettes, salades de fruits…) : sans formule ; une idée devient une
//    fiche technique complète (grammages, rendement, allergènes, coût, marge, prix proposé) seulement après
//    saisie par la fondatrice et confirmation → brouillon privé food_recettes « à valider ».
//  • Veille commerciale (prix et menus de tiers) : affichée à part, jamais copiée dans un tarif ni publiée.
// Stockage : copie privée sur cet appareil tant que la migration 0183 (tables privées) n'a pas reçu de GO.
// ═══════════════════════════════════════════════════════════
import React, { useEffect, useMemo, useRef, useState } from "react";
import { getRecettesFoodAvecDiagnostic, creerRecette } from "./foodApi";
import { lireInspiration, fusionner, evaluerFiche, ficheDepuisIdee, comparerVeille, assister, FAMILLES, TAG_IDEE, type Idee, type Veille, type Famille, type SaisieFiche, type LigneFiche } from "./ideesVeille";
import { lireMemoire, ecrireMemoire, type Memoire } from "./inspirationLocale";
import { synchroniser, changerEtat, type EtatSynchro } from "./inspirationServeur";
import { POLES, type Pole } from "./lotsRecettes";
import { ALLERGENES } from "../../lib/allergenes";
import type { UniteMesure } from "./foodTypes";

const SA = "system-ui, -apple-system, sans-serif";
const C = { card: "rgba(255,255,255,0.05)", ligne: "rgba(255,255,255,0.12)", texte: "#f1ece0", doux: "rgba(241,236,224,0.62)", or: "#c9a96e", ok: "#4ade80", rouge: "#f87171", orange: "#fb923c" };
const bouton = (fort = false, c = C.or): React.CSSProperties => ({ minHeight: 44, padding: "8px 12px", borderRadius: 12, border: `1px solid ${fort ? c : C.ligne}`, background: fort ? `${c}22` : C.card, color: fort ? c : C.texte, fontSize: 14, fontWeight: 800, fontFamily: SA, cursor: "pointer" });
const champ: React.CSSProperties = { minHeight: 40, padding: "6px 8px", borderRadius: 10, border: `1px solid ${C.ligne}`, background: "rgba(0,0,0,0.25)", color: C.texte, fontSize: 16, fontFamily: SA, width: "100%", boxSizing: "border-box" };
const carte: React.CSSProperties = { background: C.card, border: `1px solid ${C.ligne}`, borderRadius: 14, padding: 12 };
const ELIG: Record<string, [string, string]> = { a_etudier: ["à étudier", C.ok], a_verifier: ["à vérifier", C.orange], non_eligible: ["non éligible", C.rouge] };
const UNITES: UniteMesure[] = ["g", "kg", "ml", "cl", "L", "piece"];
const euros = (c: number | null) => c == null ? "À calculer" : `${(c / 100).toFixed(2).replace(".", ",")} €`;
const nombre = (s: string) => { const n = Number(s.replace(",", ".")); return s.trim() && Number.isFinite(n) ? n : null; };


export default function IdeesVeille() {
  const [ouvert, setOuvert] = useState(false);
  const [onglet, setOnglet] = useState<"idees" | "veille">("idees");
  const [mem, setMem] = useState<Memoire>({ idees: [], veille: [], etats: {} });
  const [pole, setPole] = useState<Pole | "tous">("tous");
  const [fam, setFam] = useState<Famille | "toutes">("toutes");
  const [orig, setOrig] = useState<"toutes" | "fichiers" | "variante" | "adaptation">("toutes");
  const [message, setMessage] = useState<string | null>(null);
  const [dev, setDev] = useState<Idee | null>(null);
  const ref = useRef<HTMLInputElement>(null);
  const [synchro, setSynchro] = useState<EtatSynchro | null>(null);
  const resynchroniser = async () => { const r = await synchroniser(); setMem(r.memoire); setSynchro(r.etat); };
  useEffect(() => { if (ouvert) { setMem(lireMemoire()); resynchroniser(); } }, [ouvert]);
  const sauver = (m: Memoire) => { setMem(m); if (!ecrireMemoire(m)) setMessage("Copie locale impossible (stockage plein ou privé) : les données restent affichées pour cette session."); };
  const etat = async (refIdee: string, e: "a_developper" | "fiche_creee" | "ecartee", recetteId?: string) => { const r = await changerEtat(mem, refIdee, e, recetteId); setMem(r.memoire); if (!r.serveur) setSynchro(s => s && s.mode === "serveur" ? { ...s, echecs: s.echecs + 1 } : s); };
  const dateFr = (d: string | null) => d ? new Date(d).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "jamais";

  async function charger(fs: FileList | null) {
    if (!fs?.length) return;
    let m = mem; const bilan: string[] = [];
    for (const f of Array.from(fs)) {
      try {
        const x = lireInspiration(await f.text());
        if (x.type === "idees") { const r = fusionner(m.idees, x.idees); m = { ...m, idees: r.liste }; bilan.push(`${f.name} : ${r.ajoutes} idée(s) ajoutée(s), ${r.deja} déjà présente(s)`); }
        else { const r = fusionner(m.veille, x.veille); m = { ...m, veille: r.liste }; bilan.push(`${f.name} : ${r.ajoutes} observation(s) ajoutée(s), ${r.deja} déjà présente(s)`); }
      } catch (e: any) { bilan.push(`${f.name} refusé : ${e?.message || e}`); }
    }
    sauver(m); setMessage(bilan.join(" · ")); resynchroniser();
  }

  const filtre = <T extends { poles: Pole[]; famille: Famille }>(l: T[]) => l.filter(x => (pole === "tous" || x.poles.includes(pole)) && (fam === "toutes" || x.famille === fam));
  const idees = useMemo(() => filtre(mem.idees).filter(i => orig === "toutes" || (orig === "fichiers" ? !i.origine : i.origine?.type === orig)), [mem, pole, fam, orig]);
  const veille = useMemo(() => filtre(mem.veille), [mem, pole, fam]);

  if (!ouvert) return <button data-testid="idees-ouvrir" style={{ ...bouton(), width: "100%", textAlign: "left" }} onClick={() => setOuvert(true)}>💡 Idées et veille commerciale<br /><span style={{ fontSize: 11, color: C.doux, fontWeight: 600 }}>génoises, briochettes, salades de fruits, menus événementiels · prix concurrents à part</span></button>;
  if (dev) return <FicheDepuisIdee idee={dev} veille={mem.veille} retour={() => setDev(null)} cree={(refIdee, recetteId) => { etat(refIdee, "fiche_creee", recetteId); setDev(null); setMessage("Fiche technique créée en brouillon privé « à valider ». Aucun tarif ni catalogue modifié."); }} />;

  return (
    <div data-testid="idees-veille" style={{ ...carte, display: "flex", flexDirection: "column", gap: 10, fontFamily: SA, color: C.texte }}>
      <b>💡 Idées et veille commerciale</b>
      <div style={{ fontSize: 12, color: C.doux, lineHeight: 1.5 }}>Espace séparé des recettes. Une idée n'a pas de formule : elle devient une fiche seulement quand vous saisissez grammages, rendement, allergènes et prix. Les prix concurrents ne sont jamais vos tarifs.</div>
      <div data-testid="idees-synchro" style={{ fontSize: 11, color: synchro?.mode === "local" ? C.or : C.doux }}>{!synchro ? "Synchronisation…" : synchro.mode === "serveur" ? `Enregistré sur votre espace privé (serveur) · ${dateFr(synchro.date)}${synchro.envoyees ? ` · ${synchro.envoyees} élément(s) envoyé(s) depuis cet appareil` : ""}${synchro.echecs ? ` · ${synchro.echecs} envoi(s) en attente, copie de l'appareil conservée` : ""}` : `Copie de cet appareil seulement (${synchro.raison}) · dernière synchronisation : ${dateFr(synchro.derniere)}`}</div>
      <button data-testid="idees-charger" style={bouton()} onClick={() => ref.current?.click()}>Charger des fichiers d'idées ou de veille (JSON)</button>
      <input ref={ref} data-testid="idees-input" type="file" multiple hidden accept=".json,application/json" onChange={e => { charger(e.target.files); e.target.value = ""; }} />
      {message && <div data-testid="idees-message" style={{ fontSize: 12, color: C.or }}>{message}</div>}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <button data-testid="onglet-idees" style={bouton(onglet === "idees")} onClick={() => setOnglet("idees")}>Idées ({mem.idees.length})</button>
        <button data-testid="onglet-veille" style={bouton(onglet === "veille")} onClick={() => setOnglet("veille")}>Veille ({mem.veille.length})</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <select data-testid="filtre-pole" aria-label="Univers" style={champ} value={pole} onChange={e => setPole(e.target.value as any)}>
          <option value="tous">Tous les univers</option>{(Object.keys(POLES) as Pole[]).map(p => <option key={p} value={p}>{POLES[p]}</option>)}
        </select>
        <select data-testid="filtre-famille" aria-label="Famille" style={champ} value={fam} onChange={e => setFam(e.target.value as any)}>
          <option value="toutes">Toutes les familles</option>{(Object.keys(FAMILLES) as Famille[]).map(f => <option key={f} value={f}>{FAMILLES[f]}</option>)}
        </select>
      </div>
      {onglet === "idees" ? (
        <div data-testid="liste-idees" style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <select data-testid="filtre-origine" aria-label="Origine" style={champ} value={orig} onChange={e => setOrig(e.target.value as any)}>
            <option value="toutes">Toutes les origines</option><option value="fichiers">Idées reçues</option><option value="variante">Variantes à développer</option><option value="adaptation">Adaptations (fiches refusées)</option>
          </select>
          {!idees.length && <div style={{ fontSize: 12, color: C.doux }}>Aucune idée chargée pour ce filtre.</div>}
          {idees.map(i => { const et = mem.etats[i.ref]; return (
            <div key={i.ref} data-testid={`idee-${i.ref}`} style={{ ...carte, padding: 10, opacity: et === "ecartee" ? 0.5 : 1 }}>
              <div style={{ fontSize: 14, fontWeight: 700 }}>{i.titre}</div>
              <div style={{ fontSize: 11, color: C.doux }}>{i.ref} · {FAMILLES[i.famille]} · {i.poles.map(p => POLES[p]).join(", ")} · <span style={{ color: ELIG[i.eligibilite][1] }}>{ELIG[i.eligibilite][0]}</span>{et === "fiche_creee" ? " · fiche créée" : ""}</div>
              {i.origine && <div data-testid={`origine-${i.ref}`} style={{ fontSize: 11, color: C.or }}>{i.origine.type === "variante" ? "Variante de" : "Adaptation de"} {i.origine.ref} (« {i.origine.titreSource} ») — source intacte</div>}
              {i.composantsCites.length > 0 && i.origine && <div style={{ fontSize: 11, color: C.doux }}>Composants : {i.composantsCites.join(", ")}</div>}
              {i.motifs.map(m => <div key={m} style={{ fontSize: 11, color: C.orange }}>⚠ {m}</div>)}
              {i.eligibilite !== "non_eligible" && et !== "fiche_creee" && <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
                <button data-testid={`developper-${i.ref}`} style={bouton(true)} onClick={() => setDev(i)}>Développer en fiche technique</button>
                <button style={bouton()} onClick={() => etat(i.ref, et === "ecartee" ? "a_developper" : "ecartee")}>{et === "ecartee" ? "Reprendre" : "Écarter"}</button>
              </div>}
            </div>); })}
        </div>
      ) : (
        <div data-testid="liste-veille" style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ fontSize: 11, color: C.orange }}>Prix de tiers observés — référence privée, jamais un tarif Bella'Studio, jamais publiée.</div>
          {!veille.length && <div style={{ fontSize: 12, color: C.doux }}>Aucune observation chargée pour ce filtre.</div>}
          {veille.map(v => (
            <div key={v.ref} data-testid={`veille-${v.ref}`} style={{ ...carte, padding: 10 }}>
              <div style={{ fontSize: 14, fontWeight: 700 }}>{v.titre}</div>
              <div style={{ fontSize: 12 }}>{comparerVeille(v, null).lecture}</div>
              <div style={{ fontSize: 11, color: C.doux }}>{v.ref} · {v.categorie || FAMILLES[v.famille]}{v.date ? ` · ${v.date}` : ""} · <span style={{ color: ELIG[v.eligibilite][1] }}>{ELIG[v.eligibilite][0]}</span></div>
              {v.motifs.map(m => <div key={m} style={{ fontSize: 11, color: C.orange }}>⚠ {m}</div>)}
            </div>))}
        </div>
      )}
    </div>
  );
}

function FicheDepuisIdee({ idee, veille, retour, cree }: { idee: Idee; veille: Veille[]; retour: () => void; cree: (ref: string, recetteId?: string) => void }) {
  const [nom, setNom] = useState(idee.titre.replace(/\s+—\s+/, " "));
  const [rendement, setRendement] = useState("");
  const [lignes, setLignes] = useState<{ nom: string; q: string; u: UniteMesure; prix: string; pour: string; pu: UniteMesure }[]>(
    (idee.composantsCites.length ? idee.composantsCites : [""]).map(n => ({ nom: n.replace(/\s*\(.*\)$/, ""), q: "", u: "g", prix: "", pour: "1", pu: "kg" })));
  const [etapes, setEtapes] = useState("");
  const [allerg, setAllerg] = useState<string[]>([]);
  const [verifies, setVerifies] = useState(false);
  const [prixVente, setPrixVente] = useState("");
  const [poles, setPoles] = useState<Pole[]>(idee.poles);
  const [conservation, setConservation] = useState("");
  const [proc, setProc] = useState({ prepa: "", cuisson: "", temp: "", emb: "", minutes: "", taux: "", autres: "", portions: "" });
  const setP = (k: keyof typeof proc, v: string) => setProc(x => ({ ...x, [k]: v }));
  const cent = (v: string) => nombre(v) == null ? null : Math.round(nombre(v)! * 100);
  const [msg, setMsg] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false);

  const saisie: SaisieFiche = { nom, rendement: nombre(rendement), etapes: etapes.split(/\n/), allergenes: allerg, allergenesVerifies: verifies,
    prixVenteCentimes: nombre(prixVente) == null ? null : Math.round(nombre(prixVente)! * 100), poles, conservation,
    tempsPrepa: nombre(proc.prepa), tempsCuisson: nombre(proc.cuisson), temperature: nombre(proc.temp),
    emballageCentimesParPortion: cent(proc.emb), productionMinutes: nombre(proc.minutes), tauxHoraireCentimes: cent(proc.taux), autresCoutsCentimes: cent(proc.autres),
    lignes: lignes.map<LigneFiche>(l => ({ nom: l.nom, quantite: nombre(l.q), unite: l.u, prix: nombre(l.prix) == null || !nombre(l.pour) ? null : { centimes: Math.round(nombre(l.prix)! * 100), pour: nombre(l.pour)!, unite: l.pu } })) };
  const ev = evaluerFiche(saisie);
  const aide = assister(saisie, ev, veille, idee.famille, nombre(proc.portions));
  const maj = (k: number, p: Partial<typeof lignes[number]>) => setLignes(ls => ls.map((l, j) => j === k ? { ...l, ...p } : l));

  async function creer() {
    const r = ficheDepuisIdee(idee, saisie);
    if (!r.ok || !r.recette) { setMsg(r.motifs.join(" · ")); return; }
    setOccupe(true);
    const { recettes, diagnostic } = await getRecettesFoodAvecDiagnostic();
    if (diagnostic) { setOccupe(false); setMsg(`Recettes existantes indisponibles : création bloquée pour éviter un doublon (${diagnostic.slice(0, 100)}).`); return; }
    if (recettes.some(x => (x.tags || []).includes(TAG_IDEE(idee.ref)))) { setOccupe(false); setMsg("Une fiche existe déjà pour cette idée : rien n'est recréé."); cree(idee.ref, recettes.find(x => (x.tags || []).includes(TAG_IDEE(idee.ref)))?.id); return; }
    if (!window.confirm(`Créer « ${r.recette.nom} » en brouillon privé « à valider » ? Le prix reste une proposition ; rien n'est publié.`)) { setOccupe(false); return; }
    const res = await creerRecette(r.recette); setOccupe(false);
    if (res.ok) cree(idee.ref, res.recette?.id); else setMsg(`Échec : ${res.error}`);
  }

  return (
    <div data-testid="fiche-idee" style={{ ...carte, display: "flex", flexDirection: "column", gap: 8, fontFamily: SA, color: C.texte }}>
      <button style={{ ...bouton(), alignSelf: "flex-start" }} onClick={retour}>← Idées</button>
      <b>Fiche technique depuis l'idée {idee.ref}</b>
      {idee.motifs.map(m => <div key={m} style={{ fontSize: 11, color: C.orange }}>⚠ {m}</div>)}
      <label style={{ fontSize: 12 }}>Nom de la fiche<input data-testid="fiche-nom" style={champ} value={nom} onChange={e => setNom(e.target.value)} /></label>
      <label style={{ fontSize: 12 }}>Rendement (portions mesurées)<input data-testid="fiche-rendement" inputMode="decimal" style={champ} value={rendement} onChange={e => setRendement(e.target.value)} /></label>
      <div style={{ fontSize: 12, fontWeight: 700 }}>Ingrédients : grammage et prix d'achat saisis (jamais déduits)</div>
      {lignes.map((l, k) => (
        <div key={k} data-testid={`fiche-ligne-${k}`} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 4, borderBottom: `1px solid ${C.ligne}`, paddingBottom: 6 }}>
          <input aria-label="Ingrédient" placeholder="Ingrédient" style={{ ...champ, gridColumn: "1 / 4" }} value={l.nom} onChange={e => maj(k, { nom: e.target.value })} />
          <input aria-label="Quantité" placeholder="Quantité" inputMode="decimal" style={champ} value={l.q} onChange={e => maj(k, { q: e.target.value })} />
          <select aria-label="Unité" style={champ} value={l.u} onChange={e => maj(k, { u: e.target.value as UniteMesure })}>{UNITES.map(u => <option key={u} value={u}>{u === "piece" ? "pièce" : u}</option>)}</select>
          <span />
          <input aria-label="Prix d'achat en euros" placeholder="Prix €" inputMode="decimal" style={champ} value={l.prix} onChange={e => maj(k, { prix: e.target.value })} />
          <input aria-label="Pour quantité" placeholder="pour" inputMode="decimal" style={champ} value={l.pour} onChange={e => maj(k, { pour: e.target.value })} />
          <select aria-label="Unité du prix" style={champ} value={l.pu} onChange={e => maj(k, { pu: e.target.value as UniteMesure })}>{UNITES.map(u => <option key={u} value={u}>{u === "piece" ? "pièce" : u}</option>)}</select>
        </div>))}
      <button data-testid="fiche-ajouter-ligne" style={bouton()} onClick={() => setLignes(ls => [...ls, { nom: "", q: "", u: "g", prix: "", pour: "1", pu: "kg" }])}>+ Ingrédient</button>
      <label style={{ fontSize: 12 }}>Étapes (une par ligne)<textarea data-testid="fiche-etapes" rows={4} style={champ} value={etapes} onChange={e => setEtapes(e.target.value)} /></label>
      <div style={{ fontSize: 12, fontWeight: 700 }}>Allergènes (14 à déclaration obligatoire)</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 2 }}>
        {ALLERGENES.map(a => <label key={a.code} style={{ fontSize: 12, minHeight: 32, display: "flex", alignItems: "center", gap: 6 }}><input type="checkbox" data-testid={`allergene-${a.code}`} checked={allerg.includes(a.code)} onChange={e => setAllerg(x => e.target.checked ? [...x, a.code] : x.filter(y => y !== a.code))} />{a.libelle.split(" (")[0]}</label>)}
      </div>
      <label style={{ fontSize: 12, display: "flex", gap: 6, alignItems: "center", color: C.or }}><input type="checkbox" data-testid="fiche-allergenes-verifies" checked={verifies} onChange={e => setVerifies(e.target.checked)} />J'ai vérifié les allergènes de chaque ingrédient (étiquettes, fiches fournisseurs)</label>
      {aide.allergenesSuggeres.length > 0 && <div data-testid="aide-allergenes" style={{ fontSize: 12, color: C.orange }}>
        Les noms saisis évoquent : {aide.allergenesSuggeres.map(a => a.libelle.split(" (")[0]).join(", ")} — à vérifier sur les étiquettes.
        <button style={{ ...bouton(), minHeight: 36, marginLeft: 6 }} onClick={() => setAllerg(x => Array.from(new Set([...x, ...aide.allergenesSuggeres.map(a => a.code)])))}>Cocher ces suggestions</button></div>}
      <div style={{ fontSize: 12, fontWeight: 700 }}>Procédé (saisi, jamais déduit)</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 4 }}>
        <label style={{ fontSize: 11 }}>Préparation (min)<input data-testid="fiche-prepa" inputMode="numeric" style={champ} value={proc.prepa} onChange={e => setP("prepa", e.target.value)} /></label>
        <label style={{ fontSize: 11 }}>Cuisson (min)<input data-testid="fiche-cuisson" inputMode="numeric" style={champ} value={proc.cuisson} onChange={e => setP("cuisson", e.target.value)} /></label>
        <label style={{ fontSize: 11 }}>Température (°C)<input data-testid="fiche-temperature" inputMode="numeric" style={champ} value={proc.temp} onChange={e => setP("temp", e.target.value)} /></label>
      </div>
      <div style={{ fontSize: 12, fontWeight: 700 }}>Emballage et production</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
        <label style={{ fontSize: 11 }}>Emballage par portion (€)<input data-testid="fiche-emballage" inputMode="decimal" style={champ} value={proc.emb} onChange={e => setP("emb", e.target.value)} /></label>
        <label style={{ fontSize: 11 }}>Autres coûts du lot (€, énergie…)<input data-testid="fiche-autres" inputMode="decimal" style={champ} value={proc.autres} onChange={e => setP("autres", e.target.value)} /></label>
        <label style={{ fontSize: 11 }}>Travail actif (min, tout le lot)<input data-testid="fiche-minutes" inputMode="numeric" style={champ} value={proc.minutes} onChange={e => setP("minutes", e.target.value)} /></label>
        <label style={{ fontSize: 11 }}>Coût horaire retenu (€/h)<input data-testid="fiche-taux" inputMode="decimal" style={champ} value={proc.taux} onChange={e => setP("taux", e.target.value)} /></label>
      </div>
      <label style={{ fontSize: 12 }}>Prix de vente proposé par portion (€, proposition non validée)<input data-testid="fiche-prix" inputMode="decimal" style={champ} value={prixVente} onChange={e => setPrixVente(e.target.value)} /></label>
      {aide.prixProposes.length > 0 && <div data-testid="aide-prix" style={{ display: "flex", flexWrap: "wrap", gap: 4, alignItems: "center", fontSize: 11, color: C.doux }}>Propositions par coefficient :
        {aide.prixProposes.map(x => <button key={x.coefficient} style={{ ...bouton(), minHeight: 36, padding: "4px 8px", fontSize: 12 }} onClick={() => setPrixVente((x.centimes / 100).toFixed(2).replace(".", ","))}>×{String(x.coefficient).replace(".", ",")} = {euros(x.centimes)}</button>)}</div>}
      {aide.positionnement && <div data-testid="aide-positionnement" style={{ fontSize: 11, color: C.doux }}>Prix observés chez des tiers ({FAMILLES[idee.famille]}, {aide.positionnement.n} réf.) : de {euros(aide.positionnement.min)} à {euros(aide.positionnement.max)}, médiane {euros(aide.positionnement.mediane)} — lecture seule, jamais un tarif.</div>}
      <label style={{ fontSize: 12 }}>Conservation (proposition, à valider sur le plan sanitaire)<input data-testid="fiche-conservation" style={champ} value={conservation} onChange={e => setConservation(e.target.value)} /></label>
      <label style={{ fontSize: 12 }}>Portions visées (mise à l'échelle et liste de courses)<input data-testid="fiche-portions" inputMode="numeric" style={champ} value={proc.portions} onChange={e => setP("portions", e.target.value)} /></label>
      {aide.echelle && <div data-testid="aide-courses" style={{ ...carte, fontSize: 12, lineHeight: 1.5 }}>
        <b>Pour {aide.echelle.portions} portions</b>{aide.echelle.lignes.map((l, k) => <div key={k}>{l.quantite == null ? "? (inconnue)" : `${String(l.quantite).replace(".", ",")} ${l.unite === "piece" ? "pièce(s)" : l.unite}`} — {l.nom}</div>)}
        <div style={{ marginTop: 4, fontWeight: 700 }}>Liste de courses</div>{aide.courses.map((x, k) => <div key={k}>☐ {x.nom} : {String(x.quantite).replace(".", ",")} {x.unite === "piece" ? "pièce(s)" : x.unite}</div>)}
      </div>}
      {aide.remarques.map(r => <div key={r} style={{ fontSize: 11, color: C.orange }}>⚠ {r}</div>)}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>{(Object.keys(POLES) as Pole[]).map(p => <label key={p} style={{ fontSize: 12, display: "flex", gap: 4, alignItems: "center" }}><input type="checkbox" data-testid={`fiche-pole-${p}`} checked={poles.includes(p)} onChange={e => setPoles(x => e.target.checked ? [...x, p] : x.filter(y => y !== p))} />{POLES[p]}</label>)}</div>
      <div data-testid="fiche-calcul" style={{ ...carte, fontSize: 13, lineHeight: 1.6 }}>
        Coût matière total : <b>{euros(ev.coutTotal)}</b> · par portion : matières {euros(ev.coutMatierePortion)}, emballage {euros(ev.coutEmballagePortion)}, production {euros(ev.coutProductionPortion)}<br />
        Coût de revient par portion : <b>{ev.partiel || ev.coutPortion == null ? "À calculer" : euros(ev.coutPortion)}</b>{ev.partiel && ev.coutPortion != null ? ` (partiel : ${euros(ev.coutPortion)} connus)` : ""}<br />
        Marge par portion : <b>{ev.margeCentimes == null ? "À calculer" : euros(ev.margeCentimes)}</b>{ev.tauxPct != null ? ` (${String(ev.tauxPct).replace(".", ",")} %)` : ""}{ev.coefficient != null ? ` · coefficient ${String(ev.coefficient).replace(".", ",")}` : ""}
      </div>
      {ev.avertissements.length > 0 && <div data-testid="fiche-avertissements" style={{ fontSize: 11, color: C.doux }}>{ev.avertissements.map(m => <div key={m}>ℹ {m}</div>)}</div>}
      {!ev.complete && <div data-testid="fiche-manques" style={{ fontSize: 11, color: C.orange }}>{ev.motifs.map(m => <div key={m}>• {m}</div>)}</div>}
      {msg && <div data-testid="fiche-message" style={{ fontSize: 12, color: C.rouge }}>{msg}</div>}
      <button data-testid="fiche-creer" style={bouton(true, ev.complete ? C.ok : C.doux)} disabled={!ev.complete || occupe} onClick={creer}>{occupe ? "Création…" : "Créer la fiche en brouillon « à valider »"}</button>
    </div>
  );
}
