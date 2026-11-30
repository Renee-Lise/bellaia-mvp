// ═══════════════════════════════════════════════════════════
// Sélection du moteur de production (Atelier créatif / Bella'Studio Éditions).
// État RELEVÉ le 30/11/2026 (aucun achat, aucun abonnement) — à remettre à jour à chaque vérification.
// La sélection ne déclenche JAMAIS de dépense : un moteur payant non autorisé est proposé, pas utilisé.
// Testé : tests/unit/t_moteurs_creation.js
// ═══════════════════════════════════════════════════════════

export type NatureContenu = "illustration_couleur" | "coloriage_trait" | "mise_en_page_pdf" | "visuel_reseaux" | "voix_off" | "video_courte" | "montage_video" | "vectoriel_logo";
export type Qualite = "brouillon" | "standard" | "premium";
export type Disponibilite = "disponible" | "credits_epuises" | "payant_a_autoriser" | "non_connecte" | "non_installe";

export type Moteur = {
  id: string; nom: string; natures: NatureContenu[]; qualite_max: Qualite;
  disponibilite: Disponibilite; cout: "gratuit" | "quota_inclus" | "credits" | "paiement_a_l_usage";
  droits_commerciaux: "complets" | "selon_conditions" | "a_verifier";
  formats: string[]; deterministe: boolean; note: string; verifie_le: string;
};

export const MOTEURS: Moteur[] = [
  { id: "svg_python", nom: "Python + SVG (génération vectorielle)", natures: ["coloriage_trait", "vectoriel_logo", "mise_en_page_pdf"], qualite_max: "standard", disponibilite: "disponible", cout: "gratuit",
    droits_commerciaux: "complets", formats: ["svg", "png", "pdf"], deterministe: true, verifie_le: "2026-11-30",
    note: "Tracés originaux, reproductibles, à l'échelle exacte ; style géométrique, moins « dessiné à la main » qu'un illustrateur ou un modèle d'image." },
  { id: "imagemagick_pil", nom: "ImageMagick / Pillow", natures: ["mise_en_page_pdf", "visuel_reseaux"], qualite_max: "standard", disponibilite: "disponible", cout: "gratuit",
    droits_commerciaux: "complets", formats: ["png", "jpg", "pdf"], deterministe: true, verifie_le: "2026-11-30", note: "Assemblage, recadrage, conversion, planches d'impression (300 dpi)." },
  { id: "ffmpeg", nom: "FFmpeg", natures: ["montage_video"], qualite_max: "premium", disponibilite: "disponible", cout: "gratuit",
    droits_commerciaux: "complets", formats: ["mp4", "webm", "gif"], deterministe: true, verifie_le: "2026-11-30", note: "Montage, sous-titres incrustés, formats verticaux ; ne crée pas d'images." },
  { id: "remotion", nom: "Remotion", natures: ["video_courte", "montage_video"], qualite_max: "premium", disponibilite: "non_installe", cout: "gratuit",
    droits_commerciaux: "a_verifier", formats: ["mp4"], deterministe: true, verifie_le: "2026-11-30",
    note: "Non installé dans le projet ; licence d'entreprise payante au-delà d'un seuil d'effectif (conditions Remotion à vérifier avant usage commercial)." },
  { id: "canva", nom: "Canva (connecteur)", natures: ["illustration_couleur", "coloriage_trait", "visuel_reseaux", "mise_en_page_pdf"], qualite_max: "premium", disponibilite: "disponible", cout: "quota_inclus",
    droits_commerciaux: "selon_conditions", formats: ["png", "jpg", "pdf"], deterministe: false, verifie_le: "2026-11-30",
    note: "Génération d'images et mise en page dans le quota du compte Canva ; usage commercial selon les conditions de Canva pour le contenu généré." },
  { id: "picsart", nom: "Picsart (connecteur)", natures: ["illustration_couleur", "visuel_reseaux", "montage_video"], qualite_max: "premium", disponibilite: "credits_epuises", cout: "credits",
    droits_commerciaux: "selon_conditions", formats: ["png", "jpg", "mp4"], deterministe: false, verifie_le: "2026-11-30", note: "0 crédit ; renouvellement du quota du plan annoncé le 02/12/2026." },
  { id: "syzel", nom: "SYZEL (connecteur)", natures: ["illustration_couleur", "coloriage_trait", "video_courte"], qualite_max: "premium", disponibilite: "credits_epuises", cout: "credits",
    droits_commerciaux: "selon_conditions", formats: ["png", "mp4"], deterministe: false, verifie_le: "2026-11-30", note: "Plan gratuit, 0 crédit ; abonnement non souscrit (décision de la fondatrice)." },
  { id: "elevenlabs", nom: "ElevenLabs (connecteur)", natures: ["voix_off", "illustration_couleur", "video_courte"], qualite_max: "premium", disponibilite: "payant_a_autoriser", cout: "paiement_a_l_usage",
    droits_commerciaux: "selon_conditions", formats: ["mp3", "wav", "png", "mp4"], deterministe: false, verifie_le: "2026-11-30",
    note: "Compte à paiement à l'usage : chaque génération peut être facturée ; utilisation uniquement après accord." },
  { id: "gpt_image", nom: "GPT Image (OpenAI)", natures: ["illustration_couleur", "coloriage_trait"], qualite_max: "premium", disponibilite: "non_connecte", cout: "paiement_a_l_usage",
    droits_commerciaux: "selon_conditions", formats: ["png"], deterministe: false, verifie_le: "2026-11-30", note: "Aucun connecteur ni clé dans Bellaïa ; usage via le compte ChatGPT de la fondatrice uniquement, hors de l'application." },
  { id: "gemini", nom: "Gemini / Nano Banana (Google)", natures: ["illustration_couleur", "coloriage_trait"], qualite_max: "premium", disponibilite: "non_connecte", cout: "paiement_a_l_usage",
    droits_commerciaux: "selon_conditions", formats: ["png"], deterministe: false, verifie_le: "2026-11-30", note: "Aucun connecteur ni clé configurés." },
];

