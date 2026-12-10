// Import Studio — boîte de dépôt partagée (écran Import Studio et conversation avec Bellaïa).
// Seule la liste (noms, classement, notes) est gardée sur l'appareil ; jamais le contenu des fichiers.
export const CLE_BOITE = "bellaia_import_studio_v1";
export function lireBoite(stock: Pick<Storage, "getItem"> | null): any[] { try { const v = JSON.parse(stock?.getItem(CLE_BOITE) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } }
export function deposerDansBoite(stock: Pick<Storage, "getItem" | "setItem"> | null, elements: any[]): void {
  try { stock?.setItem(CLE_BOITE, JSON.stringify([...elements, ...lireBoite(stock)].slice(0, 300))); } catch { /* stockage plein */ }
}
