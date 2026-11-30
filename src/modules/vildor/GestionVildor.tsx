"use client";
// ═══════════════════════════════════════════════════════════
// Vil'Dor Pâtisse — Coûts & marges, Traçabilité (lots, températures, rappel), Encaissements SumUp.
// • Données de L'ENTREPRISE seulement (0151, 0153, 0149 ; RLS : dirigeante ou permission). Rien de Bella'Studio.
// • Tant que 0151/0153 (ou 0149) ne sont pas appliquées : mode préparation, aucune donnée fictive.
// • Erreur réseau : dernières données connues, datées — jamais « 0 ». Coûts inconnus : « — ».
// • Prix de vente non validés = propositions ; validation et taux horaire : dirigeante seulement (contrôlé en base).
// Règles : ./gestion.ts (testées).
// ═══════════════════════════════════════════════════════════
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { sbSelect, sbInsert, sbUpdate } from "../events/eventsAtelierLib";
import { C, SA, btn, champ, lbl, carte } from "../equipe/equipeLib";
import { euros, type Ingredient } from "./regles";
import { alertesLots, controleTemperature, coutComplet, encaissementsEtMarges, margeCommande, margeProduit, rappelLot, type RecetteChiffree } from "./gestion";

export type VueGestion = "couts" | "tracabilite" | "encaissements";
type D = { parametres: any[]; recettes: RecetteChiffree[]; ingredients: Ingredient[]; lots: any[]; lotsProd: any[]; compo: any[]; temperatures: any[]; lignes: any[]; commandes: any[]; operations: any[] };
const VIDE: D = { parametres: [], recettes: [], ingredients: [], lots: [], lotsProd: [], compo: [], temperatures: [], lignes: [], commandes: [], operations: [] };
// Tables de 0151/0153 (atelier) puis de 0149 (paiements) — chargées séparément : 0149 peut manquer sans bloquer le reste.
const ATELIER: [keyof D, string, string][] = [
  ["parametres", "atelier_parametres", ""], ["recettes", "atelier_recettes", "actif=eq.true&order=nom.asc"], ["ingredients", "atelier_ingredients", "actif=eq.true&order=nom.asc"],
  ["lots", "atelier_lots", "order=date_reception.desc&limit=300"], ["lotsProd", "atelier_lots_production", "order=fabrique_le.desc&limit=300"],
  ["compo", "atelier_lots_composition", "limit=2000"], ["temperatures", "atelier_temperatures", "order=releve_le.desc&limit=60"], ["lignes", "atelier_commande_lignes", "limit=2000"],
];
const PAIEMENTS: [keyof D, string, string][] = [["commandes", "paiement_commandes", "order=created_at.desc&limit=300"], ["operations", "paiement_operations", "limit=2000"]];
const BASE_ABSENTE = /42P01|PGRST20\d|does not exist|Could not find the table/i;
const auj = () => new Date().toISOString().slice(0, 10);
const b44 = (fort = false, c?: string): React.CSSProperties => ({ ...btn(fort, c), minHeight: 44 });
const Ligne = ({ children }: { children: React.ReactNode }) => <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", fontSize: 13, borderTop: `1px solid ${C.ligne}`, paddingTop: 6, minWidth: 0 }}>{children}</div>;
const lireCache = (k: string) => { try { const x = localStorage.getItem(k); return x ? JSON.parse(x) : null; } catch { return null; } };
const ecrireCache = (k: string, v: any) => { try { localStorage.setItem(k, JSON.stringify({ le: new Date().toISOString(), v })); } catch { /* stockage indisponible */ } };

