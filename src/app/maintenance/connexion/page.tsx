"use client";
// Connexion de secours pendant une maintenance (chemin /maintenance : toujours ouvert, processus essentiel).
// Réutilise la route officielle /api/auth/login et le widget anti-robot existant ; aucun nouveau mécanisme
// d'authentification. Seule la fondatrice (reconnue par le serveur via mes_acces) franchit ensuite la maintenance.
import { useState } from "react";
import CaptchaTurnstile from "../../../components/CaptchaTurnstile";

const C = { fond: "#0b1024", carte: "#121a38", ligne: "rgba(222,199,150,0.35)", or: "#dec796", texte: "#f8f3ea", doux: "rgba(248,243,234,0.7)", rose: "#e8c4c4" };
const champ: React.CSSProperties = { minHeight: 48, borderRadius: 12, border: `1px solid ${C.ligne}`, background: "#0b0f22", color: C.texte, padding: "0 14px", font: "16px system-ui", width: "100%", boxSizing: "border-box" };

export default function ConnexionMaintenance() {
  const [email, setEmail] = useState(""); const [mdp, setMdp] = useState(""); const [captcha, setCaptcha] = useState<string | null>(null);
  const [cleCaptcha, setCleCaptcha] = useState(0); const [erreur, setErreur] = useState(""); const [envoi, setEnvoi] = useState(false);
  async function connecter(e: React.FormEvent) {
    e.preventDefault(); setErreur(""); setEnvoi(true);
    try {
      const r = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: email.trim(), password: mdp, ...(captcha ? { captchaToken: captcha } : {}) }) });
      const d = await r.json().catch(() => ({}));
      // Messages fixes en français : aucun détail technique n'est affiché pendant une maintenance.
      if (!r.ok || !d?.session?.access_token) { setErreur(r.status === 401 || r.status === 400 ? "Adresse e-mail ou mot de passe refusé. Vérifiez-les, puis réessayez." : r.status === 429 ? "Trop de tentatives. Patientez quelques minutes avant de réessayer." : "Connexion impossible pour le moment. Réessayez dans un instant."); setCleCaptcha(k => k + 1); return; }
      const s = d.session;
      localStorage.setItem("bellaia_token", s.access_token);
      if (s.refresh_token) localStorage.setItem("bellaia_refresh", s.refresh_token);
      if (s.expires_at) localStorage.setItem("bellaia_expiry", String(s.expires_at));
      if (d.user) localStorage.setItem("bellaia_user", JSON.stringify(d.user));
      document.cookie = "bellaia_acces=" + encodeURIComponent(s.access_token) + ";path=/;max-age=3600;samesite=strict" + (location.protocol === "https:" ? ";secure" : "");
      location.href = "/";
    } catch { setErreur("Connexion impossible pour le moment."); setCleCaptcha(k => k + 1); }
    finally { setEnvoi(false); setMdp(""); }
  }
  return (
    <main data-testid="maint-connexion" style={{ minHeight: "100dvh", background: C.fond, color: C.texte, font: "15px system-ui", display: "grid", placeItems: "center", padding: "calc(env(safe-area-inset-top,0px) + 24px) 16px calc(env(safe-area-inset-bottom,0px) + 24px)", boxSizing: "border-box" }}>
      <form onSubmit={connecter} style={{ width: "100%", maxWidth: 380, boxSizing: "border-box", background: C.carte, border: `1px solid ${C.ligne}`, borderRadius: 20, padding: 22, display: "grid", gap: 12 }}>
        <div style={{ font: "600 11px system-ui", letterSpacing: "0.22em", color: C.or, textAlign: "center" }}>BELLAÏA</div>
        <h1 style={{ margin: 0, font: "500 26px Georgia, serif", textAlign: "center" }}>Espace fondatrice</h1>
        <p style={{ margin: 0, color: C.doux, fontSize: 13.5, textAlign: "center" }}>L'application est en maintenance. Cette connexion permet uniquement à la fondatrice de reprendre la main.</p>
        <input data-testid="maint-email" type="email" autoComplete="username" required aria-label="Adresse e-mail" placeholder="Adresse e-mail" value={email} onChange={e => setEmail(e.target.value)} style={champ} />
        <input data-testid="maint-mdp" type="password" autoComplete="current-password" required aria-label="Mot de passe" placeholder="Mot de passe" value={mdp} onChange={e => setMdp(e.target.value)} style={champ} />
        <CaptchaTurnstile cle={cleCaptcha} onJeton={setCaptcha} />
        {erreur && <p data-testid="maint-erreur" role="alert" style={{ margin: 0, color: C.rose, fontSize: 13.5 }}>{erreur}</p>}
        <button data-testid="maint-valider" disabled={envoi} style={{ minHeight: 48, borderRadius: 999, border: `1px solid ${C.or}`, background: C.or, color: C.fond, font: "600 15px system-ui", cursor: "pointer" }}>{envoi ? "Connexion…" : "Se connecter"}</button>
        <a href="/" style={{ color: C.doux, fontSize: 13, textAlign: "center" }}>Retour</a>
      </form>
    </main>
  );
}
