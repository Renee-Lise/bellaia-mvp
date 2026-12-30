// ═══════════════════════════════════════════════════════════
// FoodCalculateur — Calculateur complet Bella'Food Partie II
// Énergie, coût/portion, prix premium, seuil de rentabilité
// src/modules/food/FoodCalculateur.tsx
// ═══════════════════════════════════════════════════════════
import React, { useState, useMemo, useEffect } from "react";
import { FOOD_COLORS as FC } from "./foodConsts";
import { calculerPrix, fmtPrix } from "./foodUtils";
import { A_CALCULER, NON_RENSEIGNE, NON_VERIFIE, coutConnu } from "@/lib/couts";
import { getRecettesFoodAvecDiagnostic, majRecette } from "./foodApi";
import type { Recette } from "./foodTypes";

const SA = "system-ui, sans-serif";

const inpBase: React.CSSProperties = {
  background:"rgba(255,255,255,0.07)", border:"1px solid rgba(255,255,255,0.12)",
  borderRadius:8, padding:"8px 10px", color:"#fff", fontSize:12,
  fontFamily:SA, outline:"none", width:"100%", boxSizing:"border-box",
};

export default function FoodCalculateur() {
  const [source, setSource] = useState<"manuel"|"recette">("manuel");
  const [recetteId, setRecetteId] = useState("");
  const [recettes, setRecettes] = useState<Recette[]>([]);

  useEffect(() => {
    getRecettesFoodAvecDiagnostic().then(({ recettes: r }) => setRecettes(r));
  }, []);
  // Coût matière : null = non renseigné (jamais 0 € supposé). Les autres postes : vide = aucun.
  const [form, setForm] = useState<{ [k: string]: number | null } & { coutMatiere: number | null }>({
    coutMatiere:      null,
    coutConsommables: 0,
    coutEmballage:    0,
    coutDecoration:   0,
    coutMainOeuvre:   0,
    coutEnergie:      0,
    coutPertes:       0,
    coutLivraison:    0,
    coutCharges:      0,
    margeSouhaitee:   40,
    supplement:       0,
    remise:           0,
    acomptePct:       30,
    nbPortions:       1,
  });
  // Prix de vente réellement pratiqué (distinct du prix conseillé
  // calculé à partir de la marge souhaitée) — demande explicite :
  // vérifier qu'un prix choisi couvre bien les coûts, pas seulement
  // calculer un prix suggéré. null = non renseigné (0€ serait un
  // vrai prix, donc jamais utilisé comme valeur "vide").
  const [prixVentePratique, setPrixVentePratique] = useState<number | null>(null);
  const [enregistrement, setEnregistrement] = useState<"idle"|"en_cours"|"ok"|"erreur">("idle");

  // Si recette sélectionnée, pré-remplir les coûts
  const chargerRecette = (id: string) => {
    const r = recettes.find(x => x.id === id);
    if (!r) return;
    setForm(f => ({
      ...f,
      coutMatiere:      coutConnu(r.coutMatiere),
      coutConsommables: r.coutConsommables || 0,
      nbPortions:       r.nbParts          || 1,
    }));
    setRecetteId(id);
  };

  const res = useMemo(() => calculerPrix({
    coutMatiere:      form.coutMatiere,
    coutConsommables: form.coutConsommables,
    coutEmballage:    form.coutEmballage,
    coutDecoration:   form.coutDecoration,
    coutMainOeuvre:   form.coutMainOeuvre,
    coutLivraison:    form.coutLivraison,
    coutCharges:      form.coutCharges + form.coutEnergie + form.coutPertes,
    margeSouhaitee:   form.margeSouhaitee,
    supplement:       form.supplement,
    remise:           form.remise,
    acomptePct:       form.acomptePct,
  }), [form]);

  const prixParPortion    = form.nbPortions > 1 ? Math.round(res.prixVenteConseille / form.nbPortions * 100)/100 : null;
  const prixPremium       = Math.round(res.prixVenteConseille * 1.3 * 100)/100;
  // Tant que le coût matière n'est pas renseigné, aucun résultat chiffré : « À calculer ».
  const v = (n: number | null) => (res.complet && n != null ? fmtPrix(n) : A_CALCULER);

  // Vérification du prix réellement pratiqué (pas le prix conseillé) —
  // marge réelle et alerte si ce prix ne couvre pas les coûts saisis.
  const margeReelle = prixVentePratique != null && res.complet ? Math.round((prixVentePratique - res.coutTotal) * 100) / 100 : null;
  const tauxMargeReel = margeReelle != null && prixVentePratique! > 0 ? Math.round((margeReelle / prixVentePratique!) * 1000) / 10 : null;
  const tauxMajorationReel = margeReelle != null && res.coutTotal > 0 ? Math.round((margeReelle / res.coutTotal) * 1000) / 10 : null;
  const prixInsuffisant = margeReelle != null && margeReelle < 0;

  // Jusqu'ici le calculateur ne faisait que pré-remplir depuis une
  // recette, jamais l'inverse — aucun résultat n'était donc jamais
  // réellement disponible ailleurs dans l'app (coût de revient
  // toujours vide, signalé par Renée-Lise). prix_revient reprend
  // désormais le coût total réellement saisi ici (matière +
  // consommables + emballage + décoration + main-d'œuvre + énergie +
  // livraison + charges) — rien d'estimé ou d'inventé, uniquement ce
  // que la fondatrice a entré dans ce formulaire.
  const enregistrerDansRecette = async () => {
    if (!recetteId || !res.complet) return;
    if (!window.confirm("Enregistrer ces COÛTS dans la recette ? Le prix de vente n'est pas modifié.")) return;
    setEnregistrement("en_cours");
    // Seuls les coûts saisis sont enregistrés : le prix de vente (prix_conseille) et la marge
    // ne sont jamais écrits depuis ce calculateur (aucun changement automatique de tarif).
    const res2 = await majRecette(recetteId, {
      coutMatiere:      form.coutMatiere,
      coutConsommables: form.coutConsommables || undefined,
      prixRevient:      res.coutTotal,
    });
    setEnregistrement(res2.ok ? "ok" : "erreur");
    if (res2.ok) setTimeout(() => setEnregistrement("idle"), 2500);
  };

  const Inp = ({ label, k, suffix="€" }: { label:string; k:keyof typeof form; suffix?:string }) => (
    <div style={{ display:"flex", flexDirection:"column", gap:3 }}>
      <label style={{ fontSize:10, color:"rgba(255,255,255,0.5)", fontFamily:SA }}>
        {label} ({suffix})
      </label>
      <input type="number" min={0} step={0.01} value={form[k] ?? ""} placeholder={k === "coutMatiere" ? NON_RENSEIGNE : "0"}
        data-testid={`calc-${String(k)}`}
        onChange={e => setForm(f => ({...f,[k]: k === "coutMatiere" ? coutConnu(e.target.value) : (parseFloat(e.target.value)||0)}))}
        style={inpBase}/>
    </div>
  );

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
      {/* Onglets source */}
      <div style={{ display:"flex", gap:6 }}>
        {(["manuel","recette"] as const).map(s => (
          <button key={s} onClick={()=>setSource(s)}
            style={{ flex:1, padding:"7px", borderRadius:9, border:"none", cursor:"pointer",
              fontSize:11, fontWeight:700, fontFamily:SA,
              background:source===s?"rgba(21,128,61,0.2)":"rgba(255,255,255,0.05)",
              color:source===s?FC.vertL:"rgba(255,255,255,0.5)" }}>
            {s==="manuel"?"✏ Manuel":"📖 Depuis recette"}
          </button>
        ))}
      </div>

      {source==="recette" && (
        <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
          <label style={{ fontSize:10, color:"rgba(255,255,255,0.5)", fontFamily:SA }}>Choisir une recette</label>
          <select value={recetteId} onChange={e=>chargerRecette(e.target.value)}
            style={{ ...inpBase, background:"#1a1a2e" }}>
            <option value="">— Sélectionner —</option>
            {recettes.map(r=>(
              <option key={r.id} value={r.id}>{r.nom}</option>
            ))}
          </select>
          {recetteId && <div data-testid="calc-non-verifie" style={{ fontSize:10, color:FC.creamD }}>Coûts pré-remplis depuis la recette{coutConnu(recettes.find(x => x.id === recetteId)?.coutMatiere) != null ? ` : coût matière ${NON_VERIFIE}` : ""}. Ajustez si nécessaire.</div>}
        </div>
      )}

      {/* Coûts */}
      <div style={{ background:"rgba(255,255,255,0.04)", border:`1px solid ${FC.line}`,
        borderRadius:12, padding:"14px" }}>
        <div style={{ fontSize:11, fontWeight:700, color:FC.or, marginBottom:10, letterSpacing:1 }}>COÛTS DE REVIENT</div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
          <Inp label="Matières premières"  k="coutMatiere"/>
          <Inp label="Consommables"         k="coutConsommables"/>
          <Inp label="Emballage"            k="coutEmballage"/>
          <Inp label="Décoration"           k="coutDecoration"/>
          <Inp label="Main-d'œuvre"         k="coutMainOeuvre"/>
          <Inp label="Énergie (four...)"    k="coutEnergie"/>
          <Inp label="Pertes / invendus"    k="coutPertes"/>
          <Inp label="Livraison"            k="coutLivraison"/>
          <Inp label="Charges fixes"        k="coutCharges"/>
        </div>
        <div style={{ display:"flex", justifyContent:"space-between", marginTop:10,
          paddingTop:8, borderTop:`1px solid ${FC.line}` }}>
          <span style={{ fontSize:12, color:"rgba(255,255,255,0.5)" }}>Coût total</span>
          <span data-testid="calc-cout-total" style={{ fontSize:16, fontWeight:700, color: res.complet ? "#f87171" : "#fb923c" }}>{v(res.coutTotal)}</span>
        </div>
      </div>

      {/* Prix de vente réellement pratiqué — vérifie qu'il couvre les
          coûts saisis ci-dessus, distinct du prix conseillé calculé
          plus bas à partir d'une marge souhaitée. */}
      <div style={{ background: prixInsuffisant ? "rgba(239,68,68,0.1)" : "rgba(255,255,255,0.04)",
        border: `1px solid ${prixInsuffisant ? "#ef4444" : FC.line}`, borderRadius:12, padding:"14px" }}>
        <div style={{ fontSize:11, fontWeight:700, color:FC.or, marginBottom:10, letterSpacing:1 }}>VOTRE PRIX DE VENTE</div>
        <div style={{ display:"flex", flexDirection:"column", gap:3, marginBottom: prixVentePratique != null ? 10 : 0 }}>
          <label style={{ fontSize:10, color:"rgba(255,255,255,0.5)", fontFamily:SA }}>Prix pratiqué (€) — optionnel, pour vérifier la marge réelle</label>
          <input type="number" min={0} step={0.01} value={prixVentePratique ?? ""}
            onChange={e => setPrixVentePratique(e.target.value === "" ? null : parseFloat(e.target.value) || 0)}
            style={inpBase}/>
        </div>
        {prixVentePratique != null && !res.complet && (
          <div style={{ fontSize:11, color:"#fb923c" }}>Marge réelle : {A_CALCULER} (coût matière non renseigné).</div>
        )}
        {prixVentePratique != null && res.complet && (
          <>
            <div style={{ display:"flex", justifyContent:"space-between", padding:"4px 0" }}>
              <span style={{ fontSize:11, color:"rgba(255,255,255,0.5)" }}>Marge brute réelle</span>
              <span style={{ fontSize:13, fontWeight:700, color: prixInsuffisant ? "#f87171" : FC.vertL }}>{fmtPrix(margeReelle!)}</span>
            </div>
            <div style={{ display:"flex", justifyContent:"space-between", padding:"4px 0" }}>
              <span style={{ fontSize:11, color:"rgba(255,255,255,0.5)" }}>Taux de marge réel</span>
              <span style={{ fontSize:13, fontWeight:700, color: prixInsuffisant ? "#f87171" : FC.vertL }}>{tauxMargeReel?.toLocaleString("fr-FR")} % du prix</span>
            </div>
            <div style={{ display:"flex", justifyContent:"space-between", padding:"4px 0" }}>
              <span style={{ fontSize:11, color:"rgba(255,255,255,0.5)" }}>Taux de majoration du coût</span>
              <span style={{ fontSize:13, fontWeight:700, color: prixInsuffisant ? "#f87171" : FC.vertL }}>{tauxMajorationReel?.toLocaleString("fr-FR")} %</span>
            </div>
            {prixInsuffisant && (
              <div style={{ marginTop:8, padding:"8px 10px", borderRadius:8, background:"rgba(239,68,68,0.15)", color:"#f87171", fontSize:11, fontWeight:700 }}>
                ⚠️ Ce prix ne couvre pas les coûts saisis (manque {fmtPrix(Math.abs(margeReelle!))}).
              </div>
            )}
          </>
        )}
      </div>

      {/* Paramètres */}
      <div style={{ background:"rgba(255,255,255,0.04)", border:`1px solid ${FC.line}`,
        borderRadius:12, padding:"14px" }}>
        <div style={{ fontSize:11, fontWeight:700, color:FC.or, marginBottom:10, letterSpacing:1 }}>PARAMÈTRES</div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
          <Inp label="Marge souhaitée sur prix de vente" k="margeSouhaitee" suffix="%"/>
          <Inp label="Supplément"       k="supplement"/>
          <Inp label="Remise"           k="remise"/>
          <Inp label="Acompte"          k="acomptePct" suffix="%"/>
          <Inp label="Nb de portions"   k="nbPortions" suffix="pcs"/>
        </div>
      </div>

      {/* Résultats enrichis */}
      <div style={{ background:"rgba(21,128,61,0.08)", border:`1px solid ${FC.line}`,
        borderRadius:14, padding:"16px" }}>
        <div style={{ fontSize:11, fontWeight:700, color:FC.or, letterSpacing:1, marginBottom:10 }}>RÉSULTATS</div>
        {[
          {label:"Coût total",             val:v(res.coutTotal),                     col:"#f87171"},
          {label:"Prix minimum (marge cible)", val:v(res.prixMinConseille),          col:"rgba(255,255,255,0.6)"},
          {label:"Prix conseillé (proposition)", val:v(res.prixVenteConseille),      col:FC.or,    big:true},
          {label:"Prix premium (+30%)",    val:v(prixPremium),                       col:FC.vertL},
          prixParPortion ? {label:"Prix par portion",       val:v(prixParPortion),                  col:FC.creamD} : null,
          {label:"Marge brute",            val:v(res.margeBrute),                    col:FC.vertL},
          {label:"Taux de marge (sur prix de vente)", val:res.complet ? res.tauxMarge.toLocaleString("fr-FR")+" %" : A_CALCULER, col:FC.vertL},
          {label:"Taux de majoration (sur coût)", val:res.complet ? res.tauxMajoration.toLocaleString("fr-FR")+" %" : A_CALCULER, col:FC.vertL},
          {label:"Coefficient (prix ÷ coût)", val:res.complet ? "× "+String(res.coefficient).replace(".", ",") : A_CALCULER, col:FC.vertL},
          {label:"Acompte ("+form.acomptePct+"%)", val:v(res.acompte),               col:"rgba(255,200,100,0.8)"},
          {label:"Solde",                  val:v(res.solde),                         col:"rgba(255,255,255,0.5)"},
        ].filter(Boolean).map((r:any) => (
          <div key={r.label} style={{ display:"flex", justifyContent:"space-between",
            alignItems:"center", padding:"5px 0", borderBottom:"1px solid rgba(255,255,255,0.05)" }}>
            <span style={{ fontSize:11, color:"rgba(255,255,255,0.5)" }}>{r.label}</span>
            <span style={{ fontSize:r.big?18:13, fontWeight:r.big?700:600, color:r.col }}>{r.val}</span>
          </div>
        ))}
      </div>

      {source==="recette" && recetteId && (
        <button data-testid="calc-enregistrer" onClick={enregistrerDansRecette} disabled={enregistrement==="en_cours" || !res.complet}
          style={{ padding:"11px", borderRadius:10, border:"none", cursor:enregistrement==="en_cours"?"wait":"pointer",
            fontSize:12, fontWeight:700, fontFamily:SA,
            background: enregistrement==="ok" ? "rgba(21,128,61,0.3)" : `linear-gradient(135deg,${FC.vert},${FC.vertL})`,
            color:"#fff" }}>
          {enregistrement==="en_cours" ? "Enregistrement…" : enregistrement==="ok" ? "✓ Enregistré dans la recette" : enregistrement==="erreur" ? "Échec — réessayer" : (res.complet ? "💾 Enregistrer les coûts dans la recette" : "Coût matière à renseigner avant enregistrement")}
        </button>
      )}
    </div>
  );
}
