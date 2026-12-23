"use client";
// ═══════════════════════════════════════════════════════════
// Bellaïa Voice Signature — assistante vocale plein écran de la fondatrice.
// Réutilise : moteur vocal commun (lib/voix/moteurVocal.ts, reconnaissance) et son volet synthèse (syntheseVocale.ts),
// moteur interne (consultations, sans crédit d'IA), Import Studio (analyse des fichiers), mémoire structurée.
// Animations = état RÉEL : ondes pilotées par le niveau du micro (ou, à défaut, par la transcription en direct),
// rotation d'analyse seulement pendant un traitement réel, impulsions de réponse sur les mots réellement prononcés.
// iOS : écoute uniquement au premier plan, après un geste ; aucune écoute en arrière-plan.
// ═══════════════════════════════════════════════════════════
import React, { useCallback, useEffect, useRef, useState } from "react";
import { MoteurVocal, constructeurReconnaissance } from "../../lib/voix/moteurVocal";
import { SyntheseVocale, REGLAGES_DEFAUT, voixFeminines, type ReglagesVoix } from "../../lib/voix/syntheseVocale";
import { lecteurSupabase } from "../../lib/moteurInterne";
import { lireRapportGuardian } from "../../lib/guardian/client";
import { comprendre, norm, COMMANDES } from "./intentions";
import { comprendreLife, repondreLife, executerLife } from "./lifeIntentions";
import { comprendreDomaine, repondreDomaine, PAGE_DOMAINE } from "./domainesIntentions";
import { charger as chargerLife, type ApiLife } from "../life/stockage";
import { sbSelect, sbInsert, sbUpdate, sbDelete } from "../events/eventsAtelierLib";
import { repondre, LIBELLE_ETAPE, type Etape, type Reponse, type Proposition } from "./cerveau";
import { texteErreurTechnique, completerRelance, type Fil } from "./conversation";
import { depotLocal, depotDistant, corriger, LIBELLE_NATURE, NATURES, type Souvenir, type Depot } from "./memoire";
import { analyserFichier, analyserIdee, libelleConfiance, pageAtelier } from "../core/importStudio/entrees";
import { LIBELLE_POLE } from "../core/importStudio/routage";
import { deposerDansBoite } from "../core/importStudio/boite";
import { IconeSignature, SIG } from "../signature/IconeSignature";
const API_LIFE: ApiLife = { select: sbSelect, insert: (t, r) => sbInsert(t, r), update: sbUpdate, remove: sbDelete };
const stockLife = () => (typeof localStorage === "undefined" ? null : localStorage);

type Message = { id: string; role: "moi" | "bellaia"; texte: string; propositions?: Proposition[]; t: string };
type Conversation = { id: string; debut: string; messages: Message[] };
type Mode = "appuyer" | "continu";
const estIOS = () => typeof navigator !== "undefined" && (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && (navigator as any).maxTouchPoints > 1));
const CLE_CONV = "bellaia_conversations_v1", CLE_REGLAGES = "bellaia_voix_reglages_v1";
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
const lire = <T,>(k: string, d: T): T => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v ?? d; } catch { return d; } };
const ecrire = (k: string, v: any) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage indisponible */ } };

// ── Sphère : dessin Canvas piloté par l'état et le niveau mesuré ─────────────
function Sphere({ etape, niveau, onToucher, compacte }: { etape: Etape; niveau: React.MutableRefObject<number>; onToucher: () => void; compacte?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null); const etapeRef = useRef(etape); etapeRef.current = etape;
  useEffect(() => {
    const c = ref.current; if (!c) return; const ctx = c.getContext("2d"); if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1); const T = 300; c.width = T * dpr; c.height = T * dpr; ctx.scale(dpr, dpr);
    let raf = 0, lisse = 0; const debut = performance.now(); const reduit = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const dessiner = (now: number) => {
      const t = (now - debut) / 1000, e = etapeRef.current, cx = T / 2, cy = T / 2;
      lisse += (Math.min(1, niveau.current) - lisse) * 0.25; const n = lisse;
      ctx.clearRect(0, 0, T, T);
      const erreur = e === "erreur", conf = e === "confirmation";
      const teinte = erreur ? [233, 160, 170] : conf ? [233, 198, 203] : [222, 199, 150];
      const respire = e === "attente" ? 0.03 * Math.sin(t * 1.4) : 0;
      const R = 62 * (1 + respire + 0.14 * n);
      // halo
      const halo = ctx.createRadialGradient(cx, cy, R * 0.6, cx, cy, R * 2.3);
      halo.addColorStop(0, `rgba(${teinte},${0.28 + 0.3 * n})`); halo.addColorStop(1, "rgba(14,18,41,0)");
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, R * 2.3, 0, Math.PI * 2); ctx.fill();
      // anneaux
      const vit = reduit ? 0 : e === "analyse" ? 2.4 : e === "ecoute" || e === "transcription" ? 0.7 : e === "action" ? 1.4 : 0.25;
      for (let k = 0; k < 3; k++) {
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * vit * (k % 2 ? -1 : 1) + k * 1.1);
        ctx.strokeStyle = `rgba(${teinte},${0.22 + 0.1 * k})`; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(0, 0, R * (1.45 + k * 0.22), R * (0.5 + k * 0.12), 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
      // arc d'analyse : seulement pendant un traitement réel
      if (e === "analyse" || e === "action") { ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 3.2); ctx.strokeStyle = `rgba(${teinte},0.9)`; ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(0, 0, R * 1.28, 0, Math.PI * 0.55); ctx.stroke(); ctx.restore(); }
      // ondes : niveau mesuré (micro, transcription ou mots prononcés)
      if (e === "ecoute" || e === "transcription" || e === "reponse") {
        ctx.beginPath(); const N = 96;
        for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2; const r = R * 1.16 + n * 26 * (0.55 + 0.45 * Math.sin(a * 6 + t * 5) * Math.sin(a * 3 - t * 3)); const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.strokeStyle = `rgba(${e === "reponse" ? "233,198,203" : teinte},${0.45 + 0.5 * n})`; ctx.lineWidth = 2; ctx.stroke();
      }
      if (conf) { ctx.strokeStyle = "rgba(233,198,203,0.85)"; ctx.lineWidth = 2; ctx.setLineDash([6, 7]); ctx.beginPath(); ctx.arc(cx, cy, R * 1.32, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
      // sphère
      const g = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
      g.addColorStop(0, erreur ? "#fbe3e6" : "#fff4dc"); g.addColorStop(0.45, erreur ? "#e9a0aa" : "#dec796"); g.addColorStop(1, erreur ? "#7a3442" : "#6e5426");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.beginPath(); ctx.ellipse(cx - R * 0.3, cy - R * 0.42, R * 0.38, R * 0.2, -0.5, 0, Math.PI * 2); ctx.fill();
      raf = requestAnimationFrame(dessiner);
    };
    raf = requestAnimationFrame(dessiner); return () => cancelAnimationFrame(raf);
  }, [niveau]);
  return <canvas ref={ref} data-test="voix-sphere" onClick={onToucher} aria-label={`Bellaïa : ${LIBELLE_ETAPE[etape]}`} role="img" style={{ width: compacte ? 170 : 300, height: compacte ? 170 : 300, maxWidth: "78vw", maxHeight: "78vw", cursor: "pointer", touchAction: "manipulation", transition: "width .4s ease, height .4s ease" }} />;
}

