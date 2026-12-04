"use client";
// ═══════════════════════════════════════════════════════════
// Surveillance des erreurs du navigateur (04/12/2026, P0 iPhone « Script error. » au partage).
// Remplace l'ancien écran plein « Erreur capturée » qui effaçait toute l'application pour n'importe quelle erreur,
// y compris les erreurs opaques injectées par Safari à l'ouverture du menu Partager.
//  • erreurs extérieures, réseau ou sans gravité : notées, jamais affichées ;
//  • erreur du code de Bellaïa : bandeau discret (Actualiser / Fermer), l'application reste utilisable ;
//  • version obsolète : proposition de mise à jour (ou délégation à l'alerte de version si elle existe) ;
//  • visibilitychange / pagehide / pageshow : mémorisés pour reconnaître une erreur survenue autour du partage ;
//  • journal local anonymisé (« bellaia-erreurs ») + transmission technique à /api/diagnostic (liste blanche).
// Règles : src/lib/erreursClient.ts
// ═══════════════════════════════════════════════════════════
import { useEffect, useRef, useState } from "react";
import { CLE_JOURNAL_ERREURS, MAX_JOURNAL_ERREURS, estDoublon, incident, type Incident } from "@/lib/erreursClient";

const VERSION = process.env.NEXT_PUBLIC_VERSION_APP || "locale";

export function journalErreurs(): Incident[] { try { return JSON.parse(localStorage.getItem(CLE_JOURNAL_ERREURS) || "[]") || []; } catch { return []; } }

function noter(inc: Incident): boolean {
  const l = journalErreurs();
  if (estDoublon(l, inc)) return false;
  try { localStorage.setItem(CLE_JOURNAL_ERREURS, JSON.stringify([...l, inc].slice(-MAX_JOURNAL_ERREURS))); } catch { /* stockage indisponible */ }
  try {
    const corps = JSON.stringify({ type: "erreur_client", ...inc, detail: inc.message, appareil: appareil() });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/diagnostic", new Blob([corps], { type: "application/json" }));
    else fetch("/api/diagnostic", { method: "POST", body: corps, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
  } catch { /* transmission impossible : le journal local suffit */ }
  return true;
}

function installee(): boolean {
  try { return (navigator as any).standalone === true || window.matchMedia?.("(display-mode: standalone)").matches === true; } catch { return false; }
}
function appareil(): string {
  const ua = navigator.userAgent || "";
  const ios = ua.match(/OS (\d+)_(\d+)/);
  const a = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Mac/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : "autre";
  return `${a}${ios ? ` iOS ${ios[1]}.${ios[2]}` : ""} · ${installee() ? "application installée" : "navigateur"}`;
}

export default function SurveillanceErreurs({ surVersionObsolete, ecran }: { surVersionObsolete?: (raison: unknown) => void; ecran?: () => string | null }) {
  const [bandeau, setBandeau] = useState<null | "erreur" | "mise_a_jour">(null);
  const masque = useRef<number | null>(null);

  useEffect(() => {
    const ctx = () => ({ visibilite: document.visibilityState, dernierMasquageMs: masque.current, installee: installee(), version: VERSION, ecran: ecran?.() || null });
    const traiter = (inc: Incident, raison: unknown) => {
      noter(inc);
      if (inc.decision === "mise_a_jour") { if (surVersionObsolete) surVersionObsolete(raison); else setBandeau("mise_a_jour"); }
      else if (inc.decision === "bandeau") setBandeau(b => b || "erreur");
    };
    const surErreur = (e: ErrorEvent) => {
      const inc = incident({ message: e.message, filename: e.filename, lineno: e.lineno, colno: e.colno, stack: e.error?.stack, nom: e.error?.name }, location.origin, ctx());
      if (inc.decision !== "bandeau") e.preventDefault?.();
      traiter(inc, e.error || e.message);
    };
    const surRejet = (e: PromiseRejectionEvent) => {
      const r: any = e.reason;
      const inc = incident({ message: r?.message ?? (typeof r === "string" ? r : ""), stack: r?.stack, nom: r?.name, rejet: true }, location.origin, ctx());
      if (inc.decision !== "bandeau") e.preventDefault?.();
      traiter(inc, r);
    };
    // Menu Partager, changement d'application, verrouillage : la page passe « hidden » puis revient.
    const surVisibilite = () => { if (document.visibilityState === "hidden") masque.current = Date.now(); };
    const surMasquage = () => { masque.current = Date.now(); };
    const surRetour = (e: PageTransitionEvent) => { if (e.persisted) masque.current = Date.now(); };
    window.addEventListener("error", surErreur);
    window.addEventListener("unhandledrejection", surRejet);
    document.addEventListener("visibilitychange", surVisibilite);
    window.addEventListener("pagehide", surMasquage);
    window.addEventListener("pageshow", surRetour);
    return () => {
      window.removeEventListener("error", surErreur);
      window.removeEventListener("unhandledrejection", surRejet);
      document.removeEventListener("visibilitychange", surVisibilite);
      window.removeEventListener("pagehide", surMasquage);
      window.removeEventListener("pageshow", surRetour);
    };
  }, [surVersionObsolete, ecran]);

  if (!bandeau) return null;
  const btn = (principal: boolean): React.CSSProperties => ({ minHeight: 44, padding: "8px 14px", borderRadius: 10, border: "1px solid " + (principal ? "#c9a84c" : "rgba(255,255,255,0.25)"), background: principal ? "rgba(201,168,76,0.2)" : "transparent", color: principal ? "#f5c76a" : "#f4f0e8", fontWeight: 700, fontSize: 14, cursor: "pointer" });
  return (
    <div role="status" data-testid="bandeau-erreur" style={{ position: "fixed", left: 12, right: 12, bottom: "calc(84px + env(safe-area-inset-bottom,0px))", zIndex: 2100, maxWidth: 520, margin: "0 auto", background: "#17131f", border: "1px solid rgba(201,168,76,0.5)", borderRadius: 14, padding: "12px 14px", color: "#f4f0e8", fontFamily: "-apple-system,system-ui,sans-serif", boxShadow: "0 10px 40px rgba(0,0,0,0.5)" }}>
      <div style={{ fontSize: 14, lineHeight: 1.45 }}>
        {bandeau === "mise_a_jour"
          ? <>Une nouvelle version de Bellaïa est disponible. Mettez à jour pour continuer (rien n'est perdu).</>
          : <>Une action n'a pas pu aboutir. Vous pouvez continuer ; si l'écran ne répond plus, actualisez Bellaïa. L'incident a été noté sans aucune donnée personnelle.</>}
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
        <button data-testid="bandeau-erreur-actualiser" style={btn(true)} onClick={() => { try { location.reload(); } catch { /* rien */ } }}>{bandeau === "mise_a_jour" ? "Mettre à jour" : "Actualiser"}</button>
        <button data-testid="bandeau-erreur-fermer" style={btn(false)} onClick={() => setBandeau(null)}>Fermer</button>
      </div>
    </div>
  );
}
