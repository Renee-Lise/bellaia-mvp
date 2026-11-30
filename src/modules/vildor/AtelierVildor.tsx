"use client";
// ═══════════════════════════════════════════════════════════
// Vil'Dor Pâtisse — Atelier du jour, Stocks, Ingrédients (et recettes), Achats, Clients.
// • Données de L'ENTREPRISE seulement (tables atelier_* de la migration 0151, RLS : dirigeante ou permission).
//   Les stocks et achats de Bella'Studio ne sont jamais lus ici.
// • Tant que 0151 n'est pas appliquée : mode préparation (rien n'est inventé, aucune donnée fictive).
// • Erreur réseau : dernières données connues, datées — jamais « 0 ».
// • Prix et coûts : inconnus = « — » ; aucun prix fournisseur inventé (source obligatoire).
// Règles : ./regles.ts (testées).
// ═══════════════════════════════════════════════════════════
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { sbSelect, sbInsert, sbUpdate } from "../events/eventsAtelierLib";
import { C, SA, btn, champ, lbl, carte, ALLERGENES } from "../equipe/equipeLib";
import {
  afficherQuantite, alertesStock, appliquerMouvement, besoinsAchat, controlerExclusions, coutRecette, euros, fichesClients,
  listeAchats, planningAtelier, stocksCourants, versBase, type Commande, type Ingredient, type Mouvement, type Recette, type UniteSaisie,
} from "./regles";

export type VueAtelier = "jour" | "stocks" | "ingredients" | "achats" | "clients";
type Donnees = { ingredients: Ingredient[]; mouvements: Mouvement[]; recettes: Recette[]; fournisseurs: { id: string; nom: string }[]; achats: any[]; clients: any[]; preparations: any[] };
const VIDE: Donnees = { ingredients: [], mouvements: [], recettes: [], fournisseurs: [], achats: [], clients: [], preparations: [] };
const TABLES: [keyof Donnees, string, string][] = [
  ["ingredients", "atelier_ingredients", "actif=eq.true&order=nom.asc"], ["mouvements", "atelier_mouvements", "order=le.asc&limit=5000"],
  ["recettes", "atelier_recettes", "actif=eq.true&order=nom.asc"], ["fournisseurs", "atelier_fournisseurs", "actif=eq.true&order=nom.asc"],
  ["achats", "atelier_achats", "order=created_at.desc&limit=100"], ["clients", "atelier_clients", "order=nom.asc"], ["preparations", "atelier_preparations", "order=echeance.asc&limit=500"],
];
const auj = () => new Date().toISOString().slice(0, 10);
const cleCache = (org: string) => `vildor-atelier-${org}`;
const lireCache = (org: string): { le: string; d: Donnees } | null => { try { const x = localStorage.getItem(cleCache(org)); return x ? JSON.parse(x) : null; } catch { return null; } };
const ecrireCache = (org: string, d: Donnees) => { try { localStorage.setItem(cleCache(org), JSON.stringify({ le: new Date().toISOString(), d })); } catch { /* stockage indisponible */ } };
const BASE_ABSENTE = /42P01|PGRST20\d|does not exist|Could not find the table/i;

