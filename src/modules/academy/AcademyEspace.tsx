"use client";
// Bellaïa Academy — espace confidentiel de la fondatrice (22/12/2026). Lit les tables de 0179 quand elle est appliquée ; sinon, affiche honnêtement
// les programmes de référence (métadonnées du pack V11) et un planning PROPOSÉ, rien n'étant enregistré.
// Quiz : jamais de réponse côté navigateur (table serveur seul) ; évaluations « brouillon » jusqu'à validation fondatrice.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { direBellaia, interrompreBellaia, deverrouillerBellaia } from "@/lib/voix/syntheseVocale";
import { constructeurReconnaissance } from "@/lib/voix/moteurVocal";
import dynamic from "next/dynamic";
const CoutsIA = dynamic(() => import("../food/CoutsIA"), { ssr: false, loading: () => <div>Chargement des réglages IA…</div> });
const CLE_IA = "bellaia_academy_ia_tuteur";
import { sbSelect, sbInsert, jeton } from "../events/eventsAtelierLib";
import { PROGRAMMES_REFERENCE, progression, planifier, actionDepuisLecon, etatLecon, normaliserPreferences, PREFERENCES_DEFAUT, JOURS, SABBAT, SEUILS_DEFAUT, normaliserSeuils, tentativesParLecon, bilanQuiz, competencesAcquises, livrableValide, reponseExerciceValide, bilanGrille, sectionsCours, scriptLecon, scriptRevision, scriptExercice, reponseOrale, questionsARevoir, suiviAcquis, phraseSuivi, contexteTuteur, explicationSecours, etatIA, type Critere, type EvaluationLue, type PreferencesPlanning, type Seuils, type TentativeLue } from "./regles";

const CLE_PREFS = "bellaia_academy_planning_prefs"; // préférences enregistrées sur CET appareil seulement
const lirePrefs = (): PreferencesPlanning => { try { return normaliserPreferences(JSON.parse(localStorage.getItem(CLE_PREFS) || "null") || PREFERENCES_DEFAUT); } catch { return normaliserPreferences(PREFERENCES_DEFAUT); } };
const ecrirePrefs = (p: PreferencesPlanning) => { try { localStorage.setItem(CLE_PREFS, JSON.stringify(p)); return true; } catch { return false; } };

const CLE_SEUILS = "bellaia_academy_seuils";
const lireSeuils = (): Seuils => { try { return normaliserSeuils(JSON.parse(localStorage.getItem(CLE_SEUILS) || "null") || SEUILS_DEFAUT); } catch { return SEUILS_DEFAUT; } };
type Quiz = { id: string; lecon_id: string; numero: number; question: string; choix: { id: string; text: string }[] | null };
type Correction = { score: number; sur: number; details: { quiz_id: string; reponse: string; correcte: boolean | null; bonne: string | null; explication: string | null }[] };
type Livrable = { id: string; titre: string; preuve: string; statut: string; created_at: string };
type Contenu = { lecon_id: string; objectif: string | null; cours: string | null; exemple: string | null; etapes: string[] | null; livrable_attendu: string | null; version: string | null };
type Exercice = { id: string; lecon_id: string; numero: number; consigne: string; criteres: any };
const CLE_GRILLE = "bellaia_academy_grille"; const CLE_EX = "bellaia_academy_ex_"; // brouillons et notes : cet appareil (+ compte pour la grille)
const lireLocal = (k: string, d: any) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } };
const ecrireLocal = (k: string, v: any) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const PROGRAMMES_SEPARES: Record<string, string> = { "academy-mini-dsa-bv": "Mini-DSA BV Académie", "academy-digital-school": "Digital School Académie (programme distinct)" };
type Lecon = { id: string; programme_id: string; code: string; titre: string; ordre: number; duree_min: number | null };
const LIB_SOURCE = { declare: "Déclaré", support_manquant: "Support manquant", verifie: "Vérifié" } as const;
const LIB_ETAT = { a_faire: "À faire", en_cours: "En cours", a_valider: "À valider", acquise: "Acquise", a_reprendre: "À reprendre" } as const;

