// Transmission de la session au contrôle serveur de la maintenance (cookie « bellaia_acces »).
// Sans lui, un chargement de page ne porte pas la session (seuls les appels d'API envoient l'en-tête Authorization) :
// la fondatrice serait vue comme une visiteuse dès qu'une fermeture vise les visiteurs.
// Même jeton que celui déjà conservé par l'application ; durée = validité du jeton ; SameSite=Strict ; Secure en HTTPS.
// Le serveur ne fait jamais confiance au cookie seul : il revérifie le jeton auprès de la base à chaque identification.
export function transmettreSessionAuServeur(jeton: string | null | undefined, expireA?: number | string | null) {
  if (typeof document === "undefined" || !jeton) return;
  const fin = Number(expireA || 0); const duree = fin ? Math.max(60, Math.floor(fin - Date.now() / 1000)) : 3600;
  document.cookie = `bellaia_acces=${encodeURIComponent(jeton)};path=/;max-age=${Math.min(duree, 86400)};samesite=strict${location.protocol === "https:" ? ";secure" : ""}`;
}
export function effacerSessionServeur() {
  if (typeof document === "undefined") return;
  document.cookie = `bellaia_acces=;path=/;max-age=0;samesite=strict${location.protocol === "https:" ? ";secure" : ""}`;
}
