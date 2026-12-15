// ═══════════════════════════════════════════════════════════
// Conservation sécurisée des documents originaux (PDF d'origine, modèles graphiques)
// Compartiment PRIVÉ existant « equipe-prive », dossier administratif/ : lecture et dépôt réservés à la
// fondatrice par les politiques en place (les autres comptes n'ont accès qu'à missions/<id>), aucune
// politique de modification ni de suppression : un original déposé ne peut plus être remplacé.
// Le fichier est rangé sous son empreinte SHA-256 : on ne dépose jamais deux fois le même original.
// ═══════════════════════════════════════════════════════════
import { SB_URL, SB_KEY, jeton } from "../events/eventsAtelierLib";

export const COMPARTIMENT_ORIGINAUX = "equipe-prive";
export const cheminOriginal = (sha256: string, ext = "pdf") => {
  if (!/^[0-9a-f]{64}$/.test(sha256) || !/^(pdf|docx|xlsx|jpg|png|heic|webp)$/.test(ext)) throw new Error("Empreinte ou format invalide");
  return `administratif/originaux/${sha256}.${ext}`;
};

/** Original conservé dans Bellaïa (null s'il n'a pas encore été déposé). Erreur réseau : exception (jamais « absent »). */
export async function lireOriginal(sha256: string): Promise<ArrayBuffer | null> {
  const r = await fetch(`${SB_URL}/storage/v1/object/authenticated/${COMPARTIMENT_ORIGINAUX}/${cheminOriginal(sha256)}`, {
    headers: { apikey: SB_KEY, Authorization: `Bearer ${await jeton()}` },
  });
  if (r.status === 400 || r.status === 404) return null;
  if (!r.ok) throw new Error(`Lecture de l'original impossible (${r.status}) : réessayez.`);
  return r.arrayBuffer();
}

/** Dépose l'original (une seule fois ; s'il existe déjà, rien n'est remplacé). */
export async function conserverOriginal(sha256: string, octets: ArrayBuffer | Uint8Array, ext = "pdf", mime = "application/pdf"): Promise<"depose" | "deja"> {
  const r = await fetch(`${SB_URL}/storage/v1/object/${COMPARTIMENT_ORIGINAUX}/${cheminOriginal(sha256, ext)}`, {
    method: "POST",
    headers: { apikey: SB_KEY, Authorization: `Bearer ${await jeton()}`, "Content-Type": mime, "x-upsert": "false" },
    body: new Blob([octets as unknown as BlobPart], { type: mime }),
  });
  if (r.ok) return "depose";
  const t = await r.text().catch(() => "");
  if (r.status === 409 || /already exists|Duplicate/i.test(t)) return "deja";
  throw new Error(`Conservation de l'original impossible (${r.status}).`);
}