export default function GestionVildor({ organisationId, vue }: { organisationId: string; vue: VueGestion }) {
  const [etat, setEtat] = useState<{ atelier: "chargement" | "pret" | "base_absente" | "hors_ligne"; paiements: "pret" | "base_absente" | "hors_ligne" | "chargement" }>({ atelier: "chargement", paiements: "chargement" });
  const [d, setD] = useState<D>(VIDE); const [date, setDate] = useState<string | null>(null); const [msg, setMsg] = useState("");
  const cle = `vildor-gestion-${organisationId}`;
  const charger = useCallback(async () => {
    const lire = async (l: [keyof D, string, string][]) => { const r = await Promise.all(l.map(([, t, q]) => sbSelect(t, `organisation_id=eq.${organisationId}${q ? "&" + q : ""}`))); const o: Partial<D> = {}; l.forEach(([k], i) => { (o as any)[k] = r[i]; }); return o; };
    let nd: D = { ...VIDE }; const ne = { atelier: "pret" as any, paiements: "pret" as any }; let horsLigne = false;
    try { nd = { ...nd, ...(await lire(ATELIER)) }; } catch (e: any) { if (BASE_ABSENTE.test(String(e?.message))) ne.atelier = "base_absente"; else { ne.atelier = "hors_ligne"; horsLigne = true; } }
    try { nd = { ...nd, ...(await lire(PAIEMENTS)) }; } catch (e: any) { if (BASE_ABSENTE.test(String(e?.message))) ne.paiements = "base_absente"; else { ne.paiements = "hors_ligne"; horsLigne = true; } }
    if (horsLigne) { const c = lireCache(cle); if (c) { setD(c.v); setDate(c.le); } }
    else { setD(nd); setDate(null); if (ne.atelier === "pret") ecrireCache(cle, nd); }
    setEtat(ne);
  }, [organisationId, cle]);
  useEffect(() => { charger(); }, [charger]);
  const action = async (f: () => Promise<unknown>, ok: string) => { setMsg(""); try { await f(); setMsg(`✅ ${ok}`); await charger(); return true; } catch (e: any) { setMsg(`❌ ${String(e?.message || e)}`); return false; } };

  const p = { taux_horaire_centimes: d.parametres[0]?.taux_horaire_centimes ?? null };
  if (etat.atelier === "chargement") return <div style={{ color: C.doux, fontFamily: SA }}>Chargement…</div>;
  const ecriture = etat.atelier === "pret";
  const bandeau = etat.atelier === "base_absente" ? (
    <div data-test="gestion-preparation" style={{ ...carte, borderColor: `${C.orange}66`, fontSize: 13, lineHeight: 1.5 }}>
      🛠 <b>Mode préparation.</b> Coûts complets, marges, lots, températures et rappel sont prêts dans l'application mais pas encore activés dans la base
      (migrations 0151 et 0153, après sauvegarde vérifiée et accord de la fondatrice). Aucune donnée n'est inventée en attendant.
    </div>) : etat.atelier === "hors_ligne" ? (
    <div data-test="gestion-hors-ligne" style={{ ...carte, borderColor: `${C.orange}66`, fontSize: 13 }}>
      📡 Connexion impossible. {date ? <>Dernières données connues du <b>{new Date(date).toLocaleString("fr-FR")}</b> (lecture seule).</> : "Aucune donnée connue sur cet appareil : rien n'est affiché plutôt que des chiffres faux."}
    </div>) : null;
  const connues = etat.atelier === "pret" || !!date;

  return (
    <div data-test={`gestion-${vue}`} style={{ fontFamily: SA, color: C.texte, display: "flex", flexDirection: "column", gap: 10, minWidth: 0 }}>
      {bandeau}
      {msg && <div role="status" style={{ fontSize: 13, color: msg.startsWith("❌") ? C.rouge : C.ok, overflowWrap: "anywhere" }}>{msg}</div>}
      {connues && vue === "couts" && <Couts d={d} p={p} ecriture={ecriture} action={action} org={organisationId} />}
      {connues && vue === "tracabilite" && <Tracabilite d={d} ecriture={ecriture} action={action} org={organisationId} />}
      {vue === "encaissements" && (etat.paiements === "base_absente"
        ? <div data-test="encaissements-preparation" style={{ ...carte, fontSize: 13, color: C.doux }}>💳 Encaissements SumUp de Vil'Dor : disponibles après la migration 0149 et la connexion du compte SumUp de l'entreprise (Paramètres › Moyens de paiement).</div>
        : (etat.paiements === "pret" || date) ? <Encaissements d={d} p={p} /> : null)}
    </div>
  );
}

