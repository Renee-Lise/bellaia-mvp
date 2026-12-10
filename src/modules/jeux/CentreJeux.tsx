"use client";
// Bellaïa Play — centre des jeux de la fondatrice. Jeunesse et adultes dans deux espaces séparés.
// Un jeu n'affiche « Jouer » que s'il est réellement jouable ; les fonctions non développées sont signalées, sans bouton inactif.
import React, { useState } from "react";
import { JEUX, jeuxDe, actionsDe, compter, LIBELLE_ETAT, LIBELLE_LIEU, LIBELLE_ACTION, type Jeu, type Public } from "./catalogue";
import { IconeSignature, SIG } from "../signature/IconeSignature";
import { EnTeteEspace } from "../signature/HubSignature";
import LecteurJeu from "./LecteurJeu";

const THEMES: Record<Public, { fond: string; surface: string; texte: string; doux: string; ligne: string; accent: string; accentTexte: string; titre: string; sur: string }> = {
  jeunesse: { fond: "linear-gradient(160deg, #123b30 0%, #1d5a45 55%, #2b6b4f 100%)", surface: "#fbf6e9", texte: "#173a2c", doux: "rgba(23,58,44,0.66)", ligne: "rgba(23,58,44,0.12)", accent: "#e9a93b", accentTexte: "#2a1a05", titre: "Jeunesse", sur: "Mo Ti-Péyi · Ti-Colibri · Guyane" },
  adulte: { fond: "linear-gradient(160deg, #0b0709 0%, #2a0f19 60%, #3b1422 100%)", surface: "#150a0f", texte: "#f3e9e4", doux: "rgba(243,233,228,0.62)", ligne: "rgba(198,161,91,0.22)", accent: "#c6a15b", accentTexte: "#140a0e", titre: "Bella'Secret Home · adultes", sur: "Accès réservé, jamais visible des mineurs" },
};

function ouvrir(url: string) { try { window.open(url, "_blank", "noopener"); } catch { window.location.assign(url); } }

