"use client";
// Widget Cloudflare Turnstile (rendu explicite, script officiel non mis en cache). Rien n'est affiché si la
// clé de site n'est pas configurée. `cle` : changer sa valeur réinitialise le widget (jeton à usage unique).
import React, { useEffect, useRef, useState } from "react";
import { cleSiteTurnstile } from "../lib/captcha";

let chargement: Promise<void> | null = null;
function chargerScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if ((window as any).turnstile) return Promise.resolve();
  if (!chargement) chargement = new Promise((ok, ko) => {
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; s.async = true; s.defer = true;
    s.onload = () => ok(); s.onerror = () => { chargement = null; ko(new Error("script")); };
    document.head.appendChild(s);
  });
  return chargement;
}

export default function CaptchaTurnstile({ onJeton, cle = 0 }: { onJeton: (jeton: string | null) => void; cle?: number }) {
  const ref = useRef<HTMLDivElement>(null); const id = useRef<string | null>(null);
  const [erreur, setErreur] = useState("");
  const site = cleSiteTurnstile();
  useEffect(() => {
    if (!site) return; let vivant = true; onJeton(null); setErreur("");
    chargerScript().then(() => {
      const t = (window as any).turnstile; if (!vivant || !t || !ref.current) return;
      if (id.current) { try { t.remove(id.current); } catch { /* déjà retiré */ } }
      id.current = t.render(ref.current, {
        sitekey: site, language: "fr", theme: "light",
        callback: (j: string) => { setErreur(""); onJeton(j); },
        "expired-callback": () => onJeton(null),
        "error-callback": () => { onJeton(null); setErreur("Vérification anti-robot indisponible. Vérifiez votre connexion puis réessayez."); },
      });
    }).catch(() => { if (vivant) setErreur("Vérification anti-robot indisponible (réseau). Réessayez dans un instant."); });
    return () => { vivant = false; const t = (window as any).turnstile; if (t && id.current) { try { t.remove(id.current); } catch { /* rien */ } id.current = null; } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [site, cle]);
  if (!site) return null;
  return <div data-test="captcha" style={{ margin: "8px 0", minHeight: 65 }}>
    <div ref={ref} />
    {erreur && <div role="alert" style={{ fontSize: 12.5, color: "#b4523f", marginTop: 4 }}>{erreur}</div>}
  </div>;
}
