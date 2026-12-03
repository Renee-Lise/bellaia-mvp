// ═══════════════════════════════════════════════════════════
// Bellaïa Voice Studio — moteurs interchangeables et capacités réelles de l'appareil (règles pures, testées).
// Aucune supposition : chaque capacité est DÉTECTÉE sur l'appareil. Une capacité détectée mais non encore essayée
// sur un appareil physique reste « expérimentale ». Aucun moteur payant n'est sélectionnable sans autorisation
// explicite de la fondatrice (budget 0 €).
// ═══════════════════════════════════════════════════════════

export type StatutFonction = "operationnel" | "experimental" | "indisponible";
export const LIBELLE_STATUT: Record<StatutFonction, string> = { operationnel: "Opérationnel", experimental: "Expérimental", indisponible: "Indisponible" };

export type Capacites = {
  plateforme: "ios" | "android" | "ordinateur" | "inconnue";
  pwaInstallee: boolean;
  enLigne: boolean;
  reconnaissance: { presente: boolean; prefixe: "standard" | "webkit" | null };
  enregistrement: { present: boolean; formats: string[] };
  synthese: { presente: boolean; voixFr: number };
  micro: boolean;   // navigator.mediaDevices.getUserMedia
};

/** Détection à partir d'un objet de type window (injecté : testable sans navigateur). */
export function detecter(w: any): Capacites {
  const nav = w?.navigator || {}; const ua = String(nav.userAgent || "");
  const plateforme = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && (nav.maxTouchPoints || 0) > 1) ? "ios" : /Android/.test(ua) ? "android" : ua ? "ordinateur" : "inconnue";
  let pwa = false; try { pwa = nav.standalone === true || !!w.matchMedia?.("(display-mode: standalone)")?.matches; } catch {}
  const MR = w?.MediaRecorder; const formats: string[] = [];
  if (MR) for (const f of ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus", "audio/webm"]) { try { if (!MR.isTypeSupported || MR.isTypeSupported(f)) formats.push(f); } catch {} }
  let voixFr = 0; try { voixFr = (w.speechSynthesis?.getVoices?.() || []).filter((v: any) => /^fr/i.test(v.lang || "")).length; } catch {}
  return {
    plateforme, pwaInstallee: pwa, enLigne: nav.onLine !== false,
    reconnaissance: { presente: !!(w?.SpeechRecognition || w?.webkitSpeechRecognition), prefixe: w?.SpeechRecognition ? "standard" : w?.webkitSpeechRecognition ? "webkit" : null },
    enregistrement: { present: !!MR, formats },
    synthese: { presente: !!w?.speechSynthesis && typeof w?.SpeechSynthesisUtterance === "function", voixFr },
    micro: !!nav.mediaDevices?.getUserMedia,
  };
}

export type IdMoteur = "web_speech" | "clavier" | "enregistrement" | "whisper_local" | "elevenlabs_scribe";
export type Moteur = {
  id: IdMoteur; nom: string; cout: "gratuit" | "payant"; donnees: string; horsLigne: string; enDirect: boolean;
  statut: (c: Capacites, verifieSurAppareil?: boolean) => StatutFonction; raison: (c: Capacites) => string;
};

/** Registre des moteurs. L'interface est commune : un nouveau moteur (Whisper local, service compris dans un
 *  abonnement…) s'ajoute ici sans toucher l'écran. */