function CarteJeu({ j, onPage, onJouer }: { j: Jeu; onPage: (p: string) => void; onJouer: (j: Jeu) => void }) {
  const t = THEMES[j.public];
  const [details, setDetails] = useState(false);
  const actions = actionsDe(j);
  const principales = actions.filter(a => a.disponible && ["jouer", "previsualiser", "administrer", "contenus", "acces"].includes(a.cle));
  const aDevelopper = actions.filter(a => !a.disponible && a.cle !== "previsualiser" && !(a.cle === "jouer" && j.etat !== "jouable"));
  const ton = j.etat === "jouable" ? { bg: "rgba(63,139,84,0.16)", fg: j.public === "adulte" ? "#9fd4ad" : "#2f6b4f" } : j.etat === "prototype" ? { bg: "rgba(233,169,59,0.18)", fg: j.public === "adulte" ? "#e6c07a" : "#8a5a12" } : { bg: "rgba(160,60,60,0.16)", fg: j.public === "adulte" ? "#e7a3a3" : "#8a2f2f" };
  return (
    <article data-test={`jeu-${j.id}`} style={{ background: t.surface, color: t.texte, borderRadius: 20, border: `1px solid ${t.ligne}`, overflow: "hidden", boxShadow: "0 10px 26px rgba(0,0,0,0.18)" }}>
      <div style={{ padding: "16px 16px 12px" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
          <span data-test={`jeu-etat-${j.id}`} style={{ fontSize: 11, fontWeight: 700, letterSpacing: 0.6, padding: "3px 9px", borderRadius: 999, background: ton.bg, color: ton.fg }}>{LIBELLE_ETAT[j.etat]}</span>
          <span style={{ fontSize: 11, fontWeight: 600, padding: "3px 9px", borderRadius: 999, border: `1px solid ${t.ligne}`, color: t.doux }}>{LIBELLE_LIEU[j.lieu]}</span>
          {j.version !== "—" && <span style={{ fontSize: 11, padding: "3px 9px", borderRadius: 999, color: t.doux }}>{j.version}</span>}
        </div>
        <h3 style={{ margin: 0, fontFamily: SIG.serif, fontSize: 24, fontWeight: 600, lineHeight: 1.08 }}>{j.nom}</h3>
        <p style={{ margin: "6px 0 0", fontSize: 13.5, lineHeight: 1.45, color: t.doux }}>{j.accroche}</p>
      </div>
      {principales.length > 0 && <div style={{ display: "flex", flexWrap: "wrap", gap: 8, padding: "0 16px 14px" }}>
        {principales.map(a => { const plein = a.cle === "jouer" || a.cle === "previsualiser"; return (
          <button key={a.cle} data-test={`jeu-${j.id}-${a.cle}`} onClick={() => a.cible && (a.cible.startsWith("jeu:") ? onJouer(j) : a.cible.startsWith("/") || a.cible.startsWith("http") ? ouvrir(a.cible) : onPage(a.cible))}
            style={{ minHeight: 44, padding: "0 16px", borderRadius: 999, border: plein ? "none" : `1px solid ${t.ligne}`, background: plein ? t.accent : "transparent", color: plein ? t.accentTexte : t.texte, fontWeight: 700, fontSize: 14, fontFamily: SIG.sans, display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
            {plein && <IconeSignature nom="jouer" taille={16} />}{LIBELLE_ACTION[a.cle]}</button>); })}
      </div>}
      <button onClick={() => setDetails(d => !d)} data-test={`jeu-${j.id}-details`} style={{ width: "100%", minHeight: 46, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 16px", background: "transparent", border: "none", borderTop: `1px solid ${t.ligne}`, color: t.texte, fontFamily: SIG.sans, fontSize: 13.5, fontWeight: 600, cursor: "pointer" }}>
        État réel du développement <span style={{ transform: details ? "rotate(90deg)" : "none", transition: "transform .2s" }}><IconeSignature nom="chevron" taille={16} /></span>
      </button>
      {details && <div style={{ padding: "4px 16px 16px", fontSize: 13, lineHeight: 1.5 }}>
        {j.fonctions.length > 0 && <><div style={{ fontWeight: 700, marginTop: 6 }}>Disponible</div><ul style={{ margin: "4px 0 0", paddingLeft: 18, color: t.doux }}>{j.fonctions.map(f => <li key={f}>{f}</li>)}</ul></>}
        {j.manques.length > 0 && <><div style={{ fontWeight: 700, marginTop: 8 }}>Manquant</div><ul style={{ margin: "4px 0 0", paddingLeft: 18, color: t.doux }}>{j.manques.map(f => <li key={f}>{f}</li>)}</ul></>}
        <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "4px 12px", marginTop: 10, color: t.doux }}>
          <span style={{ fontWeight: 700, color: t.texte }}>Joueurs</span><span>{j.joueurs}</span>
          <span style={{ fontWeight: 700, color: t.texte }}>Appareils</span><span>{j.appareils}</span>
          <span style={{ fontWeight: 700, color: t.texte }}>Sauvegarde</span><span>{j.sauvegarde}</span>
          <span style={{ fontWeight: 700, color: t.texte }}>Source</span><span>{j.source}</span>
        </div>
        {aDevelopper.length > 0 && <div style={{ marginTop: 10 }}><div style={{ fontWeight: 700 }}>À développer</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>{aDevelopper.map(a => <span key={a.cle} style={{ fontSize: 12, padding: "4px 10px", borderRadius: 999, border: `1px dashed ${t.ligne}`, color: t.doux }}>{LIBELLE_ACTION[a.cle]}</span>)}</div></div>}
        {j.integre && <p style={{ margin: "10px 0 0", fontSize: 12, color: t.doux }}>Se joue dans Bellaïa, dans un cadre isolé ; la partie est sauvegardée sur cet appareil. La version d'origine reste conservée.</p>}
      </div>}
    </article>
  );
}

function Espace({ p, onPage, onJouer }: { p: Public; onPage: (x: string) => void; onJouer: (j: Jeu) => void }) {
  const t = THEMES[p];
  return (
    <section data-test={`jeux-espace-${p}`} style={{ margin: "16px 14px 0", borderRadius: 26, background: t.fond, padding: "18px 14px 16px", boxShadow: SIG.ombre }}>
      <div style={{ padding: "0 4px 12px", color: p === "jeunesse" ? "#fbf6e9" : "#f3e9e4" }}>
        <div style={{ fontSize: 11, letterSpacing: 2.4, textTransform: "uppercase", fontWeight: 700, color: t.accent }}>{t.sur}</div>
        <div style={{ fontFamily: SIG.serif, fontSize: 26, fontWeight: 600, marginTop: 2 }}>{t.titre}</div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 320px), 1fr))", gap: 12 }}>
        {jeuxDe(p).map(j => <CarteJeu key={j.id} j={j} onPage={onPage} onJouer={onJouer} />)}
      </div>
    </section>
  );
}

export default function CentreJeux({ onPage }: { onPage: (page: string) => void }) {
  const c = compter();
  const [enJeu, setEnJeu] = useState<Jeu | null>(null);
  return (
    <div data-test="centre-jeux" style={{ maxWidth: 980, margin: "0 auto", paddingBottom: 28, fontFamily: SIG.sans }}>
      <EnTeteEspace sur="Univers interactifs" titre="Bellaïa Play" intro={`${c.jouables} jeux jouables, ${c.prototypes} prototypes, ${c.introuvables} non retrouvé. Chaque jeu indique son état réel ; seuls les jeux jouables proposent « Jouer ».`} />
      <Espace p="jeunesse" onPage={onPage} onJouer={setEnJeu} />
      <Espace p="adulte" onPage={onPage} onJouer={setEnJeu} />
      {enJeu?.integre && <LecteurJeu id={enJeu.integre} nom={enJeu.nom} onFermer={() => setEnJeu(null)} />}
      <p style={{ margin: "16px 18px 0", fontSize: 12.5, color: SIG.tresDoux, lineHeight: 1.5 }}>Les deux espaces restent séparés : aucun lien, aucun contenu ni aucune donnée ne passe de l'un à l'autre. Les jeux jeunesse s'ouvrent sans compte ni donnée personnelle.</p>
    </div>
  );
}

export { JEUX };
