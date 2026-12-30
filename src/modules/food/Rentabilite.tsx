// ═══════════════════════════════════════════════════════════
// Food › Rentabilité : matières et prix (stock_global FOOD), lecture gratuite des tickets et factures,
// fiches de coût par recette (food_versions_recettes « fiche_cout »), paramètres, lots et promotions.
// Aucun prix fictif : un calcul manquant affiche ce qu'il faut renseigner. Aucune IA. Rien n'est publié,
// aucun prix de vente ni aucune remise n'est modifié ici. Chaque écriture demande une confirmation.
// Règle réseau : une panne n'est jamais affichée comme « 0 » ; les dernières données connues restent visibles.
// ═══════════════════════════════════════════════════════════
import React, { useEffect, useMemo, useState } from "react";
import { sbFoodGetStrict, sbFoodPatch, sbFoodPost } from "./foodApi";
import {
  analyserTicket, lireConditionnement, prixReference, versUniteRef, cleIngredient, coutRecette, analyseVente, analyseLot, aCompleter,
  ingredientsConsolides, lireNotes, ecrireNotes, matiereDepuisStock, lireLot, historiquePrix, norm,
  margeCibleEffective, equivalencesMarge, simulerVolumes, chargesParPortion, quotePartPrestation, chargesReparties, alerteTarif, universDeTags, FAMILLES_MARGE, parcoursSaisie,
  PARAMETRES_VIDES, FICHE_VIDE, REF_PARAMETRES, TYPE_FICHE_COUT, TYPES_MATIERE, CATEGORIES_MATIERE, REPARTITION_DEFAUT, MARGES_VIDES, VOLUMES_SIMULATION,
  type Matiere, type Parametres, type FicheCout, type RecetteCout, type LigneTicket, type UniteRef, type Lien, type CibleMarge,
} from "./rentabilite";
import { UNIVERS } from "./finalisationFiches";
import { A_CALCULER, NON_RENSEIGNE } from "@/lib/couts";

