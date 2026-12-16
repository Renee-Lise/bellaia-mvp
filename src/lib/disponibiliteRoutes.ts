// Disponibilité — classement des chemins et page de maintenance autonome (règles pures, testées : t_disponibilite_service.js).
// La page est du HTML complet généré sans base de données ni React : elle reste affichable si la base est indisponible.
import type { Decision } from "./disponibiliteService";

export type Classement = { pole: string | null; fonction: string | null; essentiel: boolean; lecture: boolean; api: boolean };

/** Traitements essentiels jamais coupés : confirmations de paiement légitimes (webhooks), tâches planifiées (sauvegardes,
 *  rappels), santé et version, connexion (pour que la fondatrice puisse toujours se connecter), page de maintenance. */
const ESSENTIELS = [/^\/api\/(payments\/sumup\/webhook|webhooks\/sumup|paiement\/stripe-webhook|boutique\/webhook)\b/, /^\/api\/payments\/sumup\/verify-status\b/,
  /^\/api\/cron\//, /^\/api\/guardian\b/, /^\/api\/version\b/, /^\/api\/auth\/(login|logout)\b/, /^\/maintenance\b/, /^\/_next\//, /^\/(favicon|icons?|manifest|robots|sw\.js|apple-touch)/];
const FONCTIONS: [RegExp, string, string | null][] = [
  [/^\/api\/(boutique\/commander|bsh\/commandes)/, "commandes", "BSH"], [/^\/api\/food\/commandes/, "commandes", "FOOD"],
  [/^\/api\/(payments|paiement|paiements)\//, "paiements", null], [/^\/api\/bsh-experiences\/billets/, "reservations", "BSH"],
  [/^\/api\/bsh\/(parties|jeux)\//, "jeux", "BSH"], [/^\/api\/(boutique\/(obtenir|telecharger)|pedago)\b/, "livres", "EDITIONS"],
  [/^\/api\/auth\/signup\b/, "inscriptions", null], [/^\/api\/(push|notifications)\b/, "messagerie", null], [/^\/api\/bsh-members\//, "communaute", "BSH"],
];
const POLES_CHEMIN: [RegExp, string][] = [[/^\/api\/bsh/, "BSH"], [/^\/api\/food/, "FOOD"], [/^\/api\/pedago/, "EDITIONS"]];

export function classerChemin(chemin: string, methode: string): Classement {
  const lecture = ["GET", "HEAD", "OPTIONS"].includes(methode.toUpperCase());
  const api = chemin.startsWith("/api/");
  if (ESSENTIELS.some(r => r.test(chemin))) return { pole: null, fonction: null, essentiel: true, lecture, api };
  const f = FONCTIONS.find(([r]) => r.test(chemin));
  const p = f?.[2] || POLES_CHEMIN.find(([r]) => r.test(chemin))?.[1] || null;
  return { pole: p, fonction: f?.[1] || null, essentiel: false, lecture, api };
}

const esc = (s: string) => String(s || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

/** Page de maintenance complète (bleu nuit, champagne, ivoire, rose poudré ; clair et sombre ; iPhone). Aucune information interne. */
export function pageMaintenanceHTML(d: Pick<Decision, "titre" | "texte" | "reouverture" | "signature" | "situation">): string {
  const paras = esc(d.texte).split(/\n\n+/).map(p => `<p>${p.replace(/\n/g, "<br>")}</p>`).join("");
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex"><title>Bellaïa — ${esc(d.titre)}</title>
<style>
:root{--fond:#0e1229;--fond2:#1d2446;--or:#dec796;--texte:#f8f3ea;--doux:rgba(248,243,234,.7);--rose:#e9c6cb}
@media (prefers-color-scheme:light){:root{--fond:#f8f3ea;--fond2:#efe4d3;--or:#8a6d34;--texte:#0e1229;--doux:rgba(14,18,41,.68);--rose:#b9727d}}
*{box-sizing:border-box}html,body{margin:0;min-height:100%}
body{min-height:100dvh;display:grid;place-items:center;background:radial-gradient(120% 70% at 50% -10%,var(--fond2),var(--fond) 62%);color:var(--texte);
font:16px/1.6 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,Helvetica,Arial,sans-serif;padding:calc(env(safe-area-inset-top) + 32px) 22px calc(env(safe-area-inset-bottom) + 32px)}
main{max-width:520px;text-align:center}
.sceau{width:64px;height:64px;margin:0 auto 22px;border-radius:50%;border:1px solid var(--or);display:grid;place-items:center;color:var(--or);animation:respire 4s ease-in-out infinite}
@keyframes respire{0%,100%{opacity:.75;transform:scale(1)}50%{opacity:1;transform:scale(1.04)}}
@media (prefers-reduced-motion:reduce){.sceau{animation:none}}
.marque{font:600 11px/1 -apple-system,sans-serif;letter-spacing:.28em;color:var(--or)}
h1{font:500 32px/1.15 "Cormorant Garamond","Playfair Display",Georgia,serif;margin:14px 0 18px}
p{color:var(--doux);margin:0 0 14px}.reouverture{color:var(--rose);font-weight:500}
.signature{margin-top:26px;font:italic 17px Georgia,serif;color:var(--or)}
.acces{display:inline-block;margin-top:30px;font-size:12px;color:var(--doux);text-decoration:underline;min-height:44px;line-height:44px}
</style></head><body><main data-situation="${esc(d.situation)}">
<div class="sceau" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M12 3.5c.6 3.9 2.6 5.9 6.5 6.5-3.9.6-5.9 2.6-6.5 6.5-.6-3.9-2.6-5.9-6.5-6.5 3.9-.6 5.9-2.6 6.5-6.5Z"/></svg></div>
<div class="marque">BELLAÏA</div><h1>${esc(d.titre)}</h1>${paras}
${d.reouverture ? `<p class="reouverture">Réouverture prévue : ${esc(d.reouverture)}.</p>` : ""}
<div class="signature">${esc(d.signature)}</div>
<a class="acces" href="#" id="acces">Espace fondatrice</a></main>
<script>document.getElementById("acces").addEventListener("click",function(e){e.preventDefault();try{var t=localStorage.getItem("bellaia_token"),x=Number(localStorage.getItem("bellaia_expiry")||0);if(t&&(!x||x>Date.now()/1000+60)){document.cookie="bellaia_acces="+encodeURIComponent(t)+";path=/;max-age=3600;samesite=strict"+(location.protocol==="https:"?";secure":"");location.href="/";}else{location.href="/maintenance/connexion";}}catch(_){location.href="/maintenance/connexion";}});</script>
</body></html>`;
}
