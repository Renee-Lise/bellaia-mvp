"use client";
// Bellaïa Signature — pages d'espace (Pilotage, Organisation, Création, Automatisations, Pôles, Fichiers, Compte)
// et bloc « Espaces de travail » de l'accueil. Chaque lien ouvre l'écran EXISTANT correspondant.
import React from "react";
import { HUBS, POLES, ESPACES_ACCUEIL, type Lien } from "./navigation";
import { IconeSignature, SIG } from "./IconeSignature";
import { MARQUES, marqueDe } from "../../design/marques";

function Carte({ lien, onOuvrir, accent = SIG.or }: { lien: Lien; onOuvrir: (p: string) => void; accent?: string }) {
  return (
    <button data-test={`sig-lien-${lien.page}`} onClick={() => onOuvrir(lien.page)}
      style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", minHeight: 64, padding: "12px 14px", background: "transparent", border: "none", borderTop: `1px solid ${SIG.ligne}`, color: SIG.ivoire, textAlign: "left", cursor: "pointer", fontFamily: SIG.sans }}>
      <span style={{ width: 40, height: 40, borderRadius: 12, display: "grid", placeItems: "center", background: "rgba(222,199,150,0.08)", border: `1px solid ${SIG.ligne}`, color: accent, flex: "none" }}><IconeSignature nom={lien.icone} taille={20} /></span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: "block", fontSize: 15.5, fontWeight: 600, lineHeight: 1.25 }}>{lien.libelle}</span>
        <span style={{ display: "block", fontSize: 12.5, color: SIG.doux, marginTop: 2, lineHeight: 1.3 }}>{lien.detail}</span>
      </span>
      <span style={{ color: SIG.tresDoux }}><IconeSignature nom="chevron" taille={18} /></span>
    </button>
  );
}

export function EnTeteEspace({ sur, titre, intro }: { sur: string; titre: string; intro?: string }) {
  return (
    <div style={{ padding: "22px 18px 10px" }}>
      <div style={{ fontSize: 11, letterSpacing: 2.8, textTransform: "uppercase", color: SIG.or, fontWeight: 700 }}>{sur}</div>
      <h1 style={{ margin: "4px 0 0", fontFamily: SIG.serif, fontWeight: 600, fontSize: 34, lineHeight: 1.05, color: SIG.ivoire }}>{titre}</h1>
      {intro && <p style={{ margin: "8px 0 0", fontSize: 14, color: SIG.doux, lineHeight: 1.5, maxWidth: 520 }}>{intro}</p>}
    </div>
  );
}