const SA = "system-ui, -apple-system, sans-serif";
const C = { card: "rgba(255,255,255,0.05)", ligne: "rgba(255,255,255,0.12)", texte: "#f1ece0", doux: "rgba(241,236,224,0.62)", or: "#c9a96e", ok: "#4ade80", rouge: "#f87171", orange: "#fb923c" };
const bouton = (fort = false, c = C.or): React.CSSProperties => ({ minHeight: 44, padding: "8px 12px", borderRadius: 12, border: `1px solid ${fort ? c : C.ligne}`, background: fort ? `${c}22` : C.card, color: fort ? c : C.texte, fontSize: 14, fontWeight: 700, fontFamily: SA, cursor: "pointer" });
const champ: React.CSSProperties = { minHeight: 44, padding: "6px 8px", borderRadius: 10, border: `1px solid ${C.ligne}`, background: "rgba(0,0,0,0.25)", color: C.texte, fontSize: 16, fontFamily: SA, width: "100%", boxSizing: "border-box" };
const carte: React.CSSProperties = { background: C.card, border: `1px solid ${C.ligne}`, borderRadius: 14, padding: 12 };
// Un coût inconnu n'est jamais affiché « 0 € » ni « — » : « À calculer ». Un prix absent : « Non renseigné ».
const eur = (n: number | null | undefined, d = 2) => (n == null ? A_CALCULER : n.toLocaleString("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: d, maximumFractionDigits: Math.max(d, 2) }));
const pct = (n: number | null | undefined) => (n == null ? A_CALCULER : `${n.toLocaleString("fr-FR")} %`);
const prixTxt = (n: number | null | undefined) => (n == null ? NON_RENSEIGNE : eur(n));
const SOURCE_CIBLE: Record<CibleMarge["source"], string> = { produit: "cible du produit", categorie: "cible de la catégorie", famille: "proposition de la famille", univers: "cible de l'univers", generale: "cible générale", aucune: "aucune cible" };
const descFamille = (f: { cle: string; categories?: string[]; prestations?: string[] }) => ({
  supplements: "catégorie sauce + noms « Supplément… »", cake_design: "étiquette « cake design »", gateaux_perso: "nom ou étiquette « personnalisé »",
  quiches_tartes: "entrées nommées « Quiche(s) » ou « Tarte(s) » (quiches entières)", boissons_revendues: "boissons « sans alcool » (revente)",
  boissons_maison: "jus, thés glacés, milkshakes, sirops (hors revente)", gateaux_classiques: "catégorie cake (gâteaux entiers)",
} as Record<string, string>)[f.cle] || [f.categories?.length ? `catégories : ${f.categories.join(", ")}` : "", f.prestations?.length ? `prestations : ${f.prestations.join(", ")}` : ""].filter(Boolean).join(" · ");
const srcTxt = (c: CibleMarge) => c.source === "famille" && c.famille ? `proposition « ${c.famille} »` : SOURCE_CIBLE[c.source];
// Trois alertes distinctes : vente à perte (rouge), marge insuffisante (orange), données manquantes (gris-bleu).
const STATUT_TARIF: Record<string, { l: string; c: string }> = { a_calculer: { l: "Données manquantes", c: "#93c5fd" }, ne_couvre_pas: { l: "Vente à perte", c: "#f87171" }, sous_marge_cible: { l: "Marge insuffisante", c: "#fb923c" }, ok: { l: "Marge cible atteinte", c: "#4ade80" }, prix_absent: { l: "Tarif non renseigné", c: "rgba(241,236,224,0.62)" } };
/** Produit de catalogue lié à une recette et marge cible applicable (produit > catégorie > univers > générale). */
function cibleRecette(d: Donnees, params: Parametres, r: { id: string; tags?: string[] }): { produit: any | null; cible: CibleMarge } {
  const produit = d.catalogue.find(p => p.recette_id === r.id && typeof p.prix === "number") || d.catalogue.find(p => p.recette_id === r.id) || null;
  return { produit, cible: margeCibleEffective(params, { produitId: produit?.id, categorie: produit?.categorie_slug, univers: universDeTags(r.tags), nom: produit?.nom ?? (r as any).nom, tags: r.tags }) };
}
const num = (s: string): number | null => { const v = Number(String(s).replace(",", ".")); return s.trim() === "" || !isFinite(v) ? null : v; };
const CLE_CACHE = "bellaia:rentabilite:v1";
const COLS_RECETTE = "id,nom,nb_parts,ingredients,allergenes,conservation,tags";

type Donnees = { stocks: any[]; param: any | null; recettes: (RecetteCout & { allergenes?: string[]; conservation?: string; tags?: string[] })[]; fiches: any[]; catalogue: any[]; achats: any[]; le: string };
type Onglet = "saisie" | "recettes" | "tarifs" | "matieres" | "ticket" | "parametres";

export default function Rentabilite() {
  const [d, setD] = useState<Donnees | null>(() => { try { const c = localStorage.getItem(CLE_CACHE); return c ? JSON.parse(c) : null; } catch { return null; } });
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [chargement, setChargement] = useState(false);
  const [onglet, setOnglet] = useState<Onglet>("recettes");
  const [extra, setExtra] = useState<string[]>([]);
  const [ouvrirId, setOuvrirId] = useState<string | null>(null);
  const aller = (o: Onglet, id: string | null = null) => { setOuvrirId(id); setOnglet(o); try { window.scrollTo({ top: 0 }); } catch { /* */ } };

  async function charger(ajout: string[] = extra) {
    setChargement(true); setErreur(null);
    try {
      const [s, p, f, a, c] = await Promise.all([
        sbFoodGetStrict("stock_global", "business_unit=eq.FOOD&actif=eq.true&order=nom.asc&limit=1000"),
        sbFoodGetStrict("stock_global", `business_unit=eq.FOOD&reference=eq.${REF_PARAMETRES}&limit=1`),
        sbFoodGetStrict("food_versions_recettes", `type_version=eq.${TYPE_FICHE_COUT}&select=id,recette_id,notes,updated_at&limit=500`),
        sbFoodGetStrict("food_achats", "select=id,reference,date,fournisseur_nom,lignes,total_ttc,total_ht,observations&order=date.desc&limit=300"),
        sbFoodGetStrict("catalogue_produits", "business_unit=eq.FOOD&select=id,recette_id,nom,prix,visible_client,categorie_slug,statut&order=nom.asc&limit=500"),
      ]);
      const ko = [s, p, f, a].find(x => !x.ok);
      if (ko) { setErreur(`Données indisponibles (code ${ko.statut || "réseau"}). Les dernières données connues restent affichées ; rien n'a été modifié.`); return; }
      if (!c.ok) { setErreur("Catalogue indisponible : tarifs non affichés (aucun « 0 » supposé)."); }
      // Recettes : prioritaires + ajoutées + toutes celles qui ont déjà une fiche de coût (alertes de tarif).
      const avecFiche = Array.from(new Set(f.lignes.map((x: any) => x.recette_id).filter(Boolean)));
      const autres = Array.from(new Set([...ajout, ...avecFiche]));
      const filtreRec = autres.length ? `or=(tags.cs.{pilotage:priorite},id.in.(${autres.join(",")}))` : "tags=cs.{pilotage:priorite}";
      const r = await sbFoodGetStrict("food_recettes", `select=${COLS_RECETTE}&${filtreRec}&order=nom.asc&limit=300`);
      if (!r.ok) { setErreur(`Recettes indisponibles (code ${r.statut || "réseau"}). Les dernières données connues restent affichées.`); return; }
      const n: Donnees = { stocks: s.lignes, param: p.lignes[0] || null, recettes: r.lignes as any, fiches: f.lignes, catalogue: c.ok ? c.lignes : (d?.catalogue || []), achats: a.lignes, le: new Date().toISOString() };
      setD(n); try { localStorage.setItem(CLE_CACHE, JSON.stringify(n)); } catch { /* stockage plein */ }
    } catch { setErreur("Serveur injoignable : les dernières données connues restent affichées."); }
    finally { setChargement(false); }
  }
  useEffect(() => { charger(); }, []);

  const matieres = useMemo(() => (d?.stocks || []).map(matiereDepuisStock), [d]);
  const params: Parametres = useMemo(() => { const p = lireNotes(d?.param?.notes, PARAMETRES_VIDES); return { ...p, repartition: { ...REPARTITION_DEFAUT, ...(p.repartition || {}) }, margesCibles: { ...MARGES_VIDES, ...(p.margesCibles || {}) } }; }, [d]);
  const fiches = useMemo(() => { const m = new Map<string, { id: string; fiche: FicheCout }>(); for (const f of d?.fiches || []) m.set(f.recette_id, { id: f.id, fiche: lireNotes(f.notes, FICHE_VIDE) }); return m; }, [d]);
  const toutes = useMemo(() => (d?.recettes || []).map(r => ({ recette: r, fiche: fiches.get(r.id)?.fiche || null })), [d, fiches]);

  async function enregistrerParametres(p: Parametres): Promise<boolean> {
    const notes = ecrireNotes(`Paramètres de rentabilité Food (écran Rentabilité) — ${p.statut === "valide" ? "validés" : "PRÉVISIONNELS, modifiables"}. Ne pas supprimer.`, { ...p, misAJourLe: new Date().toISOString() });
    const res = d?.param ? await sbFoodPatch("stock_global", d.param.id, { notes })
      : await sbFoodPost("stock_global", { business_unit: "FOOD", reference: REF_PARAMETRES, nom: "Paramètres de rentabilité (technique)", categorie: "parametres", unite: "piece", actif: false, notes } as any);
    if (!res.ok) { setMessage("Échec de l'enregistrement des paramètres : rien n'a été modifié."); return false; }
    await charger(); return true;
  }

  const onglets: [Onglet, string][] = [["saisie", "Saisie pas à pas"], ["recettes", "Fiches de coût"], ["tarifs", "Tarifs & alertes"], ["matieres", "Matières & prix"], ["ticket", "Ticket / facture"], ["parametres", "Paramètres"]];
  return (
    <div style={{ fontFamily: SA, color: C.texte, display: "grid", gap: 12 }} data-testid="rentabilite">
      <div style={{ ...carte, fontSize: 13, color: C.doux }}>
        Calculs uniquement sur des données réelles : aucun prix n'est inventé, aucune remise n'est validée, aucun tarif n'est modifié, rien n'est publié.
        {params.statut !== "valide" && params.chargesFixesMensuelles != null && <b data-testid="renta-previsionnel" style={{ color: C.orange }}> Paramètres prévisionnels.</b>}
        {d && <> Données du {new Date(d.le).toLocaleString("fr-FR")}.</>} {chargement && " Chargement…"}
      </div>
      {erreur && <div role="alert" data-testid="renta-erreur" style={{ ...carte, borderColor: C.rouge, color: C.rouge }}>{erreur}</div>}
      {message && <div role="status" data-testid="renta-message" style={{ ...carte, borderColor: C.or }}>{message}</div>}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {onglets.map(([k, l]) => <button key={k} data-testid={`renta-onglet-${k}`} style={bouton(onglet === k)} onClick={() => aller(k)}>{l}</button>)}
        <button style={bouton()} onClick={() => charger()}>Actualiser</button>
      </div>
      {d && onglet === "saisie" && <OngletSaisie d={d} matieres={matieres} params={params} fiches={fiches} toutes={toutes} aller={aller} />}
      {d && onglet === "recettes" && <OngletRecettes key={ouvrirId || "liste"} ouvrirId={ouvrirId} d={d} matieres={matieres} params={params} fiches={fiches} toutes={toutes}
        onAjout={async ids => { const n = Array.from(new Set([...extra, ...ids])); setExtra(n); await charger(n); }}
        onParams={enregistrerParametres} onMessage={setMessage} onRecharger={() => charger()} />}
      {d && onglet === "tarifs" && <OngletTarifs d={d} matieres={matieres} params={params} fiches={fiches} toutes={toutes} onSave={enregistrerParametres} />}
      {d && onglet === "matieres" && <OngletMatieres d={d} matieres={matieres} onMessage={setMessage} onRecharger={() => charger()} />}
      {d && onglet === "ticket" && <OngletTicket matieres={matieres} params={params} onMessage={setMessage} onRecharger={() => charger()} />}
      {d && onglet === "parametres" && <OngletParametres d={d} params={params} onSave={enregistrerParametres} />}
    </div>
  );
}

// ── Fiches de coût ──
// ── Parcours de saisie depuis l'iPhone (réutilise les écrans existants ; aucune valeur supposée) ──
function OngletSaisie({ d, matieres, params, fiches, toutes, aller }: {
  d: Donnees; matieres: Matiere[]; params: Parametres; fiches: Map<string, { id: string; fiche: FicheCout }>; toutes: { recette: RecetteCout; fiche: FicheCout | null }[];
  aller: (o: Onglet, id?: string | null) => void;
}) {
  const liste = useMemo(() => d.recettes.map(r => { const f = fiches.get(r.id)?.fiche || null; return { recette: r, fiche: f, cout: coutRecette(r, f || FICHE_VIDE, matieres, params, toutes) }; }), [d, fiches, matieres, params, toutes]);
  const etapes = useMemo(() => parcoursSaisie(liste, matieres, params), [liste, matieres, params]);
  const idDe = (nom: string) => d.recettes.find(r => r.nom === nom)?.id || null;
  const completes = liste.filter(x => x.cout.complet).length;
  return (
    <div style={{ display: "grid", gap: 10 }} data-testid="renta-saisie">
      <div style={{ ...carte, fontSize: 13 }}>
        <b>Parcours conseillé, une étape à la fois :</b> 1. achats (photo ou texte du ticket), 2. rendements, 3. temps de production, 4. emballages{etapes.some(e => e.cle === "heures") ? ", 5. heures de production par mois" : ""}.
        <div style={{ color: C.doux, marginTop: 4 }}>Chaque saisie est enregistrée en brouillon et réutilisée partout. Rien n'est supposé : une donnée absente reste « à compléter ». Aucun tarif n'est modifié.</div>
        <div data-testid="renta-saisie-bilan" style={{ marginTop: 4 }}>Coûts de revient complets : <b>{completes} / {liste.length}</b> recette(s).</div>
      </div>
      {etapes.map((e, i) => (
        <div key={e.cle} style={carte} data-testid={`renta-etape-${e.cle}`}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}><b>{i + 1}. {e.libelle}</b><span style={{ fontSize: 12, color: e.total && e.faits === e.total ? C.ok : C.orange }}>{e.total ? `${e.faits} / ${e.total}` : "à commencer"}</span></div>
          {e.cle === "achats" && <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
            <button data-testid="renta-saisie-ticket" style={bouton(true)} onClick={() => aller("ticket")}>Saisir un ticket ou une facture</button>
            <button style={bouton()} onClick={() => aller("matieres")}>Matières & emballages</button></div>}
          {e.cle === "heures" && <button style={{ ...bouton(true), marginTop: 6 }} onClick={() => aller("parametres")}>Renseigner les heures</button>}
          {e.aFaire.length > 0 && <div style={{ fontSize: 12, color: C.doux, marginTop: 6 }}>{e.cle === "achats" ? "Prix ou lien à compléter : " : "À compléter : "}</div>}
          {e.cle === "achats" ? <div style={{ fontSize: 12 }}>{e.aFaire.join(", ")}</div>
            : e.cle !== "heures" && <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>{e.aFaire.map(n => <button key={n} data-testid="renta-saisie-recette" style={{ ...bouton(), minHeight: 40, fontSize: 13 }} onClick={() => aller("recettes", idDe(n))}>{n}</button>)}</div>}
        </div>))}
    </div>
  );
}

function OngletRecettes({ d, matieres, params, fiches, toutes, onAjout, onParams, onMessage, onRecharger, ouvrirId }: {
  ouvrirId?: string | null; d: Donnees; matieres: Matiere[]; params: Parametres; fiches: Map<string, { id: string; fiche: FicheCout }>; toutes: { recette: RecetteCout; fiche: FicheCout | null }[];
  onAjout: (ids: string[]) => void; onParams: (p: Parametres) => Promise<boolean>; onMessage: (m: string) => void; onRecharger: () => void;
}) {
  const [ouvert, setOuvert] = useState<string | null>(ouvrirId ?? null);
  const [q, setQ] = useState(""); const [res, setRes] = useState<{ id: string; nom: string }[] | null>(null);
  const [vue, setVue] = useState<"fiches" | "consolide">("fiches");
  async function chercher() {
    const n = q.trim(); if (!n) return;
    const r = await sbFoodGetStrict<{ id: string; nom: string }>("food_recettes", `select=id,nom&nom=ilike.*${encodeURIComponent(n)}*&limit=20&order=nom.asc`);
    setRes(r.ok ? r.lignes : []); if (!r.ok) onMessage("Recherche indisponible (réseau).");
  }
  const consolide = useMemo(() => ingredientsConsolides(d.recettes), [d]);
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <button data-testid="renta-vue-fiches" style={bouton(vue === "fiches")} onClick={() => setVue("fiches")}>Recettes ({d.recettes.length})</button>
        <button data-testid="renta-vue-consolide" style={bouton(vue === "consolide")} onClick={() => setVue("consolide")}>Ingrédients consolidés ({consolide.length})</button>
      </div>
      <div style={{ display: "flex", gap: 6 }}>
        <input data-testid="renta-recherche" style={champ} value={q} placeholder="Ajouter une recette (nom)…" onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === "Enter" && chercher()} />
        <button style={bouton()} onClick={chercher}>Chercher</button>
      </div>
      {res && <div style={{ ...carte, display: "grid", gap: 4 }}>{res.length ? res.map(r => <button key={r.id} style={{ ...bouton(), textAlign: "left" }} onClick={() => { onAjout([r.id]); setRes(null); setQ(""); }}>+ {r.nom}</button>) : "Aucun résultat."}</div>}
      {vue === "consolide" && <div style={carte} data-testid="renta-consolide">
        <div style={{ fontSize: 13, color: C.doux, marginBottom: 6 }}>Ingrédients des recettes affichées (sous-recettes exclues). Prix : celui du référentiel relié, sinon « à saisir ».</div>
        {consolide.map(i => { const lien = params.alias[i.cle]; const m = lien?.stockItemId ? matieres.find(x => x.id === lien.stockItemId) : null; return (
          <div key={i.cle} style={{ borderTop: `1px solid ${C.ligne}`, padding: "6px 0", fontSize: 14 }}>
            <b>{i.nom}</b> — {i.recettes.length} recette(s){i.unites.length ? ` · unités : ${i.unites.join(", ")}` : ""}
            <div style={{ fontSize: 12, color: m?.prixRef ? C.ok : C.orange }}>{m ? (m.prixRef ? `${m.nom} : ${eur(m.prixRef, 2)} / ${m.unite}` : `${m.nom} : prix à saisir`) : "non relié au référentiel : prix à saisir"}
              {i.sansQuantite ? ` · ${i.sansQuantite} quantité(s) manquante(s)` : ""}{i.conversionARenseigner ? " · conversion à renseigner" : ""}</div>
            <div style={{ fontSize: 12, color: C.doux }}>{i.recettes.join(" · ")}</div>
          </div>); })}
      </div>}
      {vue === "fiches" && d.recettes.map(r => {
        const f = fiches.get(r.id)?.fiche || null;
        const c = coutRecette(r, f, matieres, params, toutes);
        const { produit, cible } = cibleRecette(d, params, r as any);
        const prix = typeof produit?.prix === "number" ? produit.prix : null;
        const v = analyseVente(c, prix, params, cible);
        const ac = aCompleter(r, f, c);
        return (
          <div key={r.id} style={carte} data-testid="renta-recette">
            <button style={{ all: "unset", cursor: "pointer", display: "block", width: "100%" }} onClick={() => setOuvert(ouvert === r.id ? null : r.id)}>
              <div style={{ fontWeight: 700 }}>{r.nom}</div>
              <div style={{ fontSize: 13, color: c.complet ? C.ok : C.orange }} data-testid="renta-resume">
                {c.complet ? `Coût de revient ${eur(c.coutRevient)} · tarif ${prixTxt(prix)} · marge ${pct(v.tauxMargeNette)} du prix` : `Coût de revient : ${A_CALCULER} · ${ac.length} information(s) à compléter`}
              </div>
            </button>
            {ouvert === r.id && <EditeurFiche r={r} f={f} ficheId={fiches.get(r.id)?.id || null} matieres={matieres} params={params} toutes={toutes} prix={prix} d={d} onParams={onParams} onMessage={onMessage} onRecharger={onRecharger} />}
          </div>
        );
      })}
    </div>
  );
}

