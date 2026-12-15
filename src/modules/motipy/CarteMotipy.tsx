// Mo Ti-Péyi — rendu vectoriel d'une carte de la série 1 (format carte à jouer 63 × 88 mm, viewBox 630 × 880).
// `mini` : pastille de jeu (couleur + dessin, sans texte) pour les boutons tactiles. Données : ./cartesSerie1.ts
import React from "react";
import { ICONES, familleDe, couperLignes, serieDe, type CarteSerie } from "./cartesSerie1";

const POLICE = "'Baloo 2', 'Nunito', system-ui, -apple-system, sans-serif";

export function IconeCarte({ c, couleur, epaisseur = 9 }: { c: CarteSerie; couleur: string; epaisseur?: number }) {
  const i = ICONES[c.icone];
  return (
    <g transform={c.rotation ? `rotate(${c.rotation} 50 50)` : undefined}>
      {i.pleins.map((d, k) => <path key={"p" + k} d={d} fill={couleur} strokeLinejoin="round" stroke={couleur} strokeWidth={2} />)}
      {i.traits.map((d, k) => <path key={"t" + k} d={d} fill="none" stroke={couleur} strokeWidth={epaisseur} strokeLinecap="round" strokeLinejoin="round" />)}
      {(i.clairs || []).map((d, k) => <path key={"c" + k} d={d} fill="#ffffff" opacity={0.85} />)}
    </g>
  );
}