export default function AcademyEspace() {
  const [etat, setEtat] = useState<"chargement" | "absente" | "ok" | "erreur">("chargement");
  const [lecons, setLecons] = useState<Lecon[]>([]); const [evals, setEvals] = useState<EvaluationLue[]>([]);
  const [msg, setMsg] = useState("");
  // IA du tuteur : désactivée par défaut ; activation manuelle uniquement (préférence du compte + appareil).
  const [iaActive, setIaActive] = useState<boolean>(() => { try { return localStorage.getItem(CLE_IA) === "1"; } catch { return false; } }); const iaRef = useRef<boolean>(iaActive);
  const [iaBudget, setIaBudget] = useState<{ limites: any; depense: number | null } | null>(null); const [iaReglages, setIaReglages] = useState(false);
  const [prefs, setPrefs] = useState<PreferencesPlanning>(PREFERENCES_DEFAUT); const [reglages, setReglages] = useState(false);
  const [accepte, setAccepte] = useState<Record<string, boolean>>({});
  const [nouvelle, setNouvelle] = useState({ jour: 1, minutes: 30, libelle: "" }); const [dateIndispo, setDateIndispo] = useState("");
  const [quiz, setQuiz] = useState<Quiz[]>([]); const [tentatives, setTentatives] = useState<TentativeLue[]>([]);
  const [comp, setComp] = useState<{ id: string; code: string; libelle: string }[]>([]); const [liens, setLiens] = useState<{ lecon_id: string; competence_id: string }[]>([]);
  const [ouvert, setOuvert] = useState<string | null>(null); const [choix, setChoix] = useState<Record<string, string>>({});
  const [correction, setCorrection] = useState<Record<string, Correction>>({}); const [envoi, setEnvoi] = useState(false);
  const [seuils, setSeuils] = useState<Seuils>(SEUILS_DEFAUT); const [sync, setSync] = useState<"local" | "compte">("local");
  const [livrables, setLivrables] = useState<Livrable[] | null>(null); const [nouveauL, setNouveauL] = useState({ titre: "", preuve: "" });
  const [contenus, setContenus] = useState<Record<string, Contenu>>({}); const [exercices, setExercices] = useState<Exercice[]>([]); const [criteres, setCriteres] = useState<Critere[] | null>(null);
  const [lecture, setLecture] = useState<string | null>(null); const jetonLecture = useRef(0);
  useEffect(() => () => { jetonLecture.current++; interrompreBellaia(); }, []);
  // Bellaïa Voice : lecture segment par segment par le service vocal UNIQUE (identité enregistrée, ton « explication »).
  const lire = (cle: string, segments: string[]) => {
    deverrouillerBellaia(); const j = ++jetonLecture.current; interrompreBellaia();
    if (lecture === cle || !segments.length) { setLecture(null); return; }
    setLecture(cle);
    const suite = (i: number) => { if (j !== jetonLecture.current) return; if (i >= segments.length) { setLecture(null); return; }
      direBellaia(segments[i], { ton: "explication", surFin: () => setTimeout(() => suite(i + 1), 250) }).then(r => { if (j === jetonLecture.current && r.statut !== "choisie" && r.statut !== "officielle" && r.statut !== "secours") { setLecture(null); if (r.motif) setMsg(r.motif); } }); };
    suite(0);
  };
  const boutonVoix = (cle: string, libelle: string, segments: string[]) => <button data-test={`academy-voix-${cle}`} onClick={() => lire(cle, segments)} aria-pressed={lecture === cle} style={{ minHeight: 44, borderRadius: 999, padding: "0 14px" }}>{lecture === cle ? "Arrêter la lecture" : libelle}</button>;
  const [cours, setCours] = useState<string | null>(null); const [repEx, setRepEx] = useState<Record<string, string>>({}); const [corrigeEx, setCorrigeEx] = useState<Record<string, string>>({}); const [notes, setNotes] = useState<Record<string, number>>({});
  useEffect(() => { setPrefs(lirePrefs()); setSeuils(lireSeuils()); setNotes(lireLocal(CLE_GRILLE, {}) || {}); }, []);
  // Synchronisation sécurisée avec le compte (0180 : academy_preferences, fondatrice seule) ; sinon, cet appareil seulement.
  useEffect(() => { (async () => { try {
    const r = await sbSelect<{ prefs: any }>("academy_preferences", "select=prefs&limit=1"); setSync("compte");
    if (r[0]?.prefs) { if (r[0].prefs.ia_tuteur === true || r[0].prefs.ia_tuteur === false) { iaRef.current = r[0].prefs.ia_tuteur; setIaActive(r[0].prefs.ia_tuteur); } if (r[0].prefs.planning) setPrefs(normaliserPreferences(r[0].prefs.planning)); if (r[0].prefs.seuils) setSeuils(normaliserSeuils(r[0].prefs.seuils)); if (r[0].prefs.grille && typeof r[0].prefs.grille === "object") setNotes(r[0].prefs.grille); }
  } catch { setSync("local"); } try { setLivrables(await sbSelect<Livrable>("academy_livrables", "select=id,titre,preuve,statut,created_at&order=created_at.desc")); } catch { setLivrables(null); } })(); }, []);
  const enregistrerCompte = async (planning: PreferencesPlanning, s: Seuils, g: Record<string, number> = notes) => {
    if (sync !== "compte") return;
    try { await sbInsert("academy_preferences", [{ prefs: { planning, seuils: s, grille: g, ia_tuteur: iaRef.current }, maj: new Date().toISOString() }], "resolution=merge-duplicates,return=minimal"); }
    catch { setMsg("Préférences gardées sur cet appareil : synchronisation avec le compte impossible pour le moment."); }
  };
  const majSeuils = (q: number, pr: number) => { const n = normaliserSeuils({ quiz: { score: q }, pratique: { score: pr } }); setSeuils(n); try { localStorage.setItem(CLE_SEUILS, JSON.stringify(n)); } catch {} enregistrerCompte(prefs, n); };
  const majPrefs = (p: Partial<PreferencesPlanning>) => { const n = normaliserPreferences({ ...prefs, ...p }); setPrefs(n); if (!ecrirePrefs(n)) setMsg("Préférences appliquées pour cette visite seulement (enregistrement impossible sur cet appareil)."); enregistrerCompte(n, seuils); };
  useEffect(() => { let fin = false; (async () => {
    try {
      const [l, e] = await Promise.all([sbSelect<Lecon>("academy_lecons", "select=id,programme_id,code,titre,ordre,duree_min&order=programme_id,ordre"), sbSelect<EvaluationLue>("academy_evaluations", "select=lecon_id,nature,score,sur,statut")]);
      if (!fin) { setLecons(l); setEvals(e); setEtat("ok"); }
      const [q, t, c, li] = await Promise.all([sbSelect<Quiz>("academy_quiz", "select=id,lecon_id,numero,question,choix&order=numero"), sbSelect<TentativeLue>("academy_tentatives", "select=quiz_id,correcte,created_at&order=created_at"), sbSelect<any>("academy_competences", "select=id,code,libelle&order=code"), sbSelect<any>("academy_lecon_competences", "select=lecon_id,competence_id")]).catch(() => [[], [], [], []] as any);
      if (!fin) { setQuiz(q); setTentatives(t); setComp(c); setLiens(li); }
      // 0180 : contenus, exercices et grille (lecture fondatrice) ; corrigés jamais lus ici (serveur seul).
      const [ct, ex, cr] = await Promise.all([sbSelect<Contenu>("academy_lecon_contenus", "select=lecon_id,objectif,cours,exemple,etapes,livrable_attendu,version").catch(() => null), sbSelect<Exercice>("academy_exercices", "select=id,lecon_id,numero,consigne,criteres&order=numero").catch(() => null), sbSelect<Critere>("academy_criteres", "select=code,titre,max_points,preuves,ordre&order=ordre").catch(() => null)]);
      if (!fin) { if (ct) setContenus(Object.fromEntries(ct.map(x => [x.lecon_id, x]))); if (ex) { setExercices(ex); setRepEx(Object.fromEntries(ex.map(e => [e.id, String(lireLocal(CLE_EX + e.id, "") || "")]))); } setCriteres(cr); }
    } catch (x: any) { if (!fin) setEtat(/does not exist|42P01|404|schema cache/i.test(String(x?.message || x)) ? "absente" : "erreur"); }
  })(); return () => { fin = true; }; }, []);

  const quizLecon = useMemo(() => Object.fromEntries(quiz.map(q => [q.id, q.lecon_id])), [quiz]);
  const parLecon = useMemo(() => tentativesParLecon(tentatives, quizLecon), [tentatives, quizLecon]);
  const bilan = useMemo(() => bilanQuiz(parLecon, quiz.length, seuils), [parLecon, quiz.length, seuils]);
  const competences = useMemo(() => competencesAcquises(comp, liens, evals), [comp, liens, evals]);
  // ── Accompagnement interactif : questions orales, révision ciblée, suivi des acquis, tuteur ──
  type Oral = { titre: string; qs: Quiz[]; i: number; rep: Record<string, string>; partiel: boolean; entendu?: string; fin?: string };
  const [oral, setOral] = useState<Oral | null>(null); const [ecoute, setEcoute] = useState(false); const reco = useRef<any>(null);
  const [revues, setRevues] = useState<Record<string, boolean>>({});
  const [tuteurQ, setTuteurQ] = useState<Record<string, string>>({}); const [tuteurR, setTuteurR] = useState<Record<string, { texte: string; secours: boolean }>>({}); const [tuteurEnvoi, setTuteurEnvoi] = useState<string | null>(null);
  const ordreLecon = useMemo(() => Object.fromEntries(lecons.map((l, i) => [l.id, i])), [lecons]);
  const suivi = useMemo(() => suiviAcquis(lecons, quiz, tentatives, seuils), [lecons, quiz, tentatives, seuils]);
  const aRevoir = useMemo(() => questionsARevoir(quiz, tentatives, ordreLecon).filter(q => !revues[q.id]), [quiz, tentatives, ordreLecon, revues]);
  const dire = (t: string, ensuite?: () => void) => { jetonLecture.current++; direBellaia(t, { ton: "explication", surFin: ensuite }).then(r => { if (r.statut === "indisponible" || r.statut === "synthese_absente") { setMsg(r.motif); ensuite?.(); } }); };
  const enonce = (q: Quiz) => `Question ${q.numero}. ${q.question} ` + (Array.isArray(q.choix) ? q.choix.map((c: any) => `Réponse ${c.id} : ${c.text}.`).join(" ") : "");
  const ecouter = (q: Quiz) => {
    const R = constructeurReconnaissance(); if (!R) return; // pas de reconnaissance : choix au toucher
    try { reco.current?.abort?.(); } catch { /* rien */ }
    const r = new R(); reco.current = r; r.lang = "fr-FR"; r.interimResults = false; r.maxAlternatives = 3;
    r.onresult = (e: any) => { const alt = Array.from(e.results?.[0] || []).map((a: any) => String(a.transcript || "")); const id = alt.map(a => reponseOrale(a, q.choix as any)).find(Boolean) || null;
      setOral(o => o ? { ...o, entendu: alt[0] || "" } : o); if (id) choisirOral(id); else dire(`Je n'ai pas compris « ${alt[0] || ""} ». Dites la lettre, par exemple B, ou touchez votre réponse.`); };
    r.onend = () => setEcoute(false); r.onerror = () => setEcoute(false);
    try { r.start(); setEcoute(true); } catch { setEcoute(false); }
  };
  const poser = (o: Oral) => { const q = o.qs[o.i]; if (!q) return; dire(enonce(q), () => ecouter(q)); };
  const demarrerOral = (titre: string, qs: Quiz[], partiel: boolean) => { deverrouillerBellaia(); if (!qs.length) { dire(partiel ? "Aucune question à revoir : toutes vos dernières réponses sont justes." : "Aucune question pour cette leçon."); return; } const o = { titre, qs, i: 0, rep: {}, partiel }; setOral(o); poser(o); };
  const arreterOral = () => { try { reco.current?.abort?.(); } catch { /* rien */ } interrompreBellaia(); setEcoute(false); setOral(null); };
  const choisirOral = (id: string) => setOral(o => { if (!o) return o; const q = o.qs[o.i]; const n = { ...o, rep: { ...o.rep, [q.id]: id }, i: o.i + 1, entendu: undefined };
    if (n.i < n.qs.length) setTimeout(() => poser(n), 0); else setTimeout(() => corrigerOral(n), 0); return n; });
  const corrigerOral = async (o: Oral) => {
    const parL: Record<string, Record<string, string>> = {}; for (const q of o.qs) (parL[q.lecon_id] = parL[q.lecon_id] || {})[q.id] = o.rep[q.id];
    let score = 0, sur = 0; const details: any[] = [];
    try {
      for (const [lid, rep] of Object.entries(parL)) {
        const r = await fetch("/api/academy/quiz", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${await jeton()}` }, body: JSON.stringify({ lecon_id: lid, reponses: rep, partiel: o.partiel }) });
        const j = await r.json().catch(() => ({})); if (!r.ok) { setMsg(j.error || "Correction impossible pour le moment. Rien n'a été enregistré."); setOral(x => x ? { ...x, fin: "Correction impossible pour le moment." } : x); return; }
        score += j.score; sur += j.sur; details.push(...j.details);
        if (!o.partiel) { setCorrection(c => ({ ...c, [lid]: j })); setTentatives(t => [...t, ...j.details.map((d: any) => ({ quiz_id: d.quiz_id, correcte: d.correcte, created_at: j.le }))]); }
      }
    } catch { setMsg("Réseau indisponible : réponses non envoyées, rien n'a été enregistré."); return; }
    if (o.partiel) setRevues(v => ({ ...v, ...Object.fromEntries(details.filter(d => d.correcte).map(d => [d.quiz_id, true])) }));
    const fin = `${score} sur ${sur}.` + (o.partiel ? " Révision non comptée dans le score officiel." : " Tentative enregistrée.");
    setOral(x => x ? { ...x, fin } : x);
    const segs = [fin, ...scriptRevision(o.qs, details).slice(details.every(d => d.correcte) ? 1 : 0)];
    lire(`oral-fin`, segs);
  };
  const chargerBudgetIA = async () => {
    const debut = new Date(); debut.setDate(1); debut.setHours(0, 0, 0, 0);
    try {
      const [lim, conso] = await Promise.all([sbSelect<any>("ia_limites", "espace=eq.GENERAL&select=budget_mensuel_eur,appels_jour,suspendu&limit=1"), sbSelect<any>("ia_consommation", `created_at=gte.${debut.toISOString()}&statut=neq.annule&select=cout_estime_eur&limit=20000`)]);
      const b = { limites: lim[0] || null, depense: Math.round(conso.reduce((a, x) => a + (Number(x.cout_estime_eur) || 0), 0) * 100) / 100 }; setIaBudget(b); return b;
    } catch { const b = { limites: null, depense: null }; setIaBudget(b); return b; }
  };
  useEffect(() => { chargerBudgetIA(); }, []);
  const etatIa = etatIA({ active: iaActive, limites: iaBudget?.limites, depenseMois: iaBudget?.depense });
  const basculerIA = (v: boolean) => { iaRef.current = v; setIaActive(v); try { localStorage.setItem(CLE_IA, v ? "1" : "0"); } catch {} enregistrerCompte(prefs, seuils, notes); };
  const demanderTuteur = async (l: Lecon) => {
    const question = (tuteurQ[l.id] || "").trim(); if (question.length < 3) { setMsg("Posez votre question en quelques mots."); return; }
    deverrouillerBellaia(); setTuteurEnvoi(l.id);
    const cor = correction[l.id]; const ratees = (cor?.details || []).filter((d: any) => d.correcte === false).map((d: any) => ({ question: quiz.find(q => q.id === d.quiz_id)?.question || "", bonne: d.bonne, explication: d.explication }));
    const ctx = contexteTuteur({ lecon: l.titre, contenu: contenus[l.id], ratees, question });
    let texte = "", secours = false;
    const b = iaRef.current ? await chargerBudgetIA() : { limites: null, depense: null };
    const e = etatIA({ active: iaRef.current, limites: b.limites, depenseMois: b.depense });
    if (!e.autorisee) { const t = explicationSecours(question, contenus[l.id]?.cours); setTuteurR(x => ({ ...x, [l.id]: { texte: t, secours: true } })); setTuteurEnvoi(null); dire(t); return; }
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${await jeton()}` }, body: JSON.stringify(ctx) });
      const j = await r.json().catch(() => ({})); const t = String(j?.content?.[0]?.text || "").trim();
      if (r.ok && t && !t.startsWith("⚠️")) texte = t; else { secours = true; texte = explicationSecours(question, contenus[l.id]?.cours); }
    } catch { secours = true; texte = explicationSecours(question, contenus[l.id]?.cours); }
    setTuteurR(x => ({ ...x, [l.id]: { texte, secours } })); setTuteurEnvoi(null); dire(texte);
  };
  const dicterTuteur = (l: Lecon) => { const R = constructeurReconnaissance(); if (!R) { setMsg("Dictée indisponible sur cet appareil : écrivez votre question."); return; } const r = new R(); r.lang = "fr-FR"; r.interimResults = false;
    r.onresult = (e: any) => setTuteurQ(x => ({ ...x, [l.id]: String(e.results?.[0]?.[0]?.transcript || "") })); try { r.start(); } catch { /* rien */ } };
  const soumettre = async (l: Lecon) => {
    setEnvoi(true);
    try {
      const qs = quiz.filter(q => q.lecon_id === l.id);
      const r = await fetch("/api/academy/quiz", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${await jeton()}` }, body: JSON.stringify({ lecon_id: l.id, reponses: Object.fromEntries(qs.map(q => [q.id, choix[q.id]])) }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setMsg(j.error || "Correction impossible pour le moment. Rien n'a été enregistré."); return; }
      setCorrection(c => ({ ...c, [l.id]: j })); setTentatives(t => [...t, ...j.details.map((d: any) => ({ quiz_id: d.quiz_id, correcte: d.correcte, created_at: j.le }))]);
    } catch { setMsg("Réseau indisponible : tentative non envoyée, rien n'a été enregistré."); } finally { setEnvoi(false); }
  };
  const soumettreExercice = async (ex: Exercice) => {
    const err = reponseExerciceValide(repEx[ex.id]); if (err) { setMsg(err); return; }
    setEnvoi(true);
    try {
      const r = await fetch("/api/academy/exercice", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${await jeton()}` }, body: JSON.stringify({ exercice_id: ex.id, reponse: repEx[ex.id] }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setMsg(j.error || "Corrigé indisponible pour le moment."); return; }
      setCorrigeEx(c => ({ ...c, [ex.id]: j.solution }));
    } catch { setMsg("Réseau indisponible : corrigé non chargé. Votre réponse reste sur cet appareil."); } finally { setEnvoi(false); }
  };
  const majRepEx = (id: string, v: string) => { setRepEx(x => ({ ...x, [id]: v })); ecrireLocal(CLE_EX + id, v); };
  const garderLivrable = async (ex: Exercice, l: Lecon) => {
    const l2 = { titre: `Exercice ${l.code} : ma réponse`, preuve: String(repEx[ex.id] || "").trim().slice(0, 2000), lecon_id: l.id };
    const err = livrableValide({ ...l2, statut: "declare" }); if (err) { setMsg(err); return; }
    try { const r = await sbInsert<Livrable>("academy_livrables", [l2]); setLivrables(x => [...(r || []), ...(x || [])]); setMsg(`Réponse de l'exercice ${l.code} enregistrée comme livrable (statut « déclaré »).`); }
    catch { setMsg("Livrable non enregistré (droits ou réseau). Rien n'a été créé."); }
  };
  const majNote = (code: string, v: string) => { const n = { ...notes }; if (v === "") delete n[code]; else n[code] = +v; setNotes(n); ecrireLocal(CLE_GRILLE, n); enregistrerCompte(prefs, seuils, n); };
  const grille = useMemo(() => bilanGrille(criteres || [], notes, seuils), [criteres, notes, seuils]);
  const nouvelleTentative = (l: Lecon) => { setCorrection(c => { const n = { ...c }; delete n[l.id]; return n; }); setChoix(ch => { const n = { ...ch }; quiz.filter(q => q.lecon_id === l.id).forEach(q => delete n[q.id]); return n; }); };
  const ajouterLivrable = async () => {
    const err = livrableValide({ ...nouveauL, statut: "declare" }); if (err) { setMsg(err); return; }
    try { const r = await sbInsert<Livrable>("academy_livrables", [{ titre: nouveauL.titre.trim(), preuve: nouveauL.preuve.trim() }]); setLivrables(x => [...(r || []), ...(x || [])]); setNouveauL({ titre: "", preuve: "" }); setMsg("Livrable enregistré (statut « déclaré » jusqu'à vérification)."); }
    catch { setMsg("Livrable non enregistré (droits ou réseau). Rien n'a été créé."); }
  };
  const prog = useMemo(() => progression(lecons, evals), [lecons, evals]);
  const plan = useMemo(() => planifier((etat === "ok" ? lecons : []).filter(l => etatLecon(l.id, evals) !== "acquise").slice(0, 6), new Date(), prefs), [lecons, evals, etat, prefs]);
  const proposer = async (l: Lecon) => {
    try { await sbInsert("academy_actions", [actionDepuisLecon(l)], "return=minimal"); setMsg(`Action proposée pour « ${l.titre} » (à accepter dans votre liste).`); }
    catch { setMsg("Action non enregistrée (droits ou réseau). Rien n'a été créé."); }
  };

  // Accord explicite, séance par séance : seule une pression sur « Ajouter à mon planning » enregistre (espace confidentiel).
  const accepter = async (sx: { lecon_id: string; titre: string; prevu_le: string; duree_min: number }) => {
    try { await sbInsert("academy_planning", [{ lecon_id: sx.lecon_id, titre: sx.titre, prevu_le: sx.prevu_le, duree_min: sx.duree_min }], "return=minimal"); setAccepte(a => ({ ...a, [sx.lecon_id]: true })); setMsg(`Séance du ${sx.prevu_le} ajoutée à votre planning Academy.`); }
    catch { setMsg("Séance non enregistrée (droits ou réseau). Rien n'a été ajouté."); }
  };
  const resumePrefs = `${prefs.minutesParJour} min au plus par jour · samedi (sabbat) libre${prefs.joursLibres.filter(j => j !== SABBAT).length ? " · libres aussi : " + prefs.joursLibres.filter(j => j !== SABBAT).map(j => JOURS[j]).join(", ") : ""}${prefs.obligations.length ? ` · ${prefs.obligations.length} obligation(s)` : ""}${prefs.datesIndisponibles.length ? ` · ${prefs.datesIndisponibles.length} date(s) indisponible(s)` : ""}`;
  const champ: React.CSSProperties = { minHeight: 40, borderRadius: 10, padding: "0 8px", fontSize: 16 };
  const carte: React.CSSProperties = { border: "1px solid rgba(201,162,39,.35)", borderRadius: 16, padding: 14, marginTop: 10 };
  return <div data-test="academy" style={{ maxWidth: 760, margin: "0 auto", padding: "4px 0 40px", overflowX: "hidden" }}>
    <div style={{ fontSize: 22, fontWeight: 700, color: "#c9a227" }}>Bellaïa Academy</div>
    <div style={{ fontSize: 13, opacity: .75 }}>Formations, leçons, quiz, évaluations, compétences, planning et actions</div>
    {etat === "absente" && <div data-test="academy-absente" role="status" style={{ ...carte }}>Academy en préparation : la migration 0179 n'est pas appliquée. Les programmes ci-dessous sont des références (aucun progrès enregistré).</div>}
    {etat === "erreur" && <div data-test="academy-erreur" role="alert" style={{ ...carte }}>Lecture impossible pour le moment (réseau ou droits). Aucune donnée n'est inventée.</div>}
    {msg && <div data-test="academy-message" role="status" style={carte}>{msg}</div>}
    <h3 style={{ marginTop: 18 }}>Programmes</h3>
    {PROGRAMMES_REFERENCE.map(p => <div key={p.id} data-test={`academy-programme-${p.id}`} style={carte}>
      <div style={{ fontWeight: 700 }}>{p.titre}</div>
      <div style={{ fontSize: 13, opacity: .8 }}>{p.modules ? `${p.modules} modules · ` : ""}{p.lecons} leçon(s){p.quiz ? ` · ${p.quiz} quiz` : ""} · Source : {LIB_SOURCE[p.statutSource]}</div>
      <div style={{ fontSize: 12.5, opacity: .7, marginTop: 4 }}>{p.note}</div>
    </div>)}
    {etat === "ok" && <>
      <h3 style={{ marginTop: 18 }}>Progression</h3>
      <div data-test="academy-progression" style={carte}>{prog.acquises} leçon(s) acquise(s) sur {prog.total} ({prog.pourcentage} %). Une leçon n'est acquise qu'après validation de la fondatrice.</div>
      <div data-test="academy-bilan-quiz" style={carte}>Questionnaire : {bilan.score}/{bilan.sur} (dernière tentative de chaque leçon ; {bilan.faites} question(s) tentée(s)). Seuil provisoire : {seuils.quiz.score}/{seuils.quiz.sur}. {bilan.atteint === null ? "Bilan disponible quand toutes les questions auront été tentées." : bilan.atteint ? "Seuil atteint (à valider par la fondatrice)." : "Seuil non atteint : nouvelle tentative possible."}</div>
      {Array.from(new Set(lecons.map(l => l.programme_id))).map(pid => <div key={pid} data-test={`academy-groupe-${pid}`}>
        <h4 style={{ margin: "14px 0 4px" }}>{PROGRAMMES_SEPARES[pid] || pid}</h4>
        {lecons.filter(l => l.programme_id === pid).map(l => { const qs = quiz.filter(q => q.lecon_id === l.id); const cor = correction[l.id]; const der = parLecon[l.id]?.derniere; return <div key={l.id} data-test={`academy-lecon-${l.code}`} style={carte}>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <div style={{ flex: "1 1 200px" }}><b>{l.code}</b> · {l.titre} <span style={{ fontSize: 12, opacity: .75 }}>({LIB_ETAT[etatLecon(l.id, evals)]}){der ? ` · quiz ${der.score}/${der.sur} (${parLecon[l.id].tentatives.length} tentative(s))` : ""}</span></div>
            {qs.length > 0 && <button data-test={`academy-quiz-ouvrir-${l.code}`} onClick={() => setOuvert(o => o === l.id ? null : l.id)} aria-expanded={ouvert === l.id} style={{ minHeight: 44, borderRadius: 999, padding: "0 14px" }}>{ouvert === l.id ? "Fermer le quiz" : `Quiz (${qs.length} questions)`}</button>}
            {(contenus[l.id] || exercices.some(e => e.lecon_id === l.id)) && <button data-test={`academy-cours-ouvrir-${l.code}`} onClick={() => setCours(o => o === l.id ? null : l.id)} aria-expanded={cours === l.id} style={{ minHeight: 44, borderRadius: 999, padding: "0 14px" }}>{cours === l.id ? "Fermer le cours" : "Cours et exercice"}</button>}
            {etatLecon(l.id, evals) === "acquise" && <button data-test={`academy-action-${l.code}`} onClick={() => proposer(l)} style={{ minHeight: 44, borderRadius: 999, padding: "0 14px" }}>Proposer une action professionnelle</button>}
          </div>
          {cours === l.id && (() => { const ct = contenus[l.id]; const exs = exercices.filter(e => e.lecon_id === l.id); return <div data-test={`academy-cours-${l.code}`} style={{ marginTop: 10, display: "grid", gap: 10 }}>
            {ct ? <>
              <div>{boutonVoix(`lecon-${l.code}`, "Écouter la leçon avec Bellaïa", scriptLecon(l.titre, ct))}</div>
              <div data-test={`academy-tuteur-${l.code}`} style={{ border: "1px dashed rgba(201,162,39,.5)", borderRadius: 12, padding: 10, display: "grid", gap: 6 }}>
                <div style={{ fontWeight: 700 }}>Demander une explication à Bellaïa</div>
                <textarea data-test={`academy-tuteur-question-${l.code}`} value={tuteurQ[l.id] || ""} onChange={e => setTuteurQ(x => ({ ...x, [l.id]: e.target.value }))} rows={2} placeholder="Ex. : je ne comprends pas la différence entre marge et bénéfice" style={{ width: "100%", borderRadius: 10, padding: 8, fontSize: 16 }} />
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><button data-test={`academy-tuteur-dicter-${l.code}`} onClick={() => dicterTuteur(l)} style={{ minHeight: 44, borderRadius: 999, padding: "0 14px" }}>Dicter</button><button data-test={`academy-tuteur-demander-${l.code}`} disabled={tuteurEnvoi === l.id} onClick={() => demanderTuteur(l)} style={{ minHeight: 44, borderRadius: 999, padding: "0 14px" }}>{tuteurEnvoi === l.id ? "Bellaïa réfléchit…" : "Expliquer"}</button></div>
                {tuteurR[l.id] && <div data-test={`academy-tuteur-reponse-${l.code}`} style={{ whiteSpace: "pre-wrap", fontSize: 14 }}>{tuteurR[l.id].secours && <div data-test="academy-tuteur-secours" style={{ fontSize: 12, opacity: .75 }}>{iaActive ? "Réponse personnalisée indisponible (budget, quota, réseau ou service)" : "IA désactivée"} : passage du cours le plus proche.</div>}{tuteurR[l.id].texte}</div>}
              </div>
              {ct.objectif && <div data-test="academy-objectif"><b>Objectif :</b> {ct.objectif}</div>}
              {sectionsCours(ct.cours).map((sx, k) => <div key={k}>{sx.titre && <div style={{ fontWeight: 700, marginBottom: 2 }}>{sx.titre}</div>}<div style={{ fontSize: 14.5, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{sx.texte}</div></div>)}
              {ct.exemple && <div data-test="academy-exemple" style={{ borderLeft: "3px solid #c9a227", paddingLeft: 10, fontSize: 14 }}><b>Exemple :</b> {ct.exemple}</div>}
              {Array.isArray(ct.etapes) && ct.etapes.length > 0 && <div><b>Étapes</b><ol data-test="academy-etapes" style={{ margin: "4px 0 0", paddingLeft: 22 }}>{ct.etapes.map((e, k) => <li key={k} style={{ marginBottom: 4 }}>{e}</li>)}</ol></div>}
              {ct.livrable_attendu && <div data-test="academy-livrable-attendu" style={{ fontSize: 13.5 }}><b>Livrable attendu :</b> {ct.livrable_attendu}</div>}
              <div style={{ fontSize: 12, opacity: .7 }}>Contenu rédigé à partir du support, en attente de votre relecture{ct.version ? ` (version ${ct.version})` : ""}.</div>
            </> : <div>Contenu de cette leçon non importé (aucun texte inventé).</div>}
            {exs.map(ex => <div key={ex.id} data-test={`academy-exercice-${l.code}`} style={{ borderTop: "1px solid rgba(201,162,39,.35)", paddingTop: 10 }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}><div style={{ fontWeight: 700, flex: "1 1 auto" }}>Exercice pratique</div>{boutonVoix(`exercice-${l.code}`, corrigeEx[ex.id] ? "Écouter le corrigé" : "Écouter la consigne", scriptExercice(ex.consigne, corrigeEx[ex.id]))}</div><div style={{ fontSize: 14.5, margin: "4px 0 8px" }}>{ex.consigne}</div>
              <textarea data-test={`academy-exercice-reponse-${l.code}`} value={repEx[ex.id] || ""} onChange={e => majRepEx(ex.id, e.target.value)} disabled={!!corrigeEx[ex.id]} rows={6} placeholder="Votre réponse (gardée sur cet appareil tant que vous ne l'enregistrez pas comme livrable)" style={{ width: "100%", boxSizing: "border-box", fontSize: 16, borderRadius: 10, padding: 8 }} />
              {corrigeEx[ex.id] ? <div data-test={`academy-exercice-corrige-${l.code}`} style={{ marginTop: 8, display: "grid", gap: 8 }}>
                <div style={{ fontSize: 14 }}><b>Corrigé proposé :</b> {corrigeEx[ex.id]}</div>
                <div style={{ fontSize: 12.5, opacity: .8 }}>Comparez votre réponse au corrigé et au livrable attendu ; la validation de la leçon reste votre décision.</div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {livrables !== null && <button data-test={`academy-exercice-livrable-${l.code}`} onClick={() => garderLivrable(ex, l)} style={{ minHeight: 44, borderRadius: 999, padding: "0 14px" }}>Enregistrer ma réponse comme livrable</button>}
                  <button data-test={`academy-exercice-reprendre-${l.code}`} onClick={() => setCorrigeEx(c => { const n = { ...c }; delete n[ex.id]; return n; })} style={{ minHeight: 44, borderRadius: 999, padding: "0 14px" }}>Retravailler ma réponse</button>
                </div></div>
                : <button data-test={`academy-exercice-soumettre-${l.code}`} disabled={envoi || !!reponseExerciceValide(repEx[ex.id])} onClick={() => soumettreExercice(ex)} style={{ minHeight: 44, borderRadius: 999, padding: "0 14px", marginTop: 8 }}>{envoi ? "Chargement…" : "Voir le corrigé après ma réponse"}</button>}
            </div>)}
          </div>; })()}
          {ouvert === l.id && <div data-test={`academy-quiz-${l.code}`} style={{ marginTop: 10, display: "grid", gap: 12 }}>
            {qs.map(q => { const d = cor?.details.find(x => x.quiz_id === q.id); return <fieldset key={q.id} style={{ border: "none", padding: 0, margin: 0 }}>
              <legend style={{ fontWeight: 600, marginBottom: 4 }}>{q.numero}. {q.question}</legend>
              {(q.choix || []).map(c => <label key={c.id} style={{ display: "flex", gap: 8, alignItems: "flex-start", minHeight: 40, padding: "4px 0", fontWeight: d && d.bonne === c.id ? 700 : 400 }}>
                <input type="radio" name={q.id} data-test={`academy-choix-${l.code}-${q.numero}-${c.id}`} checked={choix[q.id] === c.id} disabled={!!cor} onChange={() => setChoix(ch => ({ ...ch, [q.id]: c.id }))} style={{ width: 22, height: 22 }} />
                <span>{c.id}. {c.text}{d && d.bonne === c.id ? " ✓ bonne réponse" : ""}{d && d.reponse === c.id && !d.correcte ? " ✗ votre réponse" : ""}</span></label>)}
              {d && <div data-test="academy-explication" style={{ fontSize: 13, opacity: .85 }}>{d.correcte ? "Correct." : "À revoir."} {d.explication}</div>}
            </fieldset>; })}
            {cor ? <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}><b data-test="academy-quiz-score">Résultat : {cor.score}/{cor.sur}</b>{boutonVoix(`revision-${l.code}`, "Réviser à voix haute", scriptRevision(qs, cor.details))}<button data-test={`academy-quiz-retenter-${l.code}`} onClick={() => nouvelleTentative(l)} style={{ minHeight: 44, borderRadius: 999, padding: "0 14px" }}>Nouvelle tentative</button></div>
              : <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><button data-test={`academy-oral-${l.code}`} onClick={() => demarrerOral(l.titre, qs, false)} disabled={!!oral} style={{ minHeight: 44, borderRadius: 999, padding: "0 14px" }}>Questions orales avec Bellaïa</button><button data-test={`academy-quiz-soumettre-${l.code}`} disabled={envoi || qs.some(q => !choix[q.id])} onClick={() => soumettre(l)} style={{ minHeight: 44, borderRadius: 999, padding: "0 14px", justifySelf: "start" }}>{envoi ? "Correction…" : "Soumettre mes réponses"}</button></div>}
            <div style={{ fontSize: 12, opacity: .7 }}>Les réponses sont corrigées sur le serveur ; chaque tentative est conservée.</div>
          </div>}
        </div>; })}
      </div>)}
      <div data-test="academy-accompagnement" style={carte}>
        <div style={{ fontWeight: 700 }}>Accompagnement de Bellaïa</div>
        <div data-test="academy-suivi" style={{ display: "grid", gap: 4, marginTop: 6, fontSize: 13.5 }}>{suivi.filter(x => x.sur > 0).map(x => <div key={x.lecon_id} data-test={`academy-suivi-${x.etat}`}>{x.etat === "acquise" ? "✓ Acquise" : x.etat === "a_revoir" ? "↻ À revoir" : x.etat === "en_cours" ? "… En cours" : "○ Non commencée"} · {x.titre}{x.sur ? ` (${x.justes}/${x.sur})` : ""}</div>)}</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
          <button data-test="academy-suivi-ecouter" onClick={() => { deverrouillerBellaia(); dire(phraseSuivi(suivi.filter(x => x.sur > 0))); }} style={{ minHeight: 44, borderRadius: 999, padding: "0 14px" }}>Où en suis-je ?</button>
          <button data-test="academy-revision-ciblee" disabled={!!oral} onClick={() => demarrerOral("Révision ciblée", aRevoir, true)} style={{ minHeight: 44, borderRadius: 999, padding: "0 14px" }}>Révision ciblée ({aRevoir.length})</button>
        </div>
        <div data-test="academy-ia" style={{ marginTop: 10, borderTop: "1px solid rgba(201,162,39,.25)", paddingTop: 8, display: "grid", gap: 6, fontSize: 13.5 }}>
          <label style={{ display: "flex", gap: 8, alignItems: "center", minHeight: 44 }}><input type="checkbox" data-test="academy-ia-activer" checked={iaActive} onChange={e => basculerIA(e.target.checked)} style={{ width: 22, height: 22 }} />Explications personnalisées par IA (désactivées par défaut)</label>
          <div data-test="academy-ia-conso">{iaBudget === null ? "Consommation IA : chargement…" : iaBudget.limites && iaBudget.depense !== null ? `Consommation IA du mois : ${iaBudget.depense.toFixed(2)} € sur ${Number(iaBudget.limites.budget_mensuel_eur).toFixed(2)} € · restant ${(etatIa.restant ?? 0).toFixed(2)} €` : "Consommation IA illisible pour le moment (dernière valeur inconnue) : fonctionnement sans IA."}</div>
          <div data-test="academy-ia-etat" style={{ fontWeight: 600 }}>{etatIa.raison}</div>
          <div style={{ fontSize: 12, opacity: .75 }}>Montants calculés sur les jetons réellement consommés et le prix saisi ; la facture du fournisseur fait foi. Au plafond, le serveur refuse tout appel (blocage strict).</div>
          <button data-test="academy-ia-reglages" onClick={() => setIaReglages(v => !v)} style={{ minHeight: 44, borderRadius: 999, padding: "0 14px", justifySelf: "start" }}>{iaReglages ? "Masquer les réglages IA" : "Plafond, suspension et historique IA"}</button>
          {iaReglages && <div data-test="academy-ia-couts"><CoutsIA /></div>}
        </div>
        {oral && <div data-test="academy-oral" style={{ marginTop: 10, display: "grid", gap: 6 }}>
          <div style={{ fontWeight: 600 }}>{oral.titre} · {Math.min(oral.i + 1, oral.qs.length)}/{oral.qs.length}{ecoute ? " · Bellaïa vous écoute…" : ""}</div>
          {!oral.fin && oral.qs[oral.i] && <><div data-test="academy-oral-question">{oral.qs[oral.i].question}</div>
            {oral.entendu !== undefined && <div data-test="academy-oral-entendu" style={{ fontSize: 12, opacity: .75 }}>Entendu : « {oral.entendu} »</div>}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{(Array.isArray(oral.qs[oral.i].choix) ? oral.qs[oral.i].choix as any[] : []).map((c: any) => <button key={c.id} data-test={`academy-oral-choix-${c.id}`} onClick={() => choisirOral(c.id)} style={{ minHeight: 44, borderRadius: 12, padding: "0 12px" }}>{c.id}. {c.text}</button>)}</div>
            <button data-test="academy-oral-repeter" onClick={() => poser(oral)} style={{ minHeight: 44, borderRadius: 999, padding: "0 14px", justifySelf: "start" }}>Répéter la question</button></>}
          {oral.fin && <div data-test="academy-oral-fin" style={{ fontWeight: 600 }}>{oral.fin}</div>}
          <button data-test="academy-oral-arreter" onClick={arreterOral} style={{ minHeight: 44, borderRadius: 999, padding: "0 14px", justifySelf: "start" }}>{oral.fin ? "Fermer" : "Arrêter"}</button>
        </div>}
      </div>
      <h3 style={{ marginTop: 18 }}>Compétences</h3>
      {competences.length ? competences.map(c => <div key={c.id} data-test={`academy-competence-${c.code}`} style={{ ...carte, fontSize: 13.5 }}><b>{c.acquise ? "Acquise" : `${c.acquises}/${c.lecons} leçon(s) validée(s)`}</b> · {c.libelle}</div>) : <div style={carte}>Aucune compétence enregistrée.</div>}
      {criteres !== null && criteres.length > 0 && <><h3 style={{ marginTop: 18 }}>Évaluation pratique (grille du support)</h3>
      <div data-test="academy-grille" style={carte}>
        {criteres.map(c => <div key={c.code} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", padding: "4px 0" }}>
          <span style={{ flex: "1 1 180px", fontSize: 14 }}><b>{c.titre}</b> ({c.max_points} pts){Array.isArray(c.preuves) && c.preuves.length ? <span style={{ display: "block", fontSize: 12, opacity: .75 }}>Preuves : {c.preuves.join(" · ")}</span> : null}</span>
          <select data-test={`academy-grille-${c.code}`} value={notes[c.code] ?? ""} onChange={e => majNote(c.code, e.target.value)} style={champ}><option value="">Non noté</option>{Array.from({ length: Number(c.max_points) + 1 }, (_, i) => <option key={i} value={i}>{i}/{c.max_points}</option>)}</select>
        </div>)}
        <div data-test="academy-grille-bilan" style={{ marginTop: 6, fontWeight: 600 }}>Auto-évaluation : {grille.total}/{grille.sur} · seuil {seuils.pratique.score}/{seuils.pratique.sur}. {grille.atteint === null ? "Notez chaque critère pour obtenir le bilan." : grille.atteint ? "Seuil atteint (à valider par la fondatrice)." : "Seuil non atteint : complétez vos livrables puis réévaluez."}</div>
        <div style={{ fontSize: 12, opacity: .7 }}>Auto-évaluation indicative, {sync === "compte" ? "synchronisée avec votre compte" : "gardée sur cet appareil"} ; aucune note n'est attribuée automatiquement.</div>
      </div></>}
      <h3 style={{ marginTop: 18 }}>Livrables réellement produits</h3>
      <div data-test="academy-livrables" style={carte}>{livrables === null ? <span data-test="academy-livrables-indispo">Suivi des livrables indisponible pour le moment (table non lisible : droits, réseau ou migration 0180 absente). Rien n'est simulé.</span> : <>
        {livrables.length ? livrables.map(x => <div key={x.id} style={{ fontSize: 13.5, padding: "4px 0" }}>{x.titre} · <span style={{ opacity: .75 }}>{x.statut === "verifie" ? "vérifié" : "déclaré"}</span> · <span style={{ wordBreak: "break-all", opacity: .75 }}>{x.preuve}</span></div>) : <div>Aucun livrable enregistré.</div>}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
          <input data-test="academy-livrable-titre" placeholder="Titre (ex. fiche mission)" value={nouveauL.titre} onChange={e => setNouveauL({ ...nouveauL, titre: e.target.value })} style={{ ...champ, flex: "1 1 160px" }} />
          <input data-test="academy-livrable-preuve" placeholder="Preuve : lien https ou description" value={nouveauL.preuve} onChange={e => setNouveauL({ ...nouveauL, preuve: e.target.value })} style={{ ...champ, flex: "2 1 200px" }} />
          <button data-test="academy-livrable-ajouter" onClick={ajouterLivrable} style={{ minHeight: 40, borderRadius: 999, padding: "0 12px" }}>Ajouter</button>
        </div></>}</div>
      <h3 style={{ marginTop: 18 }}>Planning proposé</h3>
      <div data-test="academy-planning" style={carte}>
        <div data-test="academy-planning-resume" style={{ fontSize: 12.5, opacity: .8, marginBottom: 8 }}>{resumePrefs}</div>
        {plan.length ? plan.map(sx => <div key={sx.lecon_id} data-test="academy-seance" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", padding: "4px 0" }}>
          <span style={{ flex: "1 1 180px" }}>{sx.prevu_le} ({JOURS[new Date(sx.prevu_le + "T00:00:00Z").getUTCDay()]}) · {sx.titre} · {sx.duree_min} min</span>
          {accepte[sx.lecon_id] ? <span data-test="academy-seance-ajoutee" style={{ fontSize: 12.5 }}>Ajoutée</span> : <button data-test="academy-seance-ajouter" onClick={() => accepter(sx)} style={{ minHeight: 40, borderRadius: 999, padding: "0 12px" }}>Ajouter à mon planning</button>}
        </div>) : <div data-test="academy-planning-vide">Aucune séance proposée (aucune leçon à planifier ou aucun jour disponible).</div>}
        <div style={{ fontSize: 12, opacity: .7, marginTop: 6 }}>Propositions seulement : rien n'est ajouté à votre agenda sans votre accord, séance par séance. Le samedi (sabbat) n'est jamais proposé.</div>
        <button data-test="academy-reglages-ouvrir" onClick={() => setReglages(v => !v)} aria-expanded={reglages} style={{ minHeight: 44, borderRadius: 999, padding: "0 14px", marginTop: 8 }}>{reglages ? "Fermer mes disponibilités" : "Mes disponibilités"}</button>
        {reglages && <div data-test="academy-reglages" style={{ marginTop: 10, display: "grid", gap: 10 }}>
          <label>Minutes d'étude au plus par jour{" "}
            <select data-test="academy-pref-minutes" value={prefs.minutesParJour} onChange={e => majPrefs({ minutesParJour: +e.target.value })} style={champ}>{[10, 15, 20, 30, 45, 60, 90, 120].map(m => <option key={m} value={m}>{m} min</option>)}</select></label>
          <div><div style={{ fontSize: 13, marginBottom: 4 }}>Jours sans étude</div><div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {JOURS.map((j, i) => <label key={j} style={{ display: "flex", gap: 4, alignItems: "center", minHeight: 36 }}><input type="checkbox" data-test={`academy-pref-jour-${i}`} checked={prefs.joursLibres.includes(i)} disabled={i === SABBAT} onChange={e => majPrefs({ joursLibres: e.target.checked ? [...prefs.joursLibres, i] : prefs.joursLibres.filter(x => x !== i) })} />{j}{i === SABBAT ? " (sabbat)" : ""}</label>)}
          </div></div>
          <div><div style={{ fontSize: 13, marginBottom: 4 }}>Obligations familiales et professionnelles (chaque semaine)</div>
            {prefs.obligations.map((o, k) => <div key={k} data-test="academy-pref-obligation" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", fontSize: 13 }}>{JOURS[o.jour]} · {o.libelle} · {o.minutes} min retirées<button onClick={() => majPrefs({ obligations: prefs.obligations.filter((_, x) => x !== k) })} style={{ minHeight: 36, borderRadius: 999 }}>Retirer</button></div>)}
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 4 }}>
              <select data-test="academy-obl-jour" value={nouvelle.jour} onChange={e => setNouvelle({ ...nouvelle, jour: +e.target.value })} style={champ}>{JOURS.map((j, i) => <option key={j} value={i}>{j}</option>)}</select>
              <input data-test="academy-obl-libelle" placeholder="Ex. école des enfants" value={nouvelle.libelle} onChange={e => setNouvelle({ ...nouvelle, libelle: e.target.value })} style={{ ...champ, flex: "1 1 140px" }} />
              <select data-test="academy-obl-minutes" value={nouvelle.minutes} onChange={e => setNouvelle({ ...nouvelle, minutes: +e.target.value })} style={champ}>{[15, 30, 60, 120, 1440].map(m => <option key={m} value={m}>{m === 1440 ? "toute la journée" : `${m} min`}</option>)}</select>
              <button data-test="academy-obl-ajouter" disabled={!nouvelle.libelle.trim()} onClick={() => { majPrefs({ obligations: [...prefs.obligations, nouvelle] }); setNouvelle({ ...nouvelle, libelle: "" }); }} style={{ minHeight: 40, borderRadius: 999, padding: "0 12px" }}>Ajouter</button>
            </div></div>
          <div><div style={{ fontSize: 13, marginBottom: 4 }}>Dates indisponibles</div>
            {prefs.datesIndisponibles.map(d => <span key={d} style={{ display: "inline-flex", gap: 4, alignItems: "center", marginRight: 8, fontSize: 13 }}>{d}<button aria-label={`Retirer ${d}`} onClick={() => majPrefs({ datesIndisponibles: prefs.datesIndisponibles.filter(x => x !== d) })} style={{ minHeight: 32, borderRadius: 999 }}>×</button></span>)}
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 4 }}><input type="date" data-test="academy-date-indispo" value={dateIndispo} onChange={e => setDateIndispo(e.target.value)} style={champ} /><button data-test="academy-date-ajouter" disabled={!dateIndispo} onClick={() => { majPrefs({ datesIndisponibles: [...prefs.datesIndisponibles, dateIndispo] }); setDateIndispo(""); }} style={{ minHeight: 40, borderRadius: 999, padding: "0 12px" }}>Ajouter</button></div></div>
          <div data-test="academy-sync" style={{ fontSize: 12, opacity: .7 }}>{sync === "compte" ? "Synchronisé avec votre compte (espace confidentiel)." : "Enregistré sur cet appareil uniquement (synchronisation avec le compte après la migration 0180)."} Ces réglages servent seulement à proposer des séances.</div>
        </div>}
      </div>
    </>}
    <div data-test="academy-seuils" style={{ ...carte, fontSize: 12.5 }}>Seuils provisoires, conformes au support (à valider) : questionnaire {seuils.quiz.score}/{seuils.quiz.sur}, pratique {seuils.pratique.score}/{seuils.pratique.sur} (grille : Socle 6, Offre 6, Visibilité 6, Traçabilité 2).
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 6 }}>
        <label>Questionnaire{" "}<select data-test="academy-seuil-quiz" value={seuils.quiz.score} onChange={e => majSeuils(+e.target.value, seuils.pratique.score)} style={champ}>{Array.from({ length: 27 }, (_, i) => i + 1).map(v => <option key={v} value={v}>{v}/27</option>)}</select></label>
        <label>Pratique{" "}<select data-test="academy-seuil-pratique" value={seuils.pratique.score} onChange={e => majSeuils(seuils.quiz.score, +e.target.value)} style={champ}>{Array.from({ length: 20 }, (_, i) => i + 1).map(v => <option key={v} value={v}>{v}/20</option>)}</select></label>
        {(seuils.quiz.score !== SEUILS_DEFAUT.quiz.score || seuils.pratique.score !== SEUILS_DEFAUT.pratique.score) && <button data-test="academy-seuils-defaut" onClick={() => majSeuils(SEUILS_DEFAUT.quiz.score, SEUILS_DEFAUT.pratique.score)} style={{ minHeight: 40, borderRadius: 999, padding: "0 12px" }}>Revenir à 21/27 et 15/20</button>}
      </div></div>
  </div>;
}