function EditeurFiche({ r, f, ficheId, matieres, params, toutes, prix, d, onParams, onMessage, onRecharger }: {
  r: RecetteCout & { allergenes?: string[]; conservation?: string }; f: FicheCout | null; ficheId: string | null; matieres: Matiere[]; params: Parametres;
  toutes: { recette: RecetteCout; fiche: FicheCout | null }[]; prix: number | null; d: Donnees; onParams: (p: Parametres) => Promise<boolean>; onMessage: (m: string) => void; onRecharger: () => void;
}) {
  const [fi, setFi] = useState<FicheCout>({ ...FICHE_VIDE, ...(f || {}) });
  const [alias, setAlias] = useState<Record<string, Lien>>(params.alias);
  const [promo, setPromo] = useState({ n: "", prix: "" });
  const p2 = { ...params, alias };
  const c = coutRecette(r, fi, matieres, p2, toutes);
  const { cible } = cibleRecette(d, p2, r as any);
  const v = analyseVente(c, prix, p2, cible);
  const eq = equivalencesMarge(cible.pct);
  const al = alerteTarif(c.coutRevient, v.prixHT, cible.pct, c.coutMinimalConnu ?? null);
  const sim = simulerVolumes(c, v.prixHT, p2, cible.pct);
  const ac = aCompleter(r, fi, c);
  const lot = lireLot(r.nom);
  const base = lot ? d.recettes.find(x => x.id !== r.id && norm(x.nom).replace(/s\b/g, "") === lot.base.replace(/s\b/g, "")) : null;
  const prixBase = base ? d.catalogue.find(p => p.recette_id === base.id && typeof p.prix === "number")?.prix ?? null : null;
  const cBase = base ? coutRecette(base, toutes.find(t => t.recette.id === base.id)?.fiche || null, matieres, p2, toutes) : null;
  const ingredientsMatiere = matieres.filter(m => m.categorie === "ingredient"); const emballages = matieres.filter(m => m.categorie !== "ingredient");
  const setNum = (k: keyof FicheCout) => (e: React.ChangeEvent<HTMLInputElement>) => setFi({ ...fi, [k]: num(e.target.value) } as FicheCout);
  function lier(cle: string, patch: Partial<Lien>, global: boolean) {
    if (global) setAlias({ ...alias, [cle]: { ...(alias[cle] || {}), ...patch } }); else setFi({ ...fi, liens: { ...fi.liens, [cle]: { ...(fi.liens[cle] || {}), ...patch } } });
  }
  async function enregistrer() {
    if (!window.confirm(`Enregistrer la fiche de coût de « ${r.nom} » ? La recette elle-même n'est pas modifiée.`)) return;
    if (JSON.stringify(alias) !== JSON.stringify(params.alias)) { if (!(await onParams({ ...params, alias }))) return; }
    const corps: any = { notes: ecrireNotes(`Fiche de coût (écran Rentabilité) — ${c.complet ? "calcul complet" : "calcul incomplet : " + ac.length + " information(s) manquante(s)"}`, fi) };
    if (c.complet) Object.assign(corps, { cout_matiere: c.coutMatiere, cout_consommables: c.coutEmballage, temps_production: fi.tempsActifMin ?? 0, prix_conseille: v.prixConseille, marge_estimee: v.tauxMargeNette });
    const res = ficheId ? await sbFoodPatch("food_versions_recettes", ficheId, corps)
      : await sbFoodPost("food_versions_recettes", { ...corps, recette_id: r.id, recette_nom: r.nom, type_version: TYPE_FICHE_COUT, nom_version: "Fiche de coût", statut: "brouillon" });
    onMessage(res.ok ? `Fiche de coût de « ${r.nom} » enregistrée (brouillon).` : "Échec de l'enregistrement : rien n'a été modifié.");
    if (res.ok) onRecharger();
  }
  const pa = promo.n && promo.prix ? analyseLot(Number(promo.n), num(promo.prix) || 0, prix ?? 0, c.coutRevient, 0, cible.pct, params.tvaVentePct) : null;
  return (
    <div style={{ display: "grid", gap: 10, marginTop: 10 }} data-testid="renta-editeur">
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
        <label style={{ fontSize: 12 }}>Portions par fournée<input data-testid="renta-portions" style={champ} inputMode="decimal" defaultValue={fi.portions ?? ""} onChange={setNum("portions")} /></label>
        <label style={{ fontSize: 12 }}>Poids d'une fournée (g)<input data-testid="renta-poids" style={champ} inputMode="decimal" defaultValue={fi.poidsFourneeG ?? ""} onChange={setNum("poidsFourneeG")} /></label>
        <label style={{ fontSize: 12 }}>Travail actif (min / fournée)<input data-testid="renta-temps" style={champ} inputMode="decimal" defaultValue={fi.tempsActifMin ?? ""} onChange={setNum("tempsActifMin")} /></label>
        <label style={{ fontSize: 12 }}>Invendus / pertes (%)<input style={champ} inputMode="decimal" defaultValue={fi.perteInvendusPct ?? ""} onChange={setNum("perteInvendusPct")} /></label>
      </div>
      <div style={{ fontWeight: 700, fontSize: 14 }}>Ingrédients ({c.lignes.length})</div>
      {c.lignes.map((l, i) => { const lien = fi.liens[l.cle] || alias[l.cle]; const global = !fi.liens[l.cle]; const m = lien?.stockItemId ? matieres.find(x => x.id === lien.stockItemId) : null; const ref = m ? (versUniteRef(m.unite)?.ref || "unité") : null; return (
        <div key={i} style={{ borderTop: `1px solid ${C.ligne}`, paddingTop: 6, display: "grid", gap: 4 }} data-testid="renta-ingredient">
          <div style={{ fontSize: 14 }}>{l.nom} — {l.quantite ?? "?"} {l.unite} <span style={{ color: l.statut === "ok" ? C.ok : C.orange, fontSize: 12 }}>{l.statut === "ok" ? eur(l.cout, 3) : l.detail}</span></div>
          {!l.sousRecette && <div style={{ display: "flex", gap: 4 }}>
            <select data-testid="renta-lier" style={champ} value={lien?.stockItemId || ""} onChange={e => lier(l.cle, { stockItemId: e.target.value || undefined }, global)}>
              <option value="">— relier à une matière —</option>{ingredientsMatiere.map(x => <option key={x.id} value={x.id}>{x.nom} ({x.prixRef ? `${eur(x.prixRef)} / ${x.unite}` : "prix à saisir"})</option>)}
            </select>
            <input style={{ ...champ, width: 80 }} inputMode="decimal" placeholder="perte %" defaultValue={lien?.pertePct ?? ""} onChange={e => lier(l.cle, { pertePct: num(e.target.value) ?? undefined }, global)} />
          </div>}
          {l.statut === "conversion_manquante" && ref && <label style={{ fontSize: 12 }}>1 {l.unite || "(sans unité)"} = ? {ref}
            <input data-testid="renta-conversion" style={champ} inputMode="decimal" defaultValue={lien?.conversions?.[norm(l.unite)] ?? ""} onChange={e => lier(l.cle, { conversions: { ...(lien?.conversions || {}), [norm(l.unite)]: num(e.target.value) as number } }, global)} /></label>}
        </div>); })}
      <div style={{ fontSize: 12, color: C.doux }}>Un lien choisi ici vaut pour toutes les recettes qui utilisent cet ingrédient (prix réutilisés sans ressaisie).</div>
      <div style={{ fontWeight: 700, fontSize: 14 }}>Emballage par portion vendue</div>
      {fi.emballages.map((e, i) => <div key={i} style={{ display: "flex", gap: 4 }}>
        <select style={champ} value={e.stockItemId} onChange={x => { const n = [...fi.emballages]; n[i] = { ...e, stockItemId: x.target.value }; setFi({ ...fi, emballages: n }); }}>{emballages.map(x => <option key={x.id} value={x.id}>{x.nom}</option>)}</select>
        <input style={{ ...champ, width: 70 }} inputMode="decimal" defaultValue={e.qte} onChange={x => { const n = [...fi.emballages]; n[i] = { ...e, qte: num(x.target.value) || 0 }; setFi({ ...fi, emballages: n }); }} />
        <button style={bouton()} onClick={() => setFi({ ...fi, emballages: fi.emballages.filter((_, j) => j !== i) })}>✕</button></div>)}
      {!fi.emballages.length && <label style={{ fontSize: 13, display: "flex", gap: 6, alignItems: "center" }}><input data-testid="renta-sans-emballage" type="checkbox" checked={!!fi.sansEmballage} onChange={e => setFi({ ...fi, sansEmballage: e.target.checked })} />Aucun emballage pour ce produit</label>}
      {emballages.length ? <button style={bouton()} onClick={() => setFi({ ...fi, emballages: [...fi.emballages, { stockItemId: emballages[0].id, qte: 1 }] })}>+ Emballage</button> : <div style={{ fontSize: 12, color: C.doux }}>Aucun emballage dans le référentiel (onglet Matières & prix).</div>}
      <div style={{ ...carte, display: "grid", gap: 2, fontSize: 14 }} data-testid="renta-resultats">
        <div>Coût matière / portion : <b>{eur(c.coutMatiere, 3)}</b></div>
        <div>Emballage : <b>{eur(c.coutEmballage, 3)}</b> · Main-d'œuvre : <b>{eur(c.coutMainOeuvre, 3)}</b> · Charges : <b>{eur(c.quotePart, 3)}</b>{c.infoRepartition ? <span data-testid="renta-info-repartition" style={{ color: C.doux, fontSize: 12 }}> ({c.infoRepartition})</span> : null}</div>
        <div>Coût de revient / portion : <b data-testid="renta-revient">{eur(c.coutRevient, 3)}</b></div>
        <div>Tarif actuel (conservé) : <b>{prixTxt(prix)}</b>{v.tvaConfirmee ? ` (HT ${eur(v.prixHT)})` : " (TVA à confirmer : calcul sur le prix affiché)"}</div>
        <div>Marge brute : <b>{eur(v.margeBrute)}</b> ({pct(v.tauxMargeBrute)} du prix) · Marge nette : <b>{eur(v.margeNette)}</b> ({pct(v.tauxMargeNette)} du prix)</div>
        <div data-testid="renta-majoration">Taux de majoration du coût : <b>{pct(v.tauxMajoration)}</b> · coefficient : <b>{v.coefficient != null ? `× ${v.coefficient.toLocaleString("fr-FR")}` : A_CALCULER}</b></div>
        <div>Seuil de rentabilité : <b>{v.seuilRentabilite != null ? `${v.seuilRentabilite} portions / mois` : A_CALCULER}</b></div>
        <div data-testid="renta-cible">Marge cible : <b>{cible.pct != null ? `${cible.pct} % du prix` : NON_RENSEIGNE}</b> ({srcTxt(cible)}){eq ? ` = majoration de ${eq.majorationPct.toLocaleString("fr-FR")} % du coût = coefficient × ${eq.coefficient.toLocaleString("fr-FR")}` : ""}</div>
        <div>Prix calculé sur coûts réels (proposition, jamais appliqué) : <b data-testid="renta-conseille">{eur(v.prixConseille)}</b>{v.prixConseilleTTC != null ? ` HT · ${eur(v.prixConseilleTTC)} TTC` : ""}</div>
        <div data-testid="renta-alerte-tarif" style={{ color: STATUT_TARIF[al.statut].c, fontWeight: 700 }}>{STATUT_TARIF[al.statut].l} : {al.motif}{(al.statut === "sous_marge_cible" || al.statut === "ne_couvre_pas") && al.prixCible != null ? ` — tarif pour la cible : ${eur(al.prixCible)} (écart ${eur(al.ecartPrix)})` : ""}</div>
      </div>
      <div style={carte} data-testid="renta-simulations">
        <div style={{ fontWeight: 700, fontSize: 14 }}>Simulations selon le volume mensuel</div>
        <div style={{ fontSize: 12, color: C.doux }}>Seule la quote-part des charges fixes varie{c.modeRepartition === "temps" ? " (répartition au temps : quote-part identique quel que soit le volume)" : ""}. Rien n'est appliqué.</div>
        <div style={{ display: "grid", gridTemplateColumns: "auto 1fr 1fr 1fr 1fr", gap: "2px 8px", fontSize: 12, marginTop: 6 }}>
          <b>Portions</b><b>Charges / portion</b><b>Coût de revient</b><b>Prix conseillé</b><b>Résultat / mois</b>
          {sim.map(x => <React.Fragment key={x.volume}><span data-testid="renta-sim-volume">{x.volume}</span><span>{eur(x.quotePart)}</span><span>{eur(x.coutRevient)}</span><span>{eur(x.prixConseille)}</span><span style={{ color: x.resultatMensuel == null ? C.orange : x.resultatMensuel < 0 ? C.rouge : C.ok }}>{x.resultatMensuel == null ? (prix == null ? "tarif non renseigné" : A_CALCULER) : eur(x.resultatMensuel)}</span></React.Fragment>)}
        </div>
      </div>
      {lot && <div style={carte} data-testid="renta-lot">
        <div style={{ fontWeight: 700 }}>Lot de {lot.n} — impact réel de la remise</div>
        {!base ? <div style={{ fontSize: 13, color: C.orange }}>Produit unitaire correspondant non affiché : ajoutez-le pour comparer.</div>
          : (() => { const al = analyseLot(lot.n, prix ?? 0, prixBase ?? 0, cBase?.coutRevient ?? null, 0, params.margeCiblePct, params.tvaVentePct); return prix == null || prixBase == null ? <div style={{ fontSize: 13, color: C.orange }}>Prix du lot ou du produit unitaire manquant.</div> : (
            <div style={{ fontSize: 13 }}>Remise : {eur(al.remiseEuros)} ({pct(al.remisePct)}) par rapport à {lot.n} × {eur(prixBase)}.
              {al.statut === "donnees_manquantes" ? <div style={{ color: C.orange }}>Marge du lot non calculable : coût de revient de « {base.nom} » incomplet. Remise non validée.</div>
                : <div>Marge du lot {eur(al.margeLot)} · marge perdue vs vente à l'unité {eur(al.margePerdue)}{al.alerte ? <b style={{ color: C.rouge }}> · {al.alerte === "vente_a_perte" ? "VENTE À PERTE" : "sous la marge cible"}</b> : ""} · à valider par la fondatrice.</div>}
            </div>); })()}
      </div>}
      <div style={carte}>
        <div style={{ fontWeight: 700, fontSize: 14 }}>Simulateur de promotion (rien n'est appliqué)</div>
        <div style={{ display: "flex", gap: 4 }}>
          <input data-testid="renta-promo-n" style={champ} inputMode="numeric" placeholder="nb de portions" value={promo.n} onChange={e => setPromo({ ...promo, n: e.target.value })} />
          <input data-testid="renta-promo-prix" style={champ} inputMode="decimal" placeholder="prix proposé €" value={promo.prix} onChange={e => setPromo({ ...promo, prix: e.target.value })} />
        </div>
        {pa && <div style={{ fontSize: 13 }} data-testid="renta-promo">{prix == null ? "Prix unitaire actuel inconnu." : `Remise ${eur(pa.remiseEuros)} (${pct(pa.remisePct)}). `}
          {pa.statut === "donnees_manquantes" ? "Impact sur la marge non calculable tant que le coût de revient est incomplet." : `Marge ${eur(pa.margeLot)} au lieu de ${eur(pa.margeSiVenteUnitaire)}${pa.alerte === "vente_a_perte" ? " — VENTE À PERTE" : pa.alerte ? " — sous la marge cible" : ""}.`}</div>}
      </div>
      {ac.length > 0 && <div style={{ ...carte, borderColor: C.orange }} data-testid="renta-a-completer"><div style={{ fontWeight: 700, fontSize: 14 }}>À compléter</div><ul style={{ margin: "4px 0 0 18px", fontSize: 13 }}>{ac.map(x => <li key={x}>{x}</li>)}</ul></div>}
      <button data-testid="renta-enregistrer" style={bouton(true)} onClick={enregistrer}>Enregistrer la fiche de coût (brouillon)</button>
    </div>
  );
}

// ── Référentiel des matières ──
function OngletMatieres({ d, matieres, onMessage, onRecharger }: { d: Donnees; matieres: Matiere[]; onMessage: (m: string) => void; onRecharger: () => void }) {
  const vide = { nom: "", type: "ingredient", unite: "kg" as UniteRef, prixCond: "", qteCond: "", fournisseur: "", dateAchat: "" };
  const [form, setForm] = useState(vide); const [edit, setEdit] = useState<string | null>(null); const [filtre, setFiltre] = useState("");
  const pr = prixReference(num(form.prixCond) || 0, num(form.qteCond) ? { qte: num(form.qteCond)!, unite: form.unite } : null);
  async function enregistrer() {
    if (!form.nom.trim()) return;
    const corps: any = { nom: form.nom.trim(), sous_categorie: form.type, unite: form.unite, fournisseur_nom: form.fournisseur.trim() || null };
    if (pr) corps.prix_achat = pr.prix;
    if (pr) corps.notes = `Dernier prix saisi : ${form.prixCond} € pour ${form.qteCond} ${form.unite}${form.dateAchat ? ` le ${form.dateAchat}` : ""}${form.fournisseur ? ` (${form.fournisseur})` : ""}.`;
    if (!window.confirm(`${edit ? "Mettre à jour" : "Créer"} « ${corps.nom} »${pr ? ` à ${eur(pr.prix)} / ${form.unite}` : " sans prix (à saisir)"} ?`)) return;
    const res = edit ? await sbFoodPatch("stock_global", edit, corps)
      : await sbFoodPost("stock_global", { ...corps, business_unit: "FOOD", categorie: form.type === "ingredient" ? "matieres_premieres" : form.type, reference: `MP-${Date.now().toString(36).toUpperCase()}`, stock_actuel: 0, actif: true });
    onMessage(res.ok ? `« ${corps.nom} » enregistré.` : "Échec de l'enregistrement : rien n'a été modifié.");
    if (res.ok) { setForm(vide); setEdit(null); onRecharger(); }
  }
  const liste = matieres.filter(m => !filtre || norm(m.nom).includes(norm(filtre)));
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div style={{ ...carte, display: "grid", gap: 6 }} data-testid="renta-form-matiere">
        <div style={{ fontWeight: 700 }}>{edit ? "Modifier une matière" : "Ajouter une matière, un emballage ou un consommable"}</div>
        <input data-testid="renta-m-nom" style={champ} placeholder="Nom (ex. Farine T45)" value={form.nom} onChange={e => setForm({ ...form, nom: e.target.value })} />
        <div style={{ display: "flex", gap: 4 }}>
          <select style={champ} value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>{TYPES_MATIERE.map(t => <option key={t} value={t}>{CATEGORIES_MATIERE[t]}</option>)}</select>
          <select data-testid="renta-m-unite" style={champ} value={form.unite} onChange={e => setForm({ ...form, unite: e.target.value as UniteRef })}><option value="kg">kg</option><option value="L">litre</option><option value="unité">unité</option></select>
        </div>
        <div style={{ display: "flex", gap: 4 }}>
          <input data-testid="renta-m-prix" style={champ} inputMode="decimal" placeholder="Prix payé €" value={form.prixCond} onChange={e => setForm({ ...form, prixCond: e.target.value })} />
          <input data-testid="renta-m-qte" style={champ} inputMode="decimal" placeholder={`Contenance (${form.unite})`} value={form.qteCond} onChange={e => setForm({ ...form, qteCond: e.target.value })} />
        </div>
        <div style={{ display: "flex", gap: 4 }}>
          <input style={champ} placeholder="Fournisseur" value={form.fournisseur} onChange={e => setForm({ ...form, fournisseur: e.target.value })} />
          <input style={champ} type="date" value={form.dateAchat} onChange={e => setForm({ ...form, dateAchat: e.target.value })} />
        </div>
        <div style={{ fontSize: 13, color: pr ? C.ok : C.doux }} data-testid="renta-m-ref">{pr ? `Prix de référence : ${eur(pr.prix, 2)} / ${pr.unite}` : "Prix de référence : à calculer (prix et contenance)"}</div>
        <div style={{ display: "flex", gap: 6 }}><button data-testid="renta-m-enregistrer" style={bouton(true)} onClick={enregistrer}>Enregistrer</button>{edit && <button style={bouton()} onClick={() => { setEdit(null); setForm(vide); }}>Annuler</button>}</div>
      </div>
      <input style={champ} placeholder="Filtrer…" value={filtre} onChange={e => setFiltre(e.target.value)} />
      {!liste.length && <div style={{ ...carte, color: C.doux }}>Référentiel vide : saisissez vos matières ici ou importez un ticket.</div>}
      {liste.map(m => { const h = historiquePrix(d.achats, m.id).slice(0, 4); return (
        <div key={m.id} style={carte} data-testid="renta-matiere">
          <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}><b>{m.nom}</b><span style={{ fontSize: 12, color: C.doux }}>{CATEGORIES_MATIERE[m.categorie as keyof typeof CATEGORIES_MATIERE] || m.categorie}</span></div>
          <div style={{ fontSize: 13, color: m.prixRef ? C.ok : C.orange }}>{m.prixRef ? `${eur(m.prixRef)} / ${m.unite}` : "prix à saisir"}{m.fournisseur ? ` · ${m.fournisseur}` : ""}</div>
          {h.length > 0 && <div style={{ fontSize: 12, color: C.doux }}>Achats : {h.map(x => `${new Date(x.date).toLocaleDateString("fr-FR")} ${eur(x.prixUnitaire)}${x.fournisseur ? ` (${x.fournisseur})` : ""}`).join(" · ")}</div>}
          <button style={{ ...bouton(), marginTop: 4 }} onClick={() => { setEdit(m.id); setForm({ ...vide, nom: m.nom, type: m.categorie, unite: (versUniteRef(m.unite)?.ref || "unité") as UniteRef, fournisseur: m.fournisseur || "" }); window.scrollTo?.(0, 0); }}>Modifier</button>
        </div>); })}
    </div>
  );
}

