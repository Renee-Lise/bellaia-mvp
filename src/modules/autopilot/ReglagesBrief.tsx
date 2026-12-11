"use client";
// Historique des briefs préparés côté serveur et réglages Autopilot (0167). Sans la migration 0167, le panneau
// le dit simplement (le brief calculé à l'ouverture reste disponible). Réservé à la fondatrice (règles de lignes).
import React, { useEffect, useState } from "react";
import { SIG } from "../signature/IconeSignature";
import { ACTIVITES, normaliserReglages, type Reglages } from "./planification";

const JOURS = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];
type Passe = { id: string; jour: string; type: string; resume: string; texte: string; notifie_le: string | null };

async function appel(chemin: string, init: RequestInit = {}) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ""; const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  let tok = ""; try { tok = localStorage.getItem("bellaia_token") || ""; } catch { /* stockage indisponible */ }
  return fetch(`${url}/rest/v1/${chemin}`, { ...init, headers: { apikey: cle, Authorization: `Bearer ${tok}`, "Content-Type": "application/json", ...(init.headers || {}) } });
}

export default function ReglagesBrief() {
  const [etat, setEtat] = useState<"chargement" | "ok" | "absent" | "erreur">("chargement");
  const [r, setR] = useState<Reglages | null>(null); const [hist, setHist] = useState<Passe[]>([]);
  const [ouvert, setOuvert] = useState<string | null>(null); const [msg, setMsg] = useState("");

  useEffect(() => { (async () => {
    try {
      const [a, b] = await Promise.all([appel("bellaia_brief_reglages?select=*&limit=1"), appel("bellaia_briefs?select=id,jour,type,resume,texte,notifie_le&order=jour.desc,type.asc&limit=14")]);
      if (a.status === 404 || b.status === 404) { setEtat("absent"); return; }
      if (!a.ok || !b.ok) { setEtat("erreur"); return; }
      const rr = await a.json(); setR(normaliserReglages(rr[0])); setHist(await b.json()); setEtat("ok");
    } catch { setEtat("erreur"); }
  })(); }, []);

  const enregistrer = async (n: Reglages) => {
    setR(n); setMsg("Enregistrement…");
    const res = await appel("bellaia_brief_reglages?id=eq.true", { method: "PATCH", body: JSON.stringify({ ...n, modifie_le: new Date().toISOString() }) });
    setMsg(res.ok ? "Réglages enregistrés." : "Enregistrement impossible : réessayez.");
  };
  const champ: React.CSSProperties = { background: SIG.nuit, color: SIG.ivoire, border: `1px solid ${SIG.ligneForte}`, borderRadius: 10, padding: "8px 10px", fontSize: 14, fontFamily: SIG.sans };
  const bloc: React.CSSProperties = { marginTop: 12, padding: "12px 14px", borderRadius: 16, background: SIG.nuit2, border: `1px solid ${SIG.ligne}` };

  if (etat === "chargement") return null;
  if (etat === "absent") return <div data-test="brief-reglages-absent" style={{ ...bloc, fontSize: 13, color: SIG.doux }}>Préparation automatique (application fermée), historique et réglages : disponibles après la mise en service de la migration 0167.</div>;
  if (etat === "erreur") return <div style={{ ...bloc, fontSize: 13, color: SIG.or }}>Historique et réglages illisibles pour le moment (réseau ou session).</div>;
  return <>
    <section data-test="brief-reglages" style={bloc}>
      <div style={{ fontWeight: 700, fontSize: 15 }}>⚙️ Préparation automatique</div>
      <div style={{ fontSize: 12, color: SIG.doux, marginTop: 4 }}>Bellaïa prépare le brief côté serveur, même application fermée, et vous prévient une seule fois par jour.</div>
      <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10, fontSize: 14 }}>Heure du brief (Guyane)
        <select data-test="brief-heure" value={r!.heure_matin} onChange={e => enregistrer({ ...r!, heure_matin: Number(e.target.value) })} style={champ}>{[5, 6, 7, 8, 9, 10, 11].map(h => <option key={h} value={h}>{h} h</option>)}</select></label>
      <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8, fontSize: 14 }}><input type="checkbox" checked={r!.notification} onChange={e => enregistrer({ ...r!, notification: e.target.checked })} /> Notification sur l'iPhone (si autorisée)</label>
      <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8, fontSize: 14, flexWrap: "wrap" }}><input data-test="brief-soir" type="checkbox" checked={r!.soir_actif} onChange={e => enregistrer({ ...r!, soir_actif: e.target.checked })} /> Récapitulatif du soir à
        <select value={r!.heure_soir} onChange={e => enregistrer({ ...r!, heure_soir: Number(e.target.value) })} style={champ} disabled={!r!.soir_actif}>{[17, 18, 19, 20, 21, 22].map(h => <option key={h} value={h}>{h} h</option>)}</select></label>
      <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8, fontSize: 14, flexWrap: "wrap" }}>Objectif d'encaissement du mois (€, facultatif)
        <input data-test="brief-objectif" inputMode="decimal" defaultValue={r!.objectif_ca_mensuel ?? ""} onBlur={e => { const v = Number(e.target.value.replace(",", ".")); enregistrer({ ...r!, objectif_ca_mensuel: Number.isFinite(v) && v > 0 ? v : null }); }} style={{ ...champ, width: 110 }} /></label>
      <div style={{ fontSize: 14, marginTop: 10 }}>Jours de fermeture</div>
      {ACTIVITES.map(a => <div key={a.code} style={{ marginTop: 6 }}>
        <div style={{ fontSize: 12, color: SIG.doux }}>{a.libelle}</div>
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 3 }}>{JOURS.map((j, i) => { const on = (r!.jours_fermes[a.code] || []).includes(i);
          return <button key={i} aria-pressed={on} data-test={`brief-ferme-${a.code}-${i}`} onClick={() => { const l = new Set(r!.jours_fermes[a.code] || []); on ? l.delete(i) : l.add(i); enregistrer({ ...r!, jours_fermes: { ...r!.jours_fermes, [a.code]: Array.from(l).sort() } }); }}
            style={{ minWidth: 40, minHeight: 34, borderRadius: 8, border: `1px solid ${on ? SIG.or : SIG.ligne}`, background: on ? SIG.or : "transparent", color: on ? SIG.nuit : SIG.ivoire, fontSize: 12, fontWeight: 700 }}>{j}</button>; })}</div></div>)}
      {msg && <div role="status" style={{ fontSize: 12, color: SIG.doux, marginTop: 8 }}>{msg}</div>}
    </section>
    <section data-test="brief-historique" style={bloc}>
      <div style={{ fontWeight: 700, fontSize: 15 }}>🗂️ Briefs précédents</div>
      {!hist.length ? <div style={{ fontSize: 13, color: SIG.tresDoux, marginTop: 6 }}>Aucun brief préparé côté serveur pour l'instant.</div>
        : hist.map(h => <div key={h.id} style={{ borderTop: `1px solid ${SIG.ligne}`, marginTop: 8, paddingTop: 8 }}>
          <button onClick={() => setOuvert(o => (o === h.id ? null : h.id))} style={{ width: "100%", textAlign: "left", background: "none", border: "none", color: SIG.ivoire, fontFamily: SIG.sans, fontSize: 14, padding: 0 }}>
            <strong>{h.jour.split("-").reverse().join("/")} · {h.type === "soir" ? "soir" : "matin"}</strong>{h.notifie_le ? " · notification acceptée par le service" : " · non notifié"}<div style={{ fontSize: 12, color: SIG.doux, marginTop: 2 }}>{h.resume}</div></button>
          {ouvert === h.id && <pre style={{ whiteSpace: "pre-wrap", fontFamily: SIG.sans, fontSize: 13, color: SIG.ivoire, margin: "8px 0 0" }}>{h.texte}</pre>}
        </div>)}
    </section>
  </>;
}
