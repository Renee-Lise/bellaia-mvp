import { ENVIRONNEMENT, texteBandeau } from "../lib/environnement";

// Bandeau permanent hors production (dans le flux de la page, il ne recouvre aucun bouton).
// La base est considérée comme celle de production tant qu'aucune base de test distincte n'est configurée.
export default function BandeauEnvironnement() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const baseProduction = url.includes("juewoennvtumkgbrbhme");
  const t = texteBandeau(ENVIRONNEMENT, baseProduction);
  if (!t) return null;
  return (
    <div role="note" aria-label="Environnement" data-test="bandeau-environnement" style={{ background: baseProduction ? "#7a1f12" : "#1d4a7a", color: "#fff", fontFamily: "system-ui, -apple-system, sans-serif", fontSize: 12, lineHeight: 1.4, padding: "6px 12px", paddingTop: "calc(6px + env(safe-area-inset-top))", textAlign: "center" }}>
      {t}
    </div>
  );
}
