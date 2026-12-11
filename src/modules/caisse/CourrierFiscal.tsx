"use client";
// Courrier de demande de confirmation (SIE ou expert-comptable) — préremplissage SUR L'APPAREIL avec les coordonnées
// déjà configurées par la fondatrice pour l'application (variables publiques). Rien n'est inventé : ce qui manque
// (SIRET notamment) reste entre crochets. Rien n'est envoyé : copie, partage ou impression par la fondatrice.
import React, { useMemo, useState } from "react";
import { SIG } from "../signature/IconeSignature";
import { texteCourrier } from "./courrierTexte";

const v = (x: string | undefined) => (x && x.trim() ? x.trim() : null);
export default function CourrierFiscal() {
  const [siret, setSiret] = useState(""); const [signataire, setSignataire] = useState(""); const [dest, setDest] = useState<"sie" | "comptable">("comptable"); const [msg, setMsg] = useState("");
  const coord = { nom: v(process.env.NEXT_PUBLIC_NOM_ENT), adresse: v(process.env.NEXT_PUBLIC_ADRESSE), ville: v(process.env.NEXT_PUBLIC_VILLE), email: v(process.env.NEXT_PUBLIC_EMAIL), tel: v(process.env.NEXT_PUBLIC_TEL_DISPLAY) };
  const texte = useMemo(() => texteCourrier({ ...coord, siret, signataire, destinataire: dest }), [siret, signataire, dest]); // eslint-disable-line react-hooks/exhaustive-deps
  const manquants = [!coord.nom && "raison sociale", !coord.adresse && "adresse", !siret.trim() && "SIRET", !signataire.trim() && "signataire"].filter(Boolean) as string[];
  const partager = async () => { try { if ((navigator as any).share) { await (navigator as any).share({ title: "Demande de confirmation — caisse et TVA", text: texte }); return; } await navigator.clipboard.writeText(texte); setMsg("Courrier copié : collez-le dans la messagerie sécurisée impots.gouv.fr ou dans un e-mail à votre comptable."); } catch { /* annulé */ } };
  const champ: React.CSSProperties = { width: "100%", boxSizing: "border-box", background: SIG.nuit, color: SIG.ivoire, border: `1px solid ${SIG.ligneForte}`, borderRadius: 10, padding: "9px 10px", fontSize: 15, fontFamily: SIG.sans, marginTop: 4 };
  return <div data-test="courrier-fiscal" style={{ marginTop: 14, padding: "12px 14px", borderRadius: 16, background: SIG.nuit2, border: `1px solid ${SIG.ligne}`, color: SIG.ivoire, fontFamily: SIG.sans }}>
    <div style={{ fontWeight: 700, fontSize: 15 }}>Courrier de confirmation (caisse et TVA)</div>
    <div style={{ fontSize: 12, color: SIG.doux, marginTop: 4 }}>Prérempli avec vos coordonnées enregistrées dans Bellaïa. Rien n'est envoyé : vous le relisez, puis vous le partagez vous-même.</div>
    <div style={{ display: "flex", gap: 6, marginTop: 8 }}>{(["comptable", "sie"] as const).map(d => <button key={d} onClick={() => setDest(d)} aria-pressed={dest === d} style={{ flex: 1, minHeight: 40, borderRadius: 10, border: `1px solid ${dest === d ? SIG.or : SIG.ligne}`, background: dest === d ? SIG.or : "transparent", color: dest === d ? SIG.nuit : SIG.ivoire, fontWeight: 600 }}>{d === "sie" ? "Service des impôts" : "Expert-comptable"}</button>)}</div>
    <label style={{ display: "block", fontSize: 12, color: SIG.doux, marginTop: 8 }}>SIRET (non enregistré dans Bellaïa)<input data-test="courrier-siret" value={siret} onChange={e => setSiret(e.target.value.replace(/[^0-9 ]/g, "").slice(0, 17))} inputMode="numeric" style={champ} /></label>
    <label style={{ display: "block", fontSize: 12, color: SIG.doux, marginTop: 8 }}>Signataire (prénom, nom, fonction)<input value={signataire} onChange={e => setSignataire(e.target.value.slice(0, 80))} style={champ} /></label>
    {manquants.length > 0 && <div data-test="courrier-manquants" style={{ fontSize: 12, color: SIG.or, marginTop: 8 }}>À compléter avant envoi : {manquants.join(", ")}.</div>}
    <pre data-test="courrier-texte" style={{ whiteSpace: "pre-wrap", fontFamily: SIG.sans, fontSize: 13, lineHeight: 1.45, background: SIG.nuit, borderRadius: 12, padding: 12, marginTop: 10, maxHeight: 320, overflow: "auto" }}>{texte}</pre>
    <button onClick={partager} style={{ width: "100%", minHeight: 48, marginTop: 8, borderRadius: 12, border: "none", background: SIG.or, color: SIG.nuit, fontWeight: 700, fontSize: 15 }}>Copier ou partager le courrier</button>
    {msg && <div role="status" style={{ fontSize: 12, color: SIG.doux, marginTop: 6 }}>{msg}</div>}
  </div>;
}
