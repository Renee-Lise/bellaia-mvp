// ═══════════════════════════════════════════════════════════
// Bellaïa Play — lecteur des jeux hébergés (règles pures, testées : tests/unit/t_jeux_lecteur.js).
// Le jeu tourne dans un cadre ISOLÉ (sandbox sans « allow-same-origin ») : il ne peut lire ni la session, ni le jeton,
// ni les données de Bellaïa. Sa sauvegarde (localStorage du jeu) est remplacée par un stockage relais : le jeu écrit,
// Bellaïa conserve sous une clé propre au jeu (bellaia_jeu_<id>) et la lui rend à l'ouverture suivante.
// ═══════════════════════════════════════════════════════════
export const PREFIXE_SAUVEGARDE = "bellaia_jeu_";
export const TAILLE_MAX_SAUVEGARDE = 1_000_000;

/** JSON sûr dans une balise <script> (pas de fermeture de balise possible). */
export const jsonSur = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

export function relaisStockage(id: string, sauvegarde: Record<string, string>): string {
  return `<script>(function(){var ID=${jsonSur(id)},m=${jsonSur(sauvegarde)}||{};function e(k,v){try{parent.postMessage({bellaiaJeu:ID,cle:String(k),valeur:v},"*")}catch(x){}}
var s={getItem:function(k){k=String(k);return Object.prototype.hasOwnProperty.call(m,k)?m[k]:null},setItem:function(k,v){k=String(k);m[k]=String(v);e(k,m[k])},removeItem:function(k){k=String(k);delete m[k];e(k,null)},clear:function(){Object.keys(m).forEach(function(k){s.removeItem(k)})},key:function(i){return Object.keys(m)[i]||null}};
Object.defineProperty(s,"length",{get:function(){return Object.keys(m).length}});
window.__bellaiaStockage=s;
window.addEventListener("click",function(ev){if(ev.defaultPrevented)return;var a=ev.target&&ev.target.closest?ev.target.closest("a[href^='#']"):null;if(!a)return;ev.preventDefault();var h=a.getAttribute("href");if(h&&h!=="#")location.hash=h;});window.__bellaiaSession={getItem:function(){return null},setItem:function(){},removeItem:function(){},clear:function(){},key:function(){return null},length:0};})();</script>`;
}

/** Les appels au stockage du navigateur (interdit dans un cadre isolé) sont dirigés vers le relais de Bellaïa.
 *  La transformation a lieu à l'ouverture : l'original enregistré n'est jamais modifié. */
export function redirigerStockage(html: string): string {
  return html.replace(/\blocalStorage\b/g, "__bellaiaStockage").replace(/\bsessionStorage\b/g, "__bellaiaSession");
}

/** Injecte le relais juste après la première balise <head> (le document reste en mode standard). */
/** Éléments du jeu masqués dans Bellaïa (fonctions qui ne marchent que dans claude.ai, comme le jeu en ligne de l'Odyssée). */
export const MASQUES: Record<string, string[]> = { odyssee_guyanaise: ["#b-ligne"] };

export function preparerJeu(brut: string, id: string, sauvegarde: Record<string, string> = {}): string {
  const css = (MASQUES[id] || []).length ? `<style>${MASQUES[id].join(",")}{display:none!important}</style>` : "";
  const relais = relaisStockage(id, sauvegarde) + css; const html = redirigerStockage(brut);
  const m = /<head[^>]*>/i.exec(html);
  if (m) return html.slice(0, m.index + m[0].length) + relais + html.slice(m.index + m[0].length);
  const d = /<!doctype[^>]*>/i.exec(html);
  return d ? html.slice(0, d.index + d[0].length) + relais + html.slice(d.index + d[0].length) : relais + html;
}

/** Message de sauvegarde valide pour ce jeu ? (la source du message est vérifiée en plus par l'écran). */
export function messageSauvegarde(data: any, id: string): { cle: string; valeur: string | null } | null {
  if (!data || typeof data !== "object" || data.bellaiaJeu !== id || typeof data.cle !== "string" || data.cle.length > 200) return null;
  if (data.valeur !== null && typeof data.valeur !== "string") return null;
  return { cle: data.cle, valeur: data.valeur };
}

export function appliquerSauvegarde(stock: Record<string, string>, msg: { cle: string; valeur: string | null }): Record<string, string> | null {
  const n = { ...stock }; if (msg.valeur === null) delete n[msg.cle]; else n[msg.cle] = msg.valeur;
  return JSON.stringify(n).length > TAILLE_MAX_SAUVEGARDE ? null : n;
}

export async function empreinteTexte(t: string): Promise<string> {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return Array.from(new Uint8Array(h)).map(b => b.toString(16).padStart(2, "0")).join("");
}