export default function BellaiaVoix({ onFermer, onPage, pagesConnues, prenom }: { onFermer: () => void; onPage: (p: Proposition) => void; pagesConnues: string[]; prenom?: string }) {
  const [etape, setEtapeBrut] = useState<Etape>("attente"); const etapeRef = useRef<Etape>("attente");
  const setEtape = (e: Etape) => { etapeRef.current = e; setEtapeBrut(e); };
  const [mode, setMode] = useState<Mode>("appuyer"); const modeRef = useRef<Mode>("appuyer"); modeRef.current = mode;
  const [silencieux, setSilencieux] = useState(false); const silRef = useRef(false); silRef.current = silencieux;
  const [provisoire, setProvisoire] = useState("");
  const [saisie, setSaisie] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [conv, setConv] = useState<Conversation>(() => ({ id: uid(), debut: new Date().toISOString(), messages: [] }));
  const [panneau, setPanneau] = useState<null | "historique" | "memoire" | "reglages" | "commandes">(null);
  const [reglages, setReglages] = useState<ReglagesVoix & { ondes: boolean }>({ ...REGLAGES_DEFAUT, ondes: true });
  const regRef = useRef(reglages); regRef.current = reglages;
  const [souvenirs, setSouvenirs] = useState<Souvenir[]>([]); const souvRef = useRef<Souvenir[]>([]); souvRef.current = souvenirs;
  // Fil de conversation (10 min, mémoire de l'écran uniquement) : « détaille », « continue », « répète »
  const filRef = useRef<Fil | null>(null); const dernierRef = useRef<string | null>(null);
  const [depot, setDepot] = useState<Depot | null>(null);
  const [parle, setParle] = useState(false);
  const [confirmation, setConfirmation] = useState<Reponse["confirmer"] | null>(null); const confRef = useRef<Reponse["confirmer"] | null>(null); confRef.current = confirmation;
  const [voixDispo, setVoixDispo] = useState<any[]>([]);
  const [info, setInfo] = useState("");
  const niveau = useRef(0);
  const synth = useRef<SyntheseVocale | null>(null); const moteur = useRef<MoteurVocal | null>(null);
  const audio = useRef<{ stream?: MediaStream; ctx?: AudioContext; raf?: number } | null>(null);
  const tourParole = useRef(0); const demandeRef = useRef<string | null>(null);
  const tampon = useRef(""); const silenceT = useRef<any>(null); const derniersFichiers = useRef<any[]>([]);
  const provRef = useRef("");
  const fichiers = useRef<HTMLInputElement>(null); const fil = useRef<HTMLDivElement>(null);
  const [recoDispo, setRecoDispo] = useState(true);

  // Initialisation : réglages, mémoire (base si installée, sinon appareil), historique
  useEffect(() => {
    synth.current = new SyntheseVocale();
    setReglages(r => ({ ...r, ...lire(CLE_REGLAGES, {}) }));
    const majVoix = () => setVoixDispo(voixFeminines(synth.current?.voix() || []));
    majVoix(); try { window.speechSynthesis?.addEventListener?.("voiceschanged", majVoix); } catch { /* rien */ }
    (async () => {
      let d: Depot | null = null;
      try { const tok = localStorage.getItem("bellaia_token"); if (tok) d = await depotDistant(process.env.NEXT_PUBLIC_SUPABASE_URL || "", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "", tok); } catch { /* table absente ou réseau */ }
      d = d || depotLocal(typeof localStorage !== "undefined" ? localStorage : null);
      setDepot(d); try { setSouvenirs(await d.lire()); } catch { setSouvenirs([]); }
    })();
    return () => { arreterTout(); try { window.speechSynthesis?.removeEventListener?.("voiceschanged", majVoix); } catch { /* rien */ } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { ecrire(CLE_REGLAGES, reglages); }, [reglages]);
  useEffect(() => { fil.current?.scrollTo({ top: fil.current.scrollHeight, behavior: "smooth" }); }, [messages, provisoire]);

  const convRef = useRef(conv); convRef.current = conv;
  const memoriserConv = (msgs: Message[]) => {
    const c = { ...convRef.current, messages: msgs }; convRef.current = c; setConv(c);
    const toutes: Conversation[] = lire(CLE_CONV, []); ecrire(CLE_CONV, [c, ...toutes.filter(x => x.id !== c.id)].slice(0, 30));
  };
  const ajouterMsg = (m: Omit<Message, "id" | "t">) => setMessages(l => { const n = [...l, { ...m, id: uid(), t: new Date().toISOString() }]; memoriserConv(n); return n; });

  // ── Micro : niveau réel (Web Audio) ─────────────────────────
  const demarrerOndes = async () => {
    // iPhone : capter le micro en parallèle de la reconnaissance la coupe (session audio partagée) → ondes alimentées par la transcription.
    if (!regRef.current.ondes || audio.current || estIOS()) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const AC = (window as any).AudioContext || (window as any).webkitAudioContext; const ctx: AudioContext = new AC();
      const an = ctx.createAnalyser(); an.fftSize = 512; ctx.createMediaStreamSource(stream).connect(an);
      const buf = new Uint8Array(an.fftSize); audio.current = { stream, ctx };
      const boucle = () => { an.getByteTimeDomainData(buf); let s = 0; for (const v of buf) { const x = (v - 128) / 128; s += x * x; } niveau.current = Math.min(1, Math.sqrt(s / buf.length) * 4.5); if (audio.current) audio.current.raf = requestAnimationFrame(boucle); };
      boucle();
    } catch { audio.current = null; /* ondes alimentées par la transcription en direct */ }
  };
  const arreterOndes = () => { const a = audio.current; audio.current = null; if (!a) return; if (a.raf) cancelAnimationFrame(a.raf); a.stream?.getTracks().forEach(t => t.stop()); try { a.ctx?.close(); } catch { /* rien */ } niveau.current = 0; };

  // ── Écoute (moteur vocal commun) ───────────────────────────
  // iPhone : Safari renvoie souvent des résultats seulement PROVISOIRES (jamais « définitifs » avant l'arrêt) ;
  // la dernière transcription provisoire est donc retenue, sinon la phrase était perdue sans message (cause du P0 du 21/12).
  const finPhrase = () => { const t = (tampon.current.trim() || provRef.current.trim()); tampon.current = ""; provRef.current = ""; setProvisoire(""); clearTimeout(silenceT.current); moteur.current?.arreter(); arreterOndes(); if (t) traiterRef.current?.(t); else if (etapeRef.current !== "analyse") setEtape("attente"); };
  const ecouter = () => {
    synth.current?.interrompre(); synth.current?.deverrouiller(); setParle(false); provRef.current = "";
    if (!moteur.current) moteur.current = new MoteurVocal({
      resultat: (t, definitif) => {
        if (definitif) { tampon.current = (tampon.current + " " + t).trim(); provRef.current = tampon.current; setProvisoire(tampon.current); setEtape("transcription"); }
        else if (t) { provRef.current = (tampon.current + " " + t).trim(); setProvisoire(provRef.current); setEtape("transcription"); if (!audio.current) niveau.current = Math.min(1, 0.35 + Math.random() * 0.4); }
        clearTimeout(silenceT.current); silenceT.current = setTimeout(finPhrase, estIOS() ? 2000 : 1500); // iPhone : segments provisoires plus espacés
      },
      erreur: code => {
        if (code === "no-speech") return; arreterOndes();
        setEtape("erreur"); setInfo(code === "not-allowed" || code === "service-not-allowed" ? "Le micro est refusé : autorisez-le dans les réglages de Safari pour ce site." : code === "network" ? "La reconnaissance vocale de l'appareil n'est pas joignable (réseau)." : code === "audio-capture" ? "Le micro est occupé par une autre application." : `Écoute interrompue (${code}).`);
      },
      fin: () => { if (tampon.current.trim() || provRef.current.trim()) finPhrase(); else { arreterOndes(); if (etapeRef.current === "ecoute") setEtape("attente"); } },
    });
    if (!moteur.current.disponible) { setRecoDispo(false); setInfo("La reconnaissance vocale n'est pas disponible sur ce navigateur : écrivez, ou utilisez le micro du clavier."); return; }
    tampon.current = ""; setInfo("");
    if (moteur.current.demarrer()) { setEtape("ecoute"); demarrerOndes(); } else { setEtape("erreur"); setInfo("Impossible de démarrer l'écoute."); }
  };
  const couperMicro = () => { clearTimeout(silenceT.current); moteur.current?.arreter(); arreterOndes(); tampon.current = ""; setProvisoire(""); setEtape("attente"); };
  const arreterTout = () => { couperMicro(); synth.current?.interrompre(); };
  const interrompre = () => { tourParole.current++; synth.current?.interrompre(); setParle(false); niveau.current = 0; if (modeRef.current === "continu") ecouter(); else setEtape("attente"); };

  // ── Réponse vocale ─────────────────────────────────────────
  const dire = (texte: string, apres?: () => void) => {
    if (silRef.current || !synth.current?.disponible || !texte) { apres?.(); return; }
    setParle(true); const tour = ++tourParole.current;
    void synth.current.parler(texte, regRef.current, () => setParle(true), () => { setParle(false); niveau.current = 0; if (tour !== tourParole.current) return; /* parole interrompue : pas de double relance */ const e = synth.current?.derniereErreur; if (e) setInfo(e === "not-allowed" ? "Le son de Bellaïa est bloqué par l'iPhone : touchez le micro ou la sphère pour le réactiver. Réponse écrite affichée." : `La voix n'a pas pu être lue (${e}). Réponse écrite affichée.`); apres?.(); }, "conversation")
      .then(r => { if (r.statut === "indisponible" || r.statut === "synthese_absente") setInfo(r.motif); });
  };
  useEffect(() => { if (!parle) return; const i = setInterval(() => { niveau.current = window.speechSynthesis?.speaking ? 0.3 + 0.5 * Math.abs(Math.sin(Date.now() / 140)) : 0; }, 60); return () => { clearInterval(i); niveau.current = 0; }; }, [parle]);

  const apresReponse = (r: Reponse) => {
    if (r.ouvrir) { if (r.ouvrir.brouillon) { try { sessionStorage.setItem(r.ouvrir.brouillon.cle, JSON.stringify(r.ouvrir.brouillon.valeur)); } catch { /* stockage indisponible : l'écran s'ouvre sans cible */ } }
      onPage({ libelle: r.ouvrir.libelle, page: r.ouvrir.page, bshSection: r.ouvrir.bshSection }); return; }
    if (r.controle === "fermer") { onFermer(); return; }
    if (modeRef.current === "continu" && !confRef.current && etapeRef.current !== "erreur") ecouter(); else if (etapeRef.current === "reponse") setEtape("attente");
  };

  // ── Traitement d'une phrase ────────────────────────────────
  const traiter = useCallback(async (texte: string) => {
    ajouterMsg({ role: "moi", texte });
    // Confirmation en attente : « oui » / « non »
    if (confRef.current) {
      const n = norm(texte);
      if (/^(oui|vas y|d accord|confirme|ok)\b/.test(n) && confRef.current.action) { const act = confRef.current.action; setConfirmation(null); setEtape("action"); const res = await executerLife(API_LIFE, stockLife(), act).catch(e => ({ ok: false, texte: `Je n'ai rien enregistré : ${String(e?.message || e).slice(0, 120)}` })); ajouterMsg({ role: "bellaia", texte: res.texte, propositions: pagesConnues.includes("life") ? [{ libelle: "Ouvrir Bellaïa Life", page: "life" }] : undefined }); setEtape(res.ok ? "reponse" : "erreur"); dire(res.texte, () => setEtape("attente")); return; }
      if (/^(oui|vas y|d accord|confirme|ok)\b/.test(n)) { const p = confRef.current.proposition; setConfirmation(null); ajouterMsg({ role: "bellaia", texte: `C'est parti : ${p.libelle.toLowerCase()}.` }); dire("C'est parti.", () => onPage(p)); return; }
      if (/^(non|annule|laisse tomber|pas maintenant)\b/.test(n)) { setConfirmation(null); ajouterMsg({ role: "bellaia", texte: "Très bien, je n'ai rien fait." }); setEtape("reponse"); dire("Très bien, je n'ai rien fait.", () => setEtape("attente")); return; }
    }
    setEtape("analyse");
    let r: Reponse;
    try {
      // Bellaïa Life (espace personnel, séparé du professionnel) : lecture directe, écriture seulement après « oui ».
      const il = pagesConnues.includes("life") ? comprendreLife(texte) : null;
      if (il) {
        const els = await chargerLife(API_LIFE, stockLife()).then(c => (c.mode === "hors_ligne" && il.type === "life_jour" && !c.depuis ? null : c.elements)).catch(() => null);
        const rl = repondreLife(il, els);
        r = { texte: rl.texte, propositions: [{ libelle: "Ouvrir Bellaïa Life", page: "life" }],
          ...(rl.confirmer ? { confirmer: { question: rl.confirmer.question, proposition: { libelle: "Ouvrir Bellaïa Life", page: "life" }, action: rl.confirmer.action }, etat: "confirmation" as const } : {}) };
      } else if (comprendre(texte).type === "inconnu" && comprendreDomaine(texte)) {
        // Academy, Finance, Business, Projets, Fichiers, Automatisations : lecture seule, avec les droits de la personne connectée.
        const d = comprendreDomaine(texte)!; const pd = PAGE_DOMAINE[d];
        const txt = await repondreDomaine(d, lecteurSupabase(), new Date(), typeof localStorage !== "undefined" ? localStorage : null, () => lireRapportGuardian());
        r = { texte: txt, propositions: pagesConnues.includes(pd.page) ? [{ libelle: `Ouvrir ${pd.libelle}`, page: pd.page }] : [] };
      } else {
      let i = comprendre(texte);
      // Relance courte (« Et demain ? ») : complète la demande précédente si elle devient compréhensible.
      if (i.type === "inconnu") { const c = completerRelance(demandeRef.current, norm(texte)); if (c) { const j = comprendre(c); if (j.type !== "inconnu") { i = j; texte = c; } } }
      if (i.type !== "inconnu" && i.type !== "suite" && i.type !== "controle" && i.type !== "salutation") demandeRef.current = texte;
      if (i.type === "importer" && derniersFichiers.current.length) {
        const f = derniersFichiers.current; const pages = f.map(x => pageAtelier(x)).filter(Boolean) as string[];
        r = { texte: `${f.length} fichier${f.length > 1 ? "s" : ""} déposé${f.length > 1 ? "s" : ""} dans Import Studio et orienté${f.length > 1 ? "s" : ""}. Pour enregistrer l'original, ouvrez l'atelier proposé.`, propositions: [...new Set(pages)].filter(p => pagesConnues.includes(p)).map(p => ({ libelle: `Ouvrir l'atelier (${p})`, page: p })).concat(pagesConnues.includes("import_studio") ? [{ libelle: "Voir Import Studio", page: "import_studio" }] : []) };
      } else r = await repondre(i, { lire: lecteurSupabase(), souvenirs: souvRef.current, pagesConnues, guardian: () => lireRapportGuardian(), prenom, fil: filRef.current, dernier: dernierRef.current });
      if (i.type === "idee" && i.texte) { const a = analyserIdee(i.texte); deposerDansBoite(localStorage, [{ ...a, id: uid(), ajoute: new Date().toISOString(), note: "Idée dictée à Bellaïa." }]); }
      }
    } catch (e) { r = { texte: texteErreurTechnique(e, typeof navigator === "undefined" || navigator.onLine !== false), etat: "erreur" }; }
    if (r.fil) filRef.current = r.fil;
    if (r.texte && r.etat !== "erreur") dernierRef.current = r.texte;
    // Mémoire
    if (r.memoire?.ajout && depot) { try { await depot.ecrire(r.memoire.ajout); setSouvenirs(await depot.lire()); } catch { r = { ...r, texte: r.texte + " (Je n'ai pas pu l'enregistrer : réessayez.)" }; } }
    if (r.memoire?.oubli && depot) { for (const id of r.memoire.oubli) { try { await depot.effacer(id); } catch { /* rien */ } } setSouvenirs(await depot.lire().catch(() => souvRef.current)); }
    // Contrôles
    if (r.controle === "stop") { interrompre(); setEtape("attente"); return; }
    if (r.controle === "silence") setSilencieux(true);
    if (r.controle === "parole") setSilencieux(false);
    if (r.controle === "plus_lent") setReglages(x => ({ ...x, vitesse: Math.max(0.6, x.vitesse - 0.15) }));
    if (r.controle === "plus_vite") setReglages(x => ({ ...x, vitesse: Math.min(1.6, x.vitesse + 0.15) }));
    if (r.importer && !derniersFichiers.current.length && /joignez/i.test(r.texte)) setTimeout(() => fichiers.current?.click(), 300);
    if (r.confirmer) setConfirmation(r.confirmer);
    ajouterMsg({ role: "bellaia", texte: r.texte, propositions: r.propositions });
    setEtape(r.confirmer ? "confirmation" : r.etat === "erreur" ? "erreur" : r.ouvrir ? "action" : "reponse");
    dire(r.confirmer ? `${r.texte} ${r.confirmer.question}` : r.texte, () => apresReponse(r));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [depot, pagesConnues]);

  // ── Fichiers pendant la conversation (Import Studio) ───────
  const traiterRef = useRef<((t: string) => void) | null>(null); traiterRef.current = traiter;
  const recevoir = async (liste: FileList | null) => {
    if (!liste?.length) return; setEtape("analyse");
    const res: any[] = [];
    for (const f of Array.from(liste)) {
      let texte: string | undefined; if (/\.(txt|md|csv)$/i.test(f.name)) { try { texte = (await f.text()).slice(0, 20000); } catch { /* illisible */ } }
      const a = analyserFichier(f.name, texte); res.push({ ...a, id: uid(), taille: f.size, ajoute: new Date().toISOString(), note: a.format.note });
    }
    deposerDansBoite(localStorage, res); derniersFichiers.current = res;
    const lignes = res.map(a => `• ${a.nom} : ${libelleConfiance(a.confiance)}${a.pole ? `, ${LIBELLE_POLE[a.pole as keyof typeof LIBELLE_POLE]}` : ""}. ${a.format.exploitable ? (texte(a) ? "Texte lu." : "Contenu lu à l'enregistrement dans l'atelier.") : "Contenu non analysé ici (" + a.format.note + ")."}${a.manquants.length ? ` À compléter : ${a.manquants.join(", ")}.` : ""}`);
    ajouterMsg({ role: "moi", texte: `${res.length} fichier${res.length > 1 ? "s" : ""} joint${res.length > 1 ? "s" : ""}` });
    const t = `J'ai reçu ${res.length} fichier${res.length > 1 ? "s" : ""}, déposé${res.length > 1 ? "s" : ""} dans Import Studio :\n${lignes.join("\n")}\nQue voulez-vous en faire ? Vous pouvez me le dire.`;
    ajouterMsg({ role: "bellaia", texte: t, propositions: [...new Set(res.map(pageAtelier).filter(Boolean) as string[])].filter(p => pagesConnues.includes(p)).map(p => ({ libelle: `Ouvrir l'atelier (${p})`, page: p })) });
    setEtape("reponse"); dire(`J'ai reçu ${res.length} fichier${res.length > 1 ? "s" : ""}. Que voulez-vous en faire ?`, () => { if (modeRef.current === "continu") ecouter(); else setEtape("attente"); });
  };
  const texte = (a: any) => /\.(txt|md|csv)$/i.test(a.nom);

  const envoyerSaisie = () => { const t = saisie.trim(); if (!t) return; setSaisie(""); couperMicro(); synth.current?.deverrouiller(); traiter(t); };
  const toucherSphere = () => { synth.current?.deverrouiller(); if (parle) interrompre(); else if (etapeRef.current === "ecoute" || etapeRef.current === "transcription") finPhrase(); else ecouter(); };
  const nouvelleConv = () => { arreterTout(); setMessages([]); setConv({ id: uid(), debut: new Date().toISOString(), messages: [] }); setConfirmation(null); setPanneau(null); };

  const ecouteActive = etape === "ecoute" || etape === "transcription";
  const bRond = (actif = false, couleur: string = SIG.or): React.CSSProperties => ({ width: 52, height: 52, borderRadius: 999, border: `1px solid ${actif ? couleur : SIG.ligneForte}`, background: actif ? "rgba(222,199,150,0.14)" : "rgba(255,255,255,0.03)", color: actif ? couleur : SIG.ivoire, display: "grid", placeItems: "center", cursor: "pointer", flex: "none" });
  const salut = (() => { const h = new Date().getHours(); return h < 12 ? "Bonjour" : h < 18 ? "Bel après-midi" : "Bonsoir"; })();

  return (
    <div data-test="voix" data-etape={etape} style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", flexDirection: "column", background: "radial-gradient(120% 80% at 50% 30%, #1b2150 0%, #0e1229 55%, #070915 100%)", color: SIG.ivoire, fontFamily: SIG.sans, paddingTop: "env(safe-area-inset-top,0px)", paddingBottom: "env(safe-area-inset-bottom,0px)" }}>
      {/* Barre haute */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px" }}>
        <button data-test="voix-fermer" aria-label="Fermer Bellaïa" onClick={() => { arreterTout(); onFermer(); }} style={{ ...bRond(), width: 44, height: 44 }}><IconeSignature nom="fermer" taille={19} /></button>
        <div style={{ flex: 1, textAlign: "center" }}><div style={{ fontFamily: SIG.serif, fontSize: 22, fontWeight: 600, letterSpacing: 1 }}>Bellaïa</div><div style={{ fontSize: 10.5, letterSpacing: 2.2, textTransform: "uppercase", color: SIG.or }}>Personal Intelligence</div></div>
        {(["historique", "memoire", "reglages"] as const).map(k => <button key={k} data-test={`voix-${k}`} aria-label={k === "historique" ? "Historique" : k === "memoire" ? "Mémoire" : "Réglages"} onClick={() => setPanneau(p => p === k ? null : k)} style={{ ...bRond(panneau === k), width: 44, height: 44 }}><IconeSignature nom={k === "historique" ? "liste" : k === "memoire" ? "idee" : "reglages"} taille={18} /></button>)}
      </div>

      {/* Sphère et état */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: messages.length ? "0 0 auto" : 1, justifyContent: "center", minHeight: 0 }}>
        <Sphere etape={etape} niveau={niveau} onToucher={toucherSphere} compacte={messages.length > 0} />
        <div data-test="voix-etat" style={{ marginTop: -6, fontSize: 12, letterSpacing: 2.4, textTransform: "uppercase", color: etape === "erreur" ? SIG.rose : SIG.or, fontWeight: 700 }}>{parle ? "Réponse" : LIBELLE_ETAPE[etape]}</div>
        {!messages.length && !provisoire && <div style={{ marginTop: 10, fontFamily: SIG.serif, fontSize: 24, textAlign: "center", padding: "0 24px" }}>{salut}{prenom ? `, ${prenom}` : ""}. Je vous écoute.</div>}
        {provisoire && <div data-test="voix-provisoire" style={{ margin: "8px 20px 0", fontSize: 17, textAlign: "center", color: SIG.ivoire, opacity: 0.85, maxWidth: 560 }}>{provisoire}</div>}
        {info && <div role="status" style={{ margin: "8px 20px 0", fontSize: 13, color: SIG.rose, textAlign: "center", maxWidth: 520 }}>{info}</div>}
      </div>

      {/* Conversation */}
      <div ref={fil} data-test="voix-fil" style={{ flex: messages.length ? 1 : "0 0 auto", overflowY: "auto", padding: "4px 14px 8px", maxWidth: 680, width: "100%", margin: "0 auto", boxSizing: "border-box" }}>
        {messages.map(m => (
          <div key={m.id} style={{ display: "flex", justifyContent: m.role === "moi" ? "flex-end" : "flex-start", margin: "6px 0" }}>
            <div data-test={m.role === "bellaia" ? "voix-reponse" : "voix-moi"} style={{ maxWidth: "88%", padding: "10px 14px", borderRadius: m.role === "moi" ? "18px 18px 4px 18px" : "18px 18px 18px 4px", background: m.role === "moi" ? "rgba(222,199,150,0.16)" : "rgba(255,255,255,0.05)", border: `1px solid ${m.role === "moi" ? SIG.ligneForte : SIG.ligne}`, fontSize: 14.5, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>
              {m.texte}
              {!!m.propositions?.length && <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>{m.propositions.map(p => <button key={p.page + p.libelle} data-test={`voix-aller-${p.page}`} onClick={() => { arreterTout(); onPage(p); }} style={{ minHeight: 40, padding: "0 12px", borderRadius: 999, border: "none", background: SIG.or, color: SIG.nuit, fontWeight: 700, fontSize: 13, fontFamily: SIG.sans }}>{p.libelle}</button>)}</div>}
            </div>
          </div>))}
        {confirmation && <div data-test="voix-confirmation" style={{ display: "flex", gap: 8, justifyContent: "center", margin: "8px 0" }}>
          <button data-test="voix-oui" onClick={() => traiter("oui")} style={{ minHeight: 46, padding: "0 20px", borderRadius: 999, border: "none", background: SIG.or, color: SIG.nuit, fontWeight: 800, fontFamily: SIG.sans }}>Oui, {confirmation.action ? "enregistrer" : confirmation.proposition.libelle.toLowerCase()}</button>
          <button onClick={() => traiter("non")} style={{ minHeight: 46, padding: "0 20px", borderRadius: 999, border: `1px solid ${SIG.ligneForte}`, background: "transparent", color: SIG.ivoire, fontFamily: SIG.sans }}>Non</button>
        </div>}
      </div>

      {/* Commandes */}
      <div style={{ padding: "8px 14px 12px", maxWidth: 680, width: "100%", margin: "0 auto", boxSizing: "border-box" }}>
        <div style={{ display: "flex", justifyContent: "center", gap: 6, marginBottom: 10 }}>
          {([["appuyer", "Appuyer pour parler"], ["continu", "Conversation continue"]] as const).map(([k, l]) => <button key={k} data-test={`voix-mode-${k}`} onClick={() => setMode(k)} style={{ minHeight: 36, padding: "0 12px", borderRadius: 999, border: `1px solid ${mode === k ? SIG.or : SIG.ligne}`, background: mode === k ? "rgba(222,199,150,0.12)" : "transparent", color: mode === k ? SIG.or : SIG.doux, fontSize: 12.5, fontWeight: 700, fontFamily: SIG.sans }}>{l}</button>)}
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 14 }}>
          <button data-test="voix-joindre" aria-label="Joindre un fichier" onClick={() => fichiers.current?.click()} style={bRond()}><IconeSignature nom="import" taille={21} /></button>
          <button data-test="voix-micro" aria-label={ecouteActive ? "Couper le micro" : "Parler à Bellaïa"} disabled={!recoDispo} onClick={() => ecouteActive ? couperMicro() : ecouter()}
            style={{ width: 78, height: 78, borderRadius: 999, border: "none", background: ecouteActive ? "radial-gradient(circle at 35% 30%, #fbe3e6, #e9a0aa 60%, #9d4f5c)" : "radial-gradient(circle at 35% 30%, #fff4dc, #dec796 55%, #8a6a30)", color: SIG.nuit, display: "grid", placeItems: "center", boxShadow: "0 10px 30px rgba(0,0,0,0.45)", opacity: recoDispo ? 1 : 0.4, cursor: "pointer" }}>
            <IconeSignature nom={ecouteActive ? "fermer" : "micro"} taille={30} epaisseur={1.8} />
          </button>
          {parle ? <button data-test="voix-interrompre" aria-label="Interrompre Bellaïa" onClick={interrompre} style={bRond(true, SIG.rose)}><IconeSignature nom="fermer" taille={20} /></button>
            : <button data-test="voix-silence" aria-label={silencieux ? "Réactiver la voix" : "Mode silencieux"} onClick={() => { setSilencieux(s => !s); synth.current?.interrompre(); }} style={bRond(silencieux, SIG.rose)}><IconeSignature nom={silencieux ? "message" : "audio"} taille={20} /></button>}
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <input data-test="voix-saisie" value={saisie} onChange={e => setSaisie(e.target.value)} onKeyDown={e => { if (e.key === "Enter") envoyerSaisie(); }} placeholder="Ou écrivez à Bellaïa…" style={{ flex: 1, minWidth: 0, minHeight: 46, padding: "0 14px", borderRadius: 999, border: `1px solid ${SIG.ligne}`, background: "rgba(255,255,255,0.04)", color: SIG.ivoire, fontSize: 16, fontFamily: SIG.sans }} />
          <button data-test="voix-envoyer" aria-label="Envoyer" onClick={envoyerSaisie} style={{ ...bRond(), width: 46, height: 46 }}><IconeSignature nom="envoyer" taille={18} /></button>
        </div>
        <input ref={fichiers} data-test="voix-input-fichiers" type="file" multiple hidden accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.md,.zip,image/*,video/*,audio/*" onChange={e => { recevoir(e.target.files); e.target.value = ""; }} />
      </div>

      {/* Panneaux */}
      {panneau && <div data-test={`voix-panneau-${panneau}`} style={{ position: "absolute", left: 0, right: 0, bottom: 0, maxHeight: "72%", overflowY: "auto", background: SIG.nuit2, borderTop: `1px solid ${SIG.ligneForte}`, borderRadius: "24px 24px 0 0", padding: "16px 16px calc(env(safe-area-inset-bottom,0px) + 16px)", zIndex: 5 }}>
        <div style={{ display: "flex", alignItems: "center", marginBottom: 10 }}>
          <div style={{ flex: 1, fontFamily: SIG.serif, fontSize: 22, fontWeight: 600 }}>{{ historique: "Conversations", memoire: "Mémoire de Bellaïa", reglages: "Réglages de la voix", commandes: "Commandes" }[panneau]}</div>
          <button aria-label="Fermer le panneau" onClick={() => setPanneau(null)} style={{ ...bRond(), width: 40, height: 40 }}><IconeSignature nom="fermer" taille={16} /></button>
        </div>
        {panneau === "historique" && <div>
          <button onClick={nouvelleConv} style={{ minHeight: 44, padding: "0 14px", borderRadius: 999, border: `1px solid ${SIG.ligneForte}`, background: "transparent", color: SIG.or, fontWeight: 700, fontFamily: SIG.sans, marginBottom: 10 }}>Nouvelle conversation</button>
          {(lire<Conversation[]>(CLE_CONV, [])).filter(c => c.messages.length).map(c => <button key={c.id} onClick={() => { setMessages(c.messages); setConv(c); setPanneau(null); }} style={{ display: "block", width: "100%", textAlign: "left", padding: "10px 0", background: "none", border: "none", borderTop: `1px solid ${SIG.ligne}`, color: SIG.ivoire, fontFamily: SIG.sans }}>
            <div style={{ fontSize: 12, color: SIG.doux }}>{new Date(c.debut).toLocaleString("fr-FR")}</div><div style={{ fontSize: 14 }}>{c.messages.find(m => m.role === "moi")?.texte.slice(0, 90) || "…"}</div></button>)}
          <p style={{ fontSize: 12, color: SIG.tresDoux }}>Historique gardé sur cet appareil (30 dernières conversations).</p>
        </div>}
        {panneau === "memoire" && <div>
          <p data-test="voix-memoire-stockage" style={{ fontSize: 12.5, color: SIG.doux, marginTop: 0 }}>{depot?.distant ? "Mémoire enregistrée dans Bellaïa (accessible depuis vos appareils, visible par vous seule)." : "Mémoire gardée sur cet appareil : la table de mémoire (migration 0162) n'est pas encore installée sur cette base."}</p>
          {!souvenirs.length && <p style={{ fontSize: 14 }}>Rien n'est retenu pour l'instant. Dites : « Retiens que… ».</p>}
          {souvenirs.map(s => <div key={s.id} data-test="voix-souvenir" style={{ padding: "10px 0", borderTop: `1px solid ${SIG.ligne}` }}>
            <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
              <select aria-label="Nature" value={s.nature} onChange={async e => { if (!depot) return; const n = corriger([s], s.id, { nature: e.target.value as any })[0]; await depot.maj(n); setSouvenirs(await depot.lire()); }} style={{ minHeight: 36, borderRadius: 10, background: SIG.nuit3, color: s.nature === "decision" ? "#9fd4ad" : s.nature === "proposition" || s.nature === "hypothese" ? SIG.rose : SIG.or, border: `1px solid ${SIG.ligne}`, fontFamily: SIG.sans, fontSize: 12.5 }}>
                {NATURES.map(n => <option key={n} value={n}>{LIBELLE_NATURE[n]}</option>)}
              </select>
              <span style={{ fontSize: 11.5, color: SIG.tresDoux }}>{new Date(s.cree_le).toLocaleDateString("fr-FR")}{s.pole ? ` · ${s.pole}` : ""}</span>
              <span style={{ flex: 1 }} />
              <button data-test="voix-souvenir-supprimer" onClick={async () => { if (!depot) return; await depot.effacer(s.id); setSouvenirs(await depot.lire()); }} style={{ minHeight: 36, padding: "0 10px", borderRadius: 10, border: `1px solid ${SIG.ligne}`, background: "transparent", color: SIG.rose, fontFamily: SIG.sans, fontSize: 12.5 }}>Supprimer</button>
            </div>
            <input defaultValue={s.texte} aria-label="Texte du souvenir" onBlur={async e => { if (!depot || e.target.value.trim() === s.texte) return; const n = corriger([s], s.id, { texte: e.target.value.trim() })[0]; await depot.maj(n); setSouvenirs(await depot.lire()); }} style={{ width: "100%", boxSizing: "border-box", marginTop: 6, minHeight: 40, padding: "0 10px", borderRadius: 10, border: `1px solid ${SIG.ligne}`, background: "rgba(255,255,255,0.03)", color: SIG.ivoire, fontSize: 15, fontFamily: SIG.sans }} />
          </div>)}
        </div>}
        {panneau === "reglages" && <div style={{ display: "grid", gap: 14 }}>
          {([["vitesse", "Vitesse", 0.6, 1.6], ["volume", "Volume", 0, 1]] as const).map(([k, l, a, b]) => <label key={k} style={{ fontSize: 14 }}>{l} : {(reglages as any)[k].toFixed(2)}
            <input type="range" min={a} max={b} step={0.05} value={(reglages as any)[k]} onChange={e => setReglages(r => ({ ...r, [k]: parseFloat(e.target.value) }))} style={{ width: "100%", accentColor: SIG.or, minHeight: 36 }} /></label>)}
          <div data-test="voix-identite" style={{ fontSize: 14 }}>Voix de Bellaïa : <b>{reglages.voix || "voix officielle"}</b>{(reglages as any).verrouillee ? " · verrouillée" : ""}
          <div data-test="voix-diagnostic" style={{ fontSize: 12, opacity: 0.8 }}>Diagnostic : {(() => { if (typeof window === "undefined") return ""; const w: any = window; const app = w.matchMedia?.("(display-mode: standalone)")?.matches || (navigator as any).standalone; const fr = (w.speechSynthesis?.getVoices?.() || []).filter((v: any) => /^fr/i.test(v.lang)).length; return `${app ? "application installée" : "navigateur"} · reconnaissance ${constructeurReconnaissance() ? "disponible" : "absente"} · ${fr} voix françaises · ${estIOS() ? "iPhone" : "autre appareil"}${synth.current?.derniereErreur ? ` · dernière erreur de voix : ${synth.current.derniereErreur}` : ""}`; })()}</div>
            <div style={{ fontSize: 12.5, color: SIG.ivoire, opacity: 0.75, marginTop: 4 }}>Une seule voix pour toute l'application. Elle se choisit dans Compte → Réglages → Bellaïa Voice.</div>
            <button data-test="voix-ouvrir-reglages" onClick={() => { arreterTout(); onPage({ libelle: "Bellaïa Voice", page: "reglages_voix" } as any); }} style={{ marginTop: 8, minHeight: 40, padding: "0 12px", borderRadius: 999, border: `1px solid ${SIG.ligne}`, background: "transparent", color: SIG.ivoire, fontFamily: SIG.sans }}>Choisir la voix</button></div>
          <label style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 14 }}><input type="checkbox" checked={reglages.ondes} onChange={e => setReglages(r => ({ ...r, ondes: e.target.checked }))} style={{ width: 22, height: 22, accentColor: SIG.or }} />Ondes réagissant au micro</label>
          <button onClick={() => dire("Bonjour, je suis Bellaïa. Voici ma voix avec ces réglages.")} style={{ minHeight: 46, borderRadius: 14, border: `1px solid ${SIG.ligneForte}`, background: "transparent", color: SIG.or, fontWeight: 700, fontFamily: SIG.sans }}>Écouter un essai</button>
          <button data-test="voix-commandes" onClick={() => setPanneau("commandes")} style={{ minHeight: 46, borderRadius: 14, border: `1px solid ${SIG.ligne}`, background: "transparent", color: SIG.ivoire, fontFamily: SIG.sans }}>Liste des commandes</button>
          <p style={{ fontSize: 12, color: SIG.tresDoux, margin: 0 }}>Voix et reconnaissance : celles de votre appareil, gratuites. Sur iPhone, les voix « améliorées » (Réglages › Accessibilité › Contenu énoncé › Voix › Français) rendent Bellaïa plus naturelle.</p>
        </div>}
        {panneau === "commandes" && <div>{COMMANDES.map((c: any) => <div key={c.groupe} style={{ padding: "10px 0", borderTop: `1px solid ${SIG.ligne}` }}>
          <div style={{ fontWeight: 700, fontSize: 14.5 }}>{c.groupe} <span style={{ fontSize: 11.5, color: c.etat === "disponible" ? "#9fd4ad" : c.etat === "partiel" ? SIG.or : SIG.rose }}>· {c.etat === "disponible" ? "disponible" : c.etat === "partiel" ? "en partie" : "pas encore par la voix"}</span></div>
          <div style={{ fontSize: 13, color: SIG.doux, marginTop: 3 }}>{c.exemples.map((x: string) => `« ${x} »`).join(" · ")}</div>
          <div style={{ fontSize: 12, color: SIG.tresDoux, marginTop: 3 }}>{c.detail}</div></div>)}</div>}
      </div>}
    </div>
  );
}
