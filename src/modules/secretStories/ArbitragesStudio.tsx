"use client";
// ═══════════════════════════════════════════════════════════
// Writing Studio › Arbitrages : versions concurrentes conservées, comparaison mot à mot, décision justifiée.
// Données en base privée (ss_arbitrages, migration 0152, réservée au studio) ; jamais dans le dépôt public.
// Sans la table (0152 non appliquée) ou en simulation : travail sur l'appareil, signalé, rien n'est enregistré.
// ═══════════════════════════════════════════════════════════
import React, { useEffect, useMemo, useState } from "react";
import { MARQUES } from "../../design/marques";
import { Surface, Puce, Bouton } from "../../design/composants";
import { sbSelect, sbInsert, sbUpdate } from "../events/eventsAtelierLib";
import { comparer, statsComparaison, trancher, ajouterVersion, rouvrir, resumeArbitrages, type Arbitrage } from "./arbitrages";

const m = MARQUES.BSH;
const champ: React.CSSProperties = { width: "100%", boxSizing: "border-box", background: m.surface2, border: `1px solid ${m.ligne}`, borderRadius: 10, padding: 10, color: m.texte, fontSize: 16, fontFamily: m.sans };
const uid = () => (globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`);
const STATUT: Record<string, [string, "neutre" | "ok" | "alerte" | "accent"]> = { ouvert: ["Ouvert", "alerte"], tranche: ["Tranché", "ok"], reporte: ["Reporté", "neutre"] };

// Arbitrages en mode local (simulation ou base sans 0152) : conservés le temps de la session, sur l'appareil.
const LOCAUX = new Map<string, Arbitrage[]>();
export function ajouterArbitrageLocal(a: Arbitrage) { LOCAUX.set(a.oeuvre_id, [...(LOCAUX.get(a.oeuvre_id) || []), a]); }

export default function ArbitragesStudio({ oeuvreId, simul }: { oeuvreId: string; simul: boolean }) {
  const [liste, setListeEtat] = useState<Arbitrage[]>(() => simul ? [...(LOCAUX.get(oeuvreId) || [])] : []);
  const setListe = (f: (l: Arbitrage[]) => Arbitrage[]) => setListeEtat(l => { const n = f(l); if (local) LOCAUX.set(oeuvreId, n); return n; });
  const [local, setLocal] = useState(simul);
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [cmp, setCmp] = useState<[string, string] | null>(null);
  const [nouveau, setNouveau] = useState<{ sujet: string; a: string; b: string } | null>(null);
  const [just, setJust] = useState(""); const [msg, setMsg] = useState("");

  useEffect(() => {
    if (simul) return;
    sbSelect<Arbitrage>("ss_arbitrages", `oeuvre_id=eq.${oeuvreId}&select=*&order=priorite.asc,created_at.asc`)
      .then(l => setListeEtat(l)).catch(() => { setLocal(true); setListeEtat([...(LOCAUX.get(oeuvreId) || [])]); });
  }, [oeuvreId, simul]);

  const enregistrer = async (a: Arbitrage, cree = false) => {
    if (local) { setListe(l => cree ? [...l, a] : l.map(x => x.id === a.id ? a : x)); return true; }
    try {
      const { historique, ...sansHist } = a as any; // l'historique est ajouté par la base (garde de 0152)
      const r = cree ? await sbInsert<Arbitrage>("ss_arbitrages", sansHist) : await sbUpdate<Arbitrage>("ss_arbitrages", a.id, { options: a.options, statut: a.statut, decision: a.decision, justification: a.justification });
      setListe(l => cree ? [...l, r[0]] : l.map(x => x.id === a.id ? r[0] : x)); return true;
    } catch (e: any) { setMsg(`Refusé : ${e?.message || "réseau"}`); return false; }
  };

  const res = resumeArbitrages(liste);
  const sel = liste.find(a => a.id === ouvert) || null;
  const segments = useMemo(() => {
    if (!sel || !cmp) return null;
    const [x, y] = cmp.map(k => sel.options.find(o => o.cle === k)?.texte || "");
    return comparer(x, y);
  }, [sel, cmp]);

  return (
    <div data-test="ss-arbitrages" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {local && <div data-test="ss-arb-local" style={{ padding: "10px 12px", borderRadius: 12, border: `1px dashed ${m.accent}88`, color: m.accent, fontSize: 12.5 }}>Arbitrages en mode local : rien n'est enregistré tant que la base privée (migration 0152) n'est pas active.</div>}
      <Surface m={m}>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 13 }}>
          <span data-test="ss-arb-resume"><b>{res.ouverts}</b> ouvert(s) · <b>{res.tranches}</b> tranché(s) · <b>{res.reportes}</b> reporté(s)</span>
        </div>
        <div style={{ fontSize: 12, color: m.doux, marginTop: 6 }}>Chaque version concurrente reste conservée et comparable, même après la décision.</div>
      </Surface>
      {liste.map(a => (
        <Surface key={a.id} m={m}>
          <div data-test="ss-arb-ligne" onClick={() => { setOuvert(ouvert === a.id ? null : a.id); setCmp(a.options.length >= 2 ? [a.options[0].cle, a.options[1].cle] : null); setJust(""); }} style={{ display: "flex", justifyContent: "space-between", gap: 8, cursor: "pointer", minHeight: 44, alignItems: "center" }}>
            <div style={{ minWidth: 0 }}><div style={{ fontWeight: 700, overflowWrap: "anywhere" }}>{a.sujet}</div><div style={{ fontSize: 12, color: m.doux }}>{a.options.length} versions{a.decision ? ` · retenue : ${a.decision}` : ""}</div></div>
            <Puce m={m} ton={STATUT[a.statut][1]}>{STATUT[a.statut][0]}</Puce>
          </div>
          {ouvert === a.id && <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 10 }}>
            {a.contexte && <div style={{ fontSize: 13, color: m.doux }}>{a.contexte}</div>}
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", fontSize: 13 }}>
              Comparer
              {[0, 1].map(i => <select key={i} data-test={`ss-arb-cmp-${i}`} value={cmp?.[i] || ""} onChange={e => setCmp(c => { const n = [...(c || ["", ""])] as [string, string]; n[i] = e.target.value; return n; })} style={{ ...champ, width: "auto", minHeight: 44 }}>
                {a.options.map(o => <option key={o.cle} value={o.cle}>{o.cle} · {o.libelle}</option>)}</select>)}
            </div>
            {segments && <>
              <div data-test="ss-arb-stats" style={{ fontSize: 12, color: m.doux }}>{(() => { const s = statsComparaison(segments); return `${s.similarite} % de texte commun · ${s.retires} mot(s) retiré(s) · ${s.ajoutes} mot(s) ajouté(s)`; })()}</div>
              <div data-test="ss-arb-diff" style={{ fontFamily: m.serif, fontSize: 15, lineHeight: 1.6, whiteSpace: "pre-wrap", overflowWrap: "anywhere", maxHeight: 360, overflowY: "auto", padding: 10, borderRadius: 10, background: m.surface2 }}>
                {segments.map((s, i) => <span key={i} style={s.type === "retire" ? { background: "rgba(248,113,113,0.25)", textDecoration: "line-through" } : s.type === "ajoute" ? { background: "rgba(74,222,128,0.25)" } : undefined}>{s.texte}</span>)}
              </div>
            </>}
            {a.statut !== "tranche" ? <>
              <textarea data-test="ss-arb-justif" value={just} onChange={e => setJust(e.target.value)} rows={2} placeholder="Raison du choix (gardée dans l'historique)" style={champ} />
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {a.options.map(o => <Bouton key={o.cle} m={m} onClick={async () => {
                  const r = trancher(a, o.cle, just, null, new Date().toISOString());
                  if (r.ok === false) { setMsg(r.raison); return; }
                  if (await enregistrer(r.arbitrage)) { setMsg(`Version ${o.cle} retenue. Les autres versions restent conservées.`); setJust(""); }
                }}><span data-test={`ss-arb-retenir-${o.cle}`}>Retenir {o.cle}</span></Bouton>)}
                <Bouton m={m} variante="contour" onClick={async () => { const t = window.prompt("Texte de la nouvelle version"); if (t && t.trim()) await enregistrer(ajouterVersion(a, { libelle: "Nouvelle version", texte: t, source: "manuelle" })); }}>＋ Version</Bouton>
              </div>
            </> : <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", fontSize: 13 }}>
              <span>Retenue : <b>{a.decision}</b>{a.justification ? ` — ${a.justification}` : ""}</span>
              <Bouton m={m} variante="contour" onClick={async () => { const r = window.prompt("Pourquoi rouvrir ?"); if (r) await enregistrer(rouvrir(a, null, new Date().toISOString(), r)); }}>Rouvrir</Bouton>
            </div>}
            {(a.historique || []).length > 0 && <div style={{ fontSize: 11.5, color: m.doux }}>Historique : {(a.historique || []).map((h: any) => `${new Date(h.le).toLocaleDateString("fr-FR")} ${h.statut}${h.decision ? ` (${h.decision})` : ""}`).join(" · ")}</div>}
          </div>}
        </Surface>))}
      {msg && <div role="status" style={{ fontSize: 13, color: m.accent }}>{msg}</div>}
      {nouveau ? <Surface m={m}>
        <input data-test="ss-arb-sujet" placeholder="Question à trancher" value={nouveau.sujet} onChange={e => setNouveau({ ...nouveau, sujet: e.target.value })} style={{ ...champ, marginBottom: 8 }} />
        <textarea data-test="ss-arb-a" placeholder="Version A" rows={4} value={nouveau.a} onChange={e => setNouveau({ ...nouveau, a: e.target.value })} style={{ ...champ, marginBottom: 8 }} />
        <textarea data-test="ss-arb-b" placeholder="Version B" rows={4} value={nouveau.b} onChange={e => setNouveau({ ...nouveau, b: e.target.value })} style={{ ...champ, marginBottom: 8 }} />
        <Bouton m={m} onClick={async () => {
          if (!nouveau.sujet.trim() || !nouveau.a.trim() || !nouveau.b.trim()) { setMsg("Une question et deux versions sont nécessaires."); return; }
          const a: Arbitrage = { id: uid(), oeuvre_id: oeuvreId, sujet: nouveau.sujet, statut: "ouvert", options: [{ cle: "A", libelle: "Version A", texte: nouveau.a }, { cle: "B", libelle: "Version B", texte: nouveau.b }], historique: [], priorite: 2 };
          if (await enregistrer(a, true)) { setNouveau(null); setMsg("Arbitrage créé."); }
        }}><span data-test="ss-arb-creer">Créer l'arbitrage</span></Bouton>
      </Surface> : <Bouton m={m} variante="contour" onClick={() => setNouveau({ sujet: "", a: "", b: "" })}><span data-test="ss-arb-nouveau">＋ Nouvel arbitrage</span></Bouton>}
    </div>
  );
}
