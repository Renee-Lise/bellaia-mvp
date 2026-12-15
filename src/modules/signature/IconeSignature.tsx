// Bellaïa Signature — icônes vectorielles homogènes (24×24, trait 1,5 px, extrémités arrondies). Aucun émoji.
import React from "react";

const TRACES: Record<string, string> = {
  accueil: "M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1v-8.5Z",
  poles: "M4.5 4.5h6v6h-6zM13.5 4.5h6v6h-6zM4.5 13.5h6v6h-6zM13.5 13.5h6v6h-6z",
  bellaia: "M12 3.5c.6 3.9 2.6 5.9 6.5 6.5-3.9.6-5.9 2.6-6.5 6.5-.6-3.9-2.6-5.9-6.5-6.5 3.9-.6 5.9-2.6 6.5-6.5ZM18.5 15.5c.3 1.6 1 2.3 2.5 2.5-1.5.3-2.2 1-2.5 2.5-.3-1.5-1-2.2-2.5-2.5 1.5-.2 2.2-.9 2.5-2.5Z",
  fichiers: "M3.5 7a1.5 1.5 0 0 1 1.5-1.5h4.2l2 2.2H19a1.5 1.5 0 0 1 1.5 1.5V17a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 17V7Z",
  compte: "M12 12a3.8 3.8 0 1 0 0-7.6 3.8 3.8 0 0 0 0 7.6Zm-7 8c.8-3.4 3.6-5.3 7-5.3s6.2 1.9 7 5.3",
  import: "M12 3.5v10m0 0 3.8-3.8M12 13.5 8.2 9.7M4 14.5v3A2.5 2.5 0 0 0 6.5 20h11a2.5 2.5 0 0 0 2.5-2.5v-3",
  pilotage: "M4 19.5h16M6.5 16v-4.5M11 16V8M15.5 16v-6M20 16V5.5",
  organisation: "M5 6.5h14v13H5zM5 10.5h14M9 4v4M15 4v4M8.5 14.5l2 2 4-4",
  creation: "M4.5 19.5 6 14 15.5 4.5a2.1 2.1 0 0 1 3 3L9 17l-4.5 2.5ZM13.5 6.5l3 3",
  jeux: "M7.5 8.5h9a4 4 0 0 1 3.9 4.9l-.7 3a2.2 2.2 0 0 1-3.8 1L14 15.5h-4l-1.9 1.9a2.2 2.2 0 0 1-3.8-1l-.7-3A4 4 0 0 1 7.5 8.5ZM8 11v3M6.5 12.5h3M15.5 12h.01M17 13.5h.01",
  automatisations: "M19 8.5A7.5 7.5 0 0 0 5.6 7M5 15.5A7.5 7.5 0 0 0 18.4 17M18.8 4v4.5h-4.5M5.2 20v-4.5h4.5",
  cloche: "M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5l1.5-1.5ZM10 20a2 2 0 0 0 4 0",
  micro: "M12 3.5a2.8 2.8 0 0 1 2.8 2.8v5.4a2.8 2.8 0 0 1-5.6 0V6.3A2.8 2.8 0 0 1 12 3.5ZM6.5 11.5a5.5 5.5 0 0 0 11 0M12 17v3.5",
  envoyer: "M4.5 12 19.5 4.5 15 19.5l-3-6-7.5-1.5ZM12 13.5l7.5-9",
  chevron: "M9.5 6l6 6-6 6",
  retour: "M14.5 6l-6 6 6 6",
  fermer: "M6.5 6.5l11 11M17.5 6.5l-11 11",
  lien: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  document: "M7 3.5h6.5L18 8v12.5H7zM13.5 3.5V8H18M9.5 12.5h6M9.5 16h6",
  image: "M4.5 5.5h15v13h-15zM4.5 15.5l4-4 3.5 3.5 2.5-2.5 5 5M15 9.5h.01",
  video: "M4 6.5h11v11H4zM15 10.5l5-3v9l-5-3",
  audio: "M9 17.5V6l10-2v11.5M9 17.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm10-2a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z",
  idee: "M9 17.5h6M10 20.5h4M12 3.5a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.9V17h5v-.7c0-.8.4-1.5 1-1.9A6 6 0 0 0 12 3.5Z",
  archive: "M4 5h16v4H4zM5.5 9v10h13V9M10 13h4",
  verrou: "M7.5 11V8a4.5 4.5 0 0 1 9 0v3M6 11h12v9H6z",
  coche: "M5 12.5l4.5 4.5L19 7",
  liste: "M9 7h11M9 12h11M9 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01",
  etiquette: "M3.5 12.5v-8h8l9 9-8 8-9-9ZM8 8h.01",
  boite: "M4 7.5 12 4l8 3.5v9L12 20l-8-3.5v-9ZM4 7.5l8 3.5 8-3.5M12 11v9",
  message: "M4.5 5.5h15v10h-9l-4.5 4v-4h-1.5z",
  livre: "M5 5.5A2.5 2.5 0 0 1 7.5 3H19v15H7.5A2.5 2.5 0 0 0 5 20.5v-15Zm0 15A2.5 2.5 0 0 1 7.5 18H19",
  etoile: "M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6L12 4Z",
  recherche: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.5 15.5 20 20",
  reglages: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.4-2.3 1a7 7 0 0 0-2-1.2L14.2 3h-4.4l-.4 2.7a7 7 0 0 0-2 1.2l-2.3-1-2 3.4 2 1.5a7 7 0 0 0 0 2.4l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 2 1.2l.4 2.7h4.4l.4-2.7a7 7 0 0 0 2-1.2l2.3 1 2-3.4-2-1.5c.1-.4.1-.8.1-1.2Z",
  oeil: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Zm9.5 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  jouer: "M7.5 5v14l11-7-11-7Z",
  sortie: "M14 4.5h4.5v15H14M10 8l-4 4 4 4M6 12h9",
  plus: "M12 5v14M5 12h14",
  alerte: "M12 4 21 19.5H3L12 4ZM12 10v4.5M12 17h.01",
  soleil: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4",
  lune: "M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10Z",
};

export function IconeSignature({ nom, taille = 22, couleur = "currentColor", epaisseur = 1.5, titre }: { nom: string; taille?: number; couleur?: string; epaisseur?: number; titre?: string }) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke={couleur} strokeWidth={epaisseur} strokeLinecap="round" strokeLinejoin="round" aria-hidden={titre ? undefined : true} role={titre ? "img" : undefined} style={{ flex: "none", display: "block" }}>
      {titre ? <title>{titre}</title> : null}
      <path d={TRACES[nom] || TRACES.etoile} />
    </svg>
  );
}

/** Palette Signature : bleu nuit profond, doré champagne, blanc ivoire, rose poudré. */
export const SIG = {
  nuit: "#0e1229", nuit2: "#151a36", nuit3: "#1d2446", ligne: "rgba(222,199,150,0.18)", ligneForte: "rgba(222,199,150,0.42)",
  or: "#dec796", orFonce: "#b89a5e", ivoire: "#f8f3ea", doux: "rgba(248,243,234,0.64)", tresDoux: "rgba(248,243,234,0.42)", rose: "#e9c6cb", roseFonce: "#c98f98",
  serif: "'Cormorant Garamond', 'Playfair Display', Georgia, serif", sans: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  ombre: "0 1px 0 rgba(255,255,255,0.04) inset, 0 12px 32px rgba(0,0,0,0.28)",
} as const;
