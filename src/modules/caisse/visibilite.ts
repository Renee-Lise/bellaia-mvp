// Caisse (A2-7) : en développement et en entraînement uniquement. En PRODUCTION, l'écran Caisse n'est ni affiché
// dans la navigation, ni ouvrable à la voix, ni chargé, tant que la fondatrice n'a pas donné son GO
// (NEXT_PUBLIC_CAISSE_VISIBLE=1 posé sur Vercel à ce moment-là). Le courrier fiscal, lui, a sa propre page.
export function caisseVisible(): boolean {
  const env = process.env.NEXT_PUBLIC_ENVIRONNEMENT || process.env.NEXT_PUBLIC_VERCEL_ENV;
  return env !== "production" || process.env.NEXT_PUBLIC_CAISSE_VISIBLE === "1";
}