const RANG: Record<Qualite, number> = { brouillon: 0, standard: 1, premium: 2 };

export type Demande = { nature: NatureContenu; qualite: Qualite; commercial: boolean; format: string; budget_autorise: boolean; reproductible?: boolean };
export type Proposition = { moteur: Moteur; utilisable: boolean; raison: string };

/** Classe les moteurs pour une demande. Un moteur n'est « utilisable » que s'il ne crée aucune dépense non autorisée. */
export function choisirMoteur(d: Demande, moteurs: Moteur[] = MOTEURS): { choix: Proposition | null; alternatives: Proposition[] } {
  const props: Proposition[] = moteurs.filter(m => m.natures.includes(d.nature) && m.formats.includes(d.format)).map(m => {
    if (m.disponibilite === "non_connecte" || m.disponibilite === "non_installe") return { moteur: m, utilisable: false, raison: m.disponibilite === "non_installe" ? "non installé" : "non connecté à Bellaïa" };
    if (m.disponibilite === "credits_epuises") return { moteur: m, utilisable: false, raison: "crédits épuisés (aucun achat sans autorisation)" };
    if (m.disponibilite === "payant_a_autoriser" && !d.budget_autorise) return { moteur: m, utilisable: false, raison: "payant : autorisation de la fondatrice nécessaire" };
    if (d.commercial && m.droits_commerciaux === "a_verifier") return { moteur: m, utilisable: false, raison: "droits commerciaux à vérifier" };
    if (d.reproductible && !m.deterministe) return { moteur: m, utilisable: false, raison: "résultat non reproductible" };
    if (RANG[m.qualite_max] < RANG[d.qualite]) return { moteur: m, utilisable: true, raison: "qualité inférieure à la demande : à valider" };
    return { moteur: m, utilisable: true, raison: "compatible" };
  });
  const score = (p: Proposition) => (p.utilisable ? 100 : 0) + (p.raison === "compatible" ? 20 : 0) + (p.moteur.droits_commerciaux === "complets" ? 6 : 0)
    + (p.moteur.cout === "gratuit" ? 4 : p.moteur.cout === "quota_inclus" ? 3 : 0) + RANG[p.moteur.qualite_max];
  const tri = props.sort((a, b) => score(b) - score(a));
  const choix = tri.find(p => p.utilisable) || null;
  return { choix, alternatives: tri.filter(p => p !== choix) };
}