function Couts({ d, p, ecriture, action, org }: { d: D; p: { taux_horaire_centimes: number | null }; ecriture: boolean; action: (f: () => Promise<unknown>, ok: string) => Promise<boolean>; org: string }) {
  const [taux, setTaux] = useState(p.taux_horaire_centimes == null ? "" : String(p.taux_horaire_centimes / 100));
  const [edit, setEdit] = useState<string | null>(null); const [f, setF] = useState<Record<string, string>>({});
  const num = (s: string) => s.trim() === "" ? null : Number(s.replace(",", "."));
  return (
    <>
      <div style={{ ...carte, display: "flex", flexDirection: "column", gap: 8 }}>
        <b>⏱ Taux horaire de l'atelier</b>
        <div style={{ fontSize: 12, color: C.doux }}>Saisi par la dirigeante (coût réel d'une heure de travail). Sans lui, la main-d'œuvre et le coût complet restent « — ».</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input data-test="couts-taux" inputMode="decimal" style={{ ...champ, maxWidth: 160 }} placeholder="€ / heure" value={taux} onChange={e => setTaux(e.target.value)} disabled={!ecriture} />
          {ecriture && <button data-test="couts-taux-enregistrer" style={b44(true)} onClick={() => { const v = num(taux); if (v == null || !Number.isFinite(v) || v < 0) return; action(() => sbInsert("atelier_parametres", { organisation_id: org, taux_horaire_centimes: Math.round(v * 100) }, "resolution=merge-duplicates,return=minimal"), "Taux horaire enregistré"); }}>Enregistrer</button>}
        </div>
        <div data-test="couts-taux-actuel" style={{ fontSize: 13 }}>Actuel : <b>{p.taux_horaire_centimes == null ? "—" : `${euros(p.taux_horaire_centimes)} / h`}</b></div>
      </div>
      {!d.recettes.length && <div style={{ ...carte, fontSize: 13, color: C.doux }}>Aucune fiche recette : créez-les dans l'onglet Ingrédients.</div>}
      {d.recettes.map(r => {
        const m = margeProduit(r, d.ingredients, p); const c = m.cout;
        return (
          <div key={r.id} data-test="couts-recette" style={{ ...carte, display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}><b style={{ overflowWrap: "anywhere" }}>{r.produit || r.nom}</b><span style={{ fontSize: 12, color: C.doux }}>fournée de {r.rendement}</span></div>
            {m.refuse && <div style={{ fontSize: 13, color: C.rouge }}>⛔ Produit exclu (porc, alcool, canard ou foie gras) : non commercialisable.</div>}
            <Ligne><span>Ingrédients</span><span>{euros(c.ingredients_centimes)}</span></Ligne>
            <Ligne><span>Emballages</span><span>{euros(c.emballage_centimes)}</span></Ligne>
            <Ligne><span>Main-d'œuvre</span><span>{euros(c.main_oeuvre_centimes)}</span></Ligne>
            <Ligne><span>Énergie</span><span>{euros(c.energie_centimes)}</span></Ligne>
            <Ligne><b>Coût de revient d'une unité</b><b data-test="couts-unite">{euros(c.par_unite_centimes)}</b></Ligne>
            <Ligne><span>Prix de vente {m.prix_statut === "valide" ? "(validé)" : m.prix_statut === "proposition" ? "(proposition)" : ""}</span><span>{euros(m.prix_centimes)}</span></Ligne>
            <Ligne><b>Marge par unité</b><b data-test="couts-marge" style={{ color: m.marge_centimes == null ? C.doux : m.marge_centimes < 0 ? C.rouge : C.ok }}>{euros(m.marge_centimes)}{m.taux != null ? ` · ${m.taux.toLocaleString("fr-FR")} %` : ""}</b></Ligne>
            {c.manquants.length > 0 && <div data-test="couts-manquants" style={{ fontSize: 12, color: C.orange }}>À compléter : {c.manquants.join(", ")} (jamais estimé à 0).</div>}
            {ecriture && edit !== r.id && <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <button style={b44()} onClick={() => { setEdit(r.id); setF({ temps: r.temps_minutes == null ? "" : String(r.temps_minutes), emb: r.emballage_centimes_par_unite == null ? "" : String(r.emballage_centimes_par_unite / 100), en: r.energie_centimes_par_fournee == null ? "" : String(r.energie_centimes_par_fournee / 100), prix: r.prix_vente_centimes == null ? "" : String(r.prix_vente_centimes / 100) }); }}>Modifier les coûts</button>
              {m.prix_statut === "proposition" && <button data-test="couts-valider-prix" style={b44(true, C.ok)} onClick={() => action(() => sbUpdate("atelier_recettes", r.id, { prix_vente_valide: true }), "Prix validé")}>Valider le prix</button>}
            </div>}
            {edit === r.id && <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 8 }}>
              {([["temps", "Temps (min / fournée)"], ["emb", "Emballage (€ / unité)"], ["en", "Énergie (€ / fournée)"], ["prix", "Prix de vente (€ / unité)"]] as [string, string][]).map(([k, l]) =>
                <label key={k}><div style={lbl}>{l}</div><input inputMode="decimal" style={champ} value={f[k] || ""} onChange={e => setF({ ...f, [k]: e.target.value })} /></label>)}
              <div style={{ display: "flex", gap: 6, alignItems: "flex-end", flexWrap: "wrap" }}>
                <button style={b44(true)} onClick={async () => { const c100 = (s: string) => { const v = num(s); return v == null ? null : Math.round(v * 100); };
                  if (await action(() => sbUpdate("atelier_recettes", r.id, { temps_minutes: num(f.temps || ""), emballage_centimes_par_unite: c100(f.emb || ""), energie_centimes_par_fournee: c100(f.en || ""), prix_vente_centimes: c100(f.prix || "") }), "Coûts enregistrés (prix modifié = proposition)")) setEdit(null); }}>Enregistrer</button>
                <button style={b44()} onClick={() => setEdit(null)}>Annuler</button>
              </div>
            </div>}
          </div>);
      })}
    </>
  );
}

function Tracabilite({ d, ecriture, action, org }: { d: D; ecriture: boolean; action: (f: () => Promise<unknown>, ok: string) => Promise<boolean>; org: string }) {
  const [t, setT] = useState({ enceinte: "", valeur: "", min: "0", max: "4", action: "" }); const [cible, setCible] = useState("");
  const nomIng = (id: string) => d.ingredients.find(i => i.id === id)?.nom || "ingrédient";
  const alertes = useMemo(() => alertesLots(d.lots, auj()), [d.lots]);
  const ctrl = t.valeur.trim() ? controleTemperature({ enceinte: t.enceinte, valeur: Number(t.valeur.replace(",", ".")), seuil_min: t.min === "" ? null : Number(t.min), seuil_max: t.max === "" ? null : Number(t.max), action_corrective: t.action }) : null;
  const rappel = useMemo(() => !cible ? null : rappelLot(cible.startsWith("P:") ? { lot_production_id: cible.slice(2) } : { lot_ingredient_id: cible.slice(2) }, d.compo, d.lotsProd,
    d.lignes.map((l: any) => ({ ...l, client_nom: l.client_nom || null })), d.commandes.map((c: any) => ({ id: c.id, reference: c.reference, total_centimes: c.total_centimes, client_nom: c.client_nom }))), [cible, d]);
  return (
    <>
      <div data-test="trac-alertes" style={{ ...carte, display: "flex", flexDirection: "column", gap: 6 }}>
        <b>🗓 Dates limites des lots</b>
        {!d.lots.length && <div style={{ fontSize: 13, color: C.doux }}>Aucun lot enregistré. Les lots se créent à la réception d'un achat (numéro de lot du fournisseur, DLC ou DDM).</div>}
        {d.lots.length > 0 && !alertes.length && <div style={{ fontSize: 13, color: C.ok }}>Aucun lot à surveiller.</div>}
        {alertes.map(a => <Ligne key={a.lot.id}><span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{nomIng(a.lot.ingredient_id)} · lot {a.lot.numero_lot}</span>
          <b style={{ color: a.etat === "depassee" ? C.rouge : C.orange }}>{a.etat === "depassee" ? `DLC dépassée (${a.lot.dlc}) : ne pas utiliser` : a.etat === "proche" ? `DLC proche (${a.lot.dlc})` : a.etat === "ddm_depassee" ? "DDM dépassée : contrôler" : "sans DLC ni DDM"}</b></Ligne>)}
      </div>
      <div style={{ ...carte, display: "flex", flexDirection: "column", gap: 8 }}>
        <b>🌡 Relevés de température</b>
        {ecriture && <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))", gap: 8 }}>
          <label><div style={lbl}>Enceinte</div><input data-test="trac-enceinte" style={champ} value={t.enceinte} onChange={e => setT({ ...t, enceinte: e.target.value })} placeholder="Frigo 1" /></label>
          <label><div style={lbl}>Valeur (°C)</div><input data-test="trac-valeur" inputMode="decimal" style={champ} value={t.valeur} onChange={e => setT({ ...t, valeur: e.target.value })} /></label>
          <label><div style={lbl}>Mini</div><input inputMode="decimal" style={champ} value={t.min} onChange={e => setT({ ...t, min: e.target.value })} /></label>
          <label><div style={lbl}>Maxi</div><input inputMode="decimal" style={champ} value={t.max} onChange={e => setT({ ...t, max: e.target.value })} /></label>
        </div>}
        {ecriture && ctrl && !ctrl.conforme && <label><div style={lbl}>Action corrective (obligatoire hors seuil)</div><input data-test="trac-action" style={champ} value={t.action} onChange={e => setT({ ...t, action: e.target.value })} /></label>}
        {ctrl && <div data-test="trac-controle" style={{ fontSize: 13, color: ctrl.conforme ? C.ok : ctrl.ok ? C.orange : C.rouge }}>{ctrl.message}</div>}
        {ecriture && <button data-test="trac-enregistrer" style={b44(true)} disabled={!ctrl?.ok || !t.enceinte.trim()} onClick={async () => {
          if (await action(() => sbInsert("atelier_temperatures", { organisation_id: org, enceinte: t.enceinte.trim(), valeur: Number(t.valeur.replace(",", ".")), seuil_min: t.min === "" ? null : Number(t.min), seuil_max: t.max === "" ? null : Number(t.max), action_corrective: t.action.trim() || null }, "return=minimal"), "Relevé enregistré (non modifiable)")) setT({ ...t, valeur: "", action: "" });
        }}>Enregistrer le relevé</button>}
        {d.temperatures.slice(0, 10).map((r: any) => <Ligne key={r.id}><span>{new Date(r.releve_le).toLocaleString("fr-FR")} · {r.enceinte}</span><span style={{ color: r.action_corrective ? C.orange : C.texte }}>{String(r.valeur).replace(".", ",")} °C{r.action_corrective ? ` · ${r.action_corrective}` : ""}</span></Ligne>)}
      </div>
      <div data-test="trac-rappel" style={{ ...carte, display: "flex", flexDirection: "column", gap: 8 }}>
        <b>📣 Rappel d'un lot</b>
        <select data-test="trac-rappel-lot" style={champ} value={cible} onChange={e => setCible(e.target.value)}>
          <option value="">Choisir un lot…</option>
          {d.lots.map((l: any) => <option key={l.id} value={`I:${l.id}`}>Ingrédient · {nomIng(l.ingredient_id)} · lot {l.numero_lot}</option>)}
          {d.lotsProd.map((l: any) => <option key={l.id} value={`P:${l.id}`}>Fabrication · {l.produit} · {l.numero}</option>)}
        </select>
        {rappel && <div data-test="trac-rappel-resultat" style={{ fontSize: 13, display: "flex", flexDirection: "column", gap: 4 }}>
          <div>Lots fabriqués concernés : <b>{rappel.lots_production.map(l => l.numero).join(", ") || "aucun"}</b></div>
          {rappel.commandes.length ? rappel.commandes.map(c => <Ligne key={c.id}><span>Commande {c.reference}{c.client ? ` · ${c.client}` : ""}</span><span>{c.produits.join(", ")}</span></Ligne>) : <div style={{ color: C.doux }}>Aucune commande livrée avec ce lot.</div>}
        </div>}
      </div>
    </>
  );
}

