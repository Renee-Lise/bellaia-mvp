"use client";
// Bellaïa Play — ouverture d'un jeu hébergé dans Bellaïa (stockage privé, table jeux_ressources, migration 0163).
// Intégrité vérifiée (empreinte SHA-256) ; cadre isolé ; sauvegarde du jeu conservée par Bellaïa sur cet appareil.
import React, { useEffect, useRef, useState } from "react";
import { preparerJeu, messageSauvegarde, appliquerSauvegarde, empreinteTexte, PREFIXE_SAUVEGARDE } from "./lecteur";
import { IconeSignature, SIG } from "../signature/IconeSignature";

export default function LecteurJeu({ id, nom, onFermer }: { id: string; nom: string; onFermer: () => void }) {
  const [doc, setDoc] = useState<string | null>(null);
  const [etat, setEtat] = useState<"chargement" | "pret" | "absent" | "erreur">("chargement");
  const [detail, setDetail] = useState("");
  const cadre = useRef<HTMLIFrameElement>(null);
  const cle = PREFIXE_SAUVEGARDE + id;
  useEffect(() => { (async () => {
    try {
      const tok = localStorage.getItem("bellaia_token") || "";
      const r = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/jeux_ressources?id=eq.${encodeURIComponent(id)}&select=contenu,empreinte,version`, { headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "", Authorization: `Bearer ${tok}` } });
      if (r.status === 404) { setEtat("absent"); setDetail("Le stockage des jeux (migration 0163) n'est pas encore installé sur cette base."); return; }
      if (!r.ok) { setEtat("erreur"); setDetail(r.status === 401 ? "Session expirée : reconnectez-vous." : `Lecture impossible (erreur ${r.status}).`); return; }
      const [j] = await r.json();
      if (!j) { setEtat("absent"); setDetail("Ce jeu n'est pas encore chargé sur cette base, ou votre compte n'y a pas accès."); return; }
      if ((await empreinteTexte(j.contenu)) !== j.empreinte) { setEtat("erreur"); setDetail("Le contenu reçu ne correspond pas à l'original (empreinte différente) : ouverture refusée."); return; }
      let sauvegarde: Record<string, string> = {}; try { sauvegarde = JSON.parse(localStorage.getItem(cle) || "{}") || {}; } catch { /* aucune */ }
      setDoc(preparerJeu(j.contenu, id, sauvegarde)); setEtat("pret");
    } catch { setEtat("erreur"); setDetail("Réseau indisponible : le jeu n'a pas pu être chargé."); }
  })(); }, [id, cle]);
  useEffect(() => {
    const f = (e: MessageEvent) => {
      if (e.source !== cadre.current?.contentWindow) return;
      const m = messageSauvegarde(e.data, id); if (!m) return;
      try { const actuel = JSON.parse(localStorage.getItem(cle) || "{}") || {}; const n = appliquerSauvegarde(actuel, m); if (n) localStorage.setItem(cle, JSON.stringify(n)); } catch { /* stockage plein */ }
    };
    window.addEventListener("message", f); return () => window.removeEventListener("message", f);
  }, [id, cle]);
  return (
    <div data-test={`lecteur-${id}`} data-etat={etat} style={{ position: "fixed", inset: 0, zIndex: 210, background: "#0b0f22", display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "calc(env(safe-area-inset-top,0px) + 6px) 10px 6px", background: SIG.nuit, borderBottom: `1px solid ${SIG.ligne}`, color: SIG.ivoire, fontFamily: SIG.sans }}>
        <button data-test="lecteur-fermer" onClick={onFermer} style={{ minHeight: 40, display: "inline-flex", alignItems: "center", gap: 4, padding: "0 10px 0 4px", borderRadius: 999, border: "none", background: "transparent", color: SIG.or, fontSize: 14.5, fontFamily: SIG.sans }}><IconeSignature nom="retour" taille={19} />Bellaïa Play</button>
        <div style={{ flex: 1, textAlign: "right", fontFamily: SIG.serif, fontSize: 18, fontWeight: 600, paddingRight: 6, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{nom}</div>
      </div>
      {etat === "pret" && doc ? (
        <iframe ref={cadre} data-test="lecteur-cadre" title={nom} srcDoc={doc} sandbox="allow-scripts allow-popups allow-modals allow-forms allow-pointer-lock" allow="autoplay; fullscreen" style={{ flex: 1, width: "100%", border: "none", background: "#fff" }} />
      ) : (
        <div style={{ flex: 1, display: "grid", placeItems: "center", padding: 24, color: SIG.ivoire, fontFamily: SIG.sans, textAlign: "center" }}>
          <div><div style={{ fontFamily: SIG.serif, fontSize: 24, marginBottom: 8 }}>{etat === "chargement" ? "Ouverture du jeu…" : "Jeu indisponible"}</div><div style={{ fontSize: 14, color: SIG.doux, maxWidth: 420 }}>{detail}</div></div>
        </div>
      )}
    </div>
  );
}