export default function AtelierVildor({ organisationId, vue, cmds }: { organisationId: string; vue: VueAtelier; cmds: any[] | null }) {
  const [etat, setEtat] = useState<"chargement" | "pret" | "base_absente" | "hors_ligne">("chargement");
  const [d, setD] = useState<Donnees>(VIDE);
  const [dateDonnees, setDateDonnees] = useState<string | null>(null);
  const [msg, setMsg] = useState("");

  const charger = useCallback(async () => {
    try {
      const res = await Promise.all(TABLES.map(([, t, q]) => sbSelect(t, `organisation_id=eq.${organisationId}&${q}`)));
      const nd = { ...VIDE }; TABLES.forEach(([k], i) => { (nd as any)[k] = res[i]; });
      setD(nd); setDateDonnees(null); setEtat("pret"); ecrireCache(organisationId, nd);
    } catch (e: any) {
      if (BASE_ABSENTE.test(String(e?.message))) { setEtat("base_absente"); return; }
      const c = lireCache(organisationId);
      if (c) { setD(c.d); setDateDonnees(c.le); }
      setEtat("hors_ligne");
    }
  }, [organisationId]);
  useEffect(() => { charger(); }, [charger]);

  const ajouter = async (table: string, ligne: Record<string, unknown>, ok: string) => {
    setMsg("");
    try { await sbInsert(table, { organisation_id: organisationId, ...ligne }, "return=minimal"); setMsg(`✅ ${ok}`); await charger(); return true; }
    catch (e: any) { setMsg(`❌ ${String(e?.message || e)}`); return false; }
  };

  // Commandes de l'entreprise : commandes de revente reçues de Bella'Studio (lignes réelles, jamais inventées).
  const commandes: Commande[] = useMemo(() => (cmds || []).map((c: any) => ({ id: c.id, reference: c.reference, statut: c.statut, date_retrait: c.date_retrait, simulation: !!c.simulation,
    lignes: (c.lignes || []).map((x: any) => ({ nom: x.nom, quantite: Number(x.quantite) || 0 })), client: { nom: "Bella'Studio (commandes de revente)" }, total_centimes: c.part_fournisseur_centimes ?? null, created_at: c.created_at })), [cmds]);
  const etats = useMemo(() => stocksCourants(d.mouvements), [d.mouvements]);

  if (etat === "chargement") return <div style={{ color: C.doux, fontFamily: SA }}>Chargement de l'atelier…</div>;
  const bandeau = etat === "base_absente" ? (
    <div data-test="atelier-preparation" style={{ ...carte, borderColor: `${C.orange}66`, fontSize: 13, lineHeight: 1.5 }}>
      🛠 <b>Mode préparation.</b> Stocks, ingrédients, achats et clients de Vil'Dor sont prêts dans l'application mais pas encore activés dans la base
      (migration 0151, appliquée après une sauvegarde vérifiée et l'accord de la fondatrice). Rien n'est inventé en attendant : seules vos commandes réelles s'affichent.
    </div>) : etat === "hors_ligne" ? (
    <div data-test="atelier-hors-ligne" role="status" style={{ ...carte, borderColor: `${C.orange}66`, fontSize: 13 }}>
      ⚠️ Connexion impossible. {dateDonnees ? <>Dernières données connues du <b>{new Date(dateDonnees).toLocaleString("fr-FR")}</b>.</> : "Aucune donnée enregistrée sur cet appareil : rien n'est affiché plutôt qu'un faux zéro."}
      <div style={{ marginTop: 6 }}><button style={btn()} onClick={charger}>Réessayer</button></div>
    </div>) : null;
  const ecriture = etat === "pret";
  const donneesConnues = etat === "pret" || (etat === "hors_ligne" && !!dateDonnees);

  return (
    <div data-test={`atelier-${vue}`} style={{ fontFamily: SA, color: C.texte, display: "flex", flexDirection: "column", gap: 10, minWidth: 0 }}>
      {bandeau}
      {msg && <div role="status" style={{ fontSize: 13, color: msg.startsWith("❌") ? C.rouge : C.ok, overflowWrap: "anywhere" }}>{msg}</div>}
      {vue === "jour" && <Jour commandes={commandes} cmdsConnues={cmds != null} recettes={d.recettes} preparations={d.preparations} ecriture={ecriture} ajouter={ajouter} />}
      {vue === "stocks" && <Stocks d={d} etats={etats} connues={donneesConnues} ecriture={ecriture} ajouter={ajouter} />}
      {vue === "ingredients" && <Ingredients d={d} connues={donneesConnues} ecriture={ecriture} ajouter={ajouter} />}
      {vue === "achats" && <Achats d={d} etats={etats} commandes={commandes} cmdsConnues={cmds != null} connues={donneesConnues} ecriture={ecriture} ajouter={ajouter} />}
      {vue === "clients" && <Clients d={d} commandes={commandes} cmdsConnues={cmds != null} connues={donneesConnues} ecriture={ecriture} ajouter={ajouter} />}
    </div>
  );
}

type Ajout = (table: string, ligne: Record<string, unknown>, ok: string) => Promise<boolean>;
const Ligne = ({ children, t }: { children: React.ReactNode; t?: string }) => <div data-test={t} style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", fontSize: 13, minWidth: 0, overflowWrap: "anywhere" }}>{children}</div>;
const Inconnu = ({ quoi }: { quoi: string }) => <div style={{ ...carte, color: C.doux, fontSize: 13 }}>{quoi} : inconnu pour l'instant (« — »).</div>;

function Jour({ commandes, cmdsConnues, recettes, preparations, ecriture, ajouter }: { commandes: Commande[]; cmdsConnues: boolean; recettes: Recette[]; preparations: any[]; ecriture: boolean; ajouter: Ajout }) {
  if (!cmdsConnues) return <div data-test="jour-indisponible" style={{ ...carte, color: C.orange }}>⚠️ Préparations indisponibles : les commandes n'ont pas pu être lues (réseau). Rien n'est affiché plutôt qu'une liste vide trompeuse.</div>;
  const j = auj(); const p = planningAtelier(commandes, recettes, j);
  const fait = (x: any) => preparations.some(r => r.commande_ref === x.commande && r.produit === x.produit && r.echeance === x.echeance && r.statut === "fait");
  return (
    <>
      <div style={{ ...carte, display: "flex", flexDirection: "column", gap: 8 }}>
        <b style={{ fontSize: 16 }}>👩‍🍳 À préparer aujourd'hui ({new Date(j + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })})</b>
        {!p.aujourdhui.length && <div data-test="jour-rien" style={{ fontSize: 13, color: C.doux }}>Aucune préparation prévue aujourd'hui (commandes confirmées).</div>}
        {p.aujourdhui.map(x => (
          <div key={x.commande + x.produit + x.echeance} data-test="jour-preparation" style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", alignItems: "center", borderTop: `1px solid ${C.ligne}`, paddingTop: 6 }}>
            <div style={{ fontSize: 13, minWidth: 0, overflowWrap: "anywhere" }}><b>{x.quantite} × {x.produit}</b> · {x.commande} · retrait {new Date(x.echeance + "T12:00").toLocaleDateString("fr-FR")}
              {x.en_retard && <span style={{ color: C.rouge, fontWeight: 800 }}> · en retard</span>}{!x.recette && <span style={{ color: C.orange }}> · sans recette</span>}</div>
            {fait(x) ? <span style={{ color: C.ok, fontWeight: 800, fontSize: 13 }}>✅ Fait</span>
              : ecriture && <button style={btn(true, C.ok)} onClick={() => ajouter("atelier_preparations", { commande_ref: x.commande, produit: x.produit, quantite: x.quantite, echeance: x.echeance, a_faire_le: x.a_faire_le, statut: "fait", fait_le: new Date().toISOString() }, `${x.produit} : préparation notée faite`)}>Marquer fait</button>}
          </div>))}
      </div>
      {p.a_venir.length > 0 && <div style={{ ...carte, display: "flex", flexDirection: "column", gap: 4 }}><b>À venir</b>{p.a_venir.slice(0, 15).map(x => <Ligne key={x.commande + x.produit}><span>{x.quantite} × {x.produit} · {x.commande}</span><span style={{ color: C.doux }}>à faire le {new Date(x.a_faire_le + "T12:00").toLocaleDateString("fr-FR")}</span></Ligne>)}</div>}
      {p.sans_recette.length > 0 && <div style={{ fontSize: 12, color: C.orange }}>Sans recette reliée (délai de 1 jour par défaut) : {p.sans_recette.join(" ; ")}</div>}
    </>
  );
}

function Stocks({ d, etats, connues, ecriture, ajouter }: { d: Donnees; etats: ReturnType<typeof stocksCourants>; connues: boolean; ecriture: boolean; ajouter: Ajout }) {
  const [f, setF] = useState({ ingredient_id: "", type: "entree", quantite: "", unite: "g", motif: "" });
  const [err, setErr] = useState("");
  if (!connues) return <Inconnu quoi="Stocks" />;
  const al = alertesStock(d.ingredients, etats);
  const enregistrer = async () => {
    setErr(""); const i = d.ingredients.find(x => x.id === f.ingredient_id); if (!i) { setErr("Choisissez un ingrédient."); return; }
    const b = versBase(Number(String(f.quantite).replace(",", ".")), (i.unite === "piece" ? "piece" : f.unite) as UniteSaisie);
    if (!b) { setErr("Quantité invalide."); return; }
    const r = appliquerMouvement(etats.get(i.id)?.stock ?? 0, { type: f.type as any, quantite: b.quantite, motif: f.motif });
    if (r.ok === false) { setErr(r.message); return; }
    if (await ajouter("atelier_mouvements", { ingredient_id: i.id, type: f.type, quantite: b.quantite, motif: f.motif || null }, "Mouvement enregistré")) setF({ ...f, quantite: "", motif: "" });
  };
  return (
    <>
      {al.length > 0 && <div data-test="stocks-alertes" style={{ ...carte, borderColor: `${C.orange}66`, display: "flex", flexDirection: "column", gap: 4 }}><b>⚠️ À surveiller</b>{al.map(a => <Ligne key={a.ingredient_id}><span>{a.nom}</span><span style={{ color: a.niveau === "anomalie" ? C.rouge : C.orange }}>{a.message}</span></Ligne>)}</div>}
      <div data-test="stocks-liste" style={{ ...carte, display: "flex", flexDirection: "column", gap: 6 }}>
        <b>Stock courant</b>
        {!d.ingredients.length && <div style={{ fontSize: 13, color: C.doux }}>Aucun ingrédient enregistré.</div>}
        {d.ingredients.map(i => { const e = etats.get(i.id); return (
          <Ligne key={i.id} t="stock-ligne"><span>{i.nom}</span><b style={{ color: e && e.stock < 0 ? C.rouge : C.texte }}>{e ? afficherQuantite(e.stock, i.unite) : "— (jamais inventorié)"}</b></Ligne>); })}
      </div>
      {ecriture && d.ingredients.length > 0 && (
        <div style={{ ...carte, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 8 }}>
          <b style={{ gridColumn: "1 / -1" }}>Nouveau mouvement</b>
          <label><div style={lbl}>Ingrédient</div><select data-test="mvt-ingredient" style={champ} value={f.ingredient_id} onChange={e => setF({ ...f, ingredient_id: e.target.value })}><option value="">—</option>{d.ingredients.map(i => <option key={i.id} value={i.id}>{i.nom}</option>)}</select></label>
          <label><div style={lbl}>Type</div><select data-test="mvt-type" style={champ} value={f.type} onChange={e => setF({ ...f, type: e.target.value })}><option value="entree">Entrée (réception)</option><option value="sortie">Sortie (production)</option><option value="perte">Perte</option><option value="inventaire">Inventaire (quantité comptée)</option></select></label>
          <label><div style={lbl}>Quantité</div><input data-test="mvt-quantite" inputMode="decimal" style={champ} value={f.quantite} onChange={e => setF({ ...f, quantite: e.target.value })} /></label>
          <label><div style={lbl}>Unité</div><select data-test="mvt-unite" style={champ} value={f.unite} onChange={e => setF({ ...f, unite: e.target.value })}><option value="g">g</option><option value="kg">kg</option><option value="ml">ml</option><option value="cl">cl</option><option value="l">l</option><option value="piece">pièce</option></select></label>
          <label style={{ gridColumn: "1 / -1" }}><div style={lbl}>Motif {f.type === "perte" ? "(obligatoire)" : "(facultatif)"}</div><input data-test="mvt-motif" style={champ} value={f.motif} onChange={e => setF({ ...f, motif: e.target.value })} /></label>
          {err && <div data-test="mvt-erreur" style={{ gridColumn: "1 / -1", color: C.rouge, fontSize: 13 }}>{err}</div>}
          <div style={{ gridColumn: "1 / -1" }}><button data-test="mvt-enregistrer" style={btn(true)} onClick={enregistrer}>Enregistrer</button></div>
        </div>)}
    </>
  );
}

function Ingredients({ d, connues, ecriture, ajouter }: { d: Donnees; connues: boolean; ecriture: boolean; ajouter: Ajout }) {
  const [f, setF] = useState({ nom: "", unite: "g", allergenes: [] as string[], fournisseur_id: "", prix: "", pour: "", source: "" });
  const [nf, setNf] = useState("");
  const [r, setR] = useState({ nom: "", produit: "", rendement: "1", delai: "1", lignes: [] as { ingredient_id: string; quantite: string }[] });
  const [err, setErr] = useState("");
  if (!connues) return <Inconnu quoi="Ingrédients" />;
  const exc = f.nom ? controlerExclusions(f.nom) : [];
  const enregistrer = async () => {
    setErr(""); if (!f.nom.trim()) { setErr("Nom requis."); return; }
    if (exc.some(e => e.bloquant)) { setErr(`Refusé : ${exc.map(e => e.detail).join(", ")} (exclusions maison).`); return; }
    const prix = f.prix ? Math.round(Number(f.prix.replace(",", ".")) * 100) : null; const pour = f.pour ? versBase(Number(f.pour.replace(",", ".")), (f.unite === "piece" ? "piece" : f.unite === "ml" ? "l" : "kg") as UniteSaisie) : null;
    if (prix != null && (!pour || !f.source)) { setErr("Un prix s'enregistre avec sa quantité et sa source (facture, devis, ticket ou catalogue)."); return; }
    if (await ajouter("atelier_ingredients", { nom: f.nom.trim(), unite: f.unite, allergenes: f.allergenes, fournisseur_id: f.fournisseur_id || null, prix_centimes: prix, prix_pour_quantite: prix == null ? null : pour!.quantite, prix_source: prix == null ? null : f.source, prix_date: prix == null ? null : auj() }, "Ingrédient ajouté"))
      setF({ nom: "", unite: "g", allergenes: [], fournisseur_id: "", prix: "", pour: "", source: "" });
  };
  const enregistrerRecette = async () => {
    setErr(""); if (!r.nom.trim() || !r.lignes.length) { setErr("Recette : nom et au moins un ingrédient."); return; }
    const ex = controlerExclusions(`${r.nom} ${r.produit}`).filter(e => e.bloquant); if (ex.length) { setErr(`Recette refusée : ${ex.map(e => e.detail).join(", ")}.`); return; }
    if (await ajouter("atelier_recettes", { nom: r.nom.trim(), produit: r.produit.trim() || null, rendement: Number(r.rendement) || 1, delai_jours: Number(r.delai) || 0, lignes: r.lignes.filter(l => l.ingredient_id && Number(l.quantite) > 0).map(l => ({ ingredient_id: l.ingredient_id, quantite: Number(l.quantite) })) }, "Recette enregistrée"))
      setR({ nom: "", produit: "", rendement: "1", delai: "1", lignes: [] });
  };
  return (
    <>
      <div data-test="ingredients-liste" style={{ ...carte, display: "flex", flexDirection: "column", gap: 6 }}>
        <b>Ingrédients</b>
        {!d.ingredients.length && <div style={{ fontSize: 13, color: C.doux }}>Aucun ingrédient enregistré.</div>}
        {d.ingredients.map(i => (
          <Ligne key={i.id} t="ingredient-ligne"><span>{i.nom}{i.allergenes?.length ? <span style={{ color: C.orange }}> · {i.allergenes.join(", ")}</span> : null}</span>
            <span style={{ color: C.doux }}>{i.prix_centimes != null && i.prix_pour_quantite ? `${euros(i.prix_centimes)} / ${afficherQuantite(i.prix_pour_quantite, i.unite)} (${i.prix_source})` : "prix : —"}</span></Ligne>))}
      </div>
      <div data-test="recettes-liste" style={{ ...carte, display: "flex", flexDirection: "column", gap: 6 }}>
        <b>Recettes (composition et coût de revient matière)</b>
        {!d.recettes.length && <div style={{ fontSize: 13, color: C.doux }}>Aucune recette reliée. Les fiches importées restent dans « Atelier & recettes ».</div>}
        {d.recettes.map(x => { const c = coutRecette(x, d.ingredients); return (
          <Ligne key={x.id} t="recette-ligne"><span>{x.nom}{x.produit ? ` (${x.produit})` : ""} · {x.rendement} unité(s){c.allergenes.length ? <span style={{ color: C.orange }}> · {c.allergenes.join(", ")}</span> : null}</span>
            <span>{c.total_centimes == null ? <span title={`Prix manquant : ${c.manquants.join(", ")}`}>coût : — <span style={{ color: C.doux }}>(prix manquant : {c.manquants.join(", ")})</span></span> : <>coût {euros(c.total_centimes)} · {euros(c.par_unite_centimes)} / unité</>}</span></Ligne>); })}
      </div>
      {ecriture && (
        <div style={{ ...carte, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 8 }}>
          <b style={{ gridColumn: "1 / -1" }}>Nouvel ingrédient</b>
          <label style={{ gridColumn: "1 / -1" }}><div style={lbl}>Nom</div><input data-test="ing-nom" style={champ} value={f.nom} onChange={e => setF({ ...f, nom: e.target.value })} /></label>
          {exc.length > 0 && <div data-test="ing-exclusion" style={{ gridColumn: "1 / -1", fontSize: 13, color: exc.some(e => e.bloquant) ? C.rouge : C.orange }}>{exc.map(e => `${e.bloquant ? "⛔" : "🔎"} ${e.detail}`).join(" · ")}</div>}
          <label><div style={lbl}>Unité</div><select style={champ} value={f.unite} onChange={e => setF({ ...f, unite: e.target.value })}><option value="g">grammes</option><option value="ml">millilitres</option><option value="piece">pièces</option></select></label>
          <label><div style={lbl}>Fournisseur</div><select style={champ} value={f.fournisseur_id} onChange={e => setF({ ...f, fournisseur_id: e.target.value })}><option value="">—</option>{d.fournisseurs.map(x => <option key={x.id} value={x.id}>{x.nom}</option>)}</select></label>
          <label><div style={lbl}>Prix payé (€, facultatif)</div><input inputMode="decimal" style={champ} value={f.prix} onChange={e => setF({ ...f, prix: e.target.value })} /></label>
          <label><div style={lbl}>Pour ({f.unite === "piece" ? "pièces" : f.unite === "ml" ? "litres" : "kg"})</div><input inputMode="decimal" style={champ} value={f.pour} onChange={e => setF({ ...f, pour: e.target.value })} /></label>
          <label><div style={lbl}>Source du prix</div><select style={champ} value={f.source} onChange={e => setF({ ...f, source: e.target.value })}><option value="">—</option><option value="facture">Facture</option><option value="ticket">Ticket</option><option value="devis">Devis</option><option value="catalogue_fournisseur">Catalogue fournisseur</option></select></label>
          <div style={{ gridColumn: "1 / -1", display: "flex", gap: 6, flexWrap: "wrap" }}>{ALLERGENES.map(([k, l]) => <button key={k} style={{ ...btn(f.allergenes.includes(k), C.orange), fontSize: 12 }} onClick={() => setF({ ...f, allergenes: f.allergenes.includes(k) ? f.allergenes.filter(a => a !== k) : [...f.allergenes, k] })}>{l}</button>)}</div>
          <div style={{ gridColumn: "1 / -1" }}><button data-test="ing-enregistrer" style={btn(true)} onClick={enregistrer}>Ajouter l'ingrédient</button></div>
          <b style={{ gridColumn: "1 / -1", marginTop: 6 }}>Nouveau fournisseur</b>
          <input data-test="four-nom" style={{ ...champ, gridColumn: "1 / -1" }} placeholder="Nom du fournisseur" value={nf} onChange={e => setNf(e.target.value)} />
          <div style={{ gridColumn: "1 / -1" }}><button style={btn()} onClick={async () => { if (nf.trim() && await ajouter("atelier_fournisseurs", { nom: nf.trim() }, "Fournisseur ajouté")) setNf(""); }}>Ajouter le fournisseur</button></div>
          {d.ingredients.length > 0 && <>
            <b style={{ gridColumn: "1 / -1", marginTop: 6 }}>Nouvelle recette</b>
            <label><div style={lbl}>Nom</div><input data-test="rec-nom" style={champ} value={r.nom} onChange={e => setR({ ...r, nom: e.target.value })} /></label>
            <label><div style={lbl}>Produit vendu</div><input style={champ} value={r.produit} onChange={e => setR({ ...r, produit: e.target.value })} /></label>
            <label><div style={lbl}>Unités produites</div><input inputMode="decimal" style={champ} value={r.rendement} onChange={e => setR({ ...r, rendement: e.target.value })} /></label>
            <label><div style={lbl}>Délai (jours avant retrait)</div><input inputMode="numeric" style={champ} value={r.delai} onChange={e => setR({ ...r, delai: e.target.value })} /></label>
            {r.lignes.map((l, k) => <React.Fragment key={k}>
              <select style={champ} value={l.ingredient_id} onChange={e => setR({ ...r, lignes: r.lignes.map((x, j) => j === k ? { ...x, ingredient_id: e.target.value } : x) })}><option value="">—</option>{d.ingredients.map(i => <option key={i.id} value={i.id}>{i.nom} ({i.unite})</option>)}</select>
              <input inputMode="decimal" placeholder="quantité (g, ml ou pièces)" style={champ} value={l.quantite} onChange={e => setR({ ...r, lignes: r.lignes.map((x, j) => j === k ? { ...x, quantite: e.target.value } : x) })} />
            </React.Fragment>)}
            <div style={{ gridColumn: "1 / -1", display: "flex", gap: 6, flexWrap: "wrap" }}>
              <button style={btn()} onClick={() => setR({ ...r, lignes: [...r.lignes, { ingredient_id: "", quantite: "" }] })}>+ Ingrédient</button>
              <button data-test="rec-enregistrer" style={btn(true)} onClick={enregistrerRecette}>Enregistrer la recette</button>
            </div>
          </>}
          {err && <div data-test="ing-erreur" style={{ gridColumn: "1 / -1", color: C.rouge, fontSize: 13 }}>{err}</div>}
        </div>)}
    </>
  );
}

function Achats({ d, etats, commandes, cmdsConnues, connues, ecriture, ajouter }: { d: Donnees; etats: ReturnType<typeof stocksCourants>; commandes: Commande[]; cmdsConnues: boolean; connues: boolean; ecriture: boolean; ajouter: Ajout }) {
  if (!connues) return <Inconnu quoi="Achats" />;
  if (!cmdsConnues) return <div style={{ ...carte, color: C.orange }}>⚠️ Besoins d'achat indisponibles : les commandes n'ont pas pu être lues (réseau).</div>;
  const b = besoinsAchat(commandes, d.recettes, d.ingredients, etats, auj());
  const liste = listeAchats(b.lignes, d.ingredients, d.fournisseurs);
  return (
    <>
      <div data-test="achats-liste" style={{ ...carte, display: "flex", flexDirection: "column", gap: 8 }}>
        <b>🛒 Liste d'achats (commandes confirmées − stock)</b>
        {!liste.length && <div data-test="achats-rien" style={{ fontSize: 13, color: C.doux }}>Rien à acheter pour les commandes confirmées reliées à une recette.</div>}
        {liste.map(g => (
          <div key={g.fournisseur} data-test="achats-groupe" style={{ borderTop: `1px solid ${C.ligne}`, paddingTop: 6 }}>
            <Ligne><b>{g.fournisseur}</b><span>estimation : {euros(g.total_estime_centimes)}</span></Ligne>
            {g.lignes.map(l => <Ligne key={l.nom}><span>{l.nom}</span><span>{l.quantite} · {euros(l.estimation_centimes)}</span></Ligne>)}
            {ecriture && <button style={{ ...btn(), marginTop: 6 }} onClick={() => ajouter("atelier_achats", { fournisseur_id: g.fournisseur_id, statut: "a_commander", lignes: g.lignes.map(l => ({ ingredient: l.nom, quantite: l.quantite, ingredient_id: l.ingredient_id, quantite_base: l.quantite_base })), total_centimes: null }, `Achat « ${g.fournisseur} » enregistré (montant à reporter depuis la facture)`)}>Enregistrer cet achat</button>}
          </div>))}
        <div style={{ fontSize: 12, color: C.doux }}>Estimations uniquement à partir de prix réels et sourcés ; sinon « — ». Le montant d'un achat se reporte depuis la facture.</div>
      </div>
      {b.lignes.some(x => x.stock_inconnu) && <div style={{ fontSize: 12, color: C.orange }}>Stock jamais inventorié pour : {b.lignes.filter(x => x.stock_inconnu).map(x => x.nom).join(", ")} (quantité totale proposée).</div>}
      {b.non_rapprochees.length > 0 && <div data-test="achats-non-rapprochees" style={{ fontSize: 12, color: C.orange }}>Produits sans recette reliée (non comptés, jamais devinés) : {b.non_rapprochees.join(" ; ")}</div>}
      {d.achats.length > 0 && <div style={{ ...carte, display: "flex", flexDirection: "column", gap: 4 }}><b>Achats enregistrés</b>{d.achats.slice(0, 20).map(a => <div key={a.id}><Ligne><span>{a.reference || new Date(a.created_at).toLocaleDateString("fr-FR")} · {(a.lignes || []).length} ligne(s)</span><span>{a.statut === "a_commander" ? "à commander" : a.statut === "recu" ? "reçu" : a.statut} · {euros(a.total_centimes)}</span></Ligne>
        {ecriture && ["a_commander", "commande"].includes(a.statut) && <Reception achat={a} nomDe={(id: string) => d.ingredients.find(i => i.id === id)?.nom || "ingrédient"} />}</div>)}</div>}
    </>
  );
}

function Clients({ d, commandes, cmdsConnues, connues, ecriture, ajouter }: { d: Donnees; commandes: Commande[]; cmdsConnues: boolean; connues: boolean; ecriture: boolean; ajouter: Ajout }) {
  const [f, setF] = useState({ nom: "", telephone: "", allergies: "", consentement: false });
  const fiches = cmdsConnues ? fichesClients(commandes) : null;
  return (
    <>
      <div data-test="clients-revente" style={{ ...carte, display: "flex", flexDirection: "column", gap: 6 }}>
        <b>Clients professionnels</b>
        {fiches == null ? <div style={{ fontSize: 13, color: C.orange }}>⚠️ Commandes illisibles (réseau) : données inconnues.</div>
          : !fiches.length ? <div style={{ fontSize: 13, color: C.doux }}>Aucune commande réelle pour l'instant.</div>
          : fiches.map(x => <Ligne key={x.cle} t="client-fiche"><span>{x.nom} · {x.commandes} commande(s){x.produits[0] ? ` · surtout ${x.produits[0][0]}` : ""}</span><span>{euros(x.total_centimes)}</span></Ligne>)}
      </div>
      {connues ? (
        <div data-test="clients-directs" style={{ ...carte, display: "flex", flexDirection: "column", gap: 6 }}>
          <b>Clients directs</b>
          {!d.clients.length && <div style={{ fontSize: 13, color: C.doux }}>Aucun client direct enregistré.</div>}
          {d.clients.map(c => <Ligne key={c.id} t="client-direct"><span>{c.nom}{c.allergies ? <span style={{ color: C.orange }}> · allergies : {c.allergies}</span> : null}</span><span style={{ color: C.doux }}>{c.consentement_contact ? "contact accepté" : "sans consentement de contact"}</span></Ligne>)}
        </div>) : <Inconnu quoi="Clients directs" />}
      {ecriture && (
        <div style={{ ...carte, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 8 }}>
          <b style={{ gridColumn: "1 / -1" }}>Nouveau client direct</b>
          <label><div style={lbl}>Nom</div><input data-test="cli-nom" style={champ} value={f.nom} onChange={e => setF({ ...f, nom: e.target.value })} /></label>
          <label><div style={lbl}>Téléphone</div><input inputMode="tel" style={champ} value={f.telephone} onChange={e => setF({ ...f, telephone: e.target.value })} /></label>
          <label style={{ gridColumn: "1 / -1" }}><div style={lbl}>Allergies déclarées</div><input style={champ} value={f.allergies} onChange={e => setF({ ...f, allergies: e.target.value })} /></label>
          <label style={{ gridColumn: "1 / -1", display: "flex", gap: 8, alignItems: "center", fontSize: 13, minHeight: 40 }}><input type="checkbox" checked={f.consentement} onChange={e => setF({ ...f, consentement: e.target.checked })} style={{ width: 22, height: 22 }} /> Le client accepte d'être recontacté</label>
          <div style={{ gridColumn: "1 / -1" }}><button data-test="cli-enregistrer" style={btn(true)} onClick={async () => { if (f.nom.trim() && await ajouter("atelier_clients", { nom: f.nom.trim(), telephone: f.telephone || null, allergies: f.allergies || null, consentement_contact: f.consentement }, "Client ajouté")) setF({ nom: "", telephone: "", allergies: "", consentement: false }); }}>Ajouter le client</button></div>
        </div>)}
    </>
  );
}

/** Réception d'un achat : lot et DLC par ligne ; l'entrée de stock est créée par la base (0153), une seule fois. */
function Reception({ achat, nomDe }: { achat: any; nomDe: (id: string) => string }) {
  const [ouvert, setOuvert] = useState(false); const [msg, setMsg] = useState("");
  const [l, setL] = useState<any[]>(() => (achat.lignes || []).map((x: any) => ({ ...x, lot: x.lot || "", dlc: x.dlc || "" })));
  const structurees = l.filter(x => x.ingredient_id && Number(x.quantite_base) > 0).length;
  if (!ouvert) return <button data-test="achat-receptionner" style={{ ...btn(), minHeight: 44, marginTop: 4 }} onClick={() => setOuvert(true)}>📥 Réceptionner</button>;
  return (
    <div data-test="achat-reception" style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 6 }}>
      {l.map((x, i) => x.ingredient_id && Number(x.quantite_base) > 0 ? (
        <div key={i} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 6 }}>
          <div style={{ fontSize: 13, alignSelf: "center", minWidth: 0, overflowWrap: "anywhere" }}>{nomDe(x.ingredient_id)} · {x.quantite}</div>
          <input aria-label="Numéro de lot" placeholder="N° de lot" style={champ} value={x.lot} onChange={e => setL(l.map((y, j) => j === i ? { ...y, lot: e.target.value } : y))} />
          <input aria-label="DLC" type="date" style={champ} value={x.dlc} onChange={e => setL(l.map((y, j) => j === i ? { ...y, dlc: e.target.value } : y))} />
        </div>) : <div key={i} style={{ fontSize: 12, color: C.orange }}>{x.ingredient || "ligne"} : saisie libre, entrée de stock à faire à la main.</div>)}
      <button data-test="achat-confirmer-reception" style={{ ...btn(true), minHeight: 44 }} onClick={async () => {
        try { await sbUpdate("atelier_achats", achat.id, { lignes: l.map(x => ({ ...x, lot: x.lot || null, dlc: x.dlc || null })), statut: "recu", date_reception: auj() }); setMsg(`✅ Achat reçu : ${structurees} entrée(s) de stock créée(s) automatiquement.`); }
        catch (e: any) { setMsg(`❌ ${String(e?.message || e)}`); }
      }}>Confirmer la réception</button>
      {msg && <div role="status" style={{ fontSize: 13, color: msg.startsWith("❌") ? C.rouge : C.ok }}>{msg}</div>}
    </div>);
}
