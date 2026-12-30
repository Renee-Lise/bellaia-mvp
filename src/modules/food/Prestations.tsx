"use client";
// Atelier prestations (Bella'Food, Vil'Dor Pâtisse, Bella'Events) : menus, buffets, coffrets gourmands.
// Les fiches sont référencées (food_recettes), jamais recopiées ; les prestations sont enregistrées dans food_menus.
// Aucun prix validé, aucune publication, aucun envoi : le devis créé reste un brouillon dans Ventes → Devis.
import React, { useEffect, useMemo, useState } from "react";
import type { Recette, Menu } from "./foodTypes";
import type { Pole } from "./lotsRecettes";
import { getRecettesFoodAvecDiagnostic, sbFoodGetStrict } from "./foodApi";
import { mapMenuFromDb, creerMenuFood, majMenuFood } from "./menusApi";
import { creerDevisFood } from "./devisApi";
import {
  type Prestation, type TypePrestation, type Role, type LignePrestation,
  ROLES, TYPES, UNIVERS, nouvellePrestation, besoins, coursesConsolidees, affichageQuantite, rentabilite, planning, libelleJour,
  versMenu, depuisMenu, estPrestation, controles, versDevis, carteMenuHtml, ficheProduitHtml,
} from "./prestations";
import { lireNotes, margeCibleEffective, PARAMETRES_VIDES, REF_PARAMETRES, type Parametres } from "./rentabilite";