// ── Ticket de caisse / facture : lecture gratuite + validation manuelle ──
type LigneEdit = LigneTicket & { garder: boolean; matiereId: string; nouveauNom: string; type: string; qteCond: string; uniteCond: UniteRef };
function OngletTicket({ matieres, params, onMessage, onRecharger }: { matieres: Matiere[]; params: Parametres; onMessage: (m: string) => void; onRecharger: () => void }) {
  const [texte, setTexte] = useState(""); const [lignes, setLignes] = useState<LigneEdit[] | null>(null);
  const [four, setFour] = useState(""); const [date, setDate] = useState(new Date().toISOString().slice(0, 10)); const [info, setInfo] = useState<string | null>(null);
  function analyser(t = texte) {
    const a = analyserTicket(t);
    setInfo(`${a.lignes.length} ligne(s) lue(s)${a.totalLu != null ? ` · total lu ${eur(a.totalLu)} · somme ${eur(a.sommeLignes)}${a.ecart ? ` · ÉCART ${eur(a.ecart)} : vérifiez les lignes` : " · cohérent"}` : " · total non trouvé"}.`);
    setLignes(a.lignes.map(l => { const cle = cleIngredient(l.libelle); const m = matieres.find(x => cleIngredient(x.nom) === cle) || matieres.find(x => cle.includes(cleIngredient(x.nom)) && cleIngredient(x.nom).length > 3);
      return { ...l, garder: true, matiereId: m?.id || "", nouveauNom: "", type: "ingredient", qteCond: l.conditionnement ? String(l.conditionnement.qte) : "", uniteCond: l.conditionnement?.unite || (m ? (versUniteRef(m.unite)?.ref || "unité") : "kg") }; }));
  }
  async function lirePdf(fichier: File) {
    try {
      const { extraireFacturePdf } = await import("../admin/importFacturesPdf");
      const { lignes: lt } = await extraireFacturePdf(new Uint8Array(await fichier.arrayBuffer()));
      const t = lt.map(l => l.segments.map(s => s.t).join(" ")).join("\n");
      if (!t.trim()) { setInfo("Ce PDF ne contient pas de texte (scan) : utilisez Texte en direct sur l'iPhone, puis collez."); return; }
      setTexte(t); analyser(t);
    } catch { setInfo("Lecture du PDF impossible sur cet appareil : collez le texte."); }
  }
  const maj = (i: number, p: Partial<LigneEdit>) => setLignes(ls => ls!.map((l, j) => (j === i ? { ...l, ...p } : l)));
  async function valider() {
    const g = (lignes || []).filter(l => l.garder);
    if (!g.length) return;
    const total = Math.round(g.reduce((s, l) => s + l.prixLigne, 0) * 100) / 100;
    if (!window.confirm(`Enregistrer cet achat (${g.length} ligne(s), ${eur(total)}) et mettre à jour les prix de référence des matières reliées ? Aucun stock ni prix de vente n'est modifié.`)) return;
    const finales: any[] = []; let echecs = 0;
    for (const l of g) {
      let id = l.matiereId; const cond = num(l.qteCond) ? { qte: num(l.qteCond)!, unite: l.uniteCond } : null; const pr = prixReference(l.prixUnitaire, cond);
      if (id === "__nouveau") {
        const nom = (l.nouveauNom || l.libelle).trim();
        const res = await sbFoodPost<any>("stock_global", { business_unit: "FOOD", nom, sous_categorie: l.type, categorie: l.type === "ingredient" ? "matieres_premieres" : l.type, unite: l.uniteCond, reference: `MP-${Date.now().toString(36).toUpperCase()}${finales.length}`, stock_actuel: 0, actif: true, fournisseur_nom: four || null, prix_achat: pr?.prix ?? null, notes: pr ? `Prix lu sur ticket : ${l.prixUnitaire} € pour ${l.qteCond} ${l.uniteCond} le ${date}.` : null } as any);
        id = res.ok ? (Array.isArray(res.data) ? res.data[0]?.id : (res.data as any)?.id) || "" : ""; if (!res.ok) echecs++;
      } else if (id && pr) {
        const res = await sbFoodPatch("stock_global", id, { prix_achat: pr.prix, fournisseur_nom: four || undefined, notes: `Prix lu sur ticket : ${l.prixUnitaire} € pour ${l.qteCond} ${l.uniteCond} le ${date}.` });
        if (!res.ok) echecs++;
      }
      finales.push({ id: `l${finales.length + 1}`, produit: l.libelle, stockItemId: id || undefined, quantite: l.quantite, unite: cond ? `${l.qteCond} ${l.uniteCond}` : "unité", prixUnitaire: l.prixUnitaire, prixReference: pr?.prix ?? null, tva: null, totalHT: null, totalTTC: l.prixLigne });
    }
    const ht = params.prixAchat === "HT";
    const res = await sbFoodPost("food_achats", { reference: `ACH-${date.slice(0, 4)}-T${Date.now().toString(36).toUpperCase()}`, fournisseur_nom: four, date, facture: "ticket ou facture importé", categorie: "matieres", lignes: finales, total_ttc: ht ? 0 : total, total_ht: ht ? total : 0, statut: "recu", observations: `Import validé manuellement. Montants ${ht ? "HT" : "tels que payés (TTC)"} ; ${ht ? "TTC" : "HT"} non ventilé (0 = non renseigné).` } as any);
    if (!res.ok) echecs++;
    onMessage(echecs ? `Import partiel : ${echecs} écriture(s) en échec. Vérifiez avant de recommencer (pas de doublon automatique).` : "Achat enregistré et prix de référence mis à jour.");
    setLignes(null); setTexte(""); onRecharger();
  }
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div style={{ ...carte, fontSize: 13, color: C.doux }}>
        Sur iPhone : ouvrez la photo du ticket, maintenez le doigt sur le texte (Texte en direct), « Tout sélectionner », « Copier », puis collez ci-dessous. Pour une facture PDF, choisissez le fichier. Lecture gratuite sur l'appareil, sans IA ; chaque ligne se valide à la main.
      </div>
      <textarea data-testid="renta-ticket-texte" style={{ ...champ, minHeight: 140 }} value={texte} placeholder="Collez ici le texte du ticket ou de la facture" onChange={e => setTexte(e.target.value)} />
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <button data-testid="renta-ticket-analyser" style={bouton(true)} onClick={() => analyser()}>Lire les lignes</button>
        <label style={{ ...bouton(), display: "inline-flex", alignItems: "center" }}>Facture PDF<input type="file" accept="application/pdf" style={{ display: "none" }} onChange={e => e.target.files?.[0] && lirePdf(e.target.files[0])} /></label>
      </div>
      {info && <div style={{ fontSize: 13 }} data-testid="renta-ticket-info">{info}</div>}
      {lignes && <>
        <div style={{ display: "flex", gap: 4 }}>
          <input data-testid="renta-ticket-fournisseur" style={champ} placeholder="Fournisseur / magasin" value={four} onChange={e => setFour(e.target.value)} />
          <input style={champ} type="date" value={date} onChange={e => setDate(e.target.value)} />
        </div>
        {lignes.map((l, i) => { const cond = num(l.qteCond) ? { qte: num(l.qteCond)!, unite: l.uniteCond } : null; const pr = prixReference(l.prixUnitaire, cond); return (
          <div key={i} style={{ ...carte, opacity: l.garder ? 1 : 0.5, display: "grid", gap: 4 }} data-testid="renta-ticket-ligne">
            <label style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 14 }}><input type="checkbox" checked={l.garder} onChange={e => maj(i, { garder: e.target.checked })} /><b>{l.libelle}</b> — {l.quantite} × {eur(l.prixUnitaire)}</label>
            <select data-testid="renta-ticket-matiere" style={champ} value={l.matiereId} onChange={e => maj(i, { matiereId: e.target.value })}>
              <option value="">Ne pas relier (achat seulement)</option><option value="__nouveau">+ Nouvelle matière</option>{matieres.map(m => <option key={m.id} value={m.id}>{m.nom}</option>)}
            </select>
            {l.matiereId === "__nouveau" && <div style={{ display: "flex", gap: 4 }}>
              <input style={champ} placeholder="Nom de la matière" value={l.nouveauNom} onChange={e => maj(i, { nouveauNom: e.target.value })} />
              <select style={champ} value={l.type} onChange={e => maj(i, { type: e.target.value })}>{TYPES_MATIERE.map(t => <option key={t} value={t}>{CATEGORIES_MATIERE[t]}</option>)}</select></div>}
            <div style={{ display: "flex", gap: 4 }}>
              <input style={champ} inputMode="decimal" placeholder="contenance" value={l.qteCond} onChange={e => maj(i, { qteCond: e.target.value })} />
              <select style={champ} value={l.uniteCond} onChange={e => maj(i, { uniteCond: e.target.value as UniteRef })}><option value="kg">kg</option><option value="L">litre</option><option value="unité">unité</option></select>
            </div>
            <div style={{ fontSize: 12, color: pr ? C.ok : C.orange }}>{pr ? `${eur(pr.prix)} / ${pr.unite}` : "contenance à préciser pour obtenir le prix au kilo, au litre ou à l'unité"}</div>
          </div>); })}
        <button data-testid="renta-ticket-valider" style={bouton(true, C.ok)} onClick={valider}>Valider l'import</button>
      </>}
    </div>
  );
}

