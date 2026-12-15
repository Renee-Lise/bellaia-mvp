"use client";
// Mo Ti-Péyi — galerie des cartes de la série 1 : cartes en grand, avancement honnête par famille, planche A4 (PDF) à imprimer.
import React, { useState } from "react";
import CarteMotipy, { DosCarte } from "./CarteMotipy";
import { CARTES, FAMILLES, avancement, totaux, ETAPES, LIBELLE_ETAPE } from "./cartesSerie1";

const SA = "system-ui, -apple-system, sans-serif";

export default function GalerieCartes() {
  const [famille, setFamille] = useState<string>("toutes");
  const [msg, setMsg] = useState("");
  const [enCours, setEnCours] = useState(false);
  const av = avancement();
  const cartes = CARTES.filter(c => famille === "toutes" || c.famille === famille);
  const planche = async () => {
    setEnCours(true); setMsg("");
    try {
      const { genererPlanche } = await import("./plancheCartes");
      const pdf = await genererPlanche();
      const url = URL.createObjectURL(new Blob([pdf as BlobPart], { type: "application/pdf" }));
      const a = document.createElement("a"); a.href = url; a.download = "MoTiPeyi_cartes_serie1_A4.pdf"; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      setMsg(`✅ Planche A4 prête : ${Math.ceil(CARTES.length / 9)} recto + verso. Imprimer à 100 %, recto verso bord long.`);
    } catch (e: any) { setMsg(`⚠️ PDF impossible ici (${e?.message || e}). Rien n'a été perdu.`); }
    setEnCours(false);
  };
  return (
    <div data-test="motipy-galerie" style={{ display: "flex", flexDirection: "column", gap: 12, fontFamily: SA, color: "#f5f0e8" }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <button data-test="motipy-planche" onClick={planche} disabled={enCours} style={{ minHeight: 48, padding: "8px 16px", borderRadius: 12, border: "1px solid #c9a96e", background: "rgba(201,169,110,0.18)", color: "#f5f0e8", fontWeight: 800, fontSize: 14, fontFamily: SA, cursor: "pointer" }}>{enCours ? "Préparation…" : "🖨 Planche A4 à imprimer (PDF)"}</button>
        <span style={{ fontSize: 12, color: "rgba(245,240,232,0.65)" }}>Format carte 63 × 88 mm, traits de coupe, verso assorti.</span>
      </div>
      {msg && <div data-test="motipy-planche-msg" style={{ fontSize: 13, color: msg.startsWith("⚠️") ? "#f87171" : "#4ade80" }}>{msg}</div>}

      <section data-test="motipy-avancement" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, padding: 12 }}>
        <div style={{ fontSize: 13, fontWeight: 800, color: "#c9a96e", marginBottom: 8 }}>Avancement : {av.reduce((x, f) => x + f.creees, 0)} cartes créées · objectif {av.reduce((x, f) => x + f.objectif, 0)}</div>
        {(() => { const tt = totaux(); return <div data-test="motipy-etapes" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 6, marginBottom: 10 }}>
          {ETAPES.map(e => <div key={e} data-etape={e} style={{ background: "rgba(0,0,0,0.25)", borderRadius: 10, padding: "6px 4px", textAlign: "center" }}><div style={{ fontSize: 16, fontWeight: 800, color: tt[e] ? "#f5f0e8" : "#fb923c" }}>{tt[e]}</div><div style={{ fontSize: 10.5, color: "rgba(245,240,232,0.6)" }}>{LIBELLE_ETAPE[e]}</div></div>)}
        </div>; })()}
        <div style={{ fontSize: 11, color: "rgba(245,240,232,0.6)", marginBottom: 8 }}>« Validées » et « Publiées » ne bougent que sur votre décision : aucune carte n'est validée automatiquement.</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0,1fr))", gap: 6 }}>
          {av.map(f => { const fam = FAMILLES.find(x => x.cle === f.cle)!; return (
            <button key={f.cle} data-famille={f.cle} onClick={() => setFamille(famille === f.cle ? "toutes" : f.cle)} style={{ textAlign: "left", minHeight: 48, padding: "6px 8px", borderRadius: 10, border: `2px solid ${famille === f.cle ? fam.couleur : "transparent"}`, background: "rgba(0,0,0,0.25)", color: "#f5f0e8", fontFamily: SA, cursor: "pointer" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, fontWeight: 700 }}><span style={{ width: 10, height: 10, borderRadius: 5, background: fam.couleur, flex: "none" }} />{f.nom}</div>
              <div style={{ fontSize: 11.5, color: f.etat === "a_creer" ? "#fb923c" : "rgba(245,240,232,0.7)" }}>{f.etat === "a_creer" ? "À créer : contenus à valider" : `${f.creees} / ${f.objectif} · testées ${f.etapes.testee}`}</div>
            </button>); })}
        </div>
      </section>

      <div data-test="motipy-cartes" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 12 }}>
        {cartes.map(c => <figure key={c.id} style={{ margin: 0, filter: "drop-shadow(0 6px 14px rgba(0,0,0,0.35))" }}><CarteMotipy carte={c} largeur="100%" /></figure>)}
        {famille === "toutes" && <figure style={{ margin: 0, filter: "drop-shadow(0 6px 14px rgba(0,0,0,0.35))" }}><DosCarte largeur="100%" /><figcaption style={{ fontSize: 11.5, textAlign: "center", marginTop: 4, color: "rgba(245,240,232,0.65)" }}>Dos des cartes</figcaption></figure>}
        {!cartes.length && <div style={{ fontSize: 13, color: "#fb923c" }}>Aucune carte dans cette famille : ses contenus (textes, images) restent à rédiger et valider. Rien n'est inventé.</div>}
      </div>
    </div>
  );
}
