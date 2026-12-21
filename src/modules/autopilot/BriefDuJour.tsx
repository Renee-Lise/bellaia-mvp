"use client";
// Bellaïa Autopilot — écran « Brief du jour » (fondatrice). 10 rubriques calculées sans IA (règles de brief.ts),
// avec le jeton de la personne connectée. En cas d'échec réseau : dernier brief connu, daté, jamais « 0 ».
import React, { useCallback, useEffect, useState } from "react";
import { SIG } from "../signature/IconeSignature";
import { composerBrief, lireBrief, texteBrief, jourCayenne, type Brief, type Gravite } from "./brief";
import { lecteurSupabase } from "@/lib/moteurInterne";
import ReglagesBrief from "./ReglagesBrief";
import { direBellaia } from "@/lib/voix/syntheseVocale";

const CLE_CACHE = "bellaia_brief_dernier";
export const CLE_VU = "bellaia_brief_vu";
const couleur = (g?: Gravite) => (g === "urgent" ? SIG.roseFonce : g === "attention" ? SIG.or : SIG.tresDoux);

export default function BriefDuJour({ onPage }: { onPage?: (page: string) => void }) {
  const [brief, setBrief] = useState<Brief | null>(null);
  const [charge, setCharge] = useState(true);
  const [ancien, setAncien] = useState<string | null>(null); // brief affiché = dernier connu (date)
  const [ouvertes, setOuvertes] = useState<Record<string, boolean>>({});
  const [message, setMessage] = useState("");

  const charger = useCallback(async () => {
    setCharge(true); setMessage("");
    const maintenant = new Date();
    try {
      const lignes = await lireBrief(lecteurSupabase(), maintenant);
      const b = composerBrief(lignes, maintenant);
      const toutIllisible = Object.values(lignes).every(v => v === null);
      if (toutIllisible) {
        let cache: Brief | null = null; try { cache = JSON.parse(localStorage.getItem(CLE_CACHE) || "null"); } catch { /* stockage indisponible */ }
        if (cache) { setBrief(cache); setAncien(cache.genereLe); } else { setBrief(b); setAncien(null); }
      } else {
        setBrief(b); setAncien(null);
        try { localStorage.setItem(CLE_CACHE, JSON.stringify(b)); } catch { /* stockage indisponible */ }
      }
      try { localStorage.setItem(CLE_VU, jourCayenne(maintenant)); } catch { /* stockage indisponible */ }
    } catch (e: any) { setMessage(`Brief impossible à calculer : ${String(e?.message || e).slice(0, 90)}`); }
    setCharge(false);
  }, []);
  useEffect(() => { charger(); }, [charger]);

  const partager = async () => {
    if (!brief) return; const t = texteBrief(brief);
    try { if ((navigator as any).share) { await (navigator as any).share({ title: "Brief du jour", text: t }); return; } await navigator.clipboard.writeText(t); setMessage("Brief copié."); }
    catch { /* partage annulé */ }
  };
  const lire = () => { if (!brief) return; direBellaia(texteBrief(brief, 3), { ton: "gestion" }).then(r => { if (r.statut === "indisponible" || r.statut === "synthese_absente") setMessage(r.motif); }); };
  const btn: React.CSSProperties = { minHeight: 44, padding: "0 14px", borderRadius: 12, border: `1px solid ${SIG.ligneForte}`, background: "transparent", color: SIG.ivoire, fontFamily: SIG.sans, fontSize: 14, fontWeight: 600, cursor: "pointer" };

  return <div data-test="brief" style={{ padding: "16px 14px 40px", color: SIG.ivoire, fontFamily: SIG.sans, maxWidth: 720, margin: "0 auto" }}>
    <div style={{ fontFamily: SIG.serif, fontSize: 30, lineHeight: 1.1 }}>Brief du jour</div>
    {brief && <div style={{ marginTop: 4, color: SIG.doux, fontSize: 14, textTransform: "capitalize" }}>{brief.libelleDate}</div>}
    {ancien && <div data-test="brief-ancien" role="status" style={{ marginTop: 10, padding: "10px 12px", borderRadius: 12, border: `1px solid ${SIG.or}`, color: SIG.or, fontSize: 13 }}>
      Lecture impossible ce matin (réseau ou session). Voici le dernier brief connu, calculé le {new Date(ancien).toLocaleString("fr-FR", { timeZone: "America/Cayenne", dateStyle: "short", timeStyle: "short" })}.</div>}
    {brief && <div data-test="brief-resume" style={{ marginTop: 12, padding: "12px 14px", borderRadius: 14, background: SIG.nuit2, border: `1px solid ${SIG.ligne}`, fontSize: 15, lineHeight: 1.45 }}>{brief.resume}</div>}
    <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
      <button data-test="brief-actualiser" onClick={charger} style={btn}>Actualiser</button>
      <button data-test="brief-ecouter" onClick={lire} style={btn}>Écouter</button>
      <button onClick={partager} style={btn}>Partager</button>
    </div>
    {message && <div role="status" style={{ marginTop: 10, color: SIG.doux, fontSize: 13 }}>{message}</div>}
    {charge && !brief && <div style={{ marginTop: 20, color: SIG.doux }}>Lecture de vos données…</div>}
    {brief && brief.sections.map(s => {
      const ouvert = ouvertes[s.cle] ?? s.elements.length <= 4; const vis = ouvert ? s.elements : s.elements.slice(0, 4);
      return <section key={s.cle} data-test={`brief-${s.cle}`} style={{ marginTop: 12, padding: "12px 14px", borderRadius: 16, background: SIG.nuit2, border: `1px solid ${SIG.ligne}`, boxShadow: SIG.ombre }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span aria-hidden style={{ fontSize: 18 }}>{s.icone}</span>
          <div style={{ flex: 1, minWidth: 0, fontWeight: 700, fontSize: 15 }}>{s.titre}</div>
          <span style={{ fontSize: 12, color: SIG.doux }}>{s.etat === "indisponible" ? "illisible" : s.elements.length}</span>
        </div>
        {s.etat === "indisponible" ? <div style={{ marginTop: 6, fontSize: 13, color: SIG.or }}>Données illisibles ce matin : ce n'est pas « rien à signaler ».</div>
          : !s.elements.length ? <div style={{ marginTop: 6, fontSize: 13, color: SIG.tresDoux }}>Rien à signaler.</div>
          : <ul style={{ listStyle: "none", padding: 0, margin: "8px 0 0" }}>{vis.map((e, k) =>
              <li key={k}><button onClick={() => e.page && onPage?.(e.page)} disabled={!e.page || !onPage} style={{ display: "flex", gap: 8, width: "100%", textAlign: "left", padding: "8px 0", background: "none", border: "none", borderTop: k ? `1px solid ${SIG.ligne}` : "none", color: SIG.ivoire, fontSize: 14, lineHeight: 1.35, cursor: e.page ? "pointer" : "default", fontFamily: SIG.sans }}>
                <span aria-hidden style={{ flexShrink: 0, width: 8, height: 8, borderRadius: 99, marginTop: 6, background: couleur(e.gravite) }} />
                <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{e.texte}</span></button></li>)}</ul>}
        {s.manquantes && s.etat !== "indisponible" && <div style={{ marginTop: 4, fontSize: 12, color: SIG.or }}>Partiel : {s.manquantes.join(", ")} illisible(s).</div>}
        {s.elements.length > 4 && <button onClick={() => setOuvertes(o => ({ ...o, [s.cle]: !ouvert }))} style={{ ...btn, minHeight: 36, marginTop: 6, fontSize: 13 }}>{ouvert ? "Réduire" : `Voir les ${s.elements.length}`}</button>}
      </section>;
    })}
    <ReglagesBrief />
    <div style={{ marginTop: 14, fontSize: 12, color: SIG.tresDoux, lineHeight: 1.4 }}>Calculé par des règles, sans IA payante. Bellaïa prépare des brouillons ; rien n'est envoyé ni modifié sans votre validation.</div>
  </div>;
}
