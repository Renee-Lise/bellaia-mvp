"use client";
// Bellaïa Signature — accès permanent à Bellaïa (bouton flottant) : question écrite ou dictée, réponse du moteur
// interne (sans crédit d'IA, avec les droits de la personne connectée), lecture à voix haute sur demande,
// et ouverture directe de l'écran concerné. La conversation complète reste dans « Bellaïa ».
import React, { useRef, useState } from "react";
import { consulter, lecteurSupabase } from "../../lib/moteurInterne";
import { IconeSignature, SIG } from "./IconeSignature";

export default function AssistantFlottant({ onPage, pagesConnues }: { onPage: (page: string) => void; pagesConnues: string[] }) {
  const [ouvert, setOuvert] = useState(false);
  const [q, setQ] = useState("");
  const [rep, setRep] = useState<{ texte: string; actions: { libelle: string; page: string }[] } | null>(null);
  const [attente, setAttente] = useState(false);
  const [ecoute, setEcoute] = useState(false);
  const reco = useRef<any>(null);
  const demander = async (question = q) => {
    const t = question.trim(); if (!t) return;
    setAttente(true); setRep(null);
    try {
      const r = await consulter(t, lecteurSupabase(), new Date(), pagesConnues);
      setRep(r ? { texte: r.texte, actions: (r.actions || []).filter(a => pagesConnues.includes(a.page)) } : { texte: "Je n'ai pas de réponse immédiate à cette question. Ouvrez la conversation complète avec Bellaïa.", actions: [{ libelle: "Ouvrir la conversation", page: "ia" }] });
    } catch { setRep({ texte: "Réponse indisponible pour le moment (réseau). Aucune donnée n'est inventée.", actions: [] }); }
    setAttente(false);
  };
  const dicter = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setRep({ texte: "La dictée n'est pas disponible ici : utilisez le micro du clavier.", actions: [] }); return; }
    if (ecoute) { reco.current?.stop(); return; }
    const r = new SR(); r.lang = "fr-FR"; r.interimResults = false; reco.current = r;
    r.onresult = (e: any) => { const t = Array.from(e.results).map((x: any) => x[0].transcript).join(" "); setQ(t); demander(t); };
    r.onend = () => setEcoute(false); r.onerror = () => setEcoute(false);
    setEcoute(true); r.start();
  };
  const lire = () => { try { const u = new SpeechSynthesisUtterance(rep?.texte || ""); u.lang = "fr-FR"; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* synthèse indisponible */ } };
  const exemples = ["Où déposer mes recettes ?", "Quelles sont mes actions urgentes ?", "Comment accéder à BSH Edit ?"];
  return (
    <>
      <button data-test="sig-bellaia-flottant" aria-label="Parler à Bellaïa" onClick={() => setOuvert(true)}
        style={{ position: "fixed", right: 16, bottom: "calc(env(safe-area-inset-bottom,0px) + 84px)", zIndex: 110, width: 52, height: 52, borderRadius: 999, border: `1px solid ${SIG.ligneForte}`, background: "radial-gradient(circle at 30% 25%, #f3e3c0, #dec796 45%, #b89a5e)", color: SIG.nuit, boxShadow: "0 10px 28px rgba(0,0,0,0.45), 0 0 0 4px rgba(222,199,150,0.12)", display: "grid", placeItems: "center", cursor: "pointer" }}>
        <IconeSignature nom="bellaia" taille={26} epaisseur={1.7} />
      </button>
      {ouvert && <div role="dialog" aria-label="Bellaïa" data-test="sig-assistant" style={{ position: "fixed", inset: 0, zIndex: 130, background: "rgba(6,8,20,0.55)", display: "flex", alignItems: "flex-end" }} onClick={() => setOuvert(false)}>
        <div onClick={e => e.stopPropagation()} style={{ width: "100%", maxWidth: 640, margin: "0 auto", maxHeight: "82vh", overflowY: "auto", background: SIG.nuit2, borderRadius: "24px 24px 0 0", border: `1px solid ${SIG.ligneForte}`, padding: "16px 16px calc(env(safe-area-inset-bottom,0px) + 16px)", color: SIG.ivoire, fontFamily: SIG.sans }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ width: 38, height: 38, borderRadius: 999, display: "grid", placeItems: "center", background: "rgba(222,199,150,0.12)", color: SIG.or }}><IconeSignature nom="bellaia" taille={20} /></span>
            <div style={{ flex: 1 }}><div style={{ fontFamily: SIG.serif, fontSize: 22, fontWeight: 600 }}>Bellaïa</div><div style={{ fontSize: 12, color: SIG.doux }}>Écrivez ou dictez votre question</div></div>
            <button aria-label="Fermer" onClick={() => setOuvert(false)} style={{ width: 44, height: 44, borderRadius: 999, border: `1px solid ${SIG.ligne}`, background: "transparent", color: SIG.ivoire, display: "grid", placeItems: "center" }}><IconeSignature nom="fermer" taille={18} /></button>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
            <input data-test="sig-assistant-q" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === "Enter") demander(); }} placeholder="Ex. : où sont mes fiches pédagogiques ?"
              style={{ flex: 1, minWidth: 0, minHeight: 50, padding: "0 14px", borderRadius: 14, border: `1px solid ${SIG.ligneForte}`, background: "rgba(14,18,41,0.7)", color: SIG.ivoire, fontSize: 16, fontFamily: SIG.sans }} />
            <button aria-label={ecoute ? "Arrêter la dictée" : "Dicter"} onClick={dicter} style={{ width: 50, height: 50, borderRadius: 14, border: `1px solid ${ecoute ? SIG.rose : SIG.ligneForte}`, background: "transparent", color: ecoute ? SIG.rose : SIG.or, display: "grid", placeItems: "center" }}><IconeSignature nom="micro" taille={20} /></button>
            <button data-test="sig-assistant-envoyer" aria-label="Envoyer" onClick={() => demander()} style={{ width: 50, height: 50, borderRadius: 14, border: "none", background: SIG.or, color: SIG.nuit, display: "grid", placeItems: "center" }}><IconeSignature nom="envoyer" taille={20} /></button>
          </div>
          {!rep && !attente && <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 12 }}>{exemples.map(x => <button key={x} onClick={() => { setQ(x); demander(x); }} style={{ minHeight: 40, padding: "0 12px", borderRadius: 999, border: `1px solid ${SIG.ligne}`, background: "transparent", color: SIG.doux, fontSize: 13, fontFamily: SIG.sans }}>{x}</button>)}</div>}
          {attente && <div style={{ marginTop: 14, color: SIG.doux, fontSize: 14 }}>Je regarde…</div>}
          {rep && <div data-test="sig-assistant-reponse" style={{ marginTop: 14, padding: 14, borderRadius: 16, background: "rgba(222,199,150,0.06)", border: `1px solid ${SIG.ligne}`, fontSize: 14.5, lineHeight: 1.55, whiteSpace: "pre-wrap" }}>
            {rep.texte}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
              {rep.actions.map(a => <button key={a.page + a.libelle} data-test={`sig-assistant-aller-${a.page}`} onClick={() => { setOuvert(false); onPage(a.page); }} style={{ minHeight: 42, padding: "0 14px", borderRadius: 999, border: "none", background: SIG.or, color: SIG.nuit, fontWeight: 700, fontSize: 13.5, fontFamily: SIG.sans }}>{a.libelle}</button>)}
              <button onClick={lire} style={{ minHeight: 42, padding: "0 14px", borderRadius: 999, border: `1px solid ${SIG.ligneForte}`, background: "transparent", color: SIG.ivoire, fontSize: 13.5, fontFamily: SIG.sans, display: "inline-flex", alignItems: "center", gap: 6 }}><IconeSignature nom="audio" taille={16} />Écouter</button>
            </div>
          </div>}
        </div>
      </div>}
    </>
  );
}
