"use client";
// ═══════════════════════════════════════════════════════════
// Compte → Réglages → Bellaïa Voice (15/12/2026).
// Voix (féminine au choix, volume, vitesse, essai), brief (horaires, niveau de détail, mode discret, essai réel),
// notifications push, appareils associés (associer, renouveler, révoquer) et les 6 raccourcis à installer.
// • Le jeton d'appareil n'est affiché qu'UNE fois ; Bellaïa ne le conserve pas (seule l'empreinte est en base). Il est
//   enregistré dans les raccourcis de l'iPhone (nécessaire à leur fonctionnement), d'où le mode discret imposé par défaut.
// • Rien n'est présenté comme fonctionnel sans preuve : sans migration 0170, l'association l'indique clairement.
// ═══════════════════════════════════════════════════════════
import React, { useEffect, useMemo, useState } from "react";
import { SyntheseVocale, REGLAGES_DEFAUT, voixFeminines, type ReglagesVoix } from "../../lib/voix/syntheseVocale";
import { RACCOURCIS, texteOral } from "../../lib/raccourcis";
import { composerBrief, lireBrief } from "../autopilot/brief";
import { lecteurSupabase } from "../../lib/moteurInterne";
import ReglagesBrief from "../autopilot/ReglagesBrief";
import { pushSupporte, statutPermissionPush, activerNotificationsPush } from "../push/pushClient";

const CLE_VOIX = "bellaia_voix_reglages_v1", CLE_PREFS = "bellaia_raccourci_prefs_v1";
const C = { carte: "rgba(255,255,255,0.05)", ligne: "rgba(255,255,255,0.12)", texte: "#f3ece6", doux: "rgba(243,236,230,0.66)", or: "#d6b46a", rouge: "#f08a8a", vert: "#8fd3a6" };
const lireLS = <T,>(k: string, d: T): T => { try { return { ...d, ...JSON.parse(localStorage.getItem(k) || "{}") }; } catch { return d; } };
const jeton = () => { try { return localStorage.getItem("bellaia_token") || ""; } catch { return ""; } };
type Appareil = { id: string; libelle: string; portees: string[]; cree_le: string; expire_le: string; revoque_le: string | null; dernier_usage: string | null; nb_usages: number };
const dateFr = (d: string | null) => d ? new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "—";

