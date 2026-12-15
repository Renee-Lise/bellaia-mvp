// Centre universel des notifications (écran). Règles : ./centre.ts — tests : tests/unit/t_centre_notifications.js, tests/iphone/t_centre_notifications.js
"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { lecteurSupabase } from "../../lib/moteurInterne";
import { lireCentre, construireCentre, filtrer, polesPresents, LIBELLE_PRIORITE, LIBELLE_SOURCE, LIBELLE_POLE, type Lignes, type Filtre, type Item, type Priorite } from "./centre";
import { LIBELLE_VUE, dateRappel, texteVocal, type VueEtat } from "./preferences";
import PreferencesNotifications from "./PreferencesNotifications";

const SA = "system-ui, -apple-system, sans-serif";
const C = { or: "#c9a96e", creme: "#f5f0e8", muet: "rgba(245,240,232,0.55)", ligne: "rgba(255,255,255,0.08)", carte: "rgba(255,255,255,0.04)" };
const COUL: Record<Priorite, string> = { urgente: "#f87171", importante: "#fb923c", normale: "rgba(245,240,232,0.45)" };
const quand = (v: string | null) => { if (!v) return ""; const d = new Date(v); return isNaN(+d) ? "" : d.toLocaleString("fr-FR", { timeZone: "America/Cayenne", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }); };
const puce = (actif: boolean): React.CSSProperties => ({ minHeight: 36, padding: "6px 12px", borderRadius: 99, border: `1px solid ${actif ? C.or : C.ligne}`, background: actif ? "rgba(201,169,110,0.15)" : "transparent", color: actif ? C.creme : C.muet, fontSize: 12, fontWeight: 600, whiteSpace: "nowrap", cursor: "pointer", fontFamily: SA });

type Props = { userId: string; lire?: (t: string, q: string) => Promise<any[]>; marquerLu?: (id: string) => Promise<boolean>; ouvrir?: (page: string) => void; patcher?: (id: string, corps: Record<string, any>) => Promise<boolean> };

/** Mise à jour d'une notification (état, rappel) : seule la réponse du serveur fait foi. */
async function patcherDefaut(id: string, corps: Record<string, any>): Promise<boolean> {
  try {
    const tok = localStorage.getItem("bellaia_token") || ""; if (!tok) return false;
    const r = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/bellaia_notifications?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "", Authorization: `Bearer ${tok}`, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify(corps) });
    return r.ok;
  } catch { return false; }
}
async function marquerLuDefaut(id: string): Promise<boolean> {
  try {
    const tok = localStorage.getItem("bellaia_token") || ""; if (!tok) return false;
    const r = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/bellaia_notifications?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "", Authorization: `Bearer ${tok}`, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify({ lu: true }) });
    return r.ok;
  } catch { return false; }
}