function Encaissements({ d, p }: { d: D; p: { taux_horaire_centimes: number | null } }) {
  const r = useMemo(() => {
    const couts = new Map<string, number | null>();
    for (const c of d.commandes) { const l = d.lignes.filter((x: any) => x.paiement_commande_id === c.id); couts.set(c.id, l.length ? margeCommande(l, d.recettes, d.ingredients, p).cout_centimes : null); }
    return encaissementsEtMarges(d.commandes, d.operations, couts);
  }, [d, p]);
  if (!d.commandes.length) return <div data-test="encaissements-vide" style={{ ...carte, fontSize: 13, color: C.doux }}>Aucune commande directe enregistrée (Paramètres › Moyens de paiement).</div>;
  return (
    <div data-test="encaissements" style={{ ...carte, display: "flex", flexDirection: "column", gap: 6 }}>
      <b>💳 Encaissements SumUp et marges</b>
      <div style={{ fontSize: 12, color: C.doux }}>Encaissé = paiements vérifiés par le serveur, remboursements déduits, chaque opération comptée une seule fois. Marge calculée sur l'encaissé, à partir du coût complet des produits livrés.</div>
      {r.lignes.map(l => <Ligne key={l.id}><span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{l.reference}{l.client ? ` · ${l.client}` : ""}</span><span>{euros(l.encaisse_centimes)} / {euros(l.total_centimes)} · marge {euros(l.marge_sur_encaisse_centimes)}</span></Ligne>)}
      <Ligne><b>Total encaissé</b><b data-test="encaissements-total">{euros(r.total.encaisse_centimes)}</b></Ligne>
      <Ligne><span>Reste dû</span><span>{euros(r.total.reste_centimes)}</span></Ligne>
      <Ligne><b>Marge sur l'encaissé</b><b data-test="encaissements-marge">{euros(r.total.marge_sur_encaisse_centimes)}</b></Ligne>
      {r.total.marge_sur_encaisse_centimes == null && <div style={{ fontSize: 12, color: C.orange }}>Marge incomplète : une commande sans lignes chiffrées ou un coût inconnu (jamais estimé à 0).</div>}
    </div>
  );
}