export function HubSignature({ id, onOuvrir, onApercu, onDeconnexion }: { id: string; onOuvrir: (page: string) => void; onApercu?: (type: "client" | "assistante" | "hote") => void; onDeconnexion?: () => void }) {
  const hub = HUBS[id];
  if (!hub) return null;
  return (
    <div data-test={`sig-hub-${id}`} style={{ maxWidth: 760, margin: "0 auto", paddingBottom: 24, fontFamily: SIG.sans }}>
      <EnTeteEspace sur={hub.sur} titre={hub.titre} intro={hub.intro} />
      {hub.note && <div style={{ margin: "6px 18px 4px", padding: "10px 14px", borderRadius: 14, border: `1px solid ${SIG.ligneForte}`, fontSize: 13, color: SIG.doux, lineHeight: 1.45 }}>{hub.note}</div>}
      {id === "sig_poles" ? <Poles onOuvrir={onOuvrir} /> : hub.groupes.map(g => (
        <section key={g.titre} style={{ margin: "14px 14px 0", borderRadius: 20, background: SIG.nuit2, border: `1px solid ${SIG.ligne}`, overflow: "hidden", boxShadow: SIG.ombre }}>
          <div style={{ padding: "14px 16px 8px", fontSize: 11.5, letterSpacing: 2, textTransform: "uppercase", color: SIG.or, fontWeight: 700 }}>{g.titre}</div>
          {g.liens.map(l => <Carte key={l.page + l.libelle} lien={l} onOuvrir={onOuvrir} />)}
        </section>
      ))}
      {id === "sig_compte" && <section style={{ margin: "14px 14px 0", borderRadius: 20, background: SIG.nuit2, border: `1px solid ${SIG.ligne}`, padding: "14px 16px", boxShadow: SIG.ombre }}>
        <div style={{ fontSize: 11.5, letterSpacing: 2, textTransform: "uppercase", color: SIG.or, fontWeight: 700, marginBottom: 10 }}>Aperçus rapides</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {([["client", "Espace client", "Prévisualiser espace client"], ["assistante", "Assistante", "Prévisualiser le profil assistante"], ["hote", "Hôte BSH", "Prévisualiser espace hôte BSH"]] as const).map(([k, l, titre]) => (
            <button key={k} data-test={`sig-apercu-${k}`} title={titre} onClick={() => onApercu?.(k)} style={{ minHeight: 44, padding: "0 16px", borderRadius: 999, border: `1px solid ${SIG.ligneForte}`, background: "transparent", color: SIG.ivoire, fontFamily: SIG.sans, fontSize: 14, display: "inline-flex", alignItems: "center", gap: 8 }}><IconeSignature nom="oeil" taille={17} couleur={SIG.or} />{l}</button>
          ))}
        </div>
        <p style={{ fontSize: 12, color: SIG.tresDoux, margin: "10px 0 0" }}>Un aperçu lit les données avec les droits de la personne prévisualisée, jamais avec les vôtres.</p>
        <button data-test="sig-deconnexion" onClick={onDeconnexion} style={{ marginTop: 14, minHeight: 48, width: "100%", borderRadius: 14, border: `1px solid ${SIG.ligne}`, background: "transparent", color: SIG.rose, fontFamily: SIG.sans, fontSize: 15, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}><IconeSignature nom="sortie" taille={18} />Se déconnecter</button>
      </section>}
    </div>
  );
}

function Poles({ onOuvrir }: { onOuvrir: (p: string) => void }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 330px), 1fr))", gap: 14, padding: "12px 14px 0" }}>
      {POLES.map(p => { const m = marqueDe(p.code) || MARQUES.GENERAL; const sombre = p.code === "BSH"; return (
        <section key={p.code} data-test={`sig-pole-${p.code}`} style={{ borderRadius: 22, overflow: "hidden", background: m.fond, color: m.texte, boxShadow: SIG.ombre, border: `1px solid ${sombre ? "rgba(198,161,91,0.3)" : "rgba(255,255,255,0.08)"}` }}>
          <div style={{ position: "relative", padding: "18px 18px 14px", background: m.degrade || m.fond, minHeight: 92 }}>
            <div style={{ position: "absolute", inset: 0, background: sombre ? "linear-gradient(180deg,rgba(0,0,0,0) 0%,rgba(0,0,0,.35) 100%)" : "linear-gradient(180deg,rgba(255,255,255,0) 0%,rgba(255,255,255,.25) 100%)" }} />
            <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 12 }}>
              {m.logo ? <img src={m.logo} alt="" width={46} height={46} style={{ borderRadius: 999, objectFit: "cover", border: "2px solid rgba(255,255,255,.6)" }} /> : <span style={{ width: 46, height: 46, borderRadius: 999, display: "grid", placeItems: "center", background: m.accent || SIG.or, color: "#fff", fontFamily: SIG.serif, fontSize: 20, fontWeight: 700 }}>{(m.monogramme || m.nom.slice(0, 1)).replace(/[^\p{L}\p{N}<>/]/gu, "") || m.nom.slice(0, 1)}</span>}
              <div style={{ minWidth: 0 }}>
                {(p.adulte || p.independant) && <span style={{ display: "inline-block", marginBottom: 6, fontSize: 10, letterSpacing: 1.1, textTransform: "uppercase", fontWeight: 700, padding: "3px 9px", borderRadius: 999, background: sombre ? "rgba(198,161,91,0.18)" : "rgba(0,0,0,0.07)", color: sombre ? "#d8b86f" : m.texte }}>{p.adulte ? "Adultes · accès réservé" : "Indépendante"}</span>}
                <div style={{ fontFamily: SIG.serif, fontSize: 23, fontWeight: 600, lineHeight: 1.05, color: sombre ? m.texte : m.texte }}>{p.nom}</div>
                <div style={{ fontSize: 12.5, opacity: 0.75, marginTop: 3 }}>{p.accroche}</div>
              </div>
            </div>
          </div>
          <div style={{ background: m.surface }}>
            {p.liens.map(l => <button key={l.page} data-test={`sig-lien-${l.page}`} onClick={() => onOuvrir(l.page)} style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 56, padding: "10px 18px", background: "transparent", border: "none", borderTop: `1px solid ${m.ligne}`, color: m.texte, textAlign: "left", fontFamily: SIG.sans, cursor: "pointer" }}>
              <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontSize: 15, fontWeight: 600 }}>{l.libelle}</span><span style={{ display: "block", fontSize: 12, opacity: 0.62 }}>{l.detail}</span></span>
              <IconeSignature nom="chevron" taille={17} />
            </button>)}
          </div>
        </section>); })}
    </div>
  );
}