// ── Tarifs existants : alertes (aucun tarif n'est modifié) ──
function OngletTarifs({ d, matieres, params, fiches, toutes, onSave }: {
  d: Donnees; matieres: Matiere[]; params: Parametres; fiches: Map<string, { id: string; fiche: FicheCout }>; toutes: { recette: RecetteCout; fiche: FicheCout | null }[]; onSave: (p: Parametres) => Promise<boolean>;
}) {
  const [filtre, setFiltre] = useState<"alertes" | "tous" | "a_calculer" | "ne_couvre_pas" | "sous_marge_cible">("alertes");
  const [cibles, setCibles] = useState<Record<string, string>>({});
  const lignes = useMemo(() => d.catalogue.map(p => {
    const r = d.recettes.find(x => x.id === p.recette_id) || null;
    const f = r ? fiches.get(r.id)?.fiche || null : null;
    const c = r && f ? coutRecette(r, f, matieres, params, toutes) : null;
    const univers = universDeTags((r as any)?.tags);
    const cible = margeCibleEffective(params, { produitId: p.id, categorie: p.categorie_slug, univers, nom: p.nom, tags: (r as any)?.tags });
    const prix = typeof p.prix === "number" && p.prix > 0 ? p.prix : null;
    const prixHT = prix != null ? (params.tvaVentePct != null ? prix / (1 + params.tvaVentePct / 100) : prix) : null;
    const al = alerteTarif(c?.coutRevient ?? null, prixHT, cible.pct, c?.coutMinimalConnu ?? null);
    return { p, r, c, univers, cible, prix, al, majoration: al.margeNette != null && c?.coutRevient ? Math.round(al.margeNette / c.coutRevient * 1000) / 10 : null };
  }), [d, fiches, matieres, params, toutes]);
  const compte = (k: string) => lignes.filter(l => l.al.statut === k).length;
  const vues = lignes.filter(l => filtre === "tous" ? true : filtre === "alertes" ? (l.al.statut === "ne_couvre_pas" || l.al.statut === "sous_marge_cible") : l.al.statut === filtre);
  async function enregistrerCible(id: string) {
    const v = num(cibles[id] ?? ""); const m = { ...(params.margesCibles || MARGES_VIDES), produit: { ...(params.margesCibles?.produit || {}) } };
    if (v == null) delete m.produit[id]; else if (v >= 0 && v < 100) m.produit[id] = v; else return;
    if (window.confirm(v == null ? "Retirer la marge cible spécifique de ce produit ?" : `Marge cible de ce produit : ${v} % du prix de vente ? Le tarif n'est pas modifié.`)) await onSave({ ...params, margesCibles: m });
  }
  return (
    <div style={{ display: "grid", gap: 10 }} data-testid="renta-tarifs">
      <div style={{ ...carte, fontSize: 13 }}>
        <div data-testid="renta-tarifs-resume"><b style={{ color: C.rouge }}>{compte("ne_couvre_pas")}</b> vente(s) à perte · <b style={{ color: C.orange }}>{compte("sous_marge_cible")}</b> marge(s) insuffisante(s) · <b style={{ color: "#93c5fd" }}>{compte("a_calculer")}</b> données manquantes · <b style={{ color: C.ok }}>{compte("ok")}</b> conforme(s) · {compte("prix_absent")} sans tarif.</div>
        <div style={{ color: C.doux, marginTop: 4 }}>Vos tarifs actuels sont conservés : rien n'est modifié ni publié. Le coût de revient vient uniquement des fiches de coût (tickets, factures, grammages, temps réels).</div>
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {([["alertes", "Alertes"], ["ne_couvre_pas", "Vente à perte"], ["sous_marge_cible", "Marge insuffisante"], ["a_calculer", "Données manquantes"], ["tous", "Tous"]] as const).map(([k, l]) => <button key={k} data-testid={`renta-tarifs-${k}`} style={bouton(filtre === k)} onClick={() => setFiltre(k)}>{l}</button>)}
      </div>
      {!vues.length && <div style={{ ...carte, color: C.doux }}>{filtre === "alertes" ? "Aucune alerte calculable : les coûts de revient sont encore à calculer." : "Aucun produit."}</div>}
      {vues.map(({ p, r, c, univers, cible, prix, al, majoration }) => (
        <div key={p.id} style={carte} data-testid="renta-tarif">
          <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}><b>{p.nom}</b><span style={{ fontSize: 12, color: STATUT_TARIF[al.statut].c, fontWeight: 700 }} data-testid="renta-tarif-statut">{STATUT_TARIF[al.statut].l}</span></div>
          <div style={{ fontSize: 12, color: C.doux }}>{p.categorie_slug || "catégorie non renseignée"}{univers.length ? ` · ${univers.map(u => (UNIVERS as any)[u] || u).join(", ")}` : ""}{p.visible_client ? "" : " · masqué"}{!r ? " · recette non liée" : !c ? " · fiche de coût à créer" : ""}</div>
          <div style={{ fontSize: 13 }}>Tarif : <b>{prixTxt(prix)}</b> · coût de revient : <b>{eur(c?.coutRevient ?? null)}</b> · marge : <b>{pct(al.tauxMargeNette)}</b> du prix · majoration : <b>{pct(majoration)}</b> du coût</div>
          <div style={{ fontSize: 12, color: STATUT_TARIF[al.statut].c }} data-testid="renta-tarif-motif">{al.motif}</div>
          <div style={{ fontSize: 12 }}>Cible : {cible.pct != null ? `${cible.pct} %` : NON_RENSEIGNE} ({srcTxt(cible)}){al.prixCible != null && al.statut !== "ok" ? ` · tarif pour la cible : ${eur(al.prixCible)} (proposition)` : ""}</div>
          <div style={{ display: "flex", gap: 4, marginTop: 4 }}>
            <input data-testid="renta-tarif-cible" style={{ ...champ, maxWidth: 150 }} inputMode="decimal" placeholder="cible produit %" defaultValue={params.margesCibles?.produit?.[p.id] ?? ""} onChange={e => setCibles({ ...cibles, [p.id]: e.target.value })} />
            <button style={bouton()} onClick={() => enregistrerCible(p.id)}>Enregistrer la cible</button>
          </div>
        </div>))}
    </div>
  );
}