export default function ReglagesBellaiaVoix({ onPage }: { onPage?: (p: string) => void }) {
  const synth = useMemo(() => new SyntheseVocale(), []);
  const [voix, setVoix] = useState<any[]>([]);
  const [rv, setRv] = useState<ReglagesVoix>(REGLAGES_DEFAUT);
  const [prefs, setPrefs] = useState({ mode: "resume" as "resume" | "complet", discret: true });
  const [push, setPush] = useState<string>("…");
  const [apps, setApps] = useState<Appareil[] | null>(null); const [erreurApps, setErreurApps] = useState("");
  const [nouveau, setNouveau] = useState<{ jeton: string; libelle: string } | null>(null);
  const [msg, setMsg] = useState(""); const [essai, setEssai] = useState("");

  useEffect(() => {
    setRv(lireLS(CLE_VOIX, REGLAGES_DEFAUT)); setPrefs(lireLS(CLE_PREFS, { mode: "resume" as const, discret: true }));
    const maj = () => setVoix(voixFeminines(synth.voix())); maj();
    try { window.speechSynthesis?.addEventListener?.("voiceschanged", maj); } catch { /* rien */ }
    statutPermissionPush().then(s => setPush(!pushSupporte() ? "non_supporte" : s)).catch(() => setPush("inconnu"));
    chargerApps();
    return () => { synth.interrompre(); try { window.speechSynthesis?.removeEventListener?.("voiceschanged", maj); } catch { /* rien */ } };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { try { localStorage.setItem(CLE_VOIX, JSON.stringify({ ...lireLS(CLE_VOIX, {}), ...rv })); } catch { /* rien */ } }, [rv]);
  useEffect(() => { try { localStorage.setItem(CLE_PREFS, JSON.stringify(prefs)); } catch { /* rien */ } }, [prefs]);

  async function api(methode: string, chemin: string, corps?: any) {
    const r = await fetch(chemin, { method: methode, headers: { Authorization: `Bearer ${jeton()}`, "Content-Type": "application/json" }, body: corps ? JSON.stringify(corps) : undefined, cache: "no-store" });
    const d = await r.json().catch(() => ({})); return { ok: r.ok, statut: r.status, d };
  }
  async function chargerApps() {
    try { const r = await api("GET", "/api/assistant/appareils"); if (!r.ok) { setApps(null); setErreurApps(r.d?.error || `Lecture impossible (${r.statut}).`); return; } setApps(r.d.appareils || []); setErreurApps(""); }
    catch { setApps(null); setErreurApps("Réseau indisponible : liste des appareils non lue (rien n'est supposé)."); }
  }
  async function associer(libelle = "iPhone", remplace?: string) {
    setMsg(""); const r = await api("POST", "/api/assistant/appareils", { libelle, portees: ["brief", "notifications", "commandes", "actions"], jours: 90 });
    if (!r.ok) { setMsg(r.d?.error || `Association impossible (${r.statut}).`); return; }
    if (remplace) await api("DELETE", `/api/assistant/appareils?id=${remplace}`);
    setNouveau({ jeton: r.d.jeton, libelle }); chargerApps();
  }
  async function revoquer(id: string) { const r = await api("DELETE", `/api/assistant/appareils?id=${id}`); setMsg(r.ok ? "Appareil révoqué : ses raccourcis ne fonctionnent plus." : (r.d?.error || "Révocation impossible.")); chargerApps(); }
  async function activerPush() { const r = await activerNotificationsPush(jeton()); setPush(r.ok ? "granted" : "refuse"); setMsg(r.ok ? "Notifications activées sur cet appareil (envoi réel vérifié au prochain événement)." : "Notifications : " + (r.error || "échec d'activation.")); }
  async function testerBrief() {
    setEssai("Lecture des données…");
    try {
      const b = composerBrief(await lireBrief(lecteurSupabase(), new Date()), new Date());
      const t = texteOral(b, { mode: prefs.mode, discret: prefs.discret }); setEssai(t); synth.parler(t, rv);
    } catch { setEssai("Lecture impossible pour le moment : rien n'est inventé."); }
  }
  const origine = typeof window !== "undefined" ? window.location.origin : "";
  const url = (q: string | null) => q === null ? `${origine}/voix` : `${origine}/api/assistant/raccourci?q=${q}${q === "brief" || q === "soir" ? `&mode=${prefs.mode}` : ""}&discret=1`;
  const copier = async (t: string) => { try { await navigator.clipboard.writeText(t); setMsg("Copié."); } catch { setMsg("Copie impossible : sélectionnez le texte et copiez-le."); } };

  const bloc: React.CSSProperties = { background: C.carte, border: `1px solid ${C.ligne}`, borderRadius: 16, padding: 16, marginTop: 14 };
  const h: React.CSSProperties = { fontSize: 16, fontWeight: 700, color: C.or, margin: "0 0 8px" };
  const btn = (principal = false): React.CSSProperties => ({ minHeight: 44, padding: "0 16px", borderRadius: 999, border: principal ? "none" : `1px solid ${C.ligne}`, background: principal ? C.or : "transparent", color: principal ? "#1a1118" : C.texte, fontWeight: 600, fontSize: 14, marginRight: 8, marginTop: 8 });
  const lib: React.CSSProperties = { display: "block", fontSize: 13, color: C.doux, marginTop: 10 };
  const actifs = (apps || []).filter(a => !a.revoque_le && new Date(a.expire_le) > new Date());

  return <div data-test="reglages-voix" style={{ maxWidth: 680, margin: "0 auto", color: C.texte, fontFamily: "Montserrat, Inter, system-ui, sans-serif", padding: "0 0 32px" }}>
    <div style={{ fontSize: 22, fontWeight: 700, color: C.or }}>Bellaïa Voice</div>
    <div style={{ fontSize: 13, color: C.doux, marginTop: 4 }}>Compte → Réglages → Bellaïa Voice</div>
    {msg && <div data-test="rv-message" role="status" style={{ ...bloc, borderColor: C.or }}>{msg}</div>}

    <section style={bloc} data-test="rv-voix">
      <h2 style={h}>Voix</h2>
      <label style={lib} htmlFor="rv-v">Voix féminine (celles installées sur cet appareil)</label>
      <select id="rv-v" data-test="rv-choix-voix" value={rv.voix || ""} onChange={e => setRv({ ...rv, voix: e.target.value || null })} style={{ width: "100%", minHeight: 44, borderRadius: 12, background: "#1a1118", color: C.texte, border: `1px solid ${C.ligne}`, marginTop: 6 }}>
        <option value="">Automatique (voix française de l'appareil)</option>
        {voix.map(v => <option key={v.name} value={v.name}>{v.name}</option>)}
      </select>
      {!voix.length && <div style={{ fontSize: 12, color: C.doux, marginTop: 6 }}>Aucune voix française listée pour l'instant sur cet appareil. Sur iPhone : Réglages → Accessibilité → Contenu énoncé → Voix → Français.</div>}
      <label style={lib}>Volume : {Math.round(rv.volume * 100)} %<input data-test="rv-volume" type="range" min={0} max={1} step={0.05} value={rv.volume} onChange={e => setRv({ ...rv, volume: +e.target.value })} style={{ width: "100%" }} /></label>
      <label style={lib}>Vitesse : {rv.vitesse.toFixed(2)}<input data-test="rv-vitesse" type="range" min={0.6} max={1.6} step={0.05} value={rv.vitesse} onChange={e => setRv({ ...rv, vitesse: +e.target.value })} style={{ width: "100%" }} /></label>
      <button data-test="rv-ecouter" style={btn()} onClick={() => synth.parler("Bonjour, je suis Bellaïa. Voici le volume et la vitesse choisis.", rv)}>Écouter</button>
      <button style={btn()} onClick={() => synth.interrompre()}>Interrompre</button>
      <div style={{ fontSize: 12, color: C.doux, marginTop: 8 }}>Ces réglages servent dans Bellaïa (Voice, essais). Les raccourcis iOS lisent avec la voix de Siri, réglable dans Réglages → Siri.</div>
    </section>

    <section style={bloc} data-test="rv-brief">
      <h2 style={h}>Brief vocal</h2>
      <label style={lib}>Niveau de détail</label>
      <div>{(["resume", "complet"] as const).map(m => <button key={m} data-test={`rv-mode-${m}`} style={btn(prefs.mode === m)} onClick={() => setPrefs({ ...prefs, mode: m })}>{m === "resume" ? "Résumé" : "Complet"}</button>)}</div>
      <label style={{ ...lib, display: "flex", gap: 10, alignItems: "center" }}><input data-test="rv-discret" type="checkbox" checked={prefs.discret} onChange={e => setPrefs({ ...prefs, discret: e.target.checked })} />Mode discret dans Bellaïa (nombres et pôles seulement : aucun nom, montant, message ni contenu BSH)</label>
      <div data-test="rv-discret-raccourcis" style={{ fontSize: 12, color: C.doux }}>Par raccourci iOS, Siri ou « Dis Bellaïa », la lecture est <b>toujours discrète</b> : les détails confidentiels exigent la connexion à Bellaïa.</div>
      <button data-test="rv-tester" style={btn(true)} onClick={testerBrief}>Tester le briefing</button><button style={btn()} onClick={() => synth.interrompre()}>Interrompre</button>
      {essai && <pre data-test="rv-essai" style={{ whiteSpace: "pre-wrap", fontFamily: "inherit", fontSize: 13, color: C.doux, marginTop: 10 }}>{essai}</pre>}
      <div style={{ marginTop: 12 }}><ReglagesBrief /></div>
    </section>

    <section style={bloc} data-test="rv-notifications">
      <h2 style={h}>Notifications</h2>
      <div style={{ fontSize: 14 }}>État sur cet appareil : <b data-test="rv-push-etat">{push === "granted" ? "activées" : push === "denied" ? "refusées dans les réglages de l'appareil" : push === "non_supporte" ? "non prises en charge ici (sur iPhone : ajoutez Bellaïa à l'écran d'accueil, iOS 16.4 ou plus)" : "non activées"}</b></div>
      {push !== "granted" && push !== "non_supporte" && <button data-test="rv-activer-push" style={btn(true)} onClick={activerPush}>Activer les notifications</button>}
    </section>

    <section style={bloc} data-test="rv-appareils">
      <h2 style={h}>Appareils associés</h2>
      {erreurApps && <div data-test="rv-apps-erreur" style={{ color: C.rouge, fontSize: 13 }}>{erreurApps}</div>}
      {apps && !apps.length && <div style={{ fontSize: 13, color: C.doux }}>Aucun appareil associé.</div>}
      {(apps || []).map(a => <div key={a.id} data-test="rv-appareil" style={{ borderTop: `1px solid ${C.ligne}`, paddingTop: 10, marginTop: 10, fontSize: 13 }}>
        <b>{a.libelle}</b> — {a.revoque_le ? <span style={{ color: C.rouge }}>révoqué le {dateFr(a.revoque_le)}</span> : new Date(a.expire_le) <= new Date() ? <span style={{ color: C.rouge }}>expiré</span> : <span style={{ color: C.vert }}>actif jusqu'au {dateFr(a.expire_le)}</span>}
        <div style={{ color: C.doux }}>Autorisé pour : {a.portees.join(", ")} · dernier usage : {dateFr(a.dernier_usage)} · {a.nb_usages} lecture(s)</div>
        {!a.revoque_le && <><button style={btn()} onClick={() => associer(a.libelle, a.id)}>Renouveler (nouveau jeton)</button><button data-test="rv-revoquer" style={{ ...btn(), color: C.rouge }} onClick={() => revoquer(a.id)}>Révoquer</button></>}
      </div>)}
      <button data-test="rv-associer" style={btn(true)} onClick={() => associer("iPhone")}>Associer mon iPhone</button>
      {nouveau && <div data-test="rv-jeton" style={{ ...bloc, borderColor: C.or }}>
        <b>Jeton de « {nouveau.libelle} » : affiché une seule fois.</b>
        <div style={{ fontSize: 12, color: C.doux, margin: "6px 0" }}>Collez-le dans l'en-tête « Authorization » de chaque raccourci (« Bearer … »). Il sera alors enregistré dans vos raccourcis sur l'iPhone : c'est nécessaire pour qu'ils fonctionnent, Bellaïa ne le conserve pas. Il ne donne accès qu'à des lectures discrètes (nombres et pôles), jamais aux noms ni aux montants. Ne le mettez jamais dans une adresse, un message ou un document partagé.</div>
        <code style={{ display: "block", wordBreak: "break-all", fontSize: 12, padding: 8, background: "#000", borderRadius: 8 }}>Bearer {nouveau.jeton}</code>
        <button style={btn(true)} onClick={() => copier(`Bearer ${nouveau.jeton}`)}>Copier</button><button style={btn()} onClick={() => setNouveau(null)}>J'ai copié le jeton : le masquer</button>
      </div>}
      {!actifs.length && apps && <div style={{ fontSize: 12, color: C.doux, marginTop: 8 }}>Sans appareil actif, les raccourcis répondent « appareil non associé ».</div>}
    </section>

    <section style={bloc} data-test="rv-raccourcis">
      <h2 style={h}>Les 6 raccourcis</h2>
      <div style={{ fontSize: 13, color: C.doux }}>Dans l'app Raccourcis : nouveau raccourci → « Obtenir le contenu de l'URL » (méthode GET, en-tête Authorization) → « Obtenir la valeur du dictionnaire » (clé texte) → « Énoncer le texte ». Pour « Conversation » : action « Ouvrir les URL ».</div>
      {RACCOURCIS.map(r => <div key={r.cle} data-test={`rv-raccourci-${r.cle}`} style={{ borderTop: `1px solid ${C.ligne}`, paddingTop: 10, marginTop: 10 }}>
        <b>{r.nom}</b><div style={{ fontSize: 12, color: C.doux }}>{r.description}</div>
        <code style={{ display: "block", wordBreak: "break-all", fontSize: 11.5, marginTop: 4 }}>{url(r.q)}</code>
        <button style={btn()} onClick={() => copier(url(r.q))}>Copier l'adresse</button>
      </div>)}
      <h3 style={{ ...h, fontSize: 14, marginTop: 16 }}>Trois façons de lancer Bellaïa</h3>
      <ol style={{ fontSize: 13, lineHeight: 1.6, paddingLeft: 18, margin: 0 }}>
        <li><b>« Dis Siri, Bellaïa brief du matin »</b> : Siri lance le raccourci qui porte ce nom.</li>
        <li><b>« Dis Bellaïa »</b> (sans Siri) : Réglages → Accessibilité → Raccourcis vocaux → ajouter une action → choisir le raccourci, puis prononcer trois fois l'expression. C'est l'iPhone qui reconnaît l'expression : Bellaïa n'écoute pas le micro en permanence.</li>
        <li><b>Chaque jour à 8 h 30</b> : Raccourcis → Automatisation → Heure de la journée (8:30, quotidien, « Exécuter immédiatement ») → exécuter « Bellaïa — Brief du matin ».</li>
      </ol>
      <div style={{ fontSize: 12, color: C.doux, marginTop: 8 }}>Guide complet : documentation « Raccourcis iOS » de Bellaïa. Ces raccourcis n'ont pas encore été essayés sur un iPhone réel.</div>
    </section>
    {onPage && <button style={btn()} onClick={() => onPage("voix")}>Ouvrir Bellaïa Voice (conversation)</button>}
  </div>;
}
