"use client";
// Bellaïa Signature — coque de l'espace fondatrice : en-tête sobre (retour, titre, notifications) et barre de
// navigation principale à cinq entrées : Accueil · Pôles · Bellaïa · Fichiers · Compte (icônes vectorielles).
import React from "react";
import { SECTIONS, sectionDe, titreDe, type Section } from "./navigation";
import { IconeSignature, SIG } from "./IconeSignature";

export function BarreSignature({ page, onSection, nbActions, horsLigne }: { page: string; onSection: (s: Section, page: string) => void; nbActions?: number; horsLigne?: boolean }) {
  const active = sectionDe(page);
  return (
    <nav aria-label="Navigation principale" data-test="sig-barre" style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 100, background: "rgba(14,18,41,0.94)", backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)", borderTop: `1px solid ${SIG.ligne}`, padding: "6px 6px calc(6px + env(safe-area-inset-bottom,0px))" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", maxWidth: 640, margin: "0 auto" }}>
        {SECTIONS.map(s => { const on = s.id === active; return (
          <button key={s.id} data-test={`sig-nav-${s.id}`} aria-current={on ? "page" : undefined} onClick={() => onSection(s.id, s.page)}
            style={{ position: "relative", minHeight: 54, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 3, background: "none", border: "none", color: on ? SIG.or : SIG.tresDoux, cursor: "pointer", fontFamily: SIG.sans, WebkitTapHighlightColor: "transparent" }}>
            <span style={{ width: 46, height: 30, borderRadius: 999, display: "grid", placeItems: "center", background: on ? "rgba(222,199,150,0.14)" : "transparent", transition: "background .2s" }}>
              <IconeSignature nom={s.icone} taille={22} epaisseur={on ? 1.8 : 1.5} />
            </span>
            <span style={{ fontSize: 11, fontWeight: on ? 700 : 500, letterSpacing: 0.2 }}>{s.libelle}</span>
            {s.id === "accueil" && !!nbActions && nbActions > 0 && <span data-test="sig-badge-actions" title={horsLigne ? "Dernière valeur connue (non synchronisée)" : undefined} style={{ position: "absolute", top: 2, left: "56%", minWidth: 18, height: 18, padding: "0 5px", borderRadius: 999, background: horsLigne ? SIG.tresDoux : SIG.roseFonce, color: "#fff", fontSize: 10.5, fontWeight: 800, display: "grid", placeItems: "center" }}>{nbActions > 99 ? "99+" : nbActions}</span>}
          </button>); })}
      </div>
    </nav>
  );
}

export function EnTeteSignature({ page, prenom, retour, onRetour, notifs, onNotifs, droite }: { page: string; prenom?: string; retour?: string | null; onRetour?: () => void; notifs?: number; onNotifs?: () => void; droite?: React.ReactNode }) {
  const accueil = page === "dashboard";
  return (
    <header data-test="sig-entete" style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 10, padding: "calc(env(safe-area-inset-top,0px) + 8px) 12px 8px", background: SIG.nuit, borderBottom: `1px solid ${SIG.ligne}`, color: SIG.ivoire, fontFamily: SIG.sans }}>
      {retour && onRetour ? (
        <button data-test="sig-retour" onClick={onRetour} aria-label={`Retour : ${titreDe(retour)}`} style={{ minHeight: 44, display: "inline-flex", alignItems: "center", gap: 4, padding: "0 10px 0 4px", borderRadius: 999, border: "none", background: "transparent", color: SIG.or, fontSize: 14.5, fontFamily: SIG.sans }}>
          <IconeSignature nom="retour" taille={20} />{titreDe(retour)}
        </button>
      ) : (
        <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
          <img src="/branding/bellaia-logo-officiel.png" alt="" width={34} height={34} style={{ borderRadius: 999, objectFit: "cover", border: `1px solid ${SIG.ligneForte}` }} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontFamily: SIG.serif, fontSize: 20, fontWeight: 600, lineHeight: 1 }}>Bellaïa</div>
            <div style={{ fontSize: 10.5, letterSpacing: 1.6, textTransform: "uppercase", color: SIG.doux, marginTop: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{accueil ? `Fondatrice${prenom ? " · " + prenom : ""}` : titreDe(page)}</div>
          </div>
        </div>
      )}
      <div style={{ flex: 1 }} />
      {droite}
      <button data-test="sig-notifs" onClick={onNotifs} aria-label={`Notifications${notifs ? ` : ${notifs} non lue(s)` : ""}`} style={{ position: "relative", width: 44, height: 44, borderRadius: 999, border: `1px solid ${SIG.ligne}`, background: "transparent", color: notifs ? SIG.or : SIG.doux, display: "grid", placeItems: "center" }}>
        <IconeSignature nom="cloche" taille={20} />
        {!!notifs && notifs > 0 && <span style={{ position: "absolute", top: 4, right: 4, minWidth: 16, height: 16, padding: "0 4px", borderRadius: 999, background: SIG.roseFonce, color: "#fff", fontSize: 9.5, fontWeight: 800, display: "grid", placeItems: "center" }}>{notifs > 9 ? "9+" : notifs}</span>}
      </button>
    </header>
  );
}
