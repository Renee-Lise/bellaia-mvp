// Notifications V2 — préférences (canaux, pôles, silence, lecture vocale) et consentements (accords, retraits, historique).
// Règles : ./preferences.ts — base : migration 0175. Rien n'est activé à la place de la personne ; un retrait est immédiat.
"use client";
import React, { useCallback, useEffect, useState } from "react";
import { sbSelect, sbInsert } from "../events/eventsAtelierLib";
import { POLES, LIBELLE_POLE } from "./centre";
import { CANAUX_PREF, CANAUX_COMMERCIAUX, LIBELLE_CANAL, LIBELLE_FINALITE, TEXTE_FINALITE, VERSION_TEXTE, prefsDepuis, basculerCanal, basculerPole, lignePreferences, consentementActif, ligneConsentement, historique, type Preferences, type LigneConsentement, type Finalite } from "./preferences";

const SA = "system-ui, -apple-system, sans-serif";
const C = { or: "#c9a96e", creme: "#f5f0e8", muet: "rgba(245,240,232,0.6)", ligne: "rgba(255,255,255,0.1)", carte: "rgba(255,255,255,0.04)" };
const bloc: React.CSSProperties = { background: C.carte, border: `1px solid ${C.ligne}`, borderRadius: 12, padding: 12, display: "flex", flexDirection: "column", gap: 8 };
const titre: React.CSSProperties = { fontSize: 13, fontWeight: 800, color: C.or };
const interrupteur = (actif: boolean, verrou = false): React.CSSProperties => ({ minHeight: 44, minWidth: 64, padding: "6px 12px", borderRadius: 99, border: `1px solid ${actif ? "#4ade80" : C.ligne}`, background: actif ? "rgba(74,222,128,0.16)" : "transparent", color: actif ? "#bbf7d0" : C.muet, fontWeight: 700, fontSize: 12.5, fontFamily: SA, cursor: verrou ? "default" : "pointer", opacity: verrou ? 0.7 : 1 });
const quand = (v?: string) => (v ? new Date(v).toLocaleString("fr-FR", { timeZone: "America/Cayenne", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");

type Props = { userId: string; vue: "preferences" | "consentements" };

export default function PreferencesNotifications({ userId, vue }: Props) {
  const [prefs, setPrefs] = useState<Preferences | null>(null);
  const [consent, setConsent] = useState<LigneConsentement[] | null>(null);
  const [illisible, setIllisible] = useState<string[]>([]);
  const [msg, setMsg] = useState(""); const [modifie, setModifie] = useState(false);
  const charger = useCallback(async () => {
    const ill: string[] = [];
    const [p, c] = await Promise.all([
      sbSelect("bellaia_notifications_preferences", `select=*&user_id=eq.${userId}&limit=1`).catch(() => { ill.push("préférences"); return null; }),
      sbSelect("bellaia_consentements", `select=id,finalite,canal,accorde,version_texte,source,cree_le&user_id=eq.${userId}&order=cree_le.desc&limit=500`).catch(() => { ill.push("consentements"); return null; }),
    ]);
    setIllisible(ill); setPrefs(p ? prefsDepuis(p[0]) : null); setConsent(c as any); setModifie(false);
  }, [userId]);
  useEffect(() => { charger(); }, [charger]);

  const enregistrer = async () => {
    if (!prefs) return;
    try { await sbInsert("bellaia_notifications_preferences", lignePreferences(userId, prefs), "resolution=merge-duplicates,return=representation"); setMsg("✅ Préférences enregistrées."); setModifie(false); }
    catch (e: any) { setMsg(`⚠️ Enregistrement impossible (${e?.message || e}). Vos préférences précédentes restent en vigueur.`); }
  };
  const changer = (p: Preferences) => { setPrefs(p); setModifie(true); setMsg(""); };
  const decider = async (finalite: Finalite, canal: string, accorde: boolean) => {
    const texte = TEXTE_FINALITE[finalite] || LIBELLE_FINALITE[finalite];
    const q = accorde ? `Donner votre accord ?\n\n« ${texte} »\n\nCanal : ${LIBELLE_CANAL[canal as keyof typeof LIBELLE_CANAL] || canal}\nVersion du texte : ${VERSION_TEXTE}` : `Retirer votre accord pour « ${LIBELLE_FINALITE[finalite]} » par ${LIBELLE_CANAL[canal as keyof typeof LIBELLE_CANAL] || canal} ?\n\nLe retrait s'applique immédiatement, y compris aux envois déjà programmés.`;
    if (!window.confirm(q)) return;
    try { await sbInsert("bellaia_consentements", ligneConsentement(userId, finalite, canal, accorde)); setMsg(accorde ? "✅ Accord enregistré (horodaté, version du texte conservée)." : "✅ Retrait enregistré : il s'applique immédiatement."); await charger(); }
    catch (e: any) { setMsg(`⚠️ Enregistrement impossible (${e?.message || e}). Rien n'a changé.`); }
  };

  if (!prefs && !consent && !illisible.length) return <div data-test="pn-chargement" style={{ color: C.muet, fontSize: 13, padding: 16, fontFamily: SA }}>Lecture de vos préférences…</div>;
  const avertissement = illisible.length > 0 && <div data-test="pn-illisible" style={{ fontSize: 12.5, color: "#fb923c" }}>Lecture impossible pour : {illisible.join(", ")} (réseau ou droits). Rien n'est supposé : réessayez avant de modifier.</div>;

  if (vue === "consentements") {
    const lignes = consent || [];
    return (
      <div data-test="pn-consentements" style={{ display: "flex", flexDirection: "column", gap: 10, fontFamily: SA, color: C.creme }}>
        {avertissement}
        <section style={bloc}>
          <div style={titre}>Notifications de service</div>
          <div style={{ fontSize: 12.5, color: C.muet }}>Commandes, rendez-vous, paiements, sécurité du compte : elles sont nécessaires au service et ne demandent pas de consentement commercial. Vous choisissez leurs canaux dans « Préférences ».</div>
        </section>
        {consent && (["informations_commerciales", "newsletter"] as Finalite[]).map(fin => (
          <section key={fin} data-test={`pn-finalite-${fin}`} style={bloc}>
            <div style={titre}>{LIBELLE_FINALITE[fin]}</div>
            <div style={{ fontSize: 12, color: C.muet }}>{TEXTE_FINALITE[fin]}</div>
            {(fin === "newsletter" ? (["email"] as const) : CANAUX_COMMERCIAUX).map(canal => { const actif = consentementActif(lignes, fin, canal); return (
              <div key={canal} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 13.5 }}>{LIBELLE_CANAL[canal]}<span style={{ display: "block", fontSize: 11, color: C.muet }}>{actif ? "Accord en vigueur" : "Aucun accord (par défaut)"}</span></span>
                <button data-test={`pn-consent-${fin}-${canal}`} data-actif={actif ? "1" : "0"} onClick={() => decider(fin, canal, !actif)} style={interrupteur(actif)}>{actif ? "Retirer" : "Accepter"}</button>
              </div>); })}
          </section>
        ))}
        <section data-test="pn-historique" style={bloc}>
          <div style={titre}>Historique des accords et retraits ({lignes.length})</div>
          {!lignes.length && <div style={{ fontSize: 12.5, color: C.muet }}>Aucun choix enregistré : aucune communication commerciale n'est autorisée.</div>}
          {historique(lignes).map((l, k) => (
            <div key={l.id || k} data-test="pn-historique-ligne" style={{ fontSize: 12.5, display: "flex", justifyContent: "space-between", gap: 8, borderTop: k ? `1px solid ${C.ligne}` : "none", paddingTop: k ? 6 : 0 }}>
              <span><b style={{ color: l.accorde ? "#4ade80" : "#f87171" }}>{l.accorde ? "Accord" : "Retrait"}</b> · {LIBELLE_FINALITE[l.finalite] || l.finalite} · {LIBELLE_CANAL[l.canal as keyof typeof LIBELLE_CANAL] || l.canal}</span>
              <span style={{ color: C.muet, whiteSpace: "nowrap" }}>{quand(l.cree_le)}</span>
            </div>))}
          <div style={{ fontSize: 11, color: C.muet }}>Journal en ajout seul : aucune ligne n'est modifiée ni supprimée. Version du texte : {VERSION_TEXTE}.</div>
        </section>
        {msg && <div data-test="pn-message" style={{ fontSize: 13, color: msg.startsWith("⚠️") ? "#f87171" : "#4ade80" }}>{msg}</div>}
      </div>
    );
  }

  return (
    <div data-test="pn-preferences" style={{ display: "flex", flexDirection: "column", gap: 10, fontFamily: SA, color: C.creme }}>
      {avertissement}
      {prefs && <>
        <section style={bloc}>
          <div style={titre}>Canaux</div>
          {CANAUX_PREF.filter(c => c !== "voix").map(c => (
            <div key={c} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 13.5 }}>{LIBELLE_CANAL[c]}{c === "interne" && <span style={{ display: "block", fontSize: 11, color: C.muet }}>Toujours actif (centre de notifications)</span>}</span>
              <button data-test={`pn-canal-${c}`} data-actif={prefs.canaux[c] ? "1" : "0"} onClick={() => changer(basculerCanal(prefs, c))} style={interrupteur(prefs.canaux[c], c === "interne")}>{prefs.canaux[c] ? "Activé" : "Désactivé"}</button>
            </div>))}
          <div style={{ fontSize: 11, color: C.muet }}>Un canal activé ne vaut pas accord commercial : les offres demandent votre accord distinct (onglet « Consentements »).</div>
        </section>
        <section style={bloc}>
          <div style={titre}>Pôles</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {POLES.map(p => { const coupe = prefs.poles_coupes.includes(p); return <button key={p} data-test={`pn-pole-${p}`} data-coupe={coupe ? "1" : "0"} onClick={() => changer(basculerPole(prefs, p))} style={{ ...interrupteur(!coupe), minWidth: 0 }}>{coupe ? "🔕 " : "🔔 "}{LIBELLE_POLE[p]}</button>; })}
          </div>
          <div style={{ fontSize: 11, color: C.muet }}>Un pôle en sourdine ne vous envoie plus que ses urgences.</div>
        </section>
        <section style={bloc}>
          <div style={titre}>Plage de silence (heure de Cayenne)</div>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 8 }}>
            <label style={{ fontSize: 12, color: C.muet }}>Début<input data-test="pn-silence-debut" type="time" value={prefs.silence_debut || ""} onChange={e => changer({ ...prefs, silence_debut: e.target.value || null })} style={{ display: "block", width: "100%", minHeight: 44, boxSizing: "border-box", background: "#1f1b27", color: "#fff", border: `1px solid ${C.ligne}`, borderRadius: 10, padding: "8px 10px", fontSize: 16, colorScheme: "dark" }} /></label>
            <label style={{ fontSize: 12, color: C.muet }}>Fin<input data-test="pn-silence-fin" type="time" value={prefs.silence_fin || ""} onChange={e => changer({ ...prefs, silence_fin: e.target.value || null })} style={{ display: "block", width: "100%", minHeight: 44, boxSizing: "border-box", background: "#1f1b27", color: "#fff", border: `1px solid ${C.ligne}`, borderRadius: 10, padding: "8px 10px", fontSize: 16, colorScheme: "dark" }} /></label>
          </div>
          <div style={{ fontSize: 11, color: C.muet }}>Pendant le silence, seules les urgences sont envoyées hors de Bellaïa.</div>
        </section>
        <section style={bloc}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <span><span style={titre}>Lecture vocale par Bellaïa</span><span style={{ display: "block", fontSize: 11.5, color: C.muet }}>Bellaïa lit vos notifications non lues (titres seulement) quand vous le demandez.</span></span>
            <button data-test="pn-lecture-vocale" data-actif={prefs.lecture_vocale ? "1" : "0"} onClick={() => changer({ ...prefs, lecture_vocale: !prefs.lecture_vocale, canaux: { ...prefs.canaux, voix: !prefs.lecture_vocale } })} style={interrupteur(prefs.lecture_vocale)}>{prefs.lecture_vocale ? "Activée" : "Désactivée"}</button>
          </div>
        </section>
        <button data-test="pn-enregistrer" disabled={!modifie} onClick={enregistrer} style={{ minHeight: 48, borderRadius: 12, border: "none", background: modifie ? C.or : "rgba(201,169,110,0.25)", color: "#1a1208", fontWeight: 800, fontSize: 15, fontFamily: SA, cursor: modifie ? "pointer" : "default" }}>{modifie ? "Enregistrer mes préférences" : "Préférences à jour"}</button>
      </>}
      {msg && <div data-test="pn-message" style={{ fontSize: 13, color: msg.startsWith("⚠️") ? "#f87171" : "#4ade80" }}>{msg}</div>}
    </div>
  );
}