/** Bloc de l'accueil : les six espaces de travail. */
export function EspacesAccueil({ onOuvrir, nbActions }: { onOuvrir: (p: string) => void; nbActions?: number | null }) {
  return (
    <div data-test="sig-espaces" style={{ padding: "16px 14px 4px", fontFamily: SIG.sans, maxWidth: 980, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", padding: "0 4px 10px" }}>
        <div style={{ fontFamily: SIG.serif, fontSize: 24, fontWeight: 600, color: SIG.ivoire }}>Espaces de travail</div>
        {typeof nbActions === "number" && nbActions > 0 && <button onClick={() => onOuvrir("actions")} style={{ background: "none", border: "none", color: SIG.or, fontSize: 13, fontWeight: 700, minHeight: 44, fontFamily: SIG.sans }}>{nbActions} action{nbActions > 1 ? "s" : ""} pour vous</button>}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(46%, 220px), 1fr))", gap: 10 }}>
        {ESPACES_ACCUEIL.map((e, i) => (
          <button key={e.id} data-test={`sig-espace-${e.id}`} onClick={() => onOuvrir(e.page)}
            style={{ position: "relative", overflow: "hidden", minHeight: 124, padding: "16px 14px", borderRadius: 20, border: `1px solid ${i === 0 ? SIG.ligneForte : SIG.ligne}`, background: i === 0 ? "linear-gradient(150deg, #2a2347 0%, #1a1f3f 55%, #3a2a3c 100%)" : `linear-gradient(160deg, ${SIG.nuit3} 0%, ${SIG.nuit2} 100%)`, color: SIG.ivoire, textAlign: "left", cursor: "pointer", fontFamily: SIG.sans, boxShadow: SIG.ombre, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 14 }}>
            <span style={{ position: "absolute", right: -18, top: -18, width: 90, height: 90, borderRadius: 999, background: i === 0 ? "radial-gradient(circle, rgba(233,198,203,0.28), transparent 70%)" : "radial-gradient(circle, rgba(222,199,150,0.14), transparent 70%)" }} />
            <span style={{ width: 42, height: 42, borderRadius: 14, display: "grid", placeItems: "center", background: "rgba(222,199,150,0.1)", border: `1px solid ${SIG.ligne}`, color: i === 0 ? SIG.rose : SIG.or }}><IconeSignature nom={e.icone} taille={21} /></span>
            <span><span style={{ display: "block", fontFamily: SIG.serif, fontSize: 20, fontWeight: 600, lineHeight: 1.1 }}>{e.libelle}</span><span style={{ display: "block", fontSize: 12, color: SIG.doux, marginTop: 4, lineHeight: 1.35 }}>{e.detail}</span></span>
          </button>
        ))}
      </div>
    </div>
  );
}