const SA = "system-ui, -apple-system, sans-serif";
const C = { card: "rgba(255,255,255,0.05)", ligne: "rgba(255,255,255,0.12)", texte: "#f1ece0", doux: "rgba(241,236,224,0.62)", or: "#c9a96e", ok: "#4ade80", rouge: "#f87171", orange: "#fb923c" };
const bouton = (fort = false, c = C.or): React.CSSProperties => ({ minHeight: 44, padding: "8px 12px", borderRadius: 12, border: `1px solid ${fort ? c : C.ligne}`, background: fort ? `${c}22` : C.card, color: fort ? c : C.texte, fontSize: 14, fontWeight: 800, fontFamily: SA, cursor: "pointer" });
const champ: React.CSSProperties = { minHeight: 40, padding: "6px 8px", borderRadius: 10, border: `1px solid ${C.ligne}`, background: "rgba(0,0,0,0.25)", color: C.texte, fontSize: 16, fontFamily: SA, width: "100%", boxSizing: "border-box" };
const carte: React.CSSProperties = { background: C.card, border: `1px solid ${C.ligne}`, borderRadius: 14, padding: 12 };
const euros = (c: number | null | undefined) => (c == null ? "—" : (c / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" }));
const versCentimes = (s: string): number | null => { const n = Number(String(s).replace(",", ".").replace(/\s/g, "")); return s.trim() === "" || !isFinite(n) || n < 0 ? null : Math.round(n * 100); };
const versNombre = (s: string): number | null => { const n = Number(String(s).replace(",", ".")); return s.trim() === "" || !isFinite(n) || n < 0 ? null : n; };
const ROLES_PAR_TYPE: Record<TypePrestation, Role[]> = {
  menu: ["entree", "plat", "accompagnement", "dessert", "boisson"],
  buffet: ["piece_salee", "entree", "plat", "accompagnement", "piece_sucree", "dessert", "boisson"],
  coffret: ["article", "piece_sucree", "piece_salee", "boisson"],
};
function ouvrirImpression(html: string) {
  const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  const w = window.open(url, "_blank"); if (!w) window.location.href = url;
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

type Onglet = "composition" | "quantites" | "rentabilite" | "courses" | "planning" | "supports" | "devis";

export default function Prestations({ onNavigue }: { onNavigue?: (section: string) => void }) {
  const [recettes, setRecettes] = useState<Recette[]>([]);
  const [menus, setMenus] = useState<Menu[]>([]);
  const [erreur, setErreur] = useState<string | null>(null);
  const [charge, setCharge] = useState(false);
  const [edit, setEdit] = useState<Prestation | null>(null);
  const [filtre, setFiltre] = useState<Pole | "tous">("tous");
  const [choix, setChoix] = useState<string[]>([]);
  const [coursesMulti, setCoursesMulti] = useState(false);

  async function recharger() {
    setErreur(null);
    try {
      const [r, m] = await Promise.all([getRecettesFoodAvecDiagnostic(), sbFoodGetStrict<any>("food_menus", "order=created_at.desc&limit=500")]);
      if (r.diagnostic) setErreur(r.diagnostic);
      if (!m.ok) { setErreur(`Prestations indisponibles (${m.statut ? "erreur " + m.statut : "serveur injoignable"}) : rien n'a été effacé, réessayez plus tard.`); return; }
      if (r.recettes.length) setRecettes(r.recettes);
      setMenus(m.lignes.map(mapMenuFromDb)); setCharge(true);
    } catch { setErreur("Serveur injoignable : les prestations déjà affichées restent visibles, rien n'a été effacé."); }
  }
  useEffect(() => { recharger(); }, []);

  const prestations = useMemo(() => menus.filter(estPrestation).map(depuisMenu), [menus]);
  const visibles = prestations.filter(p => filtre === "tous" || p.univers.includes(filtre));

  if (edit) return <Editeur p={edit} recettes={recettes} onFermer={() => { setEdit(null); recharger(); }} onNavigue={onNavigue} />;

  const choisies = prestations.filter(p => p.id && choix.includes(p.id));
  return (
    <div data-testid="prestations" style={{ fontFamily: SA, color: C.texte, display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ fontSize: 13, color: C.doux, lineHeight: 1.5 }}>Menus, buffets et coffrets pour Bella'Food, Vil'Dor Pâtisse et Bella'Events. Les fiches techniques sont reprises telles quelles, sans copie ; les prix restent des propositions et rien n'est publié.</div>
      {erreur && <div data-testid="prestations-erreur" style={{ ...carte, borderColor: C.orange, color: C.orange, fontSize: 13 }}>⚠️ {erreur}</div>}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
        {(["menu", "buffet", "coffret"] as TypePrestation[]).map(t => (
          <button key={t} data-testid={`nouveau-${t}`} style={bouton(true)} onClick={() => setEdit(nouvellePrestation(t, filtre === "tous" ? [] : [filtre]))}>
            {t === "menu" ? "🍽" : t === "buffet" ? "🥗" : "🎁"}<br />{TYPES[t]}
          </button>))}
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {(["tous", "bellafood", "vildor", "bellaevents"] as const).map(u => (
          <button key={u} style={{ ...bouton(filtre === u), minHeight: 36, fontSize: 12 }} onClick={() => setFiltre(u)}>{u === "tous" ? "Tous les univers" : UNIVERS[u]}</button>))}
      </div>
      {!charge && !erreur && <div style={{ color: C.doux }}>Chargement…</div>}
      {charge && visibles.length === 0 && <div style={{ ...carte, color: C.doux, fontSize: 14 }}>Aucune prestation enregistrée{filtre !== "tous" ? ` pour ${UNIVERS[filtre]}` : ""}. Créez un menu, un buffet ou un coffret ci-dessus.</div>}
      {visibles.map(p => {
        const r = rentabilite(p, recettes);
        return (
          <div key={p.id} data-testid="prestation-ligne" style={{ ...carte, display: "flex", gap: 10, alignItems: "center" }}>
            <input type="checkbox" aria-label="Choisir pour la liste de courses" checked={!!p.id && choix.includes(p.id)} onChange={e => setChoix(c => e.target.checked ? [...c, p.id!] : c.filter(x => x !== p.id))} style={{ width: 22, height: 22 }} />
            <button onClick={() => setEdit(p)} style={{ flex: 1, textAlign: "left", background: "none", border: "none", color: C.texte, fontFamily: SA, cursor: "pointer", padding: 0 }}>
              <div style={{ fontWeight: 800, fontSize: 15 }}>{TYPES[p.type]} · {p.nom}</div>
              <div style={{ fontSize: 12, color: C.doux }}>{p.univers.map(u => UNIVERS[u]).join(", ") || "univers à choisir"} · {p.convives} {p.type === "coffret" ? "coffret(s)" : "convive(s)"}{p.date ? ` · ${p.date}` : ""} · coût {r.partiel ? `à calculer (partiel : ${euros(r.total)} connus)` : euros(r.total)}{p.statut === "brouillon" ? " · brouillon" : ""}</div>
            </button>
          </div>);
      })}
      {choisies.length > 0 && <button data-testid="courses-multi" style={bouton(true)} onClick={() => setCoursesMulti(v => !v)}>🛒 Liste de courses consolidée ({choisies.length} prestation{choisies.length > 1 ? "s" : ""})</button>}
      {coursesMulti && choisies.length > 0 && <ListeCourses prestations={choisies} recettes={recettes} />}
    </div>);
}

function ListeCourses({ prestations, recettes }: { prestations: Prestation[]; recettes: Recette[] }) {
  const c = coursesConsolidees(prestations, recettes);
  const texte = [`Liste de courses — ${prestations.map(p => p.nom).join(", ")}`, ...c.lignes.map(l => `☐ ${l.nom} : ${affichageQuantite(l.quantite, l.unite)}`),
    ...(c.aPreciser.length ? ["", "À préciser :", ...c.aPreciser.map(a => `☐ ${a.nom} (${a.raison})`)] : [])].join("\n");
  return (
    <div data-testid="liste-courses" style={{ ...carte, display: "flex", flexDirection: "column", gap: 6 }}>
      <b>🛒 {c.lignes.length} article(s) calculé(s)</b>
      {c.lignes.map(l => <div key={l.nom + l.unite} style={{ display: "flex", justifyContent: "space-between", fontSize: 14, borderBottom: `1px solid ${C.ligne}`, padding: "4px 0" }}><span>{l.nom}<span style={{ color: C.doux, fontSize: 11 }}> · {l.recettes.join(", ")}</span></span><b>{affichageQuantite(l.quantite, l.unite)}</b></div>)}
      {c.aPreciser.length > 0 && <div style={{ fontSize: 13, color: C.orange }}>À préciser (non comptés) : {c.aPreciser.map(a => `${a.nom} — ${a.raison}`).join(" ; ")}</div>}
      {c.nonCalculees.length > 0 && <div style={{ fontSize: 13, color: C.orange }}>Non calculé : {c.nonCalculees.join(" ; ")}</div>}
      <button style={bouton()} onClick={() => { navigator.clipboard?.writeText(texte); }}>📋 Copier la liste</button>
      <button style={bouton()} onClick={() => ouvrirImpression(`<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><title>Courses</title><body style="font-family:system-ui"><pre style="font-size:13pt;white-space:pre-wrap">${texte.replace(/[&<>]/g, s => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[s]!))}</pre></body></html>`)}>🖨 Imprimer</button>
    </div>);
}

function Editeur({ p: depart, recettes, onFermer, onNavigue }: { p: Prestation; recettes: Recette[]; onFermer: () => void; onNavigue?: (s: string) => void }) {
  const [p, setP] = useState<Prestation>(depart);
  const [onglet, setOnglet] = useState<Onglet>("composition");
  const [recherche, setRecherche] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false);
  const [carteValidee, setCarteValidee] = useState(false);
  const [afficherPrix, setAfficherPrix] = useState(false);
  const maj = (x: Partial<Prestation>) => setP(v => ({ ...v, ...x }));
  const majLigne = (i: number, x: Partial<LignePrestation>) => setP(v => ({ ...v, lignes: v.lignes.map((l, j) => (j === i ? { ...l, ...x } : l)) }));
  const roles = ROLES_PAR_TYPE[p.type];
  const resultats = recherche.trim().length < 2 ? [] : recettes.filter(r => r.nom.toLowerCase().includes(recherche.trim().toLowerCase()) && !p.lignes.some(l => l.recetteId === r.id)).slice(0, 8);
  const ctrl = controles(p, recettes);
  const bs = besoins(p, recettes);
  const r = rentabilite(p, recettes);
  const unite = p.type === "coffret" ? "coffret" : "convive";
  // Marge cible de la famille (Food › Rentabilité › Paramètres) : lecture seule ; indisponible ≠ 0.
  const [paramsRenta, setParamsRenta] = useState<Parametres | null | "indisponible">(null);
  useEffect(() => { sbFoodGetStrict<any>("stock_global", `business_unit=eq.FOOD&reference=eq.${REF_PARAMETRES}&limit=1`).then(x => setParamsRenta(x.ok ? lireNotes(x.lignes[0]?.notes, PARAMETRES_VIDES) : "indisponible")).catch(() => setParamsRenta("indisponible")); }, []);
  const cibleP = paramsRenta && paramsRenta !== "indisponible" ? margeCibleEffective(paramsRenta, { prestation: p.type }) : null;
  const alerteP = r.partiel || r.prixCentimes == null ? { l: "Données manquantes", c: "#93c5fd", m: r.prixCentimes == null ? "prix proposé non renseigné" : "coûts incomplets : marge à calculer" }
    : (r.marge ?? 0) < 0 ? { l: "Vente à perte", c: C.rouge, m: "le prix proposé ne couvre pas le coût" }
    : cibleP?.pct != null && r.tauxPct != null && r.tauxPct < cibleP.pct ? { l: "Marge insuffisante", c: C.orange, m: `${r.tauxPct.toLocaleString("fr-FR")} % < cible ${cibleP.pct} %` }
    : cibleP?.pct != null ? { l: "Marge cible atteinte", c: C.ok, m: `${(r.tauxPct ?? 0).toLocaleString("fr-FR")} % ≥ ${cibleP.pct} %` } : null;

  async function enregistrer(extra?: Partial<Prestation>): Promise<string | null> {
    const q = { ...p, ...(extra || {}) };
    if (controles(q, recettes).length) { setMessage("À compléter avant d'enregistrer : " + controles(q, recettes).join(" ; ")); return null; }
    setOccupe(true);
    try {
      if (q.id) { const res = await majMenuFood(q.id, versMenu(q)); setMessage(res.ok ? "Enregistré (brouillon privé)." : "Échec de l'enregistrement : rien n'a été modifié côté serveur."); return res.ok ? q.id : null; }
      const res = await creerMenuFood(versMenu(q));
      if (res.ok && res.menu) { setP({ ...q, id: res.menu.id }); setMessage("Enregistré (brouillon privé)."); return res.menu.id; }
      setMessage("Échec de l'enregistrement : " + (res.error || "serveur indisponible")); return null;
    } catch { setMessage("Serveur injoignable : la prestation reste à l'écran, réessayez."); return null; } finally { setOccupe(false); }
  }
  async function creerDevis() {
    const id = p.id || (await enregistrer()); if (!id) return;
    setOccupe(true);
    try {
      const ref = "DEVF-" + new Date().getFullYear() + "-" + String(Date.now()).slice(-4);
      const res = await creerDevisFood(versDevis({ ...p, id }, recettes, ref, new Date().toISOString().slice(0, 10)));
      if (!res.ok || !res.devis) { setMessage("Devis non créé : " + (res.error || "serveur indisponible")); return; }
      await majMenuFood(id, versMenu({ ...p, id, devisId: res.devis.id })); setP(v => ({ ...v, id, devisId: res.devis!.id }));
      setMessage(`Devis ${ref} créé en brouillon (client, conditions et prix à compléter). Rien n'a été envoyé.`);
    } finally { setOccupe(false); }
  }

  const ONGLETS: [Onglet, string][] = [["composition", "Composition"], ["quantites", "Quantités"], ["rentabilite", "Rentabilité"], ["courses", "Courses"], ["planning", "Planning"], ["supports", "Cartes & fiches"], ["devis", "Devis"]];
  return (
    <div data-testid="prestation-editeur" style={{ fontFamily: SA, color: C.texte, display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <button style={{ ...bouton(), minHeight: 40 }} onClick={onFermer}>← Retour</button>
        <b style={{ fontSize: 16 }}>{TYPES[p.type]}{p.id ? "" : " (nouveau)"}</b>
      </div>
      <div style={{ ...carte, display: "flex", flexDirection: "column", gap: 8 }}>
        <input aria-label="Nom" data-testid="presta-nom" style={champ} placeholder={`Nom du ${TYPES[p.type].toLowerCase()}`} value={p.nom} onChange={e => maj({ nom: e.target.value })} />
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {(Object.keys(UNIVERS) as Pole[]).map(u => (
            <label key={u} style={{ ...bouton(p.univers.includes(u)), minHeight: 36, fontSize: 12, display: "flex", alignItems: "center", gap: 6 }}>
              <input type="checkbox" data-testid={`univers-${u}`} checked={p.univers.includes(u)} onChange={e => maj({ univers: e.target.checked ? [...p.univers, u] : p.univers.filter(x => x !== u) })} />{UNIVERS[u]}
            </label>))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
          <label style={{ fontSize: 12, color: C.doux }}>{p.type === "coffret" ? "Coffrets" : "Convives"}<input data-testid="presta-convives" inputMode="numeric" style={champ} value={p.convives || ""} onChange={e => maj({ convives: Math.max(0, Math.round(Number(e.target.value) || 0)) })} /></label>
          <label style={{ fontSize: 12, color: C.doux }}>Date<input type="date" style={champ} value={p.date || ""} onChange={e => maj({ date: e.target.value || null })} /></label>
          {p.type !== "coffret" && <label style={{ fontSize: 12, color: C.doux }}>Marge sécurité %<input inputMode="numeric" style={champ} value={p.margeSecuritePct || ""} onChange={e => maj({ margeSecuritePct: Math.max(0, Math.min(50, Number(e.target.value) || 0)) })} /></label>}
        </div>
      </div>

      <div style={{ display: "flex", gap: 4, overflowX: "auto" }}>
        {ONGLETS.map(([k, l]) => <button key={k} data-testid={`onglet-${k}`} style={{ ...bouton(onglet === k), minHeight: 36, fontSize: 12, flex: "0 0 auto" }} onClick={() => setOnglet(k)}>{l}</button>)}
      </div>

      {onglet === "composition" && <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <input aria-label="Chercher une fiche" data-testid="presta-recherche" style={champ} placeholder="Chercher une fiche technique (2 lettres minimum)" value={recherche} onChange={e => setRecherche(e.target.value)} />
        {resultats.map(rc => (
          <button key={rc.id} data-testid="presta-ajout" style={{ ...bouton(), textAlign: "left", fontSize: 13 }} onClick={() => { maj({ lignes: [...p.lignes, { recetteId: rc.id, recetteNom: rc.nom, role: roles[0], parConvive: null, parCoffret: null }] }); setRecherche(""); }}>
            ＋ {rc.nom} <span style={{ color: C.doux, fontWeight: 400 }}>· {rc.nbParts || "?"} part(s){rc.statut !== "validee" ? " · non validée" : ""}{(rc.tags || []).includes("attente_validation_fondatrice") ? " · en attente de votre validation" : ""}</span>
          </button>))}
        {p.lignes.length === 0 && <div style={{ color: C.doux, fontSize: 13 }}>Aucune fiche pour l'instant.</div>}
        {p.lignes.map((l, i) => (
          <div key={l.recetteId} style={{ ...carte, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
            <b style={{ gridColumn: "1 / -1", fontSize: 14 }}>{l.recetteNom}</b>
            <select aria-label="Rubrique" style={champ} value={l.role} onChange={e => majLigne(i, { role: e.target.value as Role })}>{roles.map(ro => <option key={ro} value={ro}>{ROLES[ro]}</option>)}</select>
            <input aria-label={p.type === "coffret" ? "Unités par coffret" : "Portions par convive"} data-testid="presta-qte" inputMode="decimal" style={champ}
              placeholder={p.type === "coffret" ? "unités / coffret" : "portions / convive"} value={(p.type === "coffret" ? l.parCoffret : l.parConvive) ?? ""}
              onChange={e => majLigne(i, p.type === "coffret" ? { parCoffret: versNombre(e.target.value) } : { parConvive: versNombre(e.target.value) })} />
            <button style={{ ...bouton(false, C.rouge), minHeight: 36, fontSize: 12, gridColumn: "1 / -1" }} onClick={() => maj({ lignes: p.lignes.filter((_, j) => j !== i) })}>Retirer</button>
          </div>))}
      </div>}

      {onglet === "quantites" && <div data-testid="presta-quantites" style={{ ...carte, display: "flex", flexDirection: "column", gap: 6 }}>
        <b>Quantités pour {p.convives || "?"} {unite}(s){p.margeSecuritePct ? ` (+${p.margeSecuritePct} %)` : ""}</b>
        {bs.map(b => <div key={b.ligne.recetteId} style={{ fontSize: 14, borderBottom: `1px solid ${C.ligne}`, padding: "4px 0" }}>
          {b.ligne.recetteNom} : <b>{b.portions ?? "?"} portion(s)</b>{b.fournees != null ? ` · ${b.fournees} fournée(s) de ${b.recette?.nbParts}` : ""}
          {b.probleme && <span style={{ color: C.orange }}> · {b.probleme}</span>}
        </div>)}
      </div>}

      {onglet === "rentabilite" && <div data-testid="presta-rentabilite" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ ...carte, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <label style={{ fontSize: 12, color: C.doux }}>Emballage / {unite} (€)<input inputMode="decimal" style={champ} defaultValue={p.frais.emballageParUniteCentimes != null ? p.frais.emballageParUniteCentimes / 100 : ""} onChange={e => maj({ frais: { ...p.frais, emballageParUniteCentimes: versCentimes(e.target.value) } })} /></label>
          <label style={{ fontSize: 12, color: C.doux }}>Temps de travail (min)<input inputMode="numeric" style={champ} defaultValue={p.frais.personnelMinutes ?? ""} onChange={e => maj({ frais: { ...p.frais, personnelMinutes: versNombre(e.target.value) } })} /></label>
          <label style={{ fontSize: 12, color: C.doux }}>Taux horaire (€)<input inputMode="decimal" style={champ} defaultValue={p.frais.tauxHoraireCentimes != null ? p.frais.tauxHoraireCentimes / 100 : ""} onChange={e => maj({ frais: { ...p.frais, tauxHoraireCentimes: versCentimes(e.target.value) } })} /></label>
          <label style={{ fontSize: 12, color: C.doux }}>Transport (€)<input inputMode="decimal" style={champ} defaultValue={p.frais.transportCentimes != null ? p.frais.transportCentimes / 100 : ""} onChange={e => maj({ frais: { ...p.frais, transportCentimes: versCentimes(e.target.value) } })} /></label>
          <label style={{ fontSize: 12, color: C.doux }}>Location (€)<input inputMode="decimal" style={champ} defaultValue={p.frais.locationCentimes != null ? p.frais.locationCentimes / 100 : ""} onChange={e => maj({ frais: { ...p.frais, locationCentimes: versCentimes(e.target.value) } })} /></label>
          <label style={{ fontSize: 12, color: C.doux }}>Autres (€)<input inputMode="decimal" style={champ} defaultValue={p.frais.autresCentimes != null ? p.frais.autresCentimes / 100 : ""} onChange={e => maj({ frais: { ...p.frais, autresCentimes: versCentimes(e.target.value) } })} /></label>
          <label style={{ fontSize: 12, color: C.doux, gridColumn: "1 / -1" }}>Prix total proposé (€) — proposition, non validée<input data-testid="presta-prix" inputMode="decimal" style={champ} defaultValue={p.prixVenteCentimes != null ? p.prixVenteCentimes / 100 : ""} onChange={e => maj({ prixVenteCentimes: versCentimes(e.target.value) })} /></label>
        </div>
        <div style={{ ...carte, fontSize: 14, display: "flex", flexDirection: "column", gap: 4 }}>
          <div>Matière : <b>{euros(r.matiere)}</b> · Emballage : {euros(r.emballage)} · Personnel : {euros(r.personnel)}</div>
          <div>Transport, location, autres : {euros(r.transport + r.location + r.autres)}</div>
          <div data-testid="presta-cout">Coût total : <b>{r.partiel ? "À calculer" : euros(r.total)}</b>{r.partiel ? <span style={{ color: C.orange }}> (partiel : {euros(r.total)} connus)</span> : ""}{!r.partiel && p.convives > 0 ? ` · ${euros(Math.round(r.total / p.convives))} / ${unite}` : ""}</div>
          {r.prixCentimes != null && r.partiel && <div data-testid="presta-marge">Prix proposé {euros(r.prixCentimes)} · marge : À calculer (coûts incomplets)</div>}
          {r.prixCentimes != null && !r.partiel && <div data-testid="presta-marge">Prix proposé {euros(r.prixCentimes)} ({euros(r.prixParUnite)} / {unite}) · marge {euros(r.marge)} · {r.tauxPct ?? "—"} % · coefficient {r.coefficient ?? "—"}</div>}
          <div data-testid="presta-cible" style={{ fontSize: 13 }}>Marge cible : {paramsRenta === "indisponible" ? "indisponible (réseau)" : cibleP?.pct != null ? `${cibleP.pct} % du prix (${cibleP.source === "famille" ? `proposition « ${cibleP.famille} »` : "cible générale"})` : "Non renseignée"}</div>
          {alerteP && <div data-testid="presta-alerte" style={{ color: alerteP.c, fontWeight: 700, fontSize: 13 }}>{alerteP.l} : {alerteP.m}</div>}
          {r.propositions.length > 0 && <div style={{ color: C.doux }}>Repères (non validés) : {r.propositions.map(x => `×${String(x.coefficient).replace(".", ",")} = ${euros(x.parUnite)} / ${unite}`).join(" · ")}</div>}
          {r.manquants.length > 0 && <div style={{ color: C.orange }}>Manque : {r.manquants.join(" ; ")}</div>}
          {r.alertes.map(a => <div key={a} style={{ color: C.orange }}>⚠️ {a}</div>)}
        </div>
      </div>}

      {onglet === "courses" && <ListeCourses prestations={[p]} recettes={recettes} />}

      {onglet === "planning" && <div data-testid="presta-planning" style={{ ...carte, display: "flex", flexDirection: "column", gap: 6 }}>
        {!p.date && <div style={{ color: C.orange, fontSize: 13 }}>Indiquez la date pour obtenir les dates réelles.</div>}
        {planning(p, recettes).map((t, i) => <div key={i} style={{ fontSize: 14, borderBottom: `1px solid ${C.ligne}`, padding: "4px 0" }}>
          <b>{libelleJour(t.jour)}{t.date ? ` (${t.date})` : ""}</b> · {t.titre}{t.portions != null ? ` · ${t.portions} portion(s)` : ""}{t.minutes != null ? ` · ~${Math.round(t.minutes / 6) / 10} h` : ""}
          {t.remarque && <div style={{ color: C.orange, fontSize: 12 }}>{t.remarque}</div>}
        </div>)}
      </div>}

      {onglet === "supports" && <div data-testid="presta-supports" style={{ ...carte, display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ fontSize: 13, color: C.doux }}>Documents imprimables (PDF via « Imprimer »). Rien n'est publié ; tant que vous ne cochez pas « validé », la mention BROUILLON apparaît.</div>
        <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 14 }}><input type="checkbox" checked={carteValidee} onChange={e => setCarteValidee(e.target.checked)} />J'ai relu et je valide ce support</label>
        <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 14 }}><input type="checkbox" checked={afficherPrix} onChange={e => setAfficherPrix(e.target.checked)} />Afficher le prix proposé</label>
        {(p.univers.length ? p.univers : (["bellafood"] as Pole[])).map(u => (
          <button key={u} data-testid={`carte-${u}`} style={bouton(true)} onClick={() => ouvrirImpression(carteMenuHtml(p, recettes, { valide: carteValidee, afficherPrix, univers: u }))}>🖨 Carte {UNIVERS[u]}</button>))}
        {bs.filter(b => b.recette).map(b => (
          <button key={b.ligne.recetteId} style={{ ...bouton(), fontSize: 13 }} onClick={() => ouvrirImpression(ficheProduitHtml(b.recette!, { valide: carteValidee, afficherPrix: false, univers: p.univers[0] || "bellafood" }))}>🏷 Fiche produit · {b.recette!.nom}{b.recette!.photo ? "" : " (sans photo)"}</button>))}
      </div>}

      {onglet === "devis" && <div data-testid="presta-devis" style={{ ...carte, display: "flex", flexDirection: "column", gap: 8, fontSize: 14 }}>
        <div>Le devis est créé dans <b>Ventes → Devis</b>, en brouillon, avec la prestation et les fiches. Client, conditions et prix sont à compléter par vous ; rien n'est envoyé.</div>
        <div style={{ color: C.doux, fontSize: 13 }}>Ensuite, le circuit existant s'applique : devis accepté → commande (Ventes → Commandes) → facture (Administratif). Aucune facture ni aucun paiement n'est créé ici.</div>
        {p.devisId ? <div data-testid="presta-devis-lie" style={{ color: C.ok }}>✓ Devis lié à cette prestation.</div> : null}
        <button data-testid="presta-creer-devis" style={bouton(true)} disabled={occupe} onClick={creerDevis}>{p.devisId ? "📄 Créer un nouveau devis brouillon" : "📄 Créer le devis brouillon"}</button>
        {onNavigue && <button style={bouton()} onClick={() => onNavigue("devis")}>Ouvrir Ventes → Devis</button>}
      </div>}

      {ctrl.length > 0 && <div style={{ fontSize: 13, color: C.orange }}>À compléter : {ctrl.join(" ; ")}</div>}
      {message && <div data-testid="presta-message" style={{ ...carte, fontSize: 13 }}>{message}</div>}
      <button data-testid="presta-enregistrer" style={bouton(true, C.ok)} disabled={occupe} onClick={() => enregistrer()}>💾 Enregistrer (brouillon privé)</button>
    </div>);
}