// ── Paramètres ──
function OngletParametres({ d, params, onSave }: { d: Donnees; params: Parametres; onSave: (p: Parametres) => Promise<boolean> }) {
  const [p, setP] = useState<Parametres>(params); const [ok, setOk] = useState<string | null>(null);
  const rep = { ...REPARTITION_DEFAUT, ...(p.repartition || {}) }; const mc = { ...MARGES_VIDES, ...(p.margesCibles || {}) };
  const ch = (k: keyof Parametres, label: string, aide: string) => (
    <label style={{ fontSize: 13, display: "grid", gap: 2 }}>{label}<input data-testid={`renta-p-${k}`} style={champ} inputMode="decimal" defaultValue={(p as any)[k] ?? ""} onChange={e => setP({ ...p, [k]: num(e.target.value) })} /><span style={{ fontSize: 11, color: C.doux }}>{aide}</span></label>);
  const chR = (k: keyof typeof rep, label: string, aide: string) => (
    <label style={{ fontSize: 13, display: "grid", gap: 2 }}>{label}<input data-testid={`renta-r-${k}`} style={champ} inputMode="decimal" defaultValue={(rep as any)[k] ?? ""} onChange={e => setP({ ...p, repartition: { ...rep, [k]: num(e.target.value) } })} /><span style={{ fontSize: 11, color: C.doux }}>{aide}</span></label>);
  const setCible = (zone: "univers" | "categorie" | "famille", cle: string, v: string) => { const n = { ...mc, [zone]: { ...(mc[zone] || {}) } }; const x = num(v); if (x == null) delete (n[zone] as any)[cle]; else (n[zone] as any)[cle] = x; setP({ ...p, margesCibles: n }); };
  const eq = equivalencesMarge(p.margeCiblePct); const cr = chargesReparties(p); const qpp = quotePartPrestation(p); const cpp = chargesParPortion(p);
  const categories = Array.from(new Set(d.catalogue.map(x => x.categorie_slug).filter(Boolean))).sort() as string[];
  return (
    <div style={{ display: "grid", gap: 10 }} data-testid="renta-parametres">
      <div style={{ ...carte, display: "grid", gap: 8 }}>
        <label style={{ fontSize: 13 }}>Statut des paramètres<select data-testid="renta-p-statut" style={champ} value={p.statut || "previsionnel"} onChange={e => setP({ ...p, statut: e.target.value as any })}><option value="previsionnel">Prévisionnels (modifiables, à confirmer par les données réelles)</option><option value="valide">Validés par la fondatrice</option></select></label>
        {params.misAJourLe && <div style={{ fontSize: 11, color: C.doux }}>Dernière mise à jour : {new Date(params.misAJourLe).toLocaleString("fr-FR")}</div>}
        {ch("coutHoraire", "Coût horaire de production (€ / h)", "Votre rémunération horaire visée, ou le coût horaire d'une aide.")}
        {ch("chargesFixesMensuelles", "Charges fixes mensuelles (€)", "Loyer, énergie, assurances, abonnements, cotisations fixes…")}
        {ch("volumeMensuelPortions", "Objectif mensuel (portions vendues)", "Sert à répartir les charges fixes sur chaque portion.")}
        {ch("margeCiblePct", "Marge cible générale (% du prix de vente)", "Marge sur prix de vente, à ne pas confondre avec la majoration du coût.")}
        <div data-testid="renta-p-equivalence" style={{ fontSize: 12, color: eq ? C.ok : C.doux }}>{eq ? `${eq.margePct} % du prix de vente = majoration de ${eq.majorationPct.toLocaleString("fr-FR")} % du coût = coefficient × ${eq.coefficient.toLocaleString("fr-FR")} (ex. coût 1,00 € → prix ${eur(eq.coefficient)} HT).` : "Marge cible à renseigner."}</div>
        {ch("tvaVentePct", "Taux de TVA de vente (%)", "À confirmer avec votre comptable. Laisser vide tant que ce n'est pas confirmé.")}
        <label style={{ fontSize: 13 }}>Prix d'achat saisis<select style={champ} value={p.prixAchat || ""} onChange={e => setP({ ...p, prixAchat: (e.target.value || null) as any })}><option value="">non précisé (tickets = TTC)</option><option value="TTC">TTC (tels que payés)</option><option value="HT">HT (TVA récupérée)</option></select></label>
      </div>
      <div style={{ ...carte, display: "grid", gap: 8 }} data-testid="renta-repartition">
        <div style={{ fontWeight: 700 }}>Répartition des charges fixes</div>
        <label style={{ fontSize: 13 }}>Ventes à la portion : répartir<select data-testid="renta-r-cle" style={champ} value={rep.cle} onChange={e => setP({ ...p, repartition: { ...rep, cle: e.target.value as any } })}><option value="portions">à parts égales par portion (charges ÷ objectif mensuel)</option><option value="temps">selon le temps de production de chaque produit</option><option value="auto">au temps de production quand il est renseigné, sinon par portion</option></select></label>
        {(rep.cle === "temps" || rep.cle === "auto") && chR("heuresProductionMensuelles", "Heures de production par mois", "Un produit qui demande plus de temps absorbe plus de charges.")}
        {chR("partPrestationsPct", "Part des charges réservée aux prestations (%)", "Traiteur, buffets, coffrets. Vide = toutes les charges sur les portions.")}
        {chR("prestationsMensuelles", "Prestations par mois (estimation)", "Sert à calculer la quote-part de charges d'une prestation.")}
        <div style={{ fontSize: 13 }} data-testid="renta-r-resume">Charges sur les portions : <b>{eur(cr.produits)}</b> / mois · sur les prestations : <b>{cr.prestations == null ? "aucune part réservée" : eur(cr.prestations)}</b>{cr.prestations != null ? <> · par prestation : <b>{qpp == null ? A_CALCULER : eur(qpp)}</b> (à ajouter aux frais d'une prestation)</> : null}</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2px 8px", fontSize: 12 }} data-testid="renta-charges-volumes">
          <b>Portions / mois</b><b>Charges par portion</b>
          {cpp.map(x => <React.Fragment key={x.volume}><span>{x.volume}{x.volume === p.volumeMensuelPortions ? " (objectif)" : ""}</span><span>{eur(x.valeur)}</span></React.Fragment>)}
        </div>
        {p.volumeMensuelPortions != null && !VOLUMES_SIMULATION.includes(p.volumeMensuelPortions) && <div style={{ fontSize: 12 }}>Objectif {p.volumeMensuelPortions} portions : {eur(cr.produits != null && p.volumeMensuelPortions > 0 ? cr.produits / p.volumeMensuelPortions : null)} par portion.</div>}
      </div>
      <div style={{ ...carte, display: "grid", gap: 6 }} data-testid="renta-marges-cibles">
        <div style={{ fontWeight: 700 }}>Marges cibles personnalisées (% du prix de vente)</div>
        <div style={{ fontSize: 12, color: C.doux }}>Vide = la cible générale s'applique. Priorité : produit (onglet Tarifs) &gt; catégorie &gt; famille &gt; univers &gt; générale.</div>
        <div style={{ fontSize: 13, fontWeight: 700 }}>Par famille (propositions modifiables)</div>
        {FAMILLES_MARGE.map(f => <label key={f.cle} style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 13 }}><span style={{ flex: 1 }}>{f.libelle}<span style={{ display: "block", fontSize: 11, color: C.doux }}>{descFamille(f)}</span></span><input data-testid={`renta-c-famille-${f.cle}`} style={{ ...champ, maxWidth: 110 }} inputMode="decimal" defaultValue={mc.famille?.[f.cle] ?? ""} onChange={e => setCible("famille", f.cle, e.target.value)} /></label>)}
        <div style={{ fontSize: 13, fontWeight: 700 }}>Par univers</div>
        {(Object.keys(UNIVERS) as string[]).map(u => <label key={u} style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 13 }}><span style={{ flex: 1 }}>{(UNIVERS as any)[u]}</span><input data-testid={`renta-c-univers-${u}`} style={{ ...champ, maxWidth: 110 }} inputMode="decimal" defaultValue={mc.univers[u] ?? ""} onChange={e => setCible("univers", u, e.target.value)} /></label>)}
        <div style={{ fontSize: 13, fontWeight: 700 }}>Par catégorie</div>
        {categories.map(k => <label key={k} style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 13 }}><span style={{ flex: 1 }}>{k}</span><input data-testid={`renta-c-categorie-${k}`} style={{ ...champ, maxWidth: 110 }} inputMode="decimal" defaultValue={mc.categorie[k] ?? ""} onChange={e => setCible("categorie", k, e.target.value)} /></label>)}
      </div>
      <button data-testid="renta-p-enregistrer" style={bouton(true)} onClick={async () => { if (window.confirm(`Enregistrer ces paramètres (${p.statut === "valide" ? "validés" : "prévisionnels"}) ? Aucun tarif n'est modifié.`)) setOk((await onSave(p)) ? "Paramètres enregistrés." : null); }}>Enregistrer</button>
      {ok && <div style={{ color: C.ok, fontSize: 13 }}>{ok}</div>}
    </div>
  );
}