export default function CarteMotipy({ carte, largeur = 189, mini = false }: { carte: CarteSerie; largeur?: number | string; mini?: boolean }) {
  const f = familleDe(carte.famille);
  if (mini) return (
    <svg viewBox="0 0 100 100" width={largeur} height={largeur} role="img" aria-label={carte.titre} data-carte={carte.id} style={{ display: "block" }}>
      <rect x="2" y="2" width="96" height="96" rx="20" fill={f.couleur} />
      <rect x="9" y="9" width="82" height="82" rx="15" fill="#fffdf7" />
      <g transform="translate(18 18) scale(.64)"><IconeCarte c={carte} couleur={f.fonce} /></g>
      {carte.nombre && <g><circle cx="80" cy="22" r="15" fill={f.couleur} stroke="#fffdf7" strokeWidth="3" /><text x="80" y="28.5" textAnchor="middle" fontSize="18" fontWeight="800" fill="#fff" fontFamily={POLICE}>{carte.nombre}</text></g>}
    </svg>
  );
  const lignes = couperLignes(carte.consigne, 24);
  return (
    <svg viewBox="0 0 630 880" width={largeur} role="img" aria-label={`${f.nom} : ${carte.titre}. ${carte.consigne}`} data-carte={carte.id} style={{ display: "block", height: "auto" }}>
      <defs>
        <linearGradient id={`g-${carte.id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={f.couleur} /><stop offset="1" stopColor={f.fonce} /></linearGradient>
      </defs>
      <rect x="0" y="0" width="630" height="880" rx="38" fill={`url(#g-${carte.id})`} />
      <rect x="22" y="22" width="586" height="836" rx="28" fill={f.clair} />
      <rect x="22" y="22" width="586" height="104" rx="28" fill={f.couleur} /><rect x="22" y="96" width="586" height="30" fill={f.couleur} />
      <text x="58" y="90" fontSize="40" fontWeight="800" letterSpacing="3" fill="#fff" fontFamily={POLICE}>{f.nom.toUpperCase()}</text>
      {carte.niveaux.map((n, k) => <g key={n} transform={`translate(${560 - (carte.niveaux.length - 1 - k) * 62} 74)`}><circle r="26" fill="#fff" opacity=".95" /><text y="10" textAnchor="middle" fontSize="26" fontWeight="800" fill={f.fonce} fontFamily={POLICE}>{n}</text></g>)}
      {/* médaillon */}
      <circle cx="315" cy="380" r="200" fill="#fff" />
      <circle cx="315" cy="380" r="200" fill="none" stroke={f.couleur} strokeWidth="12" />
      <circle cx="315" cy="380" r="178" fill="none" stroke={f.couleur} strokeWidth="3" strokeDasharray="6 12" opacity=".6" />
      <g transform="translate(165 230) scale(3)"><IconeCarte c={carte} couleur={f.fonce} /></g>
      {carte.nombre && <g><circle cx="500" cy="210" r="66" fill={f.couleur} stroke="#fff" strokeWidth="10" /><text x="500" y="234" textAnchor="middle" fontSize="72" fontWeight="800" fill="#fff" fontFamily={POLICE}>×{carte.nombre}</text></g>}
      <text x="315" y="660" textAnchor="middle" fontSize="56" fontWeight="800" fill={f.fonce} fontFamily={POLICE}>{carte.titre}</text>
      {lignes.slice(0, 3).map((l, k) => <text key={k} x="315" y={716 + k * 42} textAnchor="middle" fontSize="33" fill="#2b2b2b" fontFamily={POLICE}>{l}</text>)}
      <text x="58" y="836" fontSize="22" fill={f.fonce} opacity=".8" fontFamily={POLICE}>Mo Ti-Péyi · Série {serieDe(carte)}</text>
      <text x="572" y="836" textAnchor="end" fontSize="22" fill={f.fonce} opacity=".8" fontFamily={POLICE}>{carte.id}</text>
    </svg>
  );
}

/** Dos de carte (identique pour toutes) : motif feuilles et colibri stylisé, original. */
export function DosCarte({ largeur = 189 }: { largeur?: number | string }) {
  return (
    <svg viewBox="0 0 630 880" width={largeur} role="img" aria-label="Dos de carte Mo Ti-Péyi" style={{ display: "block", height: "auto" }}>
      <rect width="630" height="880" rx="38" fill="#0f5f51" />
      <rect x="22" y="22" width="586" height="836" rx="28" fill="none" stroke="#c9a96e" strokeWidth="6" />
      {Array.from({ length: 6 }).flatMap((_, y) => Array.from({ length: 4 }).map((__, x) => <path key={`${x}-${y}`} d="M0 0 C 20 -30, 50 -30, 60 0 C 50 30, 20 30, 0 0 Z" fill="#1fa58c" opacity=".35" transform={`translate(${80 + x * 140 + (y % 2) * 70} ${120 + y * 130}) rotate(${(x + y) % 2 ? 35 : -35})`} />))}
      <circle cx="315" cy="440" r="150" fill="#0f5f51" stroke="#c9a96e" strokeWidth="6" />
      <g transform="translate(315 440) scale(4)">
        <path d="M-2 -6 C -26 -34, -40 -20, -30 -4 C -22 4, -10 0, -2 -6 Z" fill="#7fd3c4" />
        <ellipse cx="0" cy="2" rx="17" ry="12" fill="#1fa58c" /><ellipse cx="4" cy="6" rx="10" ry="7" fill="#e8f6ee" />
        <path d="M6 -2 C 10 6, 16 8, 18 4 C 16 -2, 10 -4, 6 -2 Z" fill="#e2456b" />
        <circle cx="12" cy="-8" r="9" fill="#1fa58c" /><circle cx="15" cy="-10" r="2.6" fill="#132a26" />
        <path d="M20 -8 L 40 -6 L 20 -5 Z" fill="#3b2b20" />
      </g>
      <text x="315" y="680" textAnchor="middle" fontSize="54" fontWeight="800" fill="#f5ecdb" fontFamily={POLICE}>Mo Ti-Péyi</text>
      <text x="315" y="728" textAnchor="middle" fontSize="28" fill="#c9a96e" fontFamily={POLICE} letterSpacing="4">CARTES DE PROGRAMMATION</text>
    </svg>
  );
}

// ── Pièces du plateau (dessins originaux, remplacent les émojis du prototype) ──
const piece = (taille: number, label: string, enfants: React.ReactNode) => <svg viewBox="-50 -50 100 100" width={taille} height={taille} role="img" aria-label={label} style={{ display: "block" }}>{enfants}</svg>;
export const PieceColibri = ({ taille = 40 }: { taille?: number }) => piece(taille, "Ti-Colibri", <g transform="scale(1.5) translate(-4 4)">
  <path d="M-2 -6 C -26 -34, -40 -20, -30 -4 C -22 4, -10 0, -2 -6 Z" fill="#7fd3c4" stroke="#2c7f73" strokeWidth="1.5" />
  <ellipse cx="0" cy="2" rx="17" ry="12" fill="#1fa58c" /><ellipse cx="4" cy="6" rx="10" ry="7" fill="#e8f6ee" />
  <path d="M6 -2 C 10 6, 16 8, 18 4 C 16 -2, 10 -4, 6 -2 Z" fill="#e2456b" /><circle cx="12" cy="-8" r="9" fill="#1fa58c" />
  <circle cx="15" cy="-10" r="2.6" fill="#132a26" /><path d="M20 -8 L 34 -6 L 20 -5 Z" fill="#3b2b20" /></g>);
export const PieceCarbet = ({ taille = 40 }: { taille?: number }) => piece(taille, "Le carbet", <g>
  <path d="M-42 -2 L0 -40 L42 -2 Z" fill="#c9a96e" stroke="#8a6a3a" strokeWidth="3" strokeLinejoin="round" />
  {[-24, -8, 8, 24].map(x => <path key={x} d={`M${x} -2 L${x * 0.2} -34`} stroke="#8a6a3a" strokeWidth="2" />)}
  <rect x="-30" y="-2" width="6" height="38" fill="#6e523c" /><rect x="24" y="-2" width="6" height="38" fill="#6e523c" />
  <rect x="-36" y="30" width="72" height="8" rx="3" fill="#8b5e34" /></g>);
export const PieceTronc = ({ taille = 40 }: { taille?: number }) => piece(taille, "Obstacle : tronc", <g>
  <rect x="-40" y="-14" width="80" height="30" rx="15" fill="#8a6a4f" stroke="#5c3b1e" strokeWidth="3" />
  <ellipse cx="32" cy="1" rx="10" ry="15" fill="#c9a074" stroke="#5c3b1e" strokeWidth="3" /><ellipse cx="32" cy="1" rx="4" ry="7" fill="none" stroke="#8a6a4f" strokeWidth="2" />
  <path d="M-30 -4 L10 -4 M-24 8 L16 8" stroke="#5c3b1e" strokeWidth="2" strokeLinecap="round" />
  <path d="M-12 -14 C -14 -30 0 -34 4 -22" fill="none" stroke="#3a9157" strokeWidth="4" strokeLinecap="round" /></g>);
export const PieceFruit = ({ taille = 40 }: { taille?: number }) => piece(taille, "Fruit à ramasser", <g>
  <path d="M-4 -26 C 22 -30 34 -6 26 14 C 18 34 -14 36 -26 18 C -36 2 -26 -22 -4 -26 Z" fill="#f29e38" stroke="#c2611a" strokeWidth="3" />
  <path d="M-10 -14 C -4 -20 6 -20 10 -16" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".6" fill="none" />
  <path d="M-2 -26 C -2 -34 2 -38 6 -40" stroke="#5c3b1e" strokeWidth="3" fill="none" strokeLinecap="round" />
  <path d="M4 -36 C 16 -44 28 -38 30 -30 C 20 -26 10 -28 4 -36 Z" fill="#3a9157" /></g>);
// Série 3 (15/12/2026) : crique et animaux de passage (dessins originaux)
export const PieceEau = ({ taille = 40 }: { taille?: number }) => piece(taille, "Crique : à sauter", <g>
  <rect x="-46" y="-46" width="92" height="92" rx="16" fill="#5fb3e0" />
  {[-20, 0, 20].map(y => <path key={y} d={`M-36 ${y} c8 -8 16 8 24 0 c8 -8 16 8 24 0 c8 -8 16 8 24 0`} fill="none" stroke="#e6f6ff" strokeWidth="4" strokeLinecap="round" />)}</g>);
export const PieceAnimal = ({ taille = 40, nom = "" }: { taille?: number; nom?: string }) => /tortue/i.test(nom)
  ? piece(taille, `Animal de passage : ${nom}`, <g>
    <path d="M30 6 C40 -2 48 2 46 10 C44 16 36 16 30 14 Z" fill="#a7c86a" stroke="#4f6b2a" strokeWidth="3" />
    <path d="M-26 20 l-6 14 l12 0 l4 -12 M18 20 l6 14 l12 0 l-4 -12" fill="#a7c86a" stroke="#4f6b2a" strokeWidth="3" strokeLinejoin="round" />
    <path d="M-40 20 C-40 -18 -18 -34 0 -34 C18 -34 40 -18 40 20 Z" fill="#7a5a2e" stroke="#3e2a12" strokeWidth="3" />
    <path d="M0 -30 L0 20 M-28 -6 L-12 6 L-12 20 M28 -6 L12 6 L12 20 M-12 6 L12 6" fill="none" stroke="#e7b83a" strokeWidth="3" /></g>)
  : piece(taille, `Animal de passage : ${nom || "agouti"}`, <g>
    <path d="M-40 14 C-40 -14 -10 -26 14 -20 C28 -16 36 -6 38 4 C40 14 30 22 14 22 L-30 22 C-36 22 -40 20 -40 14 Z" fill="#b5713a" stroke="#5c3b1e" strokeWidth="3" />
    <path d="M24 -16 C26 -30 36 -30 34 -16 Z" fill="#b5713a" stroke="#5c3b1e" strokeWidth="3" />
    <circle cx="28" cy="-6" r="3.5" fill="#1d1208" /><circle cx="40" cy="4" r="3" fill="#1d1208" />
    <path d="M-28 22 l-2 14 M-14 22 l0 14 M10 22 l2 14 M22 20 l4 14" stroke="#5c3b1e" strokeWidth="4" strokeLinecap="round" /></g>);