export default function CentreNotifications({ userId, lire, marquerLu = marquerLuDefaut, ouvrir, patcher = patcherDefaut }: Props) {
  const [onglet, setOnglet] = useState<"notifs" | "preferences" | "consentements">("notifs");
  const [lignes, setLignes] = useState<Lignes | null>(null); const [lu, setLu] = useState<Date | null>(null);
  const [f, setF] = useState<Filtre>({ pole: "tous", priorite: "toutes", vue: "non_lues", nature: "toutes" });
  const [msg, setMsg] = useState("");
  const charger = useCallback(async () => {
    const maintenant = new Date();
    setLignes(await lireCentre(userId, lire || lecteurSupabase(), maintenant)); setLu(maintenant);
  }, [userId, lire]);
  useEffect(() => { charger(); }, [charger]);
  const centre = useMemo(() => (lignes && lu ? construireCentre(lignes, lu) : null), [lignes, lu]);
  const liste = useMemo(() => (centre ? filtrer(centre.items, f) : []), [centre, f]);
  const aller = (page: string) => { if (ouvrir) ouvrir(page); else window.dispatchEvent(new CustomEvent("bellaia:aller", { detail: { page } })); };
  const lire1 = async (i: Item) => {
    const okLu = await marquerLu(i.id);
    if (!okLu) { setMsg("Impossible d'enregistrer « lu » pour le moment (réseau ou droits). L'alerte reste non lue."); return; }
    setMsg(""); setLignes(l => l && { ...l, alerte: (l.alerte || []).map((a: any) => (a.id === i.id ? { ...a, lu: true } : a)) });
  };
  const changerAlerte = (id: string, champs: Record<string, any>) => setLignes(l => l && { ...l, alerte: (l.alerte || []).map((a: any) => (a.id === id ? { ...a, ...champs } : a)) });
  const traiter = async (i: Item) => {
    if (!(await patcher(i.id, { etat: "traitee" }))) { setMsg("Impossible d'enregistrer « traitée » pour le moment. Rien n'a changé."); return; }
    setMsg(""); changerAlerte(i.id, { etat: "traitee", lu: true });
  };
  const rappeler = async (i: Item, choix: "1h" | "ce_soir" | "demain") => {
    const quandR = dateRappel(choix, new Date());
    if (!(await patcher(i.id, { rappel_le: quandR }))) { setMsg("Impossible de programmer le rappel pour le moment."); return; }
    setMsg(`⏰ Rappel programmé : ${quand(quandR)}.`); changerAlerte(i.id, { rappel_le: quandR });
  };
  const lireVoix = () => {
    const txt = texteVocal(centre ? centre.items.filter(i => i.source === "alerte") : []);
    try { const u = new SpeechSynthesisUtterance(txt); u.lang = "fr-FR"; window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); setMsg(`🔊 ${txt}`); }
    catch { setMsg(`Lecture vocale indisponible sur cet appareil. ${txt}`); }
  };
  const ongletsBar = <div role="tablist" style={{ display: "flex", gap: 6 }}>
    {([["notifs", "🔔 Notifications"], ["preferences", "⚙️ Préférences"], ["consentements", "✅ Consentements"]] as const).map(([k, l]) => <button key={k} role="tab" data-test={`cn-onglet-${k}`} aria-selected={onglet === k} onClick={() => setOnglet(k)} style={{ ...puce(onglet === k), minHeight: 44 }}>{l}</button>)}
  </div>;
  if (onglet !== "notifs") return <section data-test="centre-notifications" style={{ display: "flex", flexDirection: "column", gap: 10, fontFamily: SA, color: C.creme }}>{ongletsBar}<PreferencesNotifications userId={userId} vue={onglet} /></section>;
  if (!centre) return <div data-test="cn-chargement" style={{ color: C.muet, fontSize: 13, padding: 16, fontFamily: SA }}>Lecture de vos notifications…</div>;
  const poles = polesPresents(centre.items);
  return (
    <section data-test="centre-notifications" style={{ display: "flex", flexDirection: "column", gap: 10, fontFamily: SA, color: C.creme }}>
      {ongletsBar}
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
        <div>
          <div style={{ fontFamily: "Georgia, serif", fontSize: 19, color: C.creme }}>Notifications</div>
          <div data-test="cn-compteur" style={{ fontSize: 12.5, color: centre.compteur ? "#fb923c" : C.muet }}>{centre.compteur ? `${centre.compteur} à traiter` : "Rien d'urgent à traiter"}{centre.illisibles.length ? " (hors sources illisibles)" : ""}</div>
        </div>
        <button data-test="cn-actualiser" onClick={charger} style={{ minHeight: 44, padding: "0 14px", borderRadius: 12, border: `1px solid ${C.ligne}`, background: "transparent", color: C.creme, fontSize: 12.5 }}>Actualiser</button>
      </header>
      {centre.illisibles.length > 0 && <div data-test="cn-illisibles" style={{ fontSize: 12, color: "#fb923c", background: "rgba(251,146,60,0.08)", borderRadius: 10, padding: "8px 10px" }}>Lecture impossible pour : {centre.illisibles.map(s => LIBELLE_SOURCE[s].toLowerCase()).join(", ")}. Ce n'est pas « aucune » : réessayez plus tard.</div>}
      <div role="group" aria-label="Priorité" style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2 }}>
        {(["toutes", "urgente", "importante", "normale"] as const).map(p => <button key={p} data-test={`cn-prio-${p}`} onClick={() => setF(x => ({ ...x, priorite: p }))} style={puce(f.priorite === p)}>{p === "toutes" ? "Toutes" : LIBELLE_PRIORITE[p]}{p !== "toutes" ? ` (${centre.items.filter(i => i.priorite === p).length})` : ""}</button>)}
      </div>
      <div role="group" aria-label="État" style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2 }}>
        {(["non_lues", "lues", "traitees", "toutes"] as VueEtat[]).map(v => <button key={v} data-test={`cn-vue-${v}`} onClick={() => setF(x => ({ ...x, vue: v }))} style={puce(f.vue === v)}>{LIBELLE_VUE[v]}</button>)}
        {(["toutes", "service", "commerciale"] as const).map(n => <button key={n} data-test={`cn-nature-${n}`} onClick={() => setF(x => ({ ...x, nature: n }))} style={puce(f.nature === n)}>{n === "toutes" ? "Service et offres" : n === "service" ? "Service" : "Offres"}</button>)}
        <button data-test="cn-voix" onClick={lireVoix} style={puce(false)}>🔊 Lire à voix haute</button>
      </div>
      {poles.length > 1 && <div role="group" aria-label="Pôle" style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2 }}>
        <button data-test="cn-pole-tous" onClick={() => setF(x => ({ ...x, pole: "tous" }))} style={puce(f.pole === "tous")}>Tous les pôles</button>
        {poles.map(p => <button key={p.pole} data-test={`cn-pole-${p.pole}`} onClick={() => setF(x => ({ ...x, pole: p.pole }))} style={puce(f.pole === p.pole)}>{LIBELLE_POLE[p.pole]} ({p.n})</button>)}
      </div>}
      {msg && <div data-test="cn-message" style={{ fontSize: 12, color: "#f87171" }}>{msg}</div>}
      {liste.length === 0 && <div data-test="cn-vide" style={{ color: C.muet, fontSize: 13, padding: "18px 4px" }}>Aucune notification pour ce filtre.</div>}
      {liste.map(i => (
        <article key={i.cle} data-test="cn-item" data-source={i.source} data-priorite={i.priorite} style={{ background: C.carte, border: `1px solid ${C.ligne}`, borderLeft: `3px solid ${COUL[i.priorite]}`, borderRadius: 12, padding: "10px 12px", opacity: i.lu ? 0.6 : 1 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 11, color: C.muet }}>
            <span><b style={{ color: COUL[i.priorite] }}>{LIBELLE_PRIORITE[i.priorite]}</b> · {LIBELLE_SOURCE[i.source]} · {LIBELLE_POLE[i.pole]}{i.nature === "commerciale" && <b data-test="cn-commerciale" style={{ color: "#c4b5fd" }}> · Offre</b>}{i.etat === "traitee" && <b style={{ color: "#4ade80" }}> · Traitée</b>}</span><span>{quand(i.date)}</span>
          </div>
          <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>{i.titre}</div>
          {i.detail && <div style={{ fontSize: 12.5, color: C.muet, marginTop: 2, whiteSpace: "pre-line" }}>{i.detail}</div>}
          <div style={{ fontSize: 11, color: C.muet, marginTop: 4 }}>Pourquoi : {i.motif}</div>
          {i.rappel && i.etat !== "traitee" && <div data-test="cn-rappel" style={{ fontSize: 11, color: C.or, marginTop: 2 }}>⏰ Rappel : {quand(i.rappel)}</div>}
          <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
            <button data-test="cn-ouvrir" onClick={() => aller(i.page)} style={{ minHeight: 44, flex: 1, borderRadius: 10, border: "none", background: "rgba(201,169,110,0.18)", color: C.creme, fontSize: 13, fontWeight: 600 }}>Ouvrir</button>
            {i.source === "alerte" && !i.lu && <button data-test="cn-lu" onClick={() => lire1(i)} style={{ minHeight: 44, padding: "0 14px", borderRadius: 10, border: `1px solid ${C.ligne}`, background: "transparent", color: C.creme, fontSize: 13 }}>Marquer lue</button>}
            {i.source === "alerte" && i.etat !== "traitee" && <button data-test="cn-traiter" onClick={() => traiter(i)} style={{ minHeight: 44, padding: "0 12px", borderRadius: 10, border: `1px solid ${C.ligne}`, background: "transparent", color: C.creme, fontSize: 13 }}>Traitée</button>}
            {i.source === "alerte" && i.etat !== "traitee" && <select data-test="cn-rappeler" aria-label="Me rappeler" value="" onChange={e => e.target.value && rappeler(i, e.target.value as any)} style={{ minHeight: 44, borderRadius: 10, border: `1px solid ${C.ligne}`, background: "#1f1b27", color: C.creme, fontSize: 13, padding: "0 6px", colorScheme: "dark" }}><option value="">⏰ Rappel</option><option value="1h">Dans 1 heure</option><option value="ce_soir">Ce soir 18 h</option><option value="demain">Demain 8 h</option></select>}
          </div>
        </article>
      ))}
      <div data-test="cn-lu-a" style={{ fontSize: 11, color: C.muet }}>Lu à {lu?.toLocaleTimeString("fr-FR", { timeZone: "America/Cayenne", hour: "2-digit", minute: "2-digit" })} (heure de Cayenne). Les demandes, candidatures et paiements se traitent dans leur écran : rien n'est clôturé ici.</div>
    </section>
  );
}