export const MOTEURS: Moteur[] = [
  {
    id: "web_speech", nom: "Reconnaissance vocale du navigateur", cout: "gratuit", enDirect: true,
    donnees: "La voix est envoyée au service de reconnaissance du navigateur (Apple pour Safari, Google pour Chrome) : elle ne reste pas sur l'appareil.",
    horsLigne: "Non garanti : une connexion Internet est en principe nécessaire.",
    statut: (c, verifie) => !c.reconnaissance.presente ? "indisponible" : verifie ? "operationnel" : "experimental",
    raison: c => !c.reconnaissance.presente ? "Ce navigateur ne propose pas la reconnaissance vocale (ex. Firefox)." : c.plateforme === "ios" && c.pwaInstallee ? "Présente ; dans l'application installée sur iPhone, le comportement doit être vérifié sur l'appareil." : "Présente sur ce navigateur ; à confirmer par un essai sur l'appareil.",
  },
  {
    id: "clavier", nom: "Dictée du clavier de l'appareil (micro du clavier)", cout: "gratuit", enDirect: true,
    donnees: "Traitée par le système du téléphone (Apple ou Google) selon ses propres réglages.",
    horsLigne: "Selon l'appareil et la langue installée.",
    statut: () => "operationnel",
    raison: () => "Toujours disponible : touchez la zone de texte, puis le micro du clavier.",
  },
  {
    id: "enregistrement", nom: "Enregistrement audio (sans transcription immédiate)", cout: "gratuit", enDirect: false,
    donnees: "Le son reste sur l'appareil tant qu'il n'est pas déposé dans l'espace privé.",
    horsLigne: "Oui (enregistrement seulement).",
    statut: c => c.enregistrement.present && c.micro ? "experimental" : "indisponible",
    raison: c => c.enregistrement.present && c.micro ? `Formats : ${c.enregistrement.formats.join(", ") || "par défaut"}. La transcription d'un enregistrement demande un moteur non encore installé.` : "L'enregistrement audio n'est pas proposé par ce navigateur.",
  },
  {
    id: "whisper_local", nom: "Whisper dans le navigateur (transcription locale)", cout: "gratuit", enDirect: false,
    donnees: "Resterait sur l'appareil ; téléchargement préalable d'un modèle de plusieurs dizaines de mégaoctets.",
    horsLigne: "Oui une fois le modèle téléchargé.",
    statut: () => "indisponible", raison: () => "Non intégré (étude : poids du modèle et lenteur sur téléphone à mesurer avant de le proposer).",
  },
  {
    id: "elevenlabs_scribe", nom: "Transcription ElevenLabs", cout: "payant", enDirect: false,
    donnees: "Envoyée à un prestataire externe.", horsLigne: "Non.",
    statut: () => "indisponible", raison: () => "Service payant : désactivé, aucune activation sans votre autorisation.",
  },
];

/** Choix du moteur de dictée : jamais un moteur payant sans autorisation ; jamais un moteur indisponible. */
export function choisirMoteur(c: Capacites, prefere?: IdMoteur | null, autorisesPayants: IdMoteur[] = []): Moteur {
  const ok = (m: Moteur) => m.statut(c) !== "indisponible" && (m.cout === "gratuit" || autorisesPayants.includes(m.id)) && m.enDirect;
  const p = MOTEURS.find(m => m.id === prefere); if (p && ok(p)) return p;
  return MOTEURS.find(m => m.id === "web_speech" && ok(m)) || MOTEURS.find(m => m.id === "clavier")!;
}

/** Fonctionnalités du studio avec leur statut RÉEL sur cet appareil (affiché tel quel). */
export function fonctionnalites(c: Capacites): { nom: string; statut: StatutFonction; detail: string }[] {
  const ws = MOTEURS[0];
  return [
    { nom: "Dictée en direct (texte qui s'affiche pendant que vous parlez)", statut: ws.statut(c), detail: ws.raison(c) },
    { nom: "Dictée avec le micro du clavier", statut: "operationnel", detail: "Disponible sur iPhone, Android et ordinateur (si le système la propose)." },
    { nom: "Lecture à voix haute", statut: c.synthese.presente ? (c.synthese.voixFr > 0 ? "operationnel" : "experimental") : "indisponible", detail: c.synthese.presente ? `${c.synthese.voixFr} voix française(s) détectée(s) sur cet appareil.` : "Non proposée par ce navigateur." },
    { nom: "Enregistrement audio facultatif", statut: MOTEURS[2].statut(c), detail: MOTEURS[2].raison(c) },
    { nom: "Transcription d'un fichier audio importé", statut: "indisponible", detail: "Demande un moteur de transcription de fichiers (Whisper local ou service autorisé) : non installé." },
    { nom: "Commandes vocales", statut: ws.statut(c) === "indisponible" ? "indisponible" : "experimental", detail: "Reposent sur la reconnaissance du navigateur ; liste fermée de commandes, confirmation pour les actions sensibles." },
    { nom: "Sauvegarde automatique sur l'appareil", statut: "operationnel", detail: "À chaque phrase reconnue, à chaque pause et quand l'application passe en arrière-plan." },
    { nom: "Sauvegarde dans l'espace privé Bellaïa", statut: "indisponible", detail: "Prévue par la mise à jour de base 0158 (préparée, non appliquée)." },
  ];
}
