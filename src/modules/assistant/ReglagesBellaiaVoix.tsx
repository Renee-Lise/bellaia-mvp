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
import { SyntheseVocale, REGLAGES_OFFICIELS, voixFeminines, echantillons, resoudreVoix, lireIdentite, TONS, TEXTE_DEMONSTRATION, type IdentiteVocale, type Ton } from "../../lib/voix/syntheseVocale";
import { RACCOURCIS, texteOral } from "../../lib/raccourcis";
import { synchroniserIdentite, type EtatSync } from "../../lib/voix/syncIdentite";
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
  const [rv, setRv] = useState<IdentiteVocale>(REGLAGES_OFFICIELS);
  const [toutes, setToutes] = useState<any[]>([]); const [pret, setPret] = useState(false); const [sync, setSync] = useState<EtatSync | null>(null); const [enCours, setEnCours] = useState<string | null>(null); const [ton, setTon] = useState<Ton>("salutation");
  const [prefs, setPrefs] = useState({ mode: "resume" as "resume" | "complet", discret: true });
  const [push, setPush] = useState<string>("…");
  const [apps, setApps] = useState<Appareil[] | null>(null); const [erreurApps, setErreurApps] = useState("");
  const [nouveau, setNouveau] = useState<{ jeton: string; libelle: string } | null>(null);
  const [msg, setMsg] = useState(""); const [essai, setEssai] = useState("");

  useEffect(() => {
    setRv(lireIdentite()); setPret(true);
    void synchroniserIdentite().then(e => { setSync(e); if (e.etat === "recu") setRv(lireIdentite()); }); setPrefs(lireLS(CLE_PREFS, { mode: "resume" as const, discret: true }));
    const maj = () => { const t = synth.voix(); setToutes(t); setVoix(voixFeminines(t)); }; maj(); void synth.chargerVoix().then(maj);
    try { window.speechSynthesis?.addEventListener?.("voiceschanged", maj); } catch { /* rien */ }
    statutPermissionPush().then(s => setPush(!pushSupporte() ? "non_supporte" : s)).catch(() => setPush("inconnu"));
    chargerApps();
    return () => { synth.interrompre(); try { window.speechSynthesis?.removeEventListener?.("voiceschanged", maj); } catch { /* rien */ } };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Sauvegarde seulement APRÈS lecture du choix enregistré (sinon les valeurs par défaut l'écraseraient), puis synchronisation.
  const premiere = React.useRef(true);
  useEffect(() => {
    if (!pret) return; if (premiere.current) { premiere.current = false; return; }
    try { localStorage.setItem(CLE_VOIX, JSON.stringify({ ...lireLS(CLE_VOIX, {}), ...rv, majLe: new Date().toISOString() })); } catch { /* rien */ }
    const t = setTimeout(() => { void synchroniserIdentite().then(setSync); }, 1200); return () => clearTimeout(t);
  }, [rv, pret]);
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
      const t = texteOral(b, { mode: prefs.mode, discret: prefs.discret }); setEssai(t); void synth.parler(t, rv, undefined, undefined, "gestion").then(r => { if (r.statut === "indisponible") setMsg(r.motif); });
    } catch { setEssai("Lecture impossible pour le moment : rien n'est inventé."); }
  }
  const resolution = resoudreVoix(toutes, rv);
  const essais = echantillons(toutes);
  const finParole = (nom: string | null, t: Ton = "salutation", texte = TEXTE_DEMONSTRATION) => new Promise<void>(res => {
    setEnCours(nom || resolution.voix?.name || null);
    void synth.parler(texte, nom ? { ...rv, voix: nom, secoursAutorise: false } : rv, undefined, () => { setEnCours(null); res(); }, t).then(r => { if (r.statut === "indisponible" || r.statut === "synthese_absente") { setMsg(r.motif); setEnCours(null); res(); } });
  });
  const ecouter = (nom: string | null, t: Ton = "salutation") => { void finParole(nom, t, nom ? TEXTE_DEMONSTRATION : `${TONS[t].libelle}. ${TEXTE_DEMONSTRATION}`); };
  const comparer = async () => { for (const v of essais) await finParole(v.name); };
  const choisir = (nom: string | null) => { if (rv.verrouillee) { setMsg("Voix verrouillée : décochez « Verrouiller » pour en changer."); return; } setRv({ ...rv, voix: nom, choisieLe: new Date().toISOString() }); setMsg(nom ? `Voix choisie : ${nom}.` : "Voix officielle rétablie."); };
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
      <h2 style={h}>Voix officielle de Bellaïa</h2>
      <div style={{ fontSize: 13, color: C.doux }}>Une seule voix pour toute l'application : conversations, salutations, brief, notifications, alertes, gestion. Les narrateurs des histoires, jeux et livres audio restent distincts.</div>
      <div data-test="rv-statut-voix" style={{ marginTop: 10, fontSize: 14, color: resolution.statut === "indisponible" ? C.rouge : resolution.statut === "secours" ? C.or : C.vert }}>{resolution.motif}{rv.verrouillee ? " · verrouillée" : ""}</div>
      <div data-test="rv-sync" style={{ marginTop: 4, fontSize: 12.5, color: sync?.etat === "appareil_seul" ? C.or : C.doux }}>{sync ? sync.motif : "Synchronisation avec votre compte…"}</div>

      <h3 style={{ ...h, fontSize: 14, marginTop: 14 }}>Comparer trois voix (même texte)</h3>
      {essais.length ? <>
        <div style={{ fontSize: 12.5, color: C.doux }}>« {TEXTE_DEMONSTRATION} »</div>
        {essais.map((v, k) => <div key={v.name} data-test={`rv-echantillon-${k + 1}`} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 8 }}>
          <span style={{ flex: "1 1 160px" }}><b>{k + 1}.</b> {v.name}{rv.voix === v.name ? " ✓" : ""}{enCours === v.name ? " · lecture…" : ""}</span>
          <button data-test={`rv-ecouter-${k + 1}`} style={btn()} onClick={() => ecouter(v.name)}>Écouter</button>
          <button data-test={`rv-choisir-${k + 1}`} style={btn(rv.voix === v.name)} disabled={rv.verrouillee} onClick={() => choisir(v.name)}>Choisir</button>
        </div>)}
        <button data-test="rv-comparer" style={{ ...btn(true), marginTop: 10 }} onClick={comparer}>Écouter les {essais.length} à la suite</button>
      </> : <div style={{ fontSize: 12.5, color: C.doux, marginTop: 6 }}>Aucune voix féminine française listée pour l'instant sur cet appareil. Sur iPhone : Réglages → Accessibilité → Contenu énoncé → Voix → Français (télécharger « Amélie » ou « Audrey », version améliorée).</div>}

      <label style={lib} htmlFor="rv-v">Toutes les voix féminines de cet appareil</label>
      <select id="rv-v" data-test="rv-choix-voix" disabled={rv.verrouillee} value={rv.voix || ""} onChange={e => choisir(e.target.value || null)} style={{ width: "100%", minHeight: 44, borderRadius: 12, background: "#1a1118", color: C.texte, border: `1px solid ${C.ligne}`, marginTop: 6 }}>
        <option value="">Voix officielle (première de la liste officielle présente)</option>
        {voix.map(v => <option key={v.name} value={v.name}>{v.name}</option>)}
      </select>
      <label style={lib}>Vitesse : {rv.vitesse.toFixed(2)}<input data-test="rv-vitesse" type="range" min={0.6} max={1.6} step={0.05} value={rv.vitesse} onChange={e => setRv({ ...rv, vitesse: +e.target.value })} style={{ width: "100%" }} /></label>
      <label style={lib}>Expressivité : {Math.round(rv.expressivite * 100)} sur 100<input data-test="rv-expressivite" type="range" min={0} max={1} step={0.1} value={rv.expressivite} onChange={e => setRv({ ...rv, expressivite: +e.target.value })} style={{ width: "100%" }} /></label>
      <label style={lib}>Volume : {Math.round(rv.volume * 100)} sur 100<input data-test="rv-volume" type="range" min={0} max={1} step={0.05} value={rv.volume} onChange={e => setRv({ ...rv, volume: +e.target.value })} style={{ width: "100%" }} /></label>
      <label style={lib} htmlFor="rv-ton">Essayer un ton (même voix)</label>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
        <select id="rv-ton" data-test="rv-ton" value={ton} onChange={e => setTon(e.target.value as Ton)} style={{ flex: "1 1 160px", minHeight: 44, borderRadius: 12, background: "#1a1118", color: C.texte, border: `1px solid ${C.ligne}` }}>
          {(Object.keys(TONS) as Ton[]).map(k => <option key={k} value={k}>{TONS[k].libelle}</option>)}
        </select>
        <button data-test="rv-ecouter" style={btn()} onClick={() => ecouter(null, ton)}>Écouter</button>
        <button style={btn()} onClick={() => { synth.interrompre(); setEnCours(null); }}>Interrompre</button>
      </div>
      <label style={{ ...lib, display: "flex", gap: 10, alignItems: "center" }}><input data-test="rv-verrou" type="checkbox" checked={rv.verrouillee} onChange={e => setRv({ ...rv, verrouillee: e.target.checked })} />Verrouiller la voix choisie</label>
      <label style={{ ...lib, display: "flex", gap: 10, alignItems: "center" }}><input data-test="rv-secours" type="checkbox" checked={rv.secoursAutorise} onChange={e => setRv({ ...rv, secoursAutorise: e.target.checked })} />Autoriser une voix de secours si la voix officielle manque sur un appareil (sinon : réponse écrite et signalement)</label>
      <button data-test="rv-restaurer" style={{ ...btn(), marginTop: 10 }} onClick={() => { if (window.confirm("Restaurer les paramètres officiels de la voix ?")) { setRv({ ...REGLAGES_OFFICIELS }); setMsg("Paramètres officiels restaurés."); } }}>Restaurer les paramètres officiels</button>
      <div style={{ fontSize: 12, color: C.doux, marginTop: 8 }}>Choix conservé après fermeture, reconnexion et mise à jour ; synchronisé avec votre compte quand la connexion le permet (sinon, l'appareil seul le garde et c'est indiqué ci-dessus). Les raccourcis iOS (Siri) lisent avec la voix choisie dans l'action « Énoncer le texte » du raccourci : choisissez-y la même voix pour l'harmoniser. Bellaïa ne peut pas l'imposer à iOS.</div>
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
