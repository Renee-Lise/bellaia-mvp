"use client";
// ═══════════════════════════════════════════════════════════
// Bellaïa Voice Studio — atelier éditorial vocal (Bella'Studio Éditions), phases 1 et 2.
// • Le micro ne s'ouvre QUE sur un geste ; un bandeau rouge permanent indique l'écoute ; toute interruption
//   (appel, arrière-plan, coupure réseau) met en pause et sauvegarde. Aucune écoute en arrière-plan.
// • 5 couches de texte : l'original n'est jamais remplacé. Sauvegarde automatique sur l'appareil.
// • Aucun service payant : reformulation et transcription de fichiers affichées « indisponibles » tant qu'aucun
//   moteur gratuit ou autorisé n'est installé.
// Règles pures : ./couches ./commandes ./session ./moteurs ./lexique ./editorial (tests/unit/t_voix.js).
// ═══════════════════════════════════════════════════════════
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { COUCHES, NomCouche, texteDe, modifier, annuler, corrigerDictee, difference, coucheDeTravail, texteDeTravail, dernierePhrase, nbMots, ajouterOriginal } from "./couches";
import { interpreter, confirmation, Intention, Mode, NIVEAUX, AIDE_COMMANDES, AIDE_CONVERSATION } from "./commandes";
import { demarrer as guideDemarrer, repondre as guideRepondre, questionCourante, progression, plan as guidePlan, SCRIPTS, EtatGuide } from "./assistantGuide";
import { SessionVoix, Etat, transition, nouvelleSession, recevoir, figerEnCours, serialiser, charger, cle, historique, PREFIXE, structurer, Evenement, definirTitre, commencerChapitre, bilanAvancement, missionVoisine } from "./session";
import { detecter, fonctionnalites, choisirMoteur, LIBELLE_STATUT, Capacites, StatutFonction } from "./moteurs";
import { appliquerLexique } from "./lexique";
import { libelleStatut, libelleEtape, libelleTransmission, peutPasser, EXIGENCES_MOTIPY, StatutCircuit } from "./editorial";
import { mesAcces, aPerm } from "../equipe/equipeLib";
import { MoteurVocal } from "../../lib/voix/moteurVocal";
import { sbSelect } from "../events/eventsAtelierLib";
import { monIdentifiant } from "../portails/portailsLib";

const C = { fond: "#120c18", carte: "#1d1527", ligne: "rgba(255,255,255,0.12)", texte: "#f6f1ea", doux: "rgba(246,241,234,0.72)", or: "#f5c76a", rouge: "#e2483d", vert: "#4fbf7a", bleu: "#5aa6ff", orange: "#f39b3a" };
const POLICE = "-apple-system, system-ui, 'Segoe UI', Roboto, sans-serif";
const btn = (couleur = C.or, plein = false): React.CSSProperties => ({ minHeight: 56, padding: "12px 18px", borderRadius: 16, border: `2px solid ${couleur}`, background: plein ? couleur : "transparent", color: plein ? "#1a1020" : couleur, fontWeight: 800, fontSize: 17, cursor: "pointer", fontFamily: POLICE, display: "inline-flex", alignItems: "center", gap: 8, justifyContent: "center" });
const PASTILLE: Record<StatutFonction, string> = { operationnel: C.vert, experimental: C.orange, indisponible: "#8a8293" };
const lireLocal = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const ecrireLocal = (k: string, v: string) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };
const idNouveau = () => (typeof crypto !== "undefined" && (crypto as any).randomUUID ? (crypto as any).randomUUID() : `v${Date.now()}${Math.random().toString(36).slice(2, 8)}`);

// Signal sonore discret (début / fin d'écoute) : indication sonore en plus de l'indication visuelle.
function bip(frequence: number) {
  try { const A = (window as any).AudioContext || (window as any).webkitAudioContext; if (!A) return; const a = new A(); const o = a.createOscillator(); const g = a.createGain(); o.frequency.value = frequence; g.gain.value = 0.06; o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + 0.12); setTimeout(() => a.close?.(), 300); } catch {}
}
function parler(texte: string, surFin?: () => void) {
  try {
    const s = window.speechSynthesis; if (!s || !texte.trim()) { surFin?.(); return false; }
    s.cancel(); const u = new SpeechSynthesisUtterance(texte); u.lang = "fr-FR"; u.rate = 0.95;
    const v = s.getVoices().find(x => /^fr/i.test(x.lang)); if (v) u.voice = v;
    u.onend = () => surFin?.(); s.speak(u); return true;
  } catch { surFin?.(); return false; }
}

type Ecran = "accueil" | "studio" | "creations" | "import" | "atelier" | "fonctions" | "missions";
type Tuile = { id: string; emoji: string; titre: string; aide: string; perm?: string; simple: boolean; dispo?: string };
const TUILES: Tuile[] = [
  { id: "parler", emoji: "🗣️", titre: "Parler à Bellaïa", aide: "Donnez un ordre avec votre voix", perm: "editions.voix.dicter", simple: true },
  { id: "dicter", emoji: "🎙️", titre: "Dicter un texte", aide: "Parlez, le texte s'écrit", perm: "editions.voix.dicter", simple: true },
  { id: "histoire", emoji: "📖", titre: "Créer une histoire", aide: "Racontez, Bellaïa écrit", perm: "editions.histoires.creer", simple: true },
  { id: "fiche", emoji: "✏️", titre: "Créer une fiche pédagogique", aide: "De la petite section au CM2", perm: "editions.fiches.creer", simple: true },
  { id: "livre", emoji: "📚", titre: "Créer un livre", aide: "Chapitres, personnages, manuscrit", perm: "editions.manuscrits.rediger", simple: false },
  { id: "import", emoji: "📥", titre: "Importer un enregistrement", aide: "Un fichier audio de votre téléphone", perm: "editions.voix.dicter", simple: false },
  { id: "creations", emoji: "🗂️", titre: "Mes créations", aide: "Reprendre un travail", simple: true },
  { id: "missions", emoji: "🎯", titre: "Mes missions", aide: "Ce que la fondatrice vous confie", simple: true },
  { id: "corrections", emoji: "🖍️", titre: "Mes corrections", aide: "Commentaires à reprendre", simple: false, dispo: "Phase 4 : commentaires écrits et vocaux de la fondatrice (en préparation)." },
  { id: "bibliotheque", emoji: "🏛️", titre: "Ma bibliothèque", aide: "Ouvrages jeunesse et ressources", perm: "editions.ressources.consulter", simple: false, dispo: "Phase 4 : ouvrages jeunesse et tout public de Bellaïa Library (aucun contenu adulte)." },
  { id: "a_terminer", emoji: "⏳", titre: "Productions à terminer", aide: "Ce qui attend encore", simple: false },
  { id: "en_validation", emoji: "✅", titre: "En attente de validation", aide: "Transmis à la fondatrice", simple: false },
];

const TUTORIEL = [
  ["👋", "Bienvenue dans Bellaïa Voice Studio", "Ici, vous pouvez écrire avec votre voix. Les grands boutons font tout ; le clavier reste possible si vous le préférez."],
  ["🎙️", "Le gros bouton micro", "Touchez « Commencer à parler ». Un bandeau rouge s'affiche tant que le micro écoute. Touchez « Pause » ou « Arrêter » quand vous voulez."],
  ["📝", "Votre texte est protégé", "Ce que vous dictez est gardé tel quel. Les corrections sont faites à côté : vous pouvez toujours revenir au texte d'origine."],
  ["🗣️", "Dictée ou commande", "En dictée, tout devient du texte. Pour donner un ordre, dites « Bellaïa, mode commande » ou touchez le bouton « Commande »."],
  ["💾", "Rien ne se perd", "Votre travail est enregistré tout seul sur cet appareil, même si l'appel ou la connexion coupe. Retrouvez-le dans « Mes créations »."],
];

export default function VoiceStudio({ utilisateur }: { utilisateur?: { id?: string | null } | null }) {
  const uid = utilisateur?.id || "apercu";
  const [acces, setAcces] = useState<any>(null);
  const [cap, setCap] = useState<Capacites | null>(null);
  const [ecran, setEcran] = useState<Ecran>("accueil");
  const [simple, setSimple] = useState(true);
  const [tuto, setTuto] = useState<number | null>(null);
  const [infoVoix, setInfoVoix] = useState(false);
  const [s, setS] = useState<SessionVoix | null>(null);
  const [etat, setEtat] = useState<Etat>("inactif");
  const [mode, setMode] = useState<Mode>("dictee");
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);
  const [vue, setVue] = useState<NomCouche>("original");
  const [proposition, setProposition] = useState<{ texte: string; couche: NomCouche; titre: string } | null>(null);
  const [aConfirmer, setAConfirmer] = useState<Intention | null>(null);
  const [saisie, setSaisie] = useState("");
  const [edition, setEdition] = useState<string | null>(null);
  const [liste, setListe] = useState<ReturnType<typeof historique>>([]);
  const [lecture, setLecture] = useState(false);
  const [audio, setAudio] = useState<{ url: string; nom: string; duree?: number } | null>(null);
  const [garderAudio, setGarderAudio] = useState(false);
  const [sauve, setSauve] = useState<string | null>(null);
  const [missions, setMissions] = useState<{ liste: any[]; date: string; horsLigne: boolean } | null>(null);
  const etatRef = useRef<Etat>("inactif"); const relances = useRef(0); const sRef = useRef<SessionVoix | null>(null); const modeRef = useRef<Mode>("dictee");
  const confRef = useRef<Intention | null>(null);
  etatRef.current = etat; sRef.current = s; modeRef.current = mode; confRef.current = aConfirmer;

  const fondatrice = !!acces?.fondatrice;
  const perm = useCallback((p?: string) => !p || aPerm(acces, p, "EDITIONS"), [acces]);
  const perms = useMemo(() => (acces?.permissions || []).map((x: string) => x.split(":")[0]), [acces]);

  useEffect(() => {
    setCap(detecter(window));
    try { window.speechSynthesis?.addEventListener?.("voiceschanged", () => setCap(detecter(window))); } catch {}
    mesAcces().then(setAcces).catch(() => setAcces({ fondatrice: false, roles: [], permissions: [] }));
    if (!lireLocal("bellaia-voix-tuto")) setTuto(0);
    if (lireLocal("bellaia-voix-mode") === "avance") setSimple(false);
    rafraichir();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const rafraichir = () => {
    const e: [string, string | null][] = [];
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; if (k.startsWith(PREFIXE)) e.push([k, localStorage.getItem(k)]); } } catch {}
    setListe(historique(e, uid));
  };
  const sauvegarder = useCallback((x: SessionVoix | null = sRef.current) => {
    if (!x) return; const ok = ecrireLocal(cle(uid, x.id), serialiser(x));
    setSauve(ok ? new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : null);
    if (!ok) setMsg({ t: "Sauvegarde impossible sur cet appareil (mémoire pleine ou navigation privée). Copiez votre texte avant de fermer." });
  }, [uid]);
  const maj = useCallback((f: (x: SessionVoix) => SessionVoix, sauver = true) => {
    setS(prev => { if (!prev) return prev; const n = f(prev); sRef.current = n; if (sauver) sauvegarder(n); return n; });
  }, [sauvegarder]);

  // ── Moteur de reconnaissance (Web Speech) ──────────────────
  const L = useRef<any>(null);
  function appliquer(ev: Evenement) {
    const r = transition(etatRef.current, ev, relances.current);
    if (r.message) setMsg({ t: r.message });
    if (r.jeterEnCours) maj(x => ({ ...x, enCours: "" }));
    if (r.sauvegarder) setS(prev => { if (!prev) return prev; const f = figerEnCours(prev); sRef.current = f; sauvegarder(f); return f; });
    if (r.etat !== "ecoute") moteurRef.current?.arreter();
    if (r.relancer) { relances.current += 1; demarrerMoteur(); } else if (ev.type === "demarrer" || ev.type === "reprendre") relances.current = 0;
    if (etatRef.current === "ecoute" && r.etat !== "ecoute") bip(440);
    etatRef.current = r.etat; setEtat(r.etat);
  }

  function traiterPhrase(phrase: string) {
    if (phrase.trim()) relances.current = 0;   // parole reconnue : la protection « silence prolongé » repart de zéro
    const enAttente = confRef.current;
    if (enAttente) { const c = confirmation(phrase); if (c === "oui") { executer(enAttente, true); return; } if (c === "non") { setAConfirmer(null); setMsg({ t: "Action annulée." }); return; } }
    const g: EtatGuide | null = sRef.current?.guide && !sRef.current.guide.termine ? sRef.current.guide : null;
    if (g && modeRef.current === "dictee") { repondreGuide(phrase, true); return; }
    const r = interpreter(phrase, modeRef.current);
    if (r.type === "texte") maj(x => recevoir(x, r.texte, true, "web_speech"));
    else if (r.type === "commande") executer(r.intention);
    else { setMsg({ t: `Commande non comprise : « ${r.phrase} ». Dites par exemple « Relis-moi le texte ».` }); parler("Je n'ai pas compris cette commande."); }
  }

  // Moteur vocal commun (Bellaïa Core) : ouverture et fermeture de la reconnaissance uniquement.
  const moteurRef = useRef<MoteurVocal | null>(null);
  if (!moteurRef.current) moteurRef.current = new MoteurVocal({
    resultat: (t, definitif) => { if (definitif) L.current.traiterPhrase(t); else if (modeRef.current === "dictee") L.current.maj((x: SessionVoix) => recevoir(x, t, false, "web_speech"), false); },
    erreur: code => L.current.appliquer({ type: "erreur", code }),
    fin: () => L.current.appliquer({ type: "fin_moteur" }),
  });
  function demarrerMoteur() { return moteurRef.current!.demarrer(); }

  // Interruptions : arrière-plan (appel, autre application, verrouillage) et coupure réseau → pause + sauvegarde.
  useEffect(() => {
    const vis = () => { if (document.visibilityState === "hidden") { if (etatRef.current === "ecoute") L.current.appliquer({ type: "arriere_plan" }); else L.current.sauvegarder(); } };
    const horsLigne = () => { if (etatRef.current === "ecoute") L.current.appliquer({ type: "hors_ligne" }); };
    const quitter = () => { const x = sRef.current; if (x) L.current.sauvegarder(figerEnCours(x)); };
    document.addEventListener("visibilitychange", vis); window.addEventListener("offline", horsLigne); window.addEventListener("pagehide", quitter);
    return () => { document.removeEventListener("visibilitychange", vis); window.removeEventListener("offline", horsLigne); window.removeEventListener("pagehide", quitter); moteurRef.current?.arreter(); };
  }, []);

  const commencer = () => {
    if (!lireLocal("bellaia-voix-info")) { setInfoVoix(true); return; }
    if (!cap?.reconnaissance.presente) { setMsg({ t: "La dictée en direct n'est pas proposée par ce navigateur. Touchez la zone « Écrire ou dicter avec le clavier » puis le micro 🎤 du clavier." }); return; }
    if (!navigator.onLine) { setMsg({ t: "Pas de connexion Internet : la reconnaissance vocale de ce navigateur en a besoin. Utilisez le micro du clavier ou réessayez plus tard." }); return; }
    if (!demarrerMoteur()) { setMsg({ t: "Le micro n'a pas pu démarrer. Réessayez ; si cela persiste, utilisez le micro du clavier." }); return; }
    bip(880); setMsg(null); appliquer({ type: etat === "pause" ? "reprendre" : "demarrer" });
  };
  const pause = () => appliquer({ type: "pause" });
  const arreter = () => { appliquer({ type: "arreter" }); maj(x => ({ ...x, etape: x.etape === "dictee" ? "transcription" : x.etape })); };
  const annulerEcoute = () => appliquer({ type: "annuler" });

  // ── Sessions ───────────────────────────────────────────────
  // Changer de travail ne doit jamais masquer une écoute en cours : si le micro est ouvert, l'état « écoute » (et son bandeau) reste affiché.
  const garderEtatEcoute = () => { if (etatRef.current !== "ecoute") { setEtat("inactif"); etatRef.current = "inactif"; } };
  const ouvrir = (type: SessionVoix["type"], niveau?: string | null) => {
    const n = nouvelleSession(idNouveau(), uid, type); n.niveau = niveau || null; n.mode = "dictee";
    setS(n); sRef.current = n; sauvegarder(n); setVue("original"); setMode("dictee"); garderEtatEcoute(); setEcran("studio"); setProposition(null); rafraichir();
  };
  const reprendre = (id: string) => { const x = charger(lireLocal(cle(uid, id))); if (!x) { setMsg({ t: "Ce travail n'a pas pu être relu." }); return; } setS(x); sRef.current = x; setVue(coucheDeTravail(x.doc)); garderEtatEcoute(); setEcran("studio"); setMsg({ t: "Travail repris là où vous l'aviez laissé.", ok: true }); };
  const supprimer = (id: string) => { if (!window.confirm("Supprimer définitivement ce travail de cet appareil ? Cette action ne peut pas être annulée.")) return; try { localStorage.removeItem(cle(uid, id)); } catch {} rafraichir(); };

  // ── Accompagnement vocal guidé (aucune IA : Bellaïa questionne et range les réponses) ──
  const lireQuestion = (g: EtatGuide | null) => { const q = g && questionCourante(g); if (q) parler(`${q.question} ${q.aide}`); };
  const lancerGuide = (script: "histoire" | "fiche", prerempli: Record<string, string> = {}) => {
    const g = guideDemarrer(script, prerempli); maj(x => ({ ...x, guide: g })); setMode("dictee");
    setMsg({ t: "Je vous accompagne : je pose une question, vous répondez avec votre voix ou au clavier. Dites « passe », « précédent », « répète » ou « termine ».", ok: true });
    lireQuestion(g);
  };
  function repondreGuide(texte: string, voix: boolean) {
    const x = sRef.current; const g: EtatGuide | null = x?.guide; if (!x || !g) return;
    const r = guideRepondre(g, texte);
    // Toute réponse dictée est aussi gardée telle quelle dans la transcription originale.
    const avecOriginal = r.effet === "enregistre" ? recevoir(x, texte, true, voix ? "web_speech" : "clavier") : x;
    const n = { ...avecOriginal, guide: r.etat }; setS(n); sRef.current = n; sauvegarder(n);
    if (r.effet === "repete") lireQuestion(g);
    else if (r.etat.termine) {
      setProposition({ texte: guidePlan(r.etat), couche: "structure", titre: "Plan préparé à partir de VOS réponses (aucune proposition d'IA)" });
      parler("Merci. J'ai rangé vos réponses. Vérifiez le plan, puis touchez « Garder ».");
    } else {
      if (r.effet === "refus_passer") setMsg({ t: "Question laissée « à compléter » : vous pourrez y revenir." });
      lireQuestion(r.etat);
    }
  }

  // ── Missions éditoriales (table bellaia_missions existante, lecture seule, droits vérifiés par la base) ──
  const CLE_MISSIONS = `bellaia-voix-missions:${uid}`;
  const chargerMissions = async (ouvrirPremiere = false) => {
    setEcran("missions");
    try {
      const id = await monIdentifiant();
      const filtre = fondatrice || !id ? "univers=eq.EDITIONS" : `assigne_a=eq.${id}&univers=eq.EDITIONS`;
      const l = await sbSelect<any>("bellaia_missions", `${filtre}&select=id,titre,type,statut,priorite,echeance,date_prevue,updated_at&order=updated_at.desc&limit=100`);
      const m = { liste: l, date: new Date().toISOString(), horsLigne: false }; setMissions(m); ecrireLocal(CLE_MISSIONS, JSON.stringify(m));
      if (ouvrirPremiere) { if (l[0]) travaillerMission(l[0]); else { setMsg({ t: "Aucune mission ne vous est attribuée pour l'instant." }); parler("Aucune mission ne vous est attribuée pour l'instant."); } }
    } catch {
      // Règle réseau : une erreur n'est jamais « 0 mission » ; on affiche les dernières données connues, datées.
      let m: any = null; try { m = JSON.parse(lireLocal(CLE_MISSIONS) || "null"); } catch {}
      setMissions(m ? { ...m, horsLigne: true } : { liste: [], date: "", horsLigne: true });
    }
  };

  const travaillerMission = (m: any) => { const n = nouvelleSession(idNouveau(), uid, "texte", `Mission : ${m.titre || "sans titre"}`); n.mission_id = m.id; setS(n); sRef.current = n; sauvegarder(n); setVue("original"); garderEtatEcoute(); setEcran("studio"); parler(`Mission ouverte : ${m.titre || "sans titre"}.`); };

  // ── Actions (boutons ou commandes vocales) ─────────────────
  const texteTravail = s ? texteDeTravail(s.doc) : "";
  const proposerCorrection = () => {
    if (!s) return; const base = texteDe(s.doc, "corrige") || texteDe(s.doc, "original");
    const lx = appliquerLexique(corrigerDictee(base));
    if (lx.texte === base) { setMsg({ t: "Aucune correction automatique à proposer. Vous pouvez corriger à la main dans « Texte corrigé »." }); return; }
    setProposition({ texte: lx.texte, couche: "corrige", titre: `Correction proposée${lx.remplacements.length ? ` (${lx.remplacements.length} nom(s) rétabli(s) par le lexique)` : ""}${lx.aVerifier.length ? ` · à vérifier : ${lx.aVerifier.join(", ")}` : ""}` });
  };
  const garderProposition = () => {
    if (!s || !proposition) return; const r = modifier(s.doc, proposition.couche, proposition.texte, uid, proposition.couche === "structure" ? "structuration" : "correction_auto");
    if (!r.ok) { setMsg({ t: (r as any).raison }); setProposition(null); return; }
    maj(x => ({ ...x, doc: r.doc, etape: proposition.couche === "structure" ? "redaction" : "correction" })); setVue(proposition.couche); setProposition(null); setMsg({ t: "Enregistré. Le texte d'origine reste intact.", ok: true });
  };
  const proposerStructure = () => { if (!s) return; setProposition({ texte: structurer(s, texteDe(s.doc, "corrige") || corrigerDictee(texteDe(s.doc, "original"))), couche: "structure", titre: "Document structuré proposé (les parties manquantes restent « à compléter », rien n'est inventé)" }); };
  const annulerModif = () => { if (!s) return; const c = vue; const r = annuler(s.doc, c, uid); if (!r.ok) { setMsg({ t: (r as any).raison }); return; } maj(x => ({ ...x, doc: r.doc })); setMsg({ t: "Dernière modification annulée (l'historique la garde).", ok: true }); };
  const relire = (t = texteTravail) => { if (!t.trim()) { setMsg({ t: "Il n'y a pas encore de texte à lire." }); return; } if (lecture) { window.speechSynthesis?.cancel(); setLecture(false); return; } if (parler(t, () => setLecture(false))) setLecture(true); else setMsg({ t: "La lecture à voix haute n'est pas disponible sur ce navigateur." }); };
  const transmettre = () => {
    if (!s) return;
    const de = s.statut as StatutCircuit;
    const v = peutPasser(de, "transmis", fondatrice, perms);
    if (!v.ok) { setMsg({ t: v.raison || "Transmission impossible." }); return; }
    // Aucun envoi serveur tant que l'espace privé (0158) n'est pas activé : on ne prétend JAMAIS avoir transmis.
    maj(x => ({ ...x, transmission: { etat: "en_attente_serveur", demandee_le: new Date().toISOString() } }));
    setMsg({ t: "Transmission en attente : votre travail n'est PAS encore envoyé à la fondatrice (espace privé pas encore activé). Il est gardé sur cet appareil." });
    parler("Attention : le travail n'est pas encore envoyé. Il est gardé sur cet appareil.");
  };

  function executer(i: Intention, confirme = false) {
    if (i.sensible && !confirme) { setAConfirmer(i); parler(`${i.libelle} : confirmez-vous ? Dites oui ou non.`); return; }
    setAConfirmer(null);
    switch (i.action) {
      case "mode_commande": setMode("commande"); setMsg({ t: "Mode commande : je vous écoute pour une action. Rien n'est ajouté au texte.", ok: true }); bip(660); break;
      case "mode_dictee": setMode("dictee"); setMsg({ t: "Mode dictée : tout ce que vous dites devient du texte.", ok: true }); break;
      case "pause": pause(); break;
      case "arreter": arreter(); break;
      case "creer_histoire": ouvrir("histoire"); lancerGuide("histoire", i.age ? { age: `${i.age} ans` } : {}); break;
      case "creer_livre": ouvrir("livre"); break;
      case "creer_fiche": { ouvrir("fiche", i.niveau || null); const niv = NIVEAUX.find(n => n[0] === i.niveau); lancerGuide("fiche", { ...(niv ? { niveau: niv[1] } : {}), ...(i.matiere ? { matiere: i.matiere } : {}) }); break; }
      case "accompagner": lancerGuide(sRef.current?.type === "fiche" ? "fiche" : "histoire"); break;
      case "ouvrir_derniere_mission": chargerMissions(true); break;
      case "lire_corrections": { const t = "Aucune correction à lire : les corrections et commentaires de la fondatrice arriveront ici quand l'espace privé sera activé. Je ne peux pas encore les recevoir."; setMsg({ t }); parler(t); break; }
      case "ouvrir_dernier": { const d = liste[0]; if (d) reprendre(d.id); else setMsg({ t: "Aucun travail enregistré pour l'instant." }); break; }
      case "ajouter_personnage": maj(x => ({ ...x, personnages: [...(x.personnages || []), i.nom || `Personnage ${(x.personnages || []).length + 1}`] })); setMsg({ t: `Personnage ajouté${i.nom ? ` : ${i.nom}` : ""}.`, ok: true }); break;
      case "nouveau_chapitre": { if (!sRef.current) { setMsg({ t: "Ouvrez d'abord un travail." }); break; } const n2 = commencerChapitre(sRef.current, i.nom); maj(() => n2); setVue("original"); const t = `Chapitre ${n2.chapitre} commencé${i.nom ? ` : ${i.nom}` : ""}. Je vous écoute.`; setMsg({ t, ok: true }); parler(t); break; }
      case "definir_titre": { if (!sRef.current) { setMsg({ t: "Ouvrez d'abord un travail." }); break; } if (!i.nom) { const t = "Je n'ai pas entendu le titre. Dites par exemple : le titre est Le voyage de Ti-Colibri."; setMsg({ t }); parler(t); break; } maj(x => definirTitre(x, i.nom)); setMsg({ t: `Titre enregistré : ${i.nom}.`, ok: true }); parler(`Titre enregistré : ${i.nom}.`); break; }
      case "ou_j_en_suis": { if (!sRef.current) { const t = "Aucun travail ouvert. Dites « ouvre mon dernier document » ou « ouvre ma dernière mission »."; setMsg({ t }); parler(t); break; } const b = bilanAvancement(sRef.current); setMsg({ t: b.phrase, ok: true }); parler(b.phrase); break; }
      case "lister_missions": { const l = missions?.liste || []; if (!missions) { chargerMissions(false); parler("J'ouvre vos missions."); break; } const t = l.length ? `Vous avez ${l.length} mission${l.length > 1 ? "s" : ""}. ${l.slice(0, 5).map((m: any, k: number) => `${k + 1} : ${m.titre || "sans titre"}`).join(". ")}.${missions.horsLigne ? ` Liste du ${missions.date}, hors connexion.` : ""}` : "Aucune mission ne vous est attribuée pour l'instant."; setMsg({ t }); parler(t); break; }
      case "mission_suivante": case "mission_precedente": { const l = missions?.liste || []; if (!missions) { chargerMissions(i.action === "mission_suivante"); break; } const v = missionVoisine(l, sRef.current?.mission_id, i.action === "mission_suivante" ? 1 : -1); if (v) travaillerMission(v); else { const t = i.action === "mission_suivante" ? "Il n'y a pas de mission suivante." : "Il n'y a pas de mission précédente."; setMsg({ t }); parler(t); } break; }
      case "tutoriel": { setTuto(0); parler(`Tutoriel. ${TUTORIEL[0][1]}. ${TUTORIEL[0][2]}. Dites « suivant » pour continuer.`); break; }
      case "tuto_suivant": case "tuto_precedent": { if (tuto === null) { setMsg({ t: "Aucun tutoriel ouvert. Dites « lance le tutoriel »." }); break; } const k = Math.max(0, Math.min(TUTORIEL.length - 1, tuto + (i.action === "tuto_suivant" ? 1 : -1))); setTuto(k); parler(`${TUTORIEL[k][1]}. ${TUTORIEL[k][2]}.${k === TUTORIEL.length - 1 ? " C'est la dernière étape." : " Dites « suivant » pour continuer."}`); break; }
      case "corriger": proposerCorrection(); break;
      case "reformuler": case "simplifier": setMsg({ t: "La reformulation automatique demande un moteur d'intelligence artificielle : non activé (aucune dépense sans autorisation). Vous pouvez reformuler à la main dans « Texte reformulé »." }); parler("La reformulation automatique n'est pas encore disponible."); break;
      case "relire": relire(); break;
      case "repeter_phrase": relire(dernierePhrase(texteTravail)); break;
      case "annuler": { if (!sRef.current) break; const c = coucheDeTravail(sRef.current.doc); const r = annuler(sRef.current.doc, c, uid); if (!r.ok) { setMsg({ t: (r as any).raison }); break; } maj(x => ({ ...x, doc: r.doc })); setVue(c); setMsg({ t: "Dernière modification annulée (l'historique la garde).", ok: true }); break; }
      case "enregistrer": sauvegarder(); setMsg({ t: "Travail enregistré sur cet appareil.", ok: true }); parler("Travail enregistré."); break;
      case "rechercher_livre": setEcran("accueil"); setMsg({ t: "La recherche dans la bibliothèque arrive en phase 4 (ouvrages jeunesse et tout public uniquement)." }); break;
      case "ajouter_motipy": maj(x => ({ ...x, collection: "Mo Ti-Péyi" })); setMsg({ t: "Rattaché à la collection Mo Ti-Péyi (sur cet appareil). Exigences éditoriales rappelées dans le document.", ok: true }); break;
      case "transmettre_validation": transmettre(); break;
    }
  }

  L.current = { appliquer, traiterPhrase, sauvegarder, maj };

  // ── Rendu ─────────────────────────────────────────────────
  const fonctions = cap ? fonctionnalites(cap) : [];
  const moteur = cap ? choisirMoteur(cap) : null;
  const ecoute = etat === "ecoute";

  const entete = (
    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
      {ecran !== "accueil" && <button data-test="voix-retour" style={{ ...btn(C.doux), minHeight: 48, padding: "8px 14px", fontSize: 16 }} onClick={() => { if (ecoute) pause(); setEcran("accueil"); rafraichir(); }}>← Accueil</button>}
      <div style={{ flex: 1, minWidth: 180 }}>
        <div style={{ fontSize: ecran === "accueil" ? 22 : 17, fontWeight: 900 }}>🎙️ Bellaïa Voice Studio</div>
        {ecran === "accueil" && <div style={{ fontSize: 14, color: C.doux }}>Bella’Studio Éditions · atelier éditorial vocal</div>}
      </div>
      <button data-test="voix-aide" aria-label="Revoir le tutoriel" style={{ ...btn(C.bleu), minHeight: 48, padding: "8px 14px", fontSize: 16 }} onClick={() => setTuto(0)}>❓{ecran === "accueil" ? " Aide" : ""}</button>
    </div>
  );

  return (
    <div data-test="voice-studio" style={{ background: C.fond, color: C.texte, fontFamily: POLICE, minHeight: "100%", padding: "14px 14px 120px", maxWidth: 900, margin: "0 auto", boxSizing: "border-box" }}>
      {ecoute && <div role="status" aria-live="assertive" data-test="voix-ecoute" style={{ position: "sticky", top: 0, zIndex: 50, background: C.rouge, color: "#fff", fontWeight: 900, fontSize: 17, padding: "12px 14px", borderRadius: 14, marginBottom: 12, display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ width: 14, height: 14, borderRadius: 7, background: "#fff", animation: "voixPulse 1s infinite" }} /> Le micro écoute{mode === "commande" ? " une commande" : ""} · touchez « Pause » pour arrêter
      </div>}
      <style>{"@keyframes voixPulse{0%,100%{opacity:1}50%{opacity:.25}}"}</style>
      {entete}
      {msg && <div role="status" aria-live="polite" data-test="voix-message" style={{ background: msg.ok ? "rgba(79,191,122,0.14)" : "rgba(243,155,58,0.14)", border: `1px solid ${msg.ok ? C.vert : C.orange}`, borderRadius: 14, padding: "12px 14px", fontSize: 16, lineHeight: 1.45, marginBottom: 12, display: "flex", gap: 10, alignItems: "flex-start" }}>
        <span style={{ flex: 1 }}>{msg.t}</span>
        <button aria-label="Écouter le message" style={{ ...btn(C.doux), minHeight: 40, padding: "4px 10px", fontSize: 14 }} onClick={() => parler(msg.t)}>🔊</button>
        <button aria-label="Fermer le message" style={{ ...btn(C.doux), minHeight: 40, padding: "4px 10px", fontSize: 14 }} onClick={() => setMsg(null)}>✕</button>
      </div>}

      {/* Confirmation explicite des actions sensibles */}
      {aConfirmer && <div role="alertdialog" aria-label="Confirmation" data-test="voix-confirmation" style={{ background: C.carte, border: `2px solid ${C.or}`, borderRadius: 18, padding: 16, marginBottom: 12 }}>
        <div style={{ fontSize: 18, fontWeight: 900, marginBottom: 10 }}>Confirmez-vous : {aConfirmer.libelle}{aConfirmer.niveau ? ` (${aConfirmer.niveau})` : ""} ?</div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button data-test="voix-oui" style={btn(C.vert, true)} onClick={() => executer(aConfirmer, true)}>✔ Oui</button>
          <button data-test="voix-non" style={btn(C.doux)} onClick={() => { setAConfirmer(null); setMsg({ t: "Action annulée." }); }}>✕ Non</button>
        </div>
      </div>}

      {/* Information sur les données vocales, avant la première ouverture du micro */}
      {infoVoix && <div role="dialog" aria-label="Avant de parler" data-test="voix-info" style={{ background: C.carte, border: `2px solid ${C.bleu}`, borderRadius: 18, padding: 16, marginBottom: 12, fontSize: 16, lineHeight: 1.5 }}>
        <div style={{ fontSize: 19, fontWeight: 900, marginBottom: 8 }}>🔒 Avant de parler</div>
        <ul style={{ margin: "0 0 12px", paddingLeft: 20 }}>
          <li>Le micro s'ouvre <b>seulement</b> quand vous touchez le bouton, et un bandeau rouge reste affiché pendant l'écoute.</li>
          <li>{moteur?.donnees || "La voix peut être envoyée au service de reconnaissance du navigateur."}</li>
          <li>Aucun enregistrement audio n'est gardé, sauf si vous le choisissez. Seul le texte est conservé, sur cet appareil.</li>
          <li>Ne dictez pas d'informations personnelles sur des enfants réels.</li>
        </ul>
        <button data-test="voix-info-ok" style={btn(C.vert, true)} onClick={() => { ecrireLocal("bellaia-voix-info", "1"); setInfoVoix(false); commencer(); }}>J'ai compris, je commence</button>
      </div>}

      {tuto !== null && <div role="dialog" aria-label="Tutoriel" data-test="voix-tuto" style={{ background: "linear-gradient(135deg,#2a1d3a,#1d1527)", border: `2px solid ${C.or}`, borderRadius: 20, padding: 18, marginBottom: 14 }}>
        <div style={{ fontSize: 44 }}>{TUTORIEL[tuto][0]}</div>
        <div style={{ fontSize: 20, fontWeight: 900, margin: "6px 0" }}>{TUTORIEL[tuto][1]}</div>
        <div style={{ fontSize: 17, lineHeight: 1.5, color: C.doux }}>{TUTORIEL[tuto][2]}</div>
        <div style={{ fontSize: 14, color: C.doux, margin: "8px 0" }}>Étape {tuto + 1} sur {TUTORIEL.length}</div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button data-test="voix-tuto-ecouter" style={btn(C.bleu)} onClick={() => parler(`${TUTORIEL[tuto][1]}. ${TUTORIEL[tuto][2]}`)}>🔊 Écouter</button>
          {tuto < TUTORIEL.length - 1 ? <button data-test="voix-tuto-suivant" style={btn(C.or, true)} onClick={() => setTuto(tuto + 1)}>Suivant →</button>
            : <button data-test="voix-tuto-fin" style={btn(C.vert, true)} onClick={() => { ecrireLocal("bellaia-voix-tuto", "1"); setTuto(null); }}>C'est parti !</button>}
          <button style={btn(C.doux)} onClick={() => { ecrireLocal("bellaia-voix-tuto", "1"); setTuto(null); }}>Passer</button>
        </div>
      </div>}

      {ecran === "accueil" && <div data-test="voix-accueil">
        <div role="group" aria-label="Mode d'affichage" style={{ display: "flex", gap: 8, marginBottom: 14 }}>
          <button data-test="voix-mode-simple" aria-pressed={simple} style={{ ...btn(C.or, simple), flex: 1 }} onClick={() => { setSimple(true); ecrireLocal("bellaia-voix-mode", "simple"); }}>😊 Mode simple</button>
          <button data-test="voix-mode-avance" aria-pressed={!simple} style={{ ...btn(C.or, !simple), flex: 1 }} onClick={() => { setSimple(false); ecrireLocal("bellaia-voix-mode", "avance"); }}>🧰 Mode avancé</button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 12 }}>
          {TUTILES_FILTREES(simple).map(t => {
            const autorise = perm(t.perm); const nbATerminer = liste.filter(x => x.aReprendre && !x.transmission).length; const nbValidation = liste.filter(x => !!x.transmission || x.statut === "transmis").length;
            const compte = t.id === "a_terminer" ? nbATerminer : t.id === "en_validation" ? nbValidation : t.id === "creations" ? liste.length : null;
            return <button key={t.id} data-test={`voix-tuile-${t.id}`} disabled={!autorise} aria-label={`${t.titre}. ${t.aide}${autorise ? "" : ". Non autorisé"}`}
              onClick={() => {
                if (t.dispo) { setMsg({ t: t.dispo }); return; }
                if (t.id === "parler") { if (!s) ouvrir("texte"); else setEcran("studio"); setMode("commande"); setMsg({ t: "Mode commande : touchez « Commencer à parler » puis dites par exemple « Crée une histoire ».", ok: true }); return; }
                if (t.id === "dicter") return ouvrir("texte"); if (t.id === "histoire") return ouvrir("histoire"); if (t.id === "livre") return ouvrir("livre");
                if (t.id === "fiche") { setEcran("atelier"); return; } if (t.id === "import") { setEcran("import"); return; }
                if (t.id === "missions") { chargerMissions(); return; }
                setEcran("creations");
              }}
              style={{ minHeight: 140, borderRadius: 22, border: `2px solid ${autorise ? "rgba(245,199,106,0.45)" : C.ligne}`, background: autorise ? "linear-gradient(160deg,#2b1f3d,#1d1527)" : "#18131f", color: autorise ? C.texte : "#857c8f", padding: 14, textAlign: "left", cursor: autorise ? "pointer" : "not-allowed", fontFamily: POLICE, position: "relative" }}>
              <div style={{ fontSize: 40 }} aria-hidden>{t.emoji}</div>
              <div style={{ fontSize: 17, fontWeight: 900, marginTop: 6 }}>{t.titre}</div>
              <div style={{ fontSize: 14, color: C.doux, marginTop: 2 }}>{autorise ? t.aide : "Non autorisé : demandez à la fondatrice"}</div>
              {compte !== null && compte > 0 && <span style={{ position: "absolute", top: 10, right: 10, background: C.or, color: "#1a1020", borderRadius: 12, padding: "2px 9px", fontWeight: 900 }}>{compte}</span>}
              {t.dispo && <span style={{ position: "absolute", top: 10, right: 10, fontSize: 12, color: C.orange, fontWeight: 800 }}>bientôt</span>}
            </button>;
          })}
        </div>
        <button data-test="voix-tuile-fonctions" style={{ ...btn(C.bleu), width: "100%", marginTop: 14 }} onClick={() => setEcran("fonctions")}>📋 Ce qui fonctionne sur cet appareil</button>
      </div>}

      {ecran === "fonctions" && <div data-test="voix-fonctions">
        <div style={{ fontSize: 19, fontWeight: 900, marginBottom: 8 }}>Ce qui fonctionne sur cet appareil</div>
        <div style={{ fontSize: 14, color: C.doux, marginBottom: 10 }}>Détecté maintenant : {cap?.plateforme === "ios" ? "iPhone ou iPad" : cap?.plateforme === "android" ? "Android" : "ordinateur"}{cap?.pwaInstallee ? " · application installée" : " · navigateur"}{cap?.enLigne ? " · en ligne" : " · hors ligne"}. « Expérimental » = présent mais pas encore essayé sur un vrai appareil.</div>
        {fonctions.map(f => <div key={f.nom} data-test="voix-fonction" data-statut={f.statut} style={{ background: C.carte, borderRadius: 14, padding: 12, marginBottom: 8, borderLeft: `6px solid ${PASTILLE[f.statut]}` }}>
          <div style={{ fontWeight: 800, fontSize: 16 }}>{f.nom} · <span style={{ color: PASTILLE[f.statut] }}>{LIBELLE_STATUT[f.statut]}</span></div>
          <div style={{ fontSize: 14, color: C.doux, marginTop: 3 }}>{f.detail}</div>
        </div>)}
        <div style={{ fontSize: 14, color: C.doux, marginTop: 10 }}>Coût : 0 €. Aucun service payant n'est activé.</div>
      </div>}

      {ecran === "atelier" && <div data-test="voix-atelier">
        <div style={{ fontSize: 19, fontWeight: 900, marginBottom: 6 }}>✏️ Nouvelle fiche pédagogique</div>
        <div style={{ fontSize: 16, color: C.doux, marginBottom: 10 }}>Choisissez le niveau, puis décrivez la fiche avec votre voix.</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(130px,1fr))", gap: 10, marginBottom: 14 }}>
          {NIVEAUX.map(([id, nom, age]) => <button key={id} data-test={`voix-niveau-${id}`} style={{ ...btn(C.or), flexDirection: "column", minHeight: 76 }} onClick={() => ouvrir("fiche", id)}><span style={{ fontSize: 18 }}>{nom}</span><span style={{ fontSize: 13, color: C.doux, fontWeight: 600 }}>{age}</span></button>)}
        </div>
        <details style={{ background: C.carte, borderRadius: 14, padding: 12 }}><summary style={{ fontWeight: 800, fontSize: 16, cursor: "pointer" }}>Exigences Mo Ti-Péyi rappelées</summary><ul style={{ fontSize: 15, lineHeight: 1.5 }}>{EXIGENCES_MOTIPY.map(e => <li key={e}>{e}</li>)}</ul></details>
      </div>}

      {ecran === "import" && <div data-test="voix-import">
        <div style={{ fontSize: 19, fontWeight: 900, marginBottom: 6 }}>📥 Importer un enregistrement</div>
        <div style={{ fontSize: 16, color: C.doux, marginBottom: 10, lineHeight: 1.5 }}>Le fichier reste sur cet appareil. La transcription automatique d'un fichier n'est <b>pas encore disponible</b> (aucun moteur gratuit installé) : vous pouvez l'écouter et dicter ou taper en même temps.</div>
        <label style={{ ...btn(C.or, true), width: "100%", boxSizing: "border-box" }}>🎵 Choisir un fichier audio
          <input data-test="voix-fichier" type="file" accept="audio/*" style={{ display: "none" }} onChange={e => {
            const f = e.target.files?.[0]; if (!f) return; if (audio) URL.revokeObjectURL(audio.url);
            const url = URL.createObjectURL(f); setAudio({ url, nom: f.name }); const n = nouvelleSession(idNouveau(), uid, "import", `Enregistrement : ${f.name}`); n.audio = { conserve: false, nom: f.name };
            setS(n); sRef.current = n; sauvegarder(n); setMsg({ t: `Fichier « ${f.name} » chargé (${Math.round(f.size / 1024)} Ko). Écoutez-le puis dictez ou tapez le texte.`, ok: true });
          }} />
        </label>
        {audio && <div style={{ marginTop: 12 }}>
          <audio data-test="voix-lecteur" controls src={audio.url} style={{ width: "100%" }} onLoadedMetadata={e => { const d = (e.target as HTMLAudioElement).duration; if (isFinite(d)) setAudio(a => a ? { ...a, duree: d } : a); }} />
          {audio.duree ? <div style={{ fontSize: 14, color: C.doux, marginTop: 4 }}>Durée : {Math.round(audio.duree / 60)} min · découpage prévu en {Math.max(1, Math.ceil(audio.duree / 300))} partie(s) de 5 min pour la future transcription.</div> : null}
          <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 15, marginTop: 8 }}><input type="checkbox" checked={garderAudio} onChange={e => { setGarderAudio(e.target.checked); maj(x => ({ ...x, audio: { ...(x.audio || {}), conserve: e.target.checked } as any })); }} /> Garder l'enregistrement original (sinon il est oublié quand vous quittez)</label>
          <button data-test="voix-import-studio" style={{ ...btn(C.vert, true), width: "100%", marginTop: 10 }} onClick={() => setEcran("studio")}>Ouvrir le studio pour écrire le texte</button>
        </div>}
      </div>}

      {ecran === "missions" && <div data-test="voix-missions">
        <div style={{ fontSize: 19, fontWeight: 900, marginBottom: 8 }}>🎯 Mes missions éditoriales</div>
        {!missions && <div style={{ fontSize: 16, color: C.doux }}>Chargement…</div>}
        {missions?.horsLigne && <div data-test="voix-missions-hors-ligne" role="status" style={{ background: "rgba(243,155,58,0.14)", border: `1px solid ${C.orange}`, borderRadius: 14, padding: 12, fontSize: 15, marginBottom: 10 }}>
          {missions.date ? `Connexion impossible : voici les dernières missions connues (${new Date(missions.date).toLocaleString("fr-FR")}).` : "Connexion impossible : les missions ne peuvent pas être affichées pour l'instant. Réessayez quand la connexion revient."}
        </div>}
        {missions && !missions.horsLigne && !missions.liste.length && <div data-test="voix-missions-vide" style={{ fontSize: 16, color: C.doux }}>Aucune mission éditoriale ne vous est attribuée pour l'instant. Elles apparaissent ici dès que la fondatrice vous en confie une.</div>}
        {missions?.liste.map(m => <div key={m.id} data-test="voix-mission" style={{ background: C.carte, borderRadius: 16, padding: 12, marginBottom: 10 }}>
          <div style={{ fontWeight: 900, fontSize: 17 }}>{m.titre || "Mission sans titre"}</div>
          <div style={{ fontSize: 14, color: C.doux, marginTop: 3 }}>{({ a_faire: "À faire", en_cours: "En cours", a_valider: "À valider", fait: "Validée", annule: "Annulée" } as any)[m.statut] || m.statut}{m.priorite === 1 ? " · urgente" : ""}{m.echeance || m.date_prevue ? ` · échéance ${new Date(String(m.echeance || m.date_prevue).length <= 10 ? String(m.echeance || m.date_prevue) + "T12:00:00" : String(m.echeance || m.date_prevue)).toLocaleDateString("fr-FR")}` : ""}</div>
          <button style={{ ...btn(C.vert, true), marginTop: 8 }} onClick={() => travaillerMission(m)}>🎙️ Travailler sur cette mission</button>
        </div>)}
        <div style={{ fontSize: 13, color: C.doux, marginTop: 8 }}>Lecture seule. Commentaires vocaux de la fondatrice et envoi des livrables : après la mise à jour 0158.</div>
      </div>}

      {ecran === "creations" && <div data-test="voix-creations">
        <div style={{ fontSize: 19, fontWeight: 900, marginBottom: 8 }}>🗂️ Mes créations ({liste.length})</div>
        {!liste.length && <div style={{ fontSize: 16, color: C.doux }}>Aucun travail pour l'instant. Touchez « Dicter un texte » pour commencer.</div>}
        {liste.length > 0 && <button data-test="voix-effacer-appareil" style={{ ...btn(C.rouge), width: "100%", marginBottom: 10 }} onClick={() => {
          if (!window.confirm("Appareil partagé : effacer TOUS vos brouillons de cet appareil ? Ce qui n'a pas été envoyé sera perdu.")) return;
          try { Object.keys(localStorage).filter(k => k.startsWith(`${PREFIXE}${uid}:`)).forEach(k => localStorage.removeItem(k)); } catch {}
          setS(null); sRef.current = null; rafraichir(); setMsg({ t: "Vos brouillons ont été effacés de cet appareil.", ok: true });
        }}>🧹 Appareil partagé : effacer mes brouillons de cet appareil</button>}
        {liste.map(x => <div key={x.id} data-test="voix-creation" style={{ background: C.carte, borderRadius: 16, padding: 12, marginBottom: 10 }}>
          <div style={{ fontWeight: 900, fontSize: 17 }}>{x.titre}</div>
          <div style={{ fontSize: 14, color: C.doux, margin: "3px 0 8px" }}>{libelleStatut(x.statut)}{x.etape ? ` · ${libelleEtape(x.etape)}` : ""}{x.transmission ? (x.transmission.etat === "envoye" ? " · transmis" : " · transmission en attente (non envoyée)") : ""} · {x.mots} mot(s) · modifié le {new Date(x.maj_le).toLocaleString("fr-FR")}{x.collection ? ` · ${x.collection}` : ""}</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button data-test="voix-reprendre" style={btn(C.vert, true)} onClick={() => reprendre(x.id)}>▶ Reprendre</button>
            <button style={btn(C.rouge)} onClick={() => supprimer(x.id)}>🗑 Supprimer</button>
          </div>
        </div>)}
      </div>}

      {ecran === "studio" && s && <div data-test="voix-studio">
        <div style={{ background: C.carte, borderRadius: 18, padding: 14, marginBottom: 12 }}>
          <input aria-label="Titre" data-test="voix-titre" value={s.titre} onChange={e => maj(x => ({ ...x, titre: e.target.value }))} style={{ width: "100%", boxSizing: "border-box", background: "transparent", border: "none", borderBottom: `1px solid ${C.ligne}`, color: C.texte, fontSize: 19, fontWeight: 900, padding: "4px 0", fontFamily: POLICE }} />
          <div style={{ fontSize: 14, color: C.doux, marginTop: 6 }} data-test="voix-statut">{libelleStatut(s.statut)}{s.etape ? ` · ${libelleEtape(s.etape)}` : ""}{s.niveau ? ` · ${s.niveau}` : ""}{s.collection ? ` · ${s.collection}` : ""}{s.type === "histoire" || s.type === "livre" ? ` · chapitre ${s.chapitre || 1}` : ""}{(s.personnages || []).length ? ` · personnages : ${(s.personnages || []).join(", ")}` : ""} · {nbMots(texteTravail || s.enCours)} mot(s){sauve ? ` · ✓ enregistré à ${sauve}` : ""}</div>
        </div>

        <div role="group" aria-label="Mode d'écoute" style={{ display: "flex", gap: 8, marginBottom: 10 }}>
          <button data-test="voix-dictee" aria-pressed={mode === "dictee"} style={{ ...btn(C.vert, mode === "dictee"), flex: 1 }} onClick={() => setMode("dictee")}>📝 Dictée</button>
          <button data-test="voix-commande" aria-pressed={mode === "commande"} style={{ ...btn(C.bleu, mode === "commande"), flex: 1 }} onClick={() => setMode("commande")}>🗣️ Commande</button>
        </div>
        <div style={{ fontSize: 14, color: C.doux, marginBottom: 10 }}>{mode === "dictee" ? "Tout ce que vous dites devient du texte. Pour donner un ordre : « Bellaïa, mode commande »." : `Vous pouvez dire : ${AIDE_CONVERSATION.slice(0, 6).join(" · ")}…`}</div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
          {!ecoute ? <button data-test="voix-parler" style={{ ...btn(C.rouge, true), flex: "1 1 100%", minHeight: 76, fontSize: 21, color: "#fff" }} onClick={commencer}>🎙️ {etat === "pause" ? "Reprendre" : "Commencer à parler"}</button>
            : <button data-test="voix-pause" style={{ ...btn(C.or, true), flex: "1 1 100%", minHeight: 76, fontSize: 21 }} onClick={pause}>⏸ Pause</button>}
          <button data-test="voix-arreter" disabled={etat === "inactif" || etat === "termine"} style={{ ...btn(C.doux), flex: 1 }} onClick={arreter}>⏹ Arrêter</button>
          <button data-test="voix-annuler-ecoute" disabled={!ecoute && !s.enCours} style={{ ...btn(C.doux), flex: 1 }} onClick={annulerEcoute}>✕ Annuler la phrase</button>
        </div>

        {s.enCours && <div data-test="voix-provisoire" aria-live="polite" style={{ fontSize: 18, color: C.doux, fontStyle: "italic", background: "rgba(255,255,255,0.05)", borderRadius: 12, padding: 10, marginBottom: 10 }}>… {s.enCours}</div>}

        {s.guide && !s.guide.termine && questionCourante(s.guide) && <div data-test="voix-guide" role="region" aria-label="Accompagnement" style={{ background: "linear-gradient(135deg,#1f3550,#1d1527)", border: `2px solid ${C.bleu}`, borderRadius: 18, padding: 14, marginBottom: 12 }}>
          <div style={{ fontSize: 13, color: C.doux }}>{SCRIPTS[s.guide.script as "histoire" | "fiche"].titre} · question {progression(s.guide).n} sur {progression(s.guide).total}</div>
          <div data-test="voix-guide-question" style={{ fontSize: 20, fontWeight: 900, margin: "6px 0" }}>{questionCourante(s.guide)!.question}</div>
          <div style={{ fontSize: 15, color: C.doux }}>{questionCourante(s.guide)!.aide}</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
            <button data-test="voix-guide-repeter" style={btn(C.bleu)} onClick={() => repondreGuide("répète", false)}>🔊 Répéter</button>
            <button data-test="voix-guide-precedent" style={btn(C.doux)} onClick={() => repondreGuide("précédent", false)}>↩️ Précédent</button>
            <button data-test="voix-guide-passer" style={btn(C.doux)} onClick={() => repondreGuide("passe", false)}>⏭ Passer</button>
            <button data-test="voix-guide-terminer" style={btn(C.vert)} onClick={() => repondreGuide("termine", false)}>✔ Terminer</button>
          </div>
          <form onSubmit={e => { e.preventDefault(); const f = e.currentTarget.elements.namedItem("reponse") as HTMLInputElement; if (f.value.trim()) { repondreGuide(f.value, false); f.value = ""; } }} style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <input name="reponse" data-test="voix-guide-reponse" aria-label="Répondre au clavier" placeholder="Ou répondez au clavier…" style={{ flex: 1, minHeight: 48, fontSize: 17, borderRadius: 12, padding: "0 12px", fontFamily: POLICE }} />
            <button data-test="voix-guide-envoyer" style={btn(C.vert, true)}>OK</button>
          </form>
        </div>}
        {(s.type === "histoire" || s.type === "fiche") && !s.guide && <button data-test="voix-guide-lancer" style={{ ...btn(C.bleu), width: "100%", marginBottom: 12 }} onClick={() => lancerGuide(s.type === "fiche" ? "fiche" : "histoire")}>🧭 M'accompagner pas à pas</button>}

        <div role="tablist" aria-label="Versions du texte" style={{ display: "flex", gap: 6, overflowX: "auto", marginBottom: 8, paddingBottom: 4 }}>
          {COUCHES.map(([c, nom]) => <button key={c} role="tab" aria-selected={vue === c} data-test={`voix-couche-${c}`} onClick={() => { setVue(c); setEdition(null); }} style={{ ...btn(C.or, vue === c), minHeight: 44, padding: "6px 12px", fontSize: 14, whiteSpace: "nowrap", opacity: texteDe(s.doc, c) || c === "original" ? 1 : 0.6 }}>{nom}</button>)}
        </div>
        <div style={{ fontSize: 13, color: C.doux, marginBottom: 6 }}>{COUCHES.find(c => c[0] === vue)?.[2]}</div>
        {edition !== null ? <div>
          <textarea data-test="voix-edition" aria-label="Modifier le texte" value={edition} onChange={e => setEdition(e.target.value)} rows={10} style={{ width: "100%", boxSizing: "border-box", fontSize: 18, lineHeight: 1.5, borderRadius: 14, padding: 12, background: "#fff", color: "#1a1020", fontFamily: POLICE }} />
          <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
            <button data-test="voix-edition-ok" style={btn(C.vert, true)} onClick={() => { const r = modifier(s.doc, vue, edition, uid, vue === "reformule" ? "reformulation" : vue === "structure" ? "structuration" : vue === "valide" ? "validation" : "correction_manuelle", { peutValider: fondatrice }); if (!r.ok) { setMsg({ t: (r as any).raison }); return; } maj(x => ({ ...x, doc: r.doc })); setEdition(null); setMsg({ t: "Modification enregistrée.", ok: true }); }}>✔ Enregistrer</button>
            <button style={btn(C.doux)} onClick={() => setEdition(null)}>Abandonner</button>
          </div>
        </div> : <div data-test="voix-texte" aria-live="polite" style={{ whiteSpace: "pre-wrap", fontSize: 19, lineHeight: 1.6, background: "rgba(255,255,255,0.04)", border: `1px solid ${C.ligne}`, borderRadius: 14, padding: 14, minHeight: 140 }}>
          {texteDe(s.doc, vue) || <span style={{ color: C.doux }}>{vue === "original" ? "Votre texte apparaîtra ici pendant que vous parlez." : "Cette version n'existe pas encore."}</span>}
        </div>}

        {proposition && <div data-test="voix-proposition" style={{ background: C.carte, border: `2px solid ${C.vert}`, borderRadius: 16, padding: 12, marginTop: 10 }}>
          <div style={{ fontWeight: 900, fontSize: 16, marginBottom: 6 }}>{proposition.titre}</div>
          <div style={{ whiteSpace: "pre-wrap", fontSize: 17, lineHeight: 1.55 }}>
            {difference(texteDe(s.doc, proposition.couche) || texteDe(s.doc, "corrige") || texteDe(s.doc, "original"), proposition.texte).map((d, i) => <span key={i} style={d.type === "ajout" ? { background: "rgba(79,191,122,0.3)" } : d.type === "retrait" ? { textDecoration: "line-through", color: "#ff9b94" } : undefined}>{d.texte}</span>)}
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
            <button data-test="voix-garder" style={btn(C.vert, true)} onClick={garderProposition}>✔ Garder</button>
            <button style={btn(C.doux)} onClick={() => setProposition(null)}>✕ Ne pas garder</button>
          </div>
        </div>}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 8, marginTop: 12 }}>
          <button data-test="voix-relire" style={btn(C.bleu)} onClick={() => relire()}>{lecture ? "⏹ Arrêter la lecture" : "🔊 Relire"}</button>
          <button data-test="voix-corriger" disabled={!perm("editions.correction") && !fondatrice} style={btn(C.or)} onClick={proposerCorrection}>🖍️ Corriger</button>
          <button data-test="voix-modifier" disabled={vue === "original" || (vue === "valide" && !fondatrice)} style={btn(C.or)} onClick={() => setEdition(texteDe(s.doc, vue) || texteDe(s.doc, coucheDeTravail(s.doc)))}>⌨️ Modifier</button>
          <button data-test="voix-structurer" style={btn(C.or)} onClick={proposerStructure}>🧩 Structurer</button>
          <button data-test="voix-annuler" style={btn(C.doux)} onClick={annulerModif}>↩️ Annuler</button>
          <button data-test="voix-enregistrer" style={btn(C.vert)} onClick={() => executer({ action: "enregistrer", libelle: "Enregistrer", sensible: false })}>💾 Enregistrer</button>
          {(s.type === "histoire" || s.type === "livre") && <>
            <button data-test="voix-chapitre" style={btn(C.or)} onClick={() => executer({ action: "nouveau_chapitre", libelle: "Nouveau chapitre", sensible: false })}>➕ Chapitre</button>
            <button data-test="voix-personnage" style={btn(C.or)} onClick={() => { const nom = window.prompt("Nom du personnage ?") || ""; executer({ action: "ajouter_personnage", libelle: "Ajouter un personnage", sensible: false, nom: nom.trim() || undefined }); }}>👤 Personnage</button>
          </>}
          <button data-test="voix-transmettre" style={btn(C.vert, true)} onClick={() => executer({ action: "transmettre_validation", libelle: "Transmettre pour validation", sensible: true })}>📤 Transmettre</button>
        </div>

        {/* Repli clavier (toujours disponible) : la dictée du clavier du téléphone passe aussi par ici */}
        <details style={{ marginTop: 14, background: C.carte, borderRadius: 14, padding: 12 }} open={!cap?.reconnaissance.presente}>
          <summary style={{ fontWeight: 800, fontSize: 16, cursor: "pointer" }}>⌨️ Écrire ou dicter avec le clavier</summary>
          <div style={{ fontSize: 14, color: C.doux, margin: "6px 0" }}>Touchez la zone, puis le micro 🎤 du clavier de votre téléphone pour dicter.</div>
          <textarea data-test="voix-saisie" aria-label="Écrire ou dicter avec le clavier" value={saisie} onChange={e => setSaisie(e.target.value)} rows={4} style={{ width: "100%", boxSizing: "border-box", fontSize: 18, borderRadius: 12, padding: 10, fontFamily: POLICE }} />
          <button data-test="voix-saisie-ajouter" style={{ ...btn(C.vert, true), marginTop: 8 }} onClick={() => { if (!saisie.trim()) return; maj(x => ({ ...x, doc: ajouterOriginal(x.doc, saisie, uid, "clavier") })); setSaisie(""); setVue("original"); }}>➕ Ajouter au texte</button>
        </details>
        <div style={{ fontSize: 13, color: C.doux, marginTop: 12 }}>Sauvegarde : sur cet appareil, automatiquement. Envoi à l'espace privé Bellaïa : après la mise à jour 0158 (non appliquée). Historique : {s.doc.versions.length} version(s), {s.segments.length} passage(s) dicté(s).</div>
      </div>}
    </div>
  );
}
const TUTILES_FILTREES = (simple: boolean) => TUILES.filter(t => !simple || t.simple);
