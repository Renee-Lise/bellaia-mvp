'use client';

import React, { useState, useEffect, useCallback, useRef } from "react";
import BellaiaLogo from "@/components/BellaiaLogo";
import { droitsRequeteApercu } from "@/lib/apercuDroits";
import { consulter as consulterInterne, lecteurSupabase, iaIndisponible, messageIaIndisponible } from "@/lib/moteurInterne";
import { PREMIUM_ACTIF, COQUE_PREMIUM } from "@/design/premium";
import { pushSupporte, statutPermissionPush, activerNotificationsPush } from "@/modules/push/pushClient";
import { FOOD_CATEGORIES, SERVICES_EVENEMENT } from "@/modules/food/foodConsts";
import { getCatalogueFoodPublic, getVariantesFoodPublic, getAllergenesFoodPublic, apercuReduction } from "@/modules/food/catalogueApi";
import { getMenuJourPublicAujourdhui, getOffrePublique, appliquerOffre } from "@/modules/food/menuJourApi";
import { REQUETE_ACTIONS, badgeApresLecture, lireBadgeCache, CLE_CACHE_BADGE, type EtatBadge } from "@/lib/actionsRequises";
import { useRetourNavigateur, installerBalayageRetour } from "@/lib/navigationRetour";
import { signalerEchecModule, memoriserEcran, ecranMemorise, journaliser, VERSION_APP, useOngletMemorise } from "@/lib/versionApp";
import { URL_PRODUCTION } from "@/lib/pwa";
import { ENVIRONNEMENT } from "@/lib/environnement";
import DiagnosticBellaia from "./DiagnosticBellaia";
import { sbSelect } from "@/modules/events/eventsAtelierLib";
import type { MenuJour } from "@/modules/food/foodTypes";
import CaptchaTurnstile from "@/components/CaptchaTurnstile";
import { captchaActif, controleCaptcha } from "@/lib/captcha";
// ═══════════════════════════════════════════════════════════
// MARQUEUR DE VERSION — sert à vérifier que Vercel sert le bon code
// Si ce texte apparaît sur l'écran de connexion, le build est à jour.
// ═══════════════════════════════════════════════════════════
const BUILD_VERSION = "BUILD 2026-06-23 · CrmF+Panier OK";
// ═══════════════════════════════════════════════════════════
// CONSTANTES — Variables d'environnement (aucune coordonnée en dur)
// Configurer dans Vercel → Settings → Environment Variables
// ═══════════════════════════════════════════════════════════
const ENV = {
  WA:      process.env.NEXT_PUBLIC_WA_NUMBER   || "",   // ex: 594694356037
  TEL:     process.env.NEXT_PUBLIC_TEL_DISPLAY || "",   // ex: ${ENV.TEL}
  EMAIL:   process.env.NEXT_PUBLIC_EMAIL       || "",   // ex: ${ENV.EMAIL}
  ADRESSE: process.env.NEXT_PUBLIC_ADRESSE     || "",   // ex: ${ENV.ADRESSE}...
  VILLE:   process.env.NEXT_PUBLIC_VILLE       || "",   // ex: Sinnamary
  PAYS:    process.env.NEXT_PUBLIC_PAYS        || "Guyane française",
  NOM_ENT: process.env.NEXT_PUBLIC_NOM_ENT     || "Bella'Studio",
  SQUARE_BOOKING: process.env.NEXT_PUBLIC_SQUARE_BOOKING_URL || "",  // planning Square (RDV Odyssée)
};
const WA = (msg="") => "https://wa.me/"+(ENV.WA)+(msg ? "?text=" + encodeURIComponent(msg) : "");


// ═══════════════════════════════════════════════════════════
// BELLAÏA DESIGN SYSTEM V2 — Tokens officiels
// Palettes validées par Renée-Lise Vilosa · Bella'Studio
// ═══════════════════════════════════════════════════════════

// ── Typographie ─────────────────────────────────────────────
const FS = "'Georgia','Times New Roman',serif";       // Display / titres
const SA = "'Inter',system-ui,-apple-system,sans-serif"; // Corps / UI
const SM = "'Georgia',serif";                         // Sous-titres élégants

// ── Échelle typographique ────────────────────────────────────
const T = {
  xs:"9px", sm:"11px", base:"13px", md:"15px",
  lg:"18px", xl:"22px", "2xl":"28px", display:"36px",
  w:{regular:400, medium:500, semibold:600, bold:700, black:900},
};

// ── Espacement ───────────────────────────────────────────────
const SP = {
  "1":"4px","2":"8px","3":"12px","4":"16px","5":"20px",
  "6":"24px","8":"32px","10":"40px","12":"48px","16":"64px",
};

// ── Rayons ───────────────────────────────────────────────────
const R = { sm:6, md:10, lg:14, xl:18, "2xl":24, full:9999 };

// ── Transitions ──────────────────────────────────────────────
const TR = { fast:"all .15s ease", base:"all .2s ease", slow:"all .35s ease" };

// ── Palette principale Bella'Studio (Hub / Fondatrice) ───────
// Violet nuit profond · Prune élégant · Or champagne · Crème ivoire
// Palette Bellaïa globale — remplace l'ancienne base violette
// (#7c3aed, absente du vrai logo) par des teintes mesurées sur les
// pixels du logo officiel (public/branding/bellaia-logo-officiel.png) :
// fond prune ~#200010, bordeaux du ruban/cheveux ~#50140a, or du
// texte ~#aa4614→#fad25a. Les clés "violet*" sont conservées telles
// quelles (778 usages dans ce fichier) pour ne rien casser — seules
// les valeurs changent, elles portent maintenant le bordeaux signature.
// Univers avec leur propre identité déjà validée (Food, Events,
// Odyssée, BSH) : non touchés, cf. B/EV/BSH/BO plus bas.
const B = {
  // Fonds — prune/nuit, dérivés de #200010
  night:"#18070f",   // fond le plus sombre
  deep:"#220c17",    // fond principal app
  surface:"#2e1421", // surfaces cards
  card:"#3b1c2b",    // cards élevées
  overlay:"rgba(24,7,15,0.92)",

  // Bordeaux — couleur signature Bellaïa (clés "violet*" conservées)
  violet:"#9d2539",
  violetL:"#d03952",
  violetD:"#651523",
  violetG:"rgba(157,37,57,0.18)",
  violetGlow:"0 0 32px rgba(157,37,57,0.35), 0 0 8px rgba(157,37,57,0.2)",

  // Or champagne — accent premium
  gold:"#c9a84c",
  goldL:"#e8c96a",
  goldD:"#9a7a32",
  goldG:"rgba(201,168,76,0.14)",
  goldGlow:"0 0 24px rgba(201,168,76,0.3)",

  // Texte
  cream:"#f3ece9",   // texte principal
  muted:"#a8899a",   // texte secondaire
  mutedL:"#cbb0bd",  // texte tertiaire
  placeholder:"rgba(203,176,189,0.5)",

  // Séparateurs
  border:"rgba(157,37,57,0.22)",
  borderG:"rgba(201,168,76,0.25)",
  borderHover:"rgba(157,37,57,0.45)",

  // États
  success:"#6ee7a0",  successG:"rgba(110,231,160,0.15)",
  danger:"#f87171",   dangerG:"rgba(248,113,113,0.15)",
  warning:"#fbbf24",  warningG:"rgba(251,191,36,0.15)",
  info:"#60a5fa",     infoG:"rgba(96,165,250,0.15)",
};

// ── Bella'Events — Vert émeraude · Or · Crème ────────────────
const EV = {
  fond:"#040f09",  night:"#0a1410",
  vert:"#065f46",  vertL:"#059669", vertAcc:"#10b981",
  or:"#c9a84c",    orL:"#e8c96a",
  creme:"#e8f5ee", cremeD:"rgba(232,245,238,0.5)",
  glow:"0 0 28px rgba(16,185,129,0.3)",
  line:"rgba(16,185,129,0.2)", lineMed:"rgba(16,185,129,0.4)",
  verre:"rgba(16,185,129,0.05)",
  acc:"#34d399",
};

// ── Bella'Secret Home — Bordeaux · Noir · Or · Crème ─────────
// Valeurs alignées sur BSH_PALETTE (src/app/bsh/bshTokens.ts), la
// charte déjà en ligne sur les vraies pages publiques /bsh/* — cet
// objet-ci (aperçu admin intégré) utilisait jusqu'ici des teintes
// différentes malgré un commentaire affirmant qu'elles étaient
// identiques. Clés locales conservées (180 usages dans ce fichier),
// seules les valeurs changent. bord/bord2 dérivés de BSH_PALETTE.halo
// (#5c1522), seule trace d'un accent bordeaux dans la palette
// publique au-delà de l'or.
const BSH = {
  fond:"#0b0709",  prune:"#2e1a2e",
  bord:"#5c1522",  bord2:"#7a2030",
  rose:"#e3b9bd",  or:"#c6a15b",
  creme:"#f1e7e2",
  cremeF:"rgba(241,231,226,.75)", cremeD:"rgba(241,231,226,.4)",
  verre:"rgba(255,255,255,.04)",  verre2:"rgba(255,255,255,.07)",
  line:"rgba(198,161,91,.15)",    lineMed:"rgba(198,161,91,.3)",
  glow:"0 0 28px rgba(92,21,34,0.45)",
  vert:"#5aaa7a", ora:"#e88c3a", rouge:"#e84444",
};

// ── Bella'Odyssée — Prune · Violet · Or · Blanc ──────────────
const BO = {
  fond:"#05040f",  prune:"#0f0d2a",
  acc:"#4f46e5",   acc2:"#6366f1",  accD:"#3730a3",
  or:"#c9a84c",    orL:"#e8c96a",
  creme:"#f0eeff", cremeD:"rgba(240,238,255,.45)",
  line:"rgba(99,102,241,0.2)",     lineMed:"rgba(99,102,241,0.4)",
  verre:"rgba(255,255,255,.03)",
  glow:"0 0 28px rgba(99,102,241,0.35)",
  vert:"#5aaa7a",  rouge:"#e84444",
};

// ── Bella'Food — Terracotta · Beige · Vert sauge ─────────────
const FD = {
  fond:"#0d0a06",  surface:"#1a1208",
  terra:"#c2603a", terraL:"#d4845e",
  beige:"#e8ddc8", beigeD:"rgba(232,221,200,.45)",
  sage:"#6b8f6b",  sageL:"#8aad8a",
  cacao:"#6b4f3a",
  or:"#c9a84c",    creme:"#f5efe6",
  glow:"0 0 28px rgba(194,96,58,0.3)",
  line:"rgba(194,96,58,0.2)",
  verre:"rgba(255,255,255,.04)",
};

// ── Vilo'Assistance — Bleu pétrole · Marine · Blanc ──────────
const VL = {
  fond:"#04090f",  surface:"#0d1520",
  petr:"#0d4f6b",  petrL:"#1a6d8f",
  marine:"#0f2a4a",marineL:"#1a3f6b",
  ciel:"#bfdbfe",  blanc:"#f0f7ff",
  or:"#c9a84c",    vert:"#4ade80",
  glow:"0 0 28px rgba(13,79,107,0.35)",
  line:"rgba(29,78,216,0.2)",
  verre:"rgba(255,255,255,.04)",
};

// ── Bella'Studio Éditions — Bleu nuit · Violet · Or ──────────
const ED = {
  fond:"#06050e",  surface:"#0f0d1f",
  bleu:"#1e1b4b",  bleuL:"#312e81",
  violet:"#7c3aed",violetL:"#9d6ef5",
  or:"#c9a84c",    orL:"#e8c96a",
  creme:"#ede9fe", cremeD:"rgba(237,233,254,.4)",
  glow:"0 0 28px rgba(124,58,237,0.3)",
  line:"rgba(124,58,237,0.18)",
  verre:"rgba(255,255,255,.04)",
};

// ── Mo Ti-Péyi — Bleu ciel · Vert tropical · Jaune soleil ────
const MTP = {
  fond:"#041420",  surface:"#0a2030",
  ciel:"#0ea5e9",  cielL:"#38bdf8",
  vert:"#10b981",  vertL:"#34d399",
  jaune:"#fbbf24", jauneL:"#fcd34d",
  orange:"#f97316",blanc:"#f0faff",
  glow:"0 0 28px rgba(14,165,233,0.3)",
  line:"rgba(14,165,233,0.2)",
  verre:"rgba(255,255,255,.04)",
};

// ═══════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2);
const today = () => new Date().toISOString().split("T")[0];
const fmt = d => d ? new Date(d).toLocaleDateString("fr-FR",{day:"2-digit",month:"2-digit",year:"numeric"}) : "—";
const prioC = p => p==="Haute"?B.danger:p==="Moyenne"?B.warning:B.mutedL;
const STATUTS_PROJ = ["Idée","En préparation","En cours","En pause","En attente","À valider","Terminé","Archivé"];
const STATUTS_TACHE = ["À faire","En cours","En attente","Terminé"];
const PRIOS = ["Basse","Moyenne","Haute"];
const POLES = ["Bella'Odyssée","Bella'Events","Bella'Food","Bella'Secret Home","Vilo'Assistance","Bella'Studio Éditions","Mo Ti-Péyi","Ti-Panier","Numérique","Pédagogique","Général"];
const STATUTS_CMD = ["Demande reçue","Validation fondatrice","Paiement en attente","Acompte reçu","Paiement complet reçu","Confirmée","Préparation","Expédiée","Terminée","Annulée"];
const VIP_C = {Bronze:"#8B6030",Argent:"#8a9ab0",Or:BSH.or,Diamant:"#90d0f0"};
const CMD_C = {"Paiement complet reçu":BSH.vert,Terminée:BSH.vert,Expédiée:BSH.rose,Préparation:BSH.bord,"Acompte reçu":BSH.or,"Paiement en attente":BSH.ora,Annulée:BSH.rouge,Confirmée:BSH.vert,"Demande reçue":BSH.or};
const PRESTATIONS_BO = ["Extensions de cils","Blanchiment dentaire","Strass dentaires","Browlift","Lashlift","Soin visage","Beauté des mains & des pieds","Autre"];
// ── Prestations Bella'Odyssée détaillées (client + fondatrice)
// prix:null + affichage "Sur devis" tant que le tarif n'est pas validé
const PRESTATIONS_BO_DETAIL = [
  {ico:"👁",nom:"Extensions de cils",desc:"Cils à cils, volume russe, méga volume, pose brésilienne, doll, cat/fox, remplissages.",duree:"1h30–2h30",prix:null,affichage:"Sur devis",
    formules:[{l:"Cils à cils",p:null},{l:"Volume russe",p:null},{l:"Méga volume",p:null},{l:"Pose brésilienne",p:null},{l:"Doll effect",p:null},{l:"Cat / Fox effect",p:null},{l:"Remplissages",p:null}]},
  {ico:"🦷",nom:"Blanchiment dentaire",desc:"Technique LED professionnelle. Résultat visible dès la première séance.",duree:"45min–1h30",prix:190,affichage:"À partir de 190€",
    formules:[{l:"Formule 1",p:190},{l:"Formule 2",p:260},{l:"Formule 3",p:330},{l:"Formule 4",p:450}]},
  {ico:"💎",nom:"Strass dentaires",desc:"Pose de bijoux dentaires sans dommage sur l'émail. Tendance et élégant.",duree:"30min",prix:40,affichage:"À partir de 40€",
    formules:[{l:"Strass simple",p:40},{l:"Strass travaillé / spécial",p:50},{l:"Pack Duo",p:70},{l:"Pack Trio",p:95},{l:"Pack Mix",p:110}]},
  {ico:"✨",nom:"Contour dentaire esthétique",desc:"Mise en valeur esthétique du contour dentaire.",duree:"sur rendez-vous",prix:170,affichage:"À partir de 170€",
    formules:[{l:"Formule 1",p:170},{l:"Formule 2",p:300}]},
  {ico:"🌿",nom:"Browlift",desc:"Restructuration et mise en forme des sourcils. Regard expressif et défini.",duree:"45min",prix:null,affichage:"Sur devis",formules:[]},
  {ico:"🌟",nom:"Lashlift / Rehaussement de cils",desc:"Rehaussement permanent des cils naturels. Effet mascara sans mascara.",duree:"1h",prix:null,affichage:"Sur devis",formules:[]},
  {ico:"🎨",nom:"Teinture sourcils",desc:"Teinture professionnelle des sourcils pour un regard défini.",duree:"20min",prix:null,affichage:"Sur devis",formules:[]},
  {ico:"🖌",nom:"Teinture cils",desc:"Teinture des cils pour intensifier le regard sans maquillage.",duree:"20min",prix:null,affichage:"Sur devis",formules:[]},
  {ico:"🧵",nom:"Épilation au fil",desc:"Épilation précise au fil, technique douce et nette.",duree:"15–30min",prix:null,affichage:"Sur devis",formules:[]},
  // Prix de caisse SumUp réels (export du 12/11) — jamais catalogués avant.
  {ico:"💅",nom:"Beauté des mains & des pieds",desc:"Manucure, pédicure, pose et dépose de vernis, gel ou résine, au choix ou en formule combinée.",duree:"30min–2h30",prix:5,affichage:"À partir de 5€",
    formules:[
      {l:"Manucure simple",p:15},
      {l:"Manucure + vernis simple",p:22},
      {l:"Manucure + vernis semi permanent",p:35},
      {l:"Manucure + vernis semi permanent french",p:35},
      {l:"Manucure + Pédicure",p:45},
      {l:"Beauté des pieds",p:30},
      {l:"Beauté des pieds + vernis simple",p:35},
      {l:"Beauté des pieds + vernis simple french",p:40},
      {l:"Beauté des pieds + vernis semi permanent",p:50},
      {l:"Beauté des pieds + vernis semi permanent french",p:50},
      {l:"Manucure + beauté des pieds + vernis simple",p:50},
      {l:"Manucure + beauté des pieds + vernis semi permanent",p:55},
      {l:"Manucure + beauté des pieds + vernis simple french",p:55},
      {l:"Manucure + beauté des pieds + vernis semi permanent french",p:70},
      {l:"Baby boomer",p:53},
      {l:"Pose de vernis simple",p:12},
      {l:"Pose de vernis simple french",p:15},
      {l:"Pose de vernis semi permanent",p:25},
      {l:"Pose de vernis semi permanent french",p:30},
      {l:"Pose de vernis simple pieds et mains",p:35},
      {l:"Pose de vernis semi permanent pieds et mains",p:60},
      {l:"Pose de vernis simple pieds et mains french",p:70},
      {l:"Pose de vernis semi permanent pieds et mains french",p:75},
      {l:"Pose résine sans vernis",p:30},
      {l:"Pose résine + vernis simple",p:40},
      {l:"Pose résine french",p:45},
      {l:"Pose résine + vernis semi permanent",p:50},
      {l:"Pose gel + vernis simple",p:40},
      {l:"Pose gel ou pose gel semi permanent",p:50},
      {l:"Pose gel semi permanent french",p:55},
      {l:"Remplissage résine au choix",p:35},
      {l:"Remplissage gel au choix",p:45},
      {l:"Dépose de vernis semi permanent",p:10},
      {l:"Dépose ongles résine ou gel",p:5},
      {l:"Dépose faux ongles",p:15},
    ]},
];

// ═══════════════════════════════════════════════════════════
// GESTION DES MINEURS — règles centralisées, réutilisables
// Modifiables par la fondatrice (params) sans toucher au reste
// ═══════════════════════════════════════════════════════════
const AGE_MAJORITE = 18;

// Calcule l'âge à partir d'une date de naissance (ISO "AAAA-MM-JJ")
const calcAge = (dateNaissance) => {
  if (!dateNaissance) return null;
  const n = new Date(dateNaissance);
  if (isNaN(n.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - n.getFullYear();
  const m = now.getMonth() - n.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < n.getDate())) age--;
  return age;
};
const estMineur = (dateNaissance) => {
  const a = calcAge(dateNaissance);
  return a !== null && a < AGE_MAJORITE;
};

// Règles d'accès par prestation Odyssée pour les mineurs
// acces: "ok" (libre) | "parental" (accord représentant légal) | "interdit" (majeurs only)
const REGLES_PRESTA_MINEUR = {
  "Extensions de cils":            "parental",
  "Browlift":                      "parental",
  "Lashlift / Rehaussement de cils":"parental",
  "Épilation au fil":              "parental",
  "Strass dentaires":              "parental",
  "Teinture sourcils":             "parental",
  "Teinture cils":                 "parental",
  "Blanchiment dentaire":          "interdit",
  "Contour dentaire esthétique":   "interdit",
};
// Règle pour une personne mineure (réservation faite par un adulte pour son enfant)
const regleMineur = (nomPresta) => {
  const r = REGLES_PRESTA_MINEUR[nomPresta] || "ok";
  if (r === "interdit") return {bloque:true, parental:false, message:"Cette prestation est réservée aux personnes majeures."};
  if (r === "parental") return {bloque:false, parental:true, message:"Accord du représentant légal obligatoire."};
  return {bloque:false, parental:false, message:""};
};
// Renvoie la règle applicable à une prestation pour un client donné
// → {bloque:bool, parental:bool, message:string}
const regleAcces = (nomPresta, dateNaissance) => {
  if (!estMineur(dateNaissance)) return {bloque:false, parental:false, message:""};
  const r = REGLES_PRESTA_MINEUR[nomPresta] || "ok";
  if (r === "interdit") return {bloque:true, parental:false, message:"Cette prestation est réservée aux personnes majeures."};
  if (r === "parental") return {bloque:false, parental:true, message:"Accord du représentant légal obligatoire."};
  return {bloque:false, parental:false, message:""};
};

// ═══════════════════════════════════════════════════════════
// RBAC CENTRALISÉ — contrôle d'accès aux modules par rôle/âge
// Règle : un mineur n'accède QU'À Mo Ti-Péyi + Bella'Food.
// Tous les autres modules (présents ET futurs) sont verrouillés.
// Centralisé : un nouveau module hérite automatiquement des règles.
// ═══════════════════════════════════════════════════════════
const MODULES_MINEUR_OK = ["mtp", "bfd"];  // seuls modules autorisés aux mineurs
const MSG_MODULE_MINEUR = "Ce service est réservé aux utilisateurs majeurs ou nécessite un représentant légal.";

// Détermine si un module est accessible pour un utilisateur donné
// roles fondatrice/assistante → accès total ; mineur → liste blanche ; majeur → tout
const moduleAutorise = (moduleId, user) => {
  const role = user?.role;
  if (role === "fondatrice" || role === "assistante") return true;  // accès complet
  if (estMineur(user?.date_naissance)) return MODULES_MINEUR_OK.includes(moduleId);
  return true;  // majeur : accès normal
};

// ═══════════════════════════════════════════════════════════
// BELLA'EVENS — Catalogue client (structuré pour future liaison ERP)
// Chaque prestation porte les champs ERP : id, categorie, prix,
// acompte_pct, cout_revient, fournisseur, stock_lie — prêts pour
// catalogue/achats/stock/compta même si non encore exploités.
// ═══════════════════════════════════════════════════════════
const EVENTS_CONDITIONS = {
  acompte_evenement: 30,   // % acompte prestations événementielles
  acompte_gateau: 50,      // % acompte gâteaux
  kit_min: 10,             // minimum kits anniversaire
  livraison_km: 4,         // €/km
  livraison_forfait: 50,   // forfait au-delà de 150km
  livraison_seuil: 150,    // km
  delai_sucre: "1 mois",   // pâte à sucre
  delai_autre: "7 à 15 jours",
};

// Catégories (toutes pré-créées, certaines "sur devis")
const EVENTS_CATEGORIES = [
  {id:"anniv",   nom:"Anniversaires",          ico:"🎂", desc:"Décoration, papeterie et gâteaux pour anniversaires inoubliables."},
  {id:"baby",    nom:"Baby Shower",            ico:"🍼", desc:"Mise en scène tendre pour célébrer l'arrivée de bébé."},
  {id:"bapteme", nom:"Baptême",                ico:"🕊", desc:"Décoration et papeterie pour baptêmes."},
  {id:"commu",   nom:"Communion",              ico:"✝", desc:"Prestations pour communions."},
  {id:"gender",  nom:"Gender Reveal",          ico:"🎈", desc:"Révélation de genre festive et personnalisée."},
  {id:"mariage", nom:"Mariage",                ico:"💍", desc:"Prestations mariage — sur devis personnalisé."},
  {id:"papeterie",nom:"Papeterie personnalisée",ico:"✉️", desc:"Invitations, menus, étiquettes, kits personnalisés."},
  {id:"deco",    nom:"Décoration",             ico:"🎀", desc:"Décoration complète et mise en scène."},
  {id:"location",nom:"Location de matériel",   ico:"🔑", desc:"Arches, mobilier, accessoires à louer."},
  {id:"gateaux", nom:"Gâteaux personnalisés",  ico:"🧁", desc:"Créations sucrées sur mesure, pâte à sucre."},
  {id:"ballons", nom:"Ballons et arches",      ico:"🎈", desc:"Arches de ballons et compositions."},
  {id:"cadeaux", nom:"Cadeaux invités",        ico:"🎁", desc:"Petites attentions personnalisées pour vos invités."},
  {id:"formules",nom:"Formules combinées / Offres",ico:"⭐", desc:"Combinaisons gâteau, décoration et kits — offres complètes."},
  {id:"unite",   nom:"À l'unité",              ico:"🛒", desc:"Commandez certains articles seuls, sans pack complet."},
];

// Sous-familles de la catégorie "À l'unité"
const EVENTS_UNITE_FAMILLES = [
  {id:"gourmandises", nom:"Gourmandises personnalisées", ico:"🍬"},
  {id:"boissons",     nom:"Boissons personnalisées",     ico:"🧃"},
  {id:"contenants",   nom:"Contenants",                  ico:"📦"},
  {id:"goodies",      nom:"Goodies",                     ico:"🎈"},
  {id:"papeterie_s",  nom:"Papeterie simple",            ico:"🏷"},
  {id:"options_deco", nom:"Options décoratives",         ico:"🎀"},
];

// Sous-familles de la catégorie "Anniversaires" — packs non remplis / remplis
const EVENTS_ANNIV_FAMILLES = [
  {id:"anniv_non_rempli", nom:"Packs non remplis", ico:"📦"},
  {id:"anniv_rempli",     nom:"Packs remplis",     ico:"🎁"},
];

// Prestations (prix validés ou null = "Sur devis")
const EVENTS_PRESTATIONS = [
  {id:"ev_kit_anniv", categorie:"papeterie", sous:"anniv", nom:"Kit anniversaire personnalisé", desc:"Papeterie complète (invitations, étiquettes, déco de table).", prix:22, unite:"kit", min_qte:10, acompte_pct:30, sur_devis:false, cout_revient:null, fournisseur:null, stock_lie:null, note:"Minimum 10 kits."},
  {id:"ev_gateau",    categorie:"gateaux",   sous:"gateaux", nom:"Gâteau personnalisé", desc:"Création sucrée sur mesure, pâte à sucre possible.", prix:45, unite:"pièce", min_qte:1, acompte_pct:50, sur_devis:false, prix_des:true, cout_revient:null, fournisseur:null, stock_lie:null, note:"À partir de 45€ · acompte 50% · délai 1 mois si pâte à sucre."},
  {id:"ev_deco_std",  categorie:"deco",      sous:"deco", nom:"Décoration complète", desc:"Mise en scène complète de votre événement.", prix:80, unite:"prestation", min_qte:1, acompte_pct:30, sur_devis:false, prix_des:true, cout_revient:null, fournisseur:null, stock_lie:null, note:"À partir de 80€.", categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"ev_deco_prem", categorie:"deco",      sous:"deco", nom:"Décoration premium", desc:"Décoration haut de gamme selon l'ampleur du projet.", prix:200, unite:"prestation", min_qte:1, acompte_pct:30, sur_devis:false, prix_jusqua:true, cout_revient:null, fournisseur:null, stock_lie:null, note:"Jusqu'à 200€ selon le projet.", categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  // Sur devis (prix non validés)
  {id:"ev_baby",      categorie:"baby",      sous:"baby", nom:"Pack Baby Shower", desc:"Décoration et papeterie pour baby shower.", prix:null, acompte_pct:30, sur_devis:true},
  {id:"ev_bapteme",   categorie:"bapteme",   sous:"bapteme", nom:"Pack Baptême", desc:"Décoration et papeterie pour baptême.", prix:null, acompte_pct:30, sur_devis:true},
  {id:"ev_commu",     categorie:"commu",     sous:"commu", nom:"Pack Communion", desc:"Prestations pour communion.", prix:null, acompte_pct:30, sur_devis:true},
  {id:"ev_gender",    categorie:"gender",    sous:"gender", nom:"Pack Gender Reveal", desc:"Mise en scène révélation de genre.", prix:null, acompte_pct:30, sur_devis:true},
  {id:"ev_mariage",   categorie:"mariage",   sous:"mariage", nom:"Prestations Mariage", desc:"Décoration, papeterie et coordination mariage.", prix:null, acompte_pct:30, sur_devis:true},
  {id:"ev_location",  categorie:"location",  sous:"location", nom:"Location de matériel", desc:"Arches, mobilier, accessoires événementiels.", prix:null, acompte_pct:30, sur_devis:true},
  {id:"ev_ballons",   categorie:"ballons",   sous:"ballons", nom:"Arche de ballons", desc:"Compositions et arches de ballons sur mesure.", prix:null, acompte_pct:30, sur_devis:true, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"ev_cadeaux",   categorie:"cadeaux",   sous:"cadeaux", nom:"Cadeaux invités", desc:"Petites attentions personnalisées.", prix:null, acompte_pct:30, sur_devis:true, categories:["anniv","baby","bapteme","commu","gender","mariage"]},

  // ── ARTICLES À L'UNITÉ (commandables seuls) ──
  // Gourmandises personnalisées
  {id:"u_chips",     categorie:"unite", sous:"gourmandises", type:"unite", nom:"Chips personnalisés", desc:"Sachet de chips personnalisé.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"u_popcorn",   categorie:"unite", sous:"gourmandises", type:"unite", nom:"Popcorn personnalisé", desc:"Popcorn en contenant personnalisé.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"u_bonbons",   categorie:"unite", sous:"gourmandises", type:"unite", nom:"Mini bonbons", desc:"Sachets de mini bonbons personnalisés.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"u_haribo",    categorie:"unite", sous:"gourmandises", type:"unite", nom:"Mini Haribo", desc:"Mini sachets Haribo personnalisés.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"u_nutella",   categorie:"unite", sous:"gourmandises", type:"unite", nom:"Mini Nutella", desc:"Mini pots Nutella personnalisés.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"u_kinder",    categorie:"unite", sous:"gourmandises", type:"unite", nom:"Kinder Bueno", desc:"Kinder Bueno personnalisés.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"u_choco",     categorie:"unite", sous:"gourmandises", type:"unite", nom:"Chocolats", desc:"Chocolats personnalisés.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"u_pringles",  categorie:"unite", sous:"gourmandises", type:"unite", nom:"Pringles", desc:"Pringles personnalisés.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  // Boissons personnalisées
  {id:"u_eau",       categorie:"unite", sous:"boissons", type:"unite", nom:"Bouteille d'eau personnalisée", desc:"Étiquette personnalisée sur bouteille d'eau.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"u_caprisun",  categorie:"unite", sous:"boissons", type:"unite", nom:"Capri-Sun personnalisé", desc:"Capri-Sun avec étiquette personnalisée.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender"]},
  {id:"u_fruitshoot",categorie:"unite", sous:"boissons", type:"unite", nom:"Fruit Shoot personnalisé", desc:"Fruit Shoot personnalisé.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender"]},
  {id:"u_champomy",  categorie:"unite", sous:"boissons", type:"unite", nom:"Champomy personnalisé", desc:"Champomy avec étiquette personnalisée.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","mariage"]},
  {id:"u_jus",       categorie:"unite", sous:"boissons", type:"unite", nom:"Jus personnalisé", desc:"Jus avec étiquette personnalisée.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"u_minibouteille",categorie:"unite", sous:"boissons", type:"unite", nom:"Mini bouteilles", desc:"Mini bouteilles personnalisées.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  // Contenants
  {id:"u_boitepop",  categorie:"unite", sous:"contenants", type:"unite", nom:"Boîtes popcorn", desc:"Boîtes à popcorn personnalisées.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"u_boitecad",  categorie:"unite", sous:"contenants", type:"unite", nom:"Boîtes cadeaux", desc:"Boîtes cadeaux personnalisées.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"u_gablebox",  categorie:"unite", sous:"contenants", type:"unite", nom:"Gable box", desc:"Boîtes gable box personnalisées.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"u_sacs",      categorie:"unite", sous:"contenants", type:"unite", nom:"Sacs cadeaux", desc:"Sacs cadeaux personnalisés.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"u_pyramides", categorie:"unite", sous:"contenants", type:"unite", nom:"Boîtes pyramides", desc:"Boîtes pyramides personnalisées.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"u_sachets",   categorie:"unite", sous:"contenants", type:"unite", nom:"Sachets personnalisés", desc:"Sachets personnalisés.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  // Goodies
  {id:"u_bulles",    categorie:"unite", sous:"goodies", type:"unite", nom:"Bulles de savon", desc:"Tubes à bulles personnalisés.", prix:null, sur_devis:true, acompte_pct:30},
  {id:"u_crayons",   categorie:"unite", sous:"goodies", type:"unite", nom:"Crayons", desc:"Crayons personnalisés.", prix:null, sur_devis:true, acompte_pct:30},
  {id:"u_coloriages",categorie:"unite", sous:"goodies", type:"unite", nom:"Coloriages", desc:"Livrets de coloriage personnalisés.", prix:null, sur_devis:true, acompte_pct:30},
  {id:"u_jeux",      categorie:"unite", sous:"goodies", type:"unite", nom:"Petits jeux", desc:"Petits jeux pour invités.", prix:null, sur_devis:true, acompte_pct:30},
  {id:"u_cadeauxinv",categorie:"unite", sous:"goodies", type:"unite", nom:"Cadeaux invités", desc:"Cadeaux pour les invités.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  // Papeterie simple
  {id:"u_stickers",  categorie:"unite", sous:"papeterie_s", type:"unite", nom:"Stickers", desc:"Stickers personnalisés.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"u_etiquettes",categorie:"unite", sous:"papeterie_s", type:"unite", nom:"Étiquettes", desc:"Étiquettes personnalisées.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"u_toppers",   categorie:"unite", sous:"papeterie_s", type:"unite", nom:"Toppers", desc:"Toppers personnalisés.", prix:null, sur_devis:true, acompte_pct:30},
  // Options décoratives
  {id:"u_minidecor", categorie:"unite", sous:"options_deco", type:"option", nom:"Mini décor", desc:"Petits éléments décoratifs.", prix:null, sur_devis:true, acompte_pct:30},

  // ── DÉTAIL DES CATÉGORIES (prestations spécifiques) ──
  // Anniversaires (détail)
  {id:"an_kit",      categorie:"anniv", sous:"anniv", type:"pack", nom:"Kit invité personnalisé", desc:"Kit complet pour chaque invité.", prix:22, unite:"kit", min_qte:10, acompte_pct:30, sur_devis:false, note:"Minimum 10 kits.", categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"an_formule",  categorie:"anniv", sous:"anniv", type:"prestation", nom:"Formule complète anniversaire", desc:"Organisation complète sur devis.", prix:null, sur_devis:true, acompte_pct:30},
  // Papeterie (détail)
  {id:"pa_invit_num",categorie:"papeterie", sous:"papeterie", type:"prestation", nom:"Invitations numériques", desc:"Invitations au format numérique.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"pa_invit_imp",categorie:"papeterie", sous:"papeterie", type:"prestation", nom:"Invitations imprimées", desc:"Invitations imprimées personnalisées.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"pa_remerc",   categorie:"papeterie", sous:"papeterie", type:"prestation", nom:"Cartes de remerciement", desc:"Cartes de remerciement personnalisées.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"pa_menus",    categorie:"papeterie", sous:"papeterie", type:"prestation", nom:"Menus buffet", desc:"Menus de buffet personnalisés.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","bapteme","commu","mariage"]},
  {id:"pa_affiches", categorie:"papeterie", sous:"papeterie", type:"prestation", nom:"Affiches", desc:"Affiches personnalisées.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender"]},
  {id:"pa_fanions",  categorie:"papeterie", sous:"papeterie", type:"prestation", nom:"Fanions", desc:"Guirlandes de fanions personnalisées.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender"]},
  {id:"pa_marqueplace",categorie:"papeterie", sous:"papeterie", type:"prestation", nom:"Marque-place", desc:"Marque-places personnalisés.", prix:null, sur_devis:true, acompte_pct:30, categories:["bapteme","commu","mariage"]},
  // Décoration (détail)
  {id:"de_minidecor",categorie:"deco", sous:"deco", type:"prestation", nom:"Mini décor", desc:"Décoration légère.", prix:null, sur_devis:true, acompte_pct:30},
  {id:"de_table",    categorie:"deco", sous:"deco", type:"prestation", nom:"Décoration de table", desc:"Mise en scène de table.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"de_backdrop", categorie:"deco", sous:"deco", type:"prestation", nom:"Backdrop", desc:"Toile de fond décorative.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"de_sweettable",categorie:"deco", sous:"deco", type:"prestation", nom:"Sweet table", desc:"Table sucrée décorée.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"de_sceno",    categorie:"deco", sous:"deco", type:"prestation", nom:"Scénographie complète", desc:"Mise en scène complète de l'événement.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  // Gâteaux (détail)
  {id:"ga_classique",categorie:"gateaux", sous:"gateaux", type:"prestation", nom:"Gâteau classique", desc:"Gâteau personnalisé classique.", prix:45, prix_des:true, sur_devis:false, acompte_pct:50, note:"À partir de 45€ · acompte 50%."},
  {id:"ga_cakedesign",categorie:"gateaux", sous:"gateaux", type:"prestation", nom:"Cake design thème", desc:"Gâteau cake design sur thème.", prix:null, sur_devis:true, acompte_pct:50, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"ga_sculpte",  categorie:"gateaux", sous:"gateaux", type:"prestation", nom:"Gâteau sculpté", desc:"Gâteau sculpté sur mesure.", prix:null, sur_devis:true, acompte_pct:50},
  {id:"ga_cupcakes", categorie:"gateaux", sous:"gateaux", type:"prestation", nom:"Cupcakes", desc:"Cupcakes personnalisés.", prix:null, sur_devis:true, acompte_pct:50, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"ga_toppers",  categorie:"gateaux", sous:"gateaux", type:"option", nom:"Toppers gâteau", desc:"Toppers décoratifs pour gâteau.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  // Location (détail)
  {id:"lo_supports", categorie:"location", sous:"location", type:"prestation", nom:"Supports", desc:"Location de supports.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"lo_presentoirs",categorie:"location", sous:"location", type:"prestation", nom:"Présentoirs", desc:"Location de présentoirs.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"lo_arches",   categorie:"location", sous:"location", type:"prestation", nom:"Arches", desc:"Location d'arches.", prix:null, sur_devis:true, acompte_pct:30, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"lo_table",    categorie:"location", sous:"location", type:"prestation", nom:"Matériel de table", desc:"Location de matériel de table.", prix:null, sur_devis:true, acompte_pct:30},
  {id:"lo_deco",     categorie:"location", sous:"location", type:"prestation", nom:"Éléments décoratifs", desc:"Location d'éléments décoratifs.", prix:null, sur_devis:true, acompte_pct:30},

  // ── PACKS ANNIVERSAIRE — Non remplis (10 paliers, prix validés) ──
  {id:"an_nr_1",  categorie:"anniv", sous:"anniv_non_rempli", type:"pack", nom:"Pack anniversaire non rempli 1", desc:"Kit anniversaire non rempli, palier 1.", prix:25,  unite:"pack", min_qte:1, acompte_pct:30, sur_devis:false},
  {id:"an_nr_2",  categorie:"anniv", sous:"anniv_non_rempli", type:"pack", nom:"Pack anniversaire non rempli 2", desc:"Kit anniversaire non rempli, palier 2.", prix:45,  unite:"pack", min_qte:1, acompte_pct:30, sur_devis:false},
  {id:"an_nr_3",  categorie:"anniv", sous:"anniv_non_rempli", type:"pack", nom:"Pack anniversaire non rempli 3", desc:"Kit anniversaire non rempli, palier 3.", prix:65,  unite:"pack", min_qte:1, acompte_pct:30, sur_devis:false},
  {id:"an_nr_4",  categorie:"anniv", sous:"anniv_non_rempli", type:"pack", nom:"Pack anniversaire non rempli 4", desc:"Kit anniversaire non rempli, palier 4.", prix:85,  unite:"pack", min_qte:1, acompte_pct:30, sur_devis:false},
  {id:"an_nr_5",  categorie:"anniv", sous:"anniv_non_rempli", type:"pack", nom:"Pack anniversaire non rempli 5", desc:"Kit anniversaire non rempli, palier 5.", prix:105, unite:"pack", min_qte:1, acompte_pct:30, sur_devis:false},
  {id:"an_nr_6",  categorie:"anniv", sous:"anniv_non_rempli", type:"pack", nom:"Pack anniversaire non rempli 6", desc:"Kit anniversaire non rempli, palier 6.", prix:125, unite:"pack", min_qte:1, acompte_pct:30, sur_devis:false},
  {id:"an_nr_7",  categorie:"anniv", sous:"anniv_non_rempli", type:"pack", nom:"Pack anniversaire non rempli 7", desc:"Kit anniversaire non rempli, palier 7.", prix:145, unite:"pack", min_qte:1, acompte_pct:30, sur_devis:false},
  {id:"an_nr_8",  categorie:"anniv", sous:"anniv_non_rempli", type:"pack", nom:"Pack anniversaire non rempli 8", desc:"Kit anniversaire non rempli, palier 8.", prix:165, unite:"pack", min_qte:1, acompte_pct:30, sur_devis:false},
  {id:"an_nr_9",  categorie:"anniv", sous:"anniv_non_rempli", type:"pack", nom:"Pack anniversaire non rempli 9", desc:"Kit anniversaire non rempli, palier 9.", prix:185, unite:"pack", min_qte:1, acompte_pct:30, sur_devis:false},
  {id:"an_nr_10", categorie:"anniv", sous:"anniv_non_rempli", type:"pack", nom:"Pack anniversaire non rempli 10",desc:"Kit anniversaire non rempli, palier 10.",prix:205, unite:"pack", min_qte:1, acompte_pct:30, sur_devis:false},

  // ── PACKS ANNIVERSAIRE — Remplis (10 paliers, prix validés) ──
  {id:"an_r_1",  categorie:"anniv", sous:"anniv_rempli", type:"pack", nom:"Pack anniversaire rempli 1", desc:"Kit anniversaire rempli, palier 1.", prix:40,  unite:"pack", min_qte:1, acompte_pct:30, sur_devis:false},
  {id:"an_r_2",  categorie:"anniv", sous:"anniv_rempli", type:"pack", nom:"Pack anniversaire rempli 2", desc:"Kit anniversaire rempli, palier 2.", prix:75,  unite:"pack", min_qte:1, acompte_pct:30, sur_devis:false},
  {id:"an_r_3",  categorie:"anniv", sous:"anniv_rempli", type:"pack", nom:"Pack anniversaire rempli 3", desc:"Kit anniversaire rempli, palier 3.", prix:110, unite:"pack", min_qte:1, acompte_pct:30, sur_devis:false},
  {id:"an_r_4",  categorie:"anniv", sous:"anniv_rempli", type:"pack", nom:"Pack anniversaire rempli 4", desc:"Kit anniversaire rempli, palier 4.", prix:145, unite:"pack", min_qte:1, acompte_pct:30, sur_devis:false},
  {id:"an_r_5",  categorie:"anniv", sous:"anniv_rempli", type:"pack", nom:"Pack anniversaire rempli 5", desc:"Kit anniversaire rempli, palier 5.", prix:180, unite:"pack", min_qte:1, acompte_pct:30, sur_devis:false},
  {id:"an_r_6",  categorie:"anniv", sous:"anniv_rempli", type:"pack", nom:"Pack anniversaire rempli 6", desc:"Kit anniversaire rempli, palier 6.", prix:215, unite:"pack", min_qte:1, acompte_pct:30, sur_devis:false},
  {id:"an_r_7",  categorie:"anniv", sous:"anniv_rempli", type:"pack", nom:"Pack anniversaire rempli 7", desc:"Kit anniversaire rempli, palier 7.", prix:250, unite:"pack", min_qte:1, acompte_pct:30, sur_devis:false},
  {id:"an_r_8",  categorie:"anniv", sous:"anniv_rempli", type:"pack", nom:"Pack anniversaire rempli 8", desc:"Kit anniversaire rempli, palier 8.", prix:285, unite:"pack", min_qte:1, acompte_pct:30, sur_devis:false},
  {id:"an_r_9",  categorie:"anniv", sous:"anniv_rempli", type:"pack", nom:"Pack anniversaire rempli 9", desc:"Kit anniversaire rempli, palier 9.", prix:320, unite:"pack", min_qte:1, acompte_pct:30, sur_devis:false},
  {id:"an_r_10", categorie:"anniv", sous:"anniv_rempli", type:"pack", nom:"Pack anniversaire rempli 10",desc:"Kit anniversaire rempli, palier 10.",prix:355, unite:"pack", min_qte:1, acompte_pct:30, sur_devis:false},

  // ── PAPETERIE — Invitations, faire-part, suite coordonnée ──
  {id:"pa_invit_num_classique",   categorie:"papeterie", sous:"papeterie", type:"prestation", nom:"Invitation numérique classique", desc:"Invitation digitale au design classique.", prix:15, unite:"design", min_qte:1, acompte_pct:30, sur_devis:false},
  {id:"pa_invit_num_animee",      categorie:"papeterie", sous:"papeterie", type:"prestation", nom:"Invitation numérique animée", desc:"Invitation digitale avec animation.", prix:25, unite:"design", min_qte:1, acompte_pct:30, sur_devis:false},
  {id:"pa_invit_num_interactive", categorie:"papeterie", sous:"papeterie", type:"prestation", nom:"Invitation numérique interactive", desc:"Invitation digitale interactive (RSVP intégré).", prix:35, unite:"design", min_qte:1, acompte_pct:30, sur_devis:false},
  {id:"pa_invit_imp_s10", categorie:"papeterie", sous:"papeterie", type:"prestation", nom:"10 cartes simples imprimées", desc:"Invitations imprimées simples, lot de 10.", prix:25, unite:"lot de 10", min_qte:1, acompte_pct:30, sur_devis:false},
  {id:"pa_invit_imp_s20", categorie:"papeterie", sous:"papeterie", type:"prestation", nom:"20 cartes simples imprimées", desc:"Invitations imprimées simples, lot de 20.", prix:40, unite:"lot de 20", min_qte:1, acompte_pct:30, sur_devis:false},
  {id:"pa_invit_imp_p10", categorie:"papeterie", sous:"papeterie", type:"prestation", nom:"10 cartes premium imprimées", desc:"Invitations imprimées premium, lot de 10.", prix:35, unite:"lot de 10", min_qte:1, acompte_pct:30, sur_devis:false},
  {id:"pa_invit_imp_p20", categorie:"papeterie", sous:"papeterie", type:"prestation", nom:"20 cartes premium imprimées", desc:"Invitations imprimées premium, lot de 20.", prix:55, unite:"lot de 20", min_qte:1, acompte_pct:30, sur_devis:false},
  {id:"pa_fp_digital",  categorie:"papeterie", sous:"papeterie", type:"prestation", nom:"Faire-part digital", desc:"Faire-part au format numérique.", prix:30, prix_des:true, unite:"design", min_qte:1, acompte_pct:30, sur_devis:false, note:"À partir de 30€."},
  {id:"pa_fp_imprime",  categorie:"papeterie", sous:"papeterie", type:"prestation", nom:"Faire-part imprimé", desc:"Faire-part imprimé classique.", prix:50, prix_des:true, unite:"lot", min_qte:1, acompte_pct:30, sur_devis:false, note:"À partir de 50€."},
  {id:"pa_fp_luxe",     categorie:"papeterie", sous:"papeterie", type:"prestation", nom:"Faire-part collection luxe", desc:"Faire-part haut de gamme, finitions premium.", prix:75, prix_des:true, unite:"lot", min_qte:1, acompte_pct:30, sur_devis:false, note:"À partir de 75€."},
  {id:"pa_suite_coord", categorie:"papeterie", sous:"papeterie", type:"prestation", nom:"Suite papeterie coordonnée", desc:"Ensemble papeterie assorti (invitations, menus, étiquettes).", prix:60, prix_des:true, unite:"prestation", min_qte:1, acompte_pct:30, sur_devis:false, note:"À partir de 60€."},
  {id:"pa_mariage",     categorie:"papeterie", sous:"papeterie", type:"prestation", nom:"Papeterie mariage", desc:"Papeterie complète dédiée mariage.", prix:75, prix_des:true, unite:"prestation", min_qte:1, acompte_pct:30, sur_devis:false, note:"À partir de 75€."},

  // ── DÉCORATION — Signature, scénographie, prestige ──
  {id:"de_signature",  categorie:"deco", sous:"deco", type:"prestation", nom:"Décoration signature", desc:"Décoration personnalisée à forte identité visuelle.", prix:150, prix_des:true, unite:"prestation", min_qte:1, acompte_pct:30, sur_devis:false, note:"À partir de 150€."},
  {id:"de_sceno_complete", categorie:"deco", sous:"deco", type:"prestation", nom:"Scénographie complète prestige", desc:"Mise en scène complète et immersive de l'événement.", prix:250, prix_des:true, unite:"prestation", min_qte:1, acompte_pct:30, sur_devis:false, note:"À partir de 250€."},
  {id:"de_prestige_mesure", categorie:"deco", sous:"deco", type:"prestation", nom:"Prestation prestige sur mesure", desc:"Création entièrement personnalisée haut de gamme.", prix:450, prix_des:true, unite:"prestation", min_qte:1, acompte_pct:30, sur_devis:false, note:"À partir de 450€."},

  // ── FORMULES COMBINÉES / OFFRES ──
  {id:"fo_gateau_deco",  categorie:"formules", sous:"formules", type:"pack", nom:"Formule Gâteau + Décoration", desc:"Combinaison gâteau personnalisé et décoration complète.", prix:120, prix_des:true, unite:"formule", min_qte:1, acompte_pct:30, sur_devis:false, note:"À partir de 120€."},
  {id:"fo_gateau_kits",  categorie:"formules", sous:"formules", type:"pack", nom:"Formule Gâteau + Kits invités", desc:"Combinaison gâteau personnalisé et kits invités.", prix:250, prix_des:true, unite:"formule", min_qte:1, acompte_pct:30, sur_devis:false, note:"À partir de 250€."},
  {id:"fo_deco_kits",    categorie:"formules", sous:"formules", type:"pack", nom:"Formule Décoration + Kits invités", desc:"Combinaison décoration complète et kits invités.", prix:300, prix_des:true, unite:"formule", min_qte:1, acompte_pct:30, sur_devis:false, note:"À partir de 300€."},
  {id:"fo_offre_complete", categorie:"formules", sous:"formules", type:"pack", nom:"Offre complète événement", desc:"Décoration, gâteau et kits invités réunis pour un événement clé en main.", prix:400, prix_max:800, sur_devis:false, unite:"formule", min_qte:1, acompte_pct:30, note:"De 400€ à 800€ selon l'ampleur du projet."},
  {id:"fo_bapteme_signature", categorie:"formules", sous:"formules", type:"pack", nom:"Baptême signature", desc:"Formule baptême avec décoration et papeterie assorties.", prix:300, prix_des:true, unite:"formule", min_qte:1, acompte_pct:30, sur_devis:false, note:"À partir de 300€."},
  {id:"fo_bapteme_prestige",  categorie:"formules", sous:"formules", type:"pack", nom:"Baptême prestige", desc:"Formule baptême haut de gamme, scénographie incluse.", prix:550, prix_des:true, unite:"formule", min_qte:1, acompte_pct:30, sur_devis:false, note:"À partir de 550€."},
  {id:"fo_welcome_favors", categorie:"formules", sous:"formules", type:"pack", nom:"Welcome favors invités", desc:"Cadeaux de bienvenue personnalisés pour les invités.", prix:120, prix_des:true, unite:"formule", min_qte:1, acompte_pct:30, sur_devis:false, note:"À partir de 120€."},
  {id:"fo_mariage_signature", categorie:"formules", sous:"formules", type:"pack", nom:"Pack mariage signature", desc:"Formule mariage avec décoration et papeterie coordonnées.", prix:500, prix_des:true, unite:"formule", min_qte:1, acompte_pct:30, sur_devis:false, note:"À partir de 500€."},

  // ── À L'UNITÉ — Options tarifées ajoutées ──
  {id:"u_tube_bulles",   categorie:"unite", sous:"goodies", type:"unite", nom:"Tube à bulles personnalisé", desc:"Tube à bulles de savon personnalisé.", prix:1.5, unite:"pièce", min_qte:1, acompte_pct:30, sur_devis:false, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"u_assiette",      categorie:"unite", sous:"contenants", type:"unite", nom:"Assiette personnalisée", desc:"Assiette jetable personnalisée.", prix:1.8, unite:"pièce", min_qte:1, acompte_pct:30, sur_devis:false, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"u_timbale",       categorie:"unite", sous:"contenants", type:"unite", nom:"Timbale personnalisée", desc:"Gobelet/timbale personnalisé.", prix:1.5, unite:"pièce", min_qte:1, acompte_pct:30, sur_devis:false, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"u_popcorn_unite", categorie:"unite", sous:"gourmandises", type:"unite", nom:"Pop-corn personnalisé", desc:"Pop-corn en contenant personnalisé, à l'unité.", prix:3, unite:"pièce", min_qte:1, acompte_pct:30, sur_devis:false, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"u_sac_invite",    categorie:"unite", sous:"contenants", type:"unite", nom:"Sac cadeau invité", desc:"Sac cadeau personnalisé pour invités.", prix:4, prix_max:8, unite:"pièce", min_qte:1, acompte_pct:30, sur_devis:false, note:"De 4€ à 8€ selon le format.", categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"u_cake_topper",   categorie:"unite", sous:"papeterie_s", type:"unite", nom:"Cake topper personnalisé", desc:"Topper décoratif personnalisé pour gâteau.", prix:10, unite:"pièce", min_qte:1, acompte_pct:30, sur_devis:false, categories:["anniv","baby","bapteme","commu","gender","mariage"]},
  {id:"u_etiquette_sticker", categorie:"unite", sous:"papeterie_s", type:"unite", nom:"Étiquette bouteille / sticker", desc:"Étiquette ou sticker personnalisé.", prix:1, unite:"pièce", min_qte:1, acompte_pct:30, sur_devis:false},
];

const sCo = s => ({
  "En cours":{bg:"rgba(124,58,237,0.2)",t:"#c4a8ff"},"En préparation":{bg:"rgba(201,168,76,0.2)",t:"#f0d080"},
  Idée:{bg:"rgba(139,127,168,0.18)",t:"#b8aed0"},"En pause":{bg:"rgba(180,80,80,0.2)",t:"#f4a0a0"},
  Terminé:{bg:"rgba(80,180,120,0.2)",t:"#80e0a0"},Archivé:{bg:"rgba(80,80,80,0.2)",t:"#888"},
  "À faire":{bg:"rgba(139,127,168,0.18)",t:"#b8aed0"},"En attente":{bg:"rgba(201,168,76,0.15)",t:"#f0d080"},
  "À valider":{bg:"rgba(200,120,40,0.2)",t:"#f4c080"},Actif:{bg:"rgba(80,180,120,0.15)",t:"#80e0a0"},
  Inactif:{bg:"rgba(80,80,80,0.2)",t:"#888"},Confirmée:{bg:"rgba(80,180,120,0.2)",t:"#80e0a0"},
  "Paiement complet reçu":{bg:"rgba(80,180,120,0.2)",t:"#80e0a0"},"Acompte reçu":{bg:"rgba(201,168,76,0.2)",t:"#f0d080"},
}[s] || {bg:"rgba(139,127,168,0.18)",t:"#b8aed0"});

// ═══════════════════════════════════════════════════════════
// DONNÉES INITIALES
// ═══════════════════════════════════════════════════════════
const PROJETS_INIT = [
  {id:"p1",titre:"Bella'Odyssée — Lancement",pole:"Bella'Odyssée",priorite:"Haute",statut:"En cours",avancement:45,dateCible:"2026-12-31",revenusEstimes:8000},
  {id:"p2",titre:"Bella'Secret Home V2",pole:"Bella'Secret Home",priorite:"Haute",statut:"En cours",avancement:70,dateCible:"2026-08-01",revenusEstimes:5000},
  {id:"p3",titre:"Alphabet Guyane",pole:"Mo Ti-Péyi",priorite:"Haute",statut:"En cours",avancement:60,dateCible:"2026-08-01",revenusEstimes:3000},
  {id:"p4",titre:"Bella'Events — Été 2026",pole:"Bella'Events",priorite:"Haute",statut:"En cours",avancement:30,dateCible:"2026-09-30",revenusEstimes:4000},
  {id:"p5",titre:"Bella'Food — Lancement",pole:"Bella'Food",priorite:"Moyenne",statut:"En préparation",avancement:15,dateCible:"2026-12-31",revenusEstimes:3500},
  {id:"p6",titre:"Maman Femme & Cheffe",pole:"Bella'Studio Éditions",priorite:"Moyenne",statut:"Idée",avancement:5,dateCible:"2027-01-01",revenusEstimes:2000},
  {id:"p7",titre:"Mon Grand Voyage à Travers la Bible",pole:"Pédagogique",priorite:"Moyenne",statut:"En cours",avancement:25,dateCible:"2026-12-31",revenusEstimes:1500},
  {id:"p8",titre:"Fiches pédagogiques Guyane",pole:"Pédagogique",priorite:"Moyenne",statut:"En cours",avancement:40,dateCible:"2026-09-01",revenusEstimes:1200},
  {id:"p9",titre:"Projet Métiers",pole:"Pédagogique",priorite:"Basse",statut:"En préparation",avancement:10,dateCible:"2026-12-31",revenusEstimes:800},
  {id:"p10",titre:"Vilo'Assistance — Offre",pole:"Vilo'Assistance",priorite:"Moyenne",statut:"En cours",avancement:50,dateCible:"2026-12-31",revenusEstimes:2500},
  {id:"p11",titre:"Bellaïa Enterprise",pole:"Numérique",priorite:"Haute",statut:"En cours",avancement:72,dateCible:"2026-07-15",revenusEstimes:0},
  {id:"p12",titre:"Ti-Panier App",pole:"Ti-Panier",priorite:"Basse",statut:"Idée",avancement:5,dateCible:"2027-06-01",revenusEstimes:1000},
  {id:"p13",titre:"Mo Ti-Péyi — Collection 2",pole:"Mo Ti-Péyi",priorite:"Moyenne",statut:"En préparation",avancement:10,dateCible:"2026-12-31",revenusEstimes:2000},
];
// Vide volontairement : sert de secours à useBSHSupabase quand la
// vraie table `stocks` (univers=BSH) est injoignable ou vide. Contenait
// avant une liste de démo avec des prix inventés (22€, 45€, 79€...) —
// affichés comme s'ils étaient réels, en violation directe de la
// règle "Prix à venir partout". Un secours vide + l'état vide ajouté
// dans l'onglet Boutique ("La boutique se prépare") remplace ça
// proprement, sans jamais inventer de contenu.
const PRODS_BSH_INIT: any[] = [];
const EVTS_BSH_INIT = [
  {id:"e1",ico:"✨",nom:"Soirée Découverte",date:"2026-07-15",lieu:ENV.VILLE,cap:20,dispo:7,prix:25,desc:"2h30 d'univers BSH en petit comité."},
  {id:"e2",ico:"🌹",nom:"Secret Singles Femme",date:"2026-07-22",lieu:"Kourou",cap:15,dispo:3,prix:35,desc:"Soirée privée pour célibataires."},
  {id:"e3",ico:"📸",nom:"Boudoir Session",date:"2026-07-29",lieu:ENV.VILLE,cap:8,dispo:5,prix:89,desc:"Shooting photo privé. Tous niveaux."},
];
const CLIENTES_BSH_INIT = [
  {id:"CL001",nom:"Marie S.",ville:ENV.VILLE,canal:"WhatsApp",vip:"Or",total:287,tel:"+594690000001",notes:"Cliente fidèle",preferences:"Lingerie dentelle, taille M"},
  {id:"CL002",nom:"Kathy R.",ville:"Kourou",canal:"TikTok",vip:"Argent",total:78,tel:"+594690000002",notes:"",preferences:""},
  {id:"CL003",nom:"Aline B.",ville:"Matoury",canal:"Instagram",vip:"Diamant",total:589,tel:"+594690000004",notes:"Meilleure cliente 2025",preferences:"Coffrets premium"},
];
const FAQ_BSH = [
  ["Comment commander ?","Via WhatsApp ("+ENV.TEL+"), le site ou lors d'un événement."],
  ["Les colis sont-ils discrets ?","Oui. Emballage neutre sans mention du contenu."],
  ["Livrez-vous en Guyane ?","Oui — et aux Antilles et en France métropolitaine."],
  ["Modes de paiement ?","Stripe (carte bancaire en ligne)."],
  ["Puis-je venir seule à un événement ?","Oui, absolument. La plupart viennent seules."],
  ["Comment devenir BSH Members ?","Faites votre demande depuis l'espace BSH Members. La fondatrice examine chaque demande individuellement."],
];
const VIP_LEVELS = [
  {level:"Bronze",prix:"Gratuit",color:"#8B6030",avs:["Accès nouveautés en avant-première","Informations privées","Précommandes"]},
  {level:"Argent",prix:"5€/mois",color:"#8a9ab0",avs:["+ Remises exclusives","Invitations early access","Accès événements prioritaires"]},
  {level:"Or",prix:"15€/mois",color:BSH.or,avs:["+ Ventes privées","Coffrets surprise","Priorité absolue événements","Tarifs négociés"]},
  {level:"Diamant",prix:"29€/mois",color:"#90d0f0",avs:["+ VIP Night exclusif","Cadeaux premium","Collections limitées en avant-première","Suivi personnel fondatrice"]},
];

// ═══════════════════════════════════════════════════════════
// STORAGE HOOK — localStorage (compatible Next.js/Vercel)
// ═══════════════════════════════════════════════════════════
function useStore(key, init) {
  const [data, setData] = useState(init);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const raw = typeof window !== "undefined" ? localStorage.getItem(key) : null;
      if (raw) setData(JSON.parse(raw));
    } catch {}
    setReady(true);
  }, [key]);
  const save = useCallback(async val => {
    const next = typeof val === "function" ? val(data) : val;
    setData(next);
    try {
      if (typeof window !== "undefined") {
        localStorage.setItem(key, JSON.stringify(next));
      }
    } catch {}
    return next;
  }, [key, data]);
  return [data, save, ready];
}

// ═══════════════════════════════════════════════════════════
// BELLAÏA DESIGN SYSTEM V2 — Composants UI unifiés
// Règle : tous les portails utilisent ces composants communs
// ═══════════════════════════════════════════════════════════

// ── Btn — Bouton universel (remplace Btn, BBtn, OBtn) ────────
// v: primary|gold|ghost|danger|success|warning|outline
// sz: sm|md|lg   full: pleine largeur   loading: spinner inline
const Btn = ({onClick, children, v="primary", sz="md", full=false, disabled=false, loading=false}: any) => {
  const base = {
    cursor:disabled||loading?"not-allowed":"pointer",
    borderRadius:R.md,fontFamily:SA,fontWeight:T.w.bold,
    border:"none",display:"inline-flex",alignItems:"center",
    justifyContent:"center",gap:6,transition:TR.base,
    opacity:disabled?0.48:1,width:full?"100%":"auto",
    letterSpacing:"0.01em",
  };
  const sizes = {
    sm:{padding:"6px 14px",fontSize:T.sm},
    md:{padding:"10px 20px",fontSize:T.base},
    lg:{padding:"13px 28px",fontSize:T.md},
  };
  const vs = {
    primary:{background:"linear-gradient(135deg,"+B.violet+","+B.violetD+")",color:"#fff",boxShadow:loading?"none":"0 2px 12px rgba(157,37,57,0.3)"},
    gold:{background:"linear-gradient(135deg,"+B.gold+","+B.goldD+")",color:B.night,boxShadow:"0 2px 12px rgba(201,168,76,0.25)"},
    ghost:{background:"rgba(255,255,255,0.04)",color:B.mutedL,border:"1px solid "+B.border},
    danger:{background:B.dangerG,color:B.danger,border:"1px solid rgba(248,113,113,0.3)"},
    success:{background:B.successG,color:B.success,border:"1px solid rgba(110,231,160,0.3)"},
    warning:{background:B.warningG,color:B.warning,border:"1px solid rgba(251,191,36,0.3)"},
    outline:{background:"transparent",color:B.violetL,border:"1px solid "+B.border},
  };
  return (
    <button onClick={!disabled&&!loading?onClick:undefined} disabled={disabled||loading}
      style={{...base,...sizes[sz],...vs[v]}}>
      {loading && <span style={{width:12,height:12,border:"2px solid rgba(255,255,255,0.3)",borderTopColor:"#fff",borderRadius:"50%",display:"inline-block",animation:"ds-spin 0.7s linear infinite"}}/>}
      {children}
    </button>
  );
};

// ── Inp — Input universel ────────────────────────────────────
const Inp = ({value, onChange, placeholder, type="text", rows, icon, error}: any) => {
  const base: React.CSSProperties = {
    width:"100%",background:B.surface,
    border:"1px solid "+(error?B.danger:B.border),
    borderRadius:R.md,padding:icon?"9px 12px 9px 36px":"9px 12px",
    color:B.cream,fontSize:T.base,outline:"none",fontFamily:SA,
    boxSizing:"border-box",transition:TR.fast,
  };
  const wrap: React.CSSProperties = {position:"relative",width:"100%"};
  const icStyle: React.CSSProperties = {position:"absolute",left:11,top:"50%",transform:"translateY(-50%)",color:B.muted,fontSize:14,pointerEvents:"none"};
  if (rows) return (
    <div style={wrap}>
      <textarea value={value} onChange={onChange} placeholder={placeholder} rows={rows}
        style={{...base,resize:"vertical",padding:"9px 12px"}}/>
      {error && <p style={{margin:"3px 0 0",fontSize:T.xs,color:B.danger}}>{error}</p>}
    </div>
  );
  return (
    <div style={wrap}>
      {icon && <span style={icStyle}>{icon}</span>}
      <input value={value} onChange={onChange} placeholder={placeholder} type={type} style={base}/>
      {error && <p style={{margin:"3px 0 0",fontSize:T.xs,color:B.danger}}>{error}</p>}
    </div>
  );
};

// ── Sel — Select universel ───────────────────────────────────
// Accepte un tableau de chaînes (usage historique, inchangé partout
// ailleurs) OU un tableau d'objets {value,label} (nécessaire quand la
// valeur stockée et le texte affiché doivent différer, ex. un id de
// modèle vs son libellé).
const Sel = ({value, onChange, options}: any) => (
  <select value={value} onChange={onChange}
    style={{width:"100%",background:B.surface,border:"1px solid "+B.border,borderRadius:R.md,padding:"9px 12px",color:B.cream,fontSize:T.base,outline:"none",fontFamily:SA,boxSizing:"border-box"}}>
    {options.map(o=>{
      const v = (o && typeof o==="object") ? o.value : o;
      const l = (o && typeof o==="object") ? o.label : o;
      return <option key={v} value={v}>{l}</option>;
    })}
  </select>
);

// ── Fld — Champ labelisé ─────────────────────────────────────
const Fld = ({label, children, required=false}: any) => (
  <div style={{marginBottom:14}}>
    <label style={{fontSize:T.xs,fontWeight:T.w.bold,color:B.mutedL,letterSpacing:"0.07em",textTransform:"uppercase",display:"block",marginBottom:5}}>
      {label}{required&&<span style={{color:B.danger,marginLeft:2}}>*</span>}
    </label>
    {children}
  </div>
);

// ── Card — Carte universelle ─────────────────────────────────
// accent: false|"violet"|"gold"|couleur hex
const Card = ({children, accent=false, hover=false, glow=false, style:s={}}: any) => {
  const borderTop = accent==="gold"?"3px solid "+B.gold:accent==="violet"?"3px solid "+B.violet:accent&&accent!==false?"3px solid "+accent:"none";
  return (
    <div style={{
      background:B.card,border:"1px solid "+B.border,borderRadius:R.lg,
      padding:"16px",borderTop,
      boxShadow:glow?B.violetGlow:"0 2px 12px rgba(0,0,0,0.3)",
      transition:TR.base,...s}}>
      {children}
    </div>
  );
};

// ── SH — Section Header ──────────────────────────────────────
const SH = ({t, s, action}: any) => (
  <div style={{marginBottom:16,display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
    <div>
      <h2 style={{margin:0,fontSize:T.xl,fontWeight:T.w.black,color:B.cream,fontFamily:FS,letterSpacing:"-0.02em"}}>{t}</h2>
      {s&&<p style={{margin:"3px 0 0",fontSize:T.sm,color:B.muted}}>{s}</p>}
    </div>
    {action&&<div>{action}</div>}
  </div>
);

// ── Bdg — Badge statut (conservé, utilise sCo) ───────────────
const Bdg = ({s}: any) => { const c = sCo(s); return <span style={{display:"inline-flex",padding:"3px 10px",borderRadius:R.full,background:c.bg,color:c.t,fontSize:T.xs,fontWeight:T.w.bold,whiteSpace:"nowrap",letterSpacing:"0.04em"}}>{s}</span>; };

// ── Tag — Tag coloré générique ───────────────────────────────
const Tag = ({color=B.violet, children, sz=9}: any) => (
  <span style={{background:color+"22",border:"1px solid "+color+"55",color,borderRadius:3,padding:"2px 8px",fontSize:sz,fontWeight:T.w.bold,whiteSpace:"nowrap"}}>
    {children}
  </span>
);

// ── PBar — Barre de progression ──────────────────────────────
const PBar = ({v, col}: any) => (
  <div style={{height:5,background:"rgba(255,255,255,0.07)",borderRadius:R.full,overflow:"hidden"}}>
    <div style={{height:"100%",width:Math.min(v||0,100)+"%",background:"linear-gradient(90deg,"+(col||B.violet)+","+B.violetL+")",borderRadius:R.full,transition:"width 0.5s ease"}}/>
  </div>
);

// ── Loader — Spinner universel ───────────────────────────────
const Loader = ({size=24, color=B.violet}: any) => (
  <div style={{display:"flex",justifyContent:"center",alignItems:"center",padding:20}}>
    <div style={{width:size,height:size,border:"2px solid rgba(255,255,255,0.1)",borderTopColor:color,borderRadius:"50%",animation:"ds-spin 0.7s linear infinite"}}/>
  </div>
);

// ── Stat — Carte statistique ─────────────────────────────────
const Stat = ({label, value, sub, color=B.violetL, ico}: any) => (
  <div style={{background:B.card,border:"1px solid "+B.border,borderRadius:R.lg,padding:"14px 16px"}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
      <span style={{fontSize:T.xs,fontWeight:T.w.bold,color:B.muted,textTransform:"uppercase",letterSpacing:"0.07em"}}>{label}</span>
      {ico&&<span style={{fontSize:16,opacity:0.7}}>{ico}</span>}
    </div>
    <div style={{fontSize:T.xl,fontWeight:T.w.black,color,fontFamily:FS}}>{value}</div>
    {sub&&<div style={{fontSize:T.xs,color:B.muted,marginTop:3}}>{sub}</div>}
  </div>
);

// ── Toast — Notification inline ──────────────────────────────
const Toast = ({type="success", message, onClose}: any) => {
  const cfg = {
    success:{bg:B.successG,border:"1px solid rgba(110,231,160,0.3)",color:B.success,ico:"✓"},
    error:  {bg:B.dangerG, border:"1px solid rgba(248,113,113,0.3)",color:B.danger, ico:"✕"},
    warning:{bg:B.warningG,border:"1px solid rgba(251,191,36,0.3)", color:B.warning,ico:"⚠"},
    info:   {bg:B.infoG,   border:"1px solid rgba(96,165,250,0.3)", color:B.info,   ico:"ℹ"},
  };
  const c = cfg[type]||cfg.info;
  return (
    <div style={{...c,borderRadius:R.md,padding:"10px 14px",display:"flex",gap:8,alignItems:"center",fontSize:T.sm}}>
      <span style={{fontWeight:T.w.bold,color:c.color,flexShrink:0}}>{c.ico}</span>
      <span style={{flex:1,color:B.cream}}>{message}</span>
      {onClose&&<button onClick={onClose} style={{background:"none",border:"none",color:B.muted,cursor:"pointer",padding:"0 2px",fontSize:14}}>✕</button>}
    </div>
  );
};

// ── Mdl — Modale universelle (bottom sheet mobile) ───────────
function Mdl({title, onClose, children, wide=false}: any) {
  return (
    <div style={{position:"fixed", paddingTop:"env(safe-area-inset-top, 0px)", paddingBottom:"env(safe-area-inset-bottom, 0px)", boxSizing:"border-box",inset:0,background:"rgba(6,4,12,0.88)",zIndex:500,display:"flex",alignItems:"flex-end",justifyContent:"center",backdropFilter:"blur(4px)"}}
      onClick={onClose}>
      <div onClick={e=>e.stopPropagation()}
        style={{background:B.deep,borderRadius:"22px 22px 0 0",border:"1px solid "+B.border,
          borderBottom:"none",padding:"20px 16px 36px",width:"100%",
          maxWidth:wide?600:440,maxHeight:"92vh",overflowY:"auto",
          boxShadow:"0 -8px 40px rgba(0,0,0,0.6)"}}>
        <div style={{width:36,height:4,background:B.border,borderRadius:2,margin:"0 auto 18px"}}/>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
          <h3 style={{margin:0,fontSize:T.lg,fontWeight:T.w.black,color:B.cream,fontFamily:FS}}>{title}</h3>
          <button onClick={onClose}
            style={{background:"rgba(255,255,255,0.06)",border:"1px solid "+B.border,
              color:B.muted,fontSize:14,cursor:"pointer",padding:"5px 9px",
              borderRadius:R.sm,lineHeight:1}}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ── Compatibilité : alias pour les portails existants ────────
// (évite de renommer chaque appel dans le code métier)
const BBtn = ({children, v="ghost", sz="md", onClick, full=false, disabled=false}: any) => {
  const vMap = {gold:"gold",bord:"primary",ghost:"ghost",danger:"danger"};
  return <Btn v={vMap[v]||"ghost"} sz={sz} onClick={onClick} full={full} disabled={disabled}>{children}</Btn>;
};
const BCard = ({children, accent=false, style:s={}}: any) => (
  <div style={{background:BSH.verre,border:"1px solid "+BSH.line,borderRadius:R.lg,padding:"14px 16px",
    borderTop:accent?"3px solid "+BSH.bord:"1px solid "+BSH.line,...s}}>{children}</div>
);
const BTag = ({c=BSH.bord, children, sz=9}: any) => <Tag color={c} sz={sz}>{children}</Tag>;
const OCard = ({children, accent=false, style:s={}}: any) => (
  <div style={{background:BO.verre,border:"1px solid "+BO.line,borderRadius:R.lg,padding:"14px 16px",
    borderTop:accent?"3px solid "+BO.acc:"1px solid "+BO.line,...s}}>{children}</div>
);
const OBtn = ({children, v="ghost", sz="md", onClick, full=false, disabled=false}: any) => {
  const vMap = {primary:"primary",gold:"gold",ghost:"ghost"};
  // « disabled » est désormais transmis (il était ignoré : les boutons Odyssée restaient cliquables)
  return <Btn v={vMap[v]||"ghost"} sz={sz} onClick={onClick} full={full} disabled={disabled}>{children}</Btn>;
};
const OTag = ({c=BO.acc, children, sz=9}: any) => <Tag color={c} sz={sz}>{children}</Tag>;

// ── Keyframes globaux (injectés une seule fois) ──────────────
if (typeof document !== "undefined" && !document.getElementById("ds-keyframes")) {
  const s = document.createElement("style");
  s.id = "ds-keyframes";
  s.textContent = `
    @keyframes ds-spin { to { transform: rotate(360deg); } }
    @keyframes ds-fadein { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
    @keyframes ds-pulse { 0%,100% { opacity:1; } 50% { opacity:0.5; } }
    .ds-fadein { animation: ds-fadein 0.25s ease both; }
    * { -webkit-tap-highlight-color: transparent; }
    ::-webkit-scrollbar { width:4px; height:4px; }
    ::-webkit-scrollbar-track { background:transparent; }
    ::-webkit-scrollbar-thumb { background:rgba(157,37,57,0.3); border-radius:2px; }
    ::placeholder { color:rgba(203,176,189,0.45); }
    input,select,textarea,button { font-family:'Inter',system-ui,sans-serif; }
  `;
  document.head.appendChild(s);
}


// ═══════════════════════════════════════════════════════════
// ── HUB CLIENT
// ═══════════════════════════════════════════════════════════
const UNIVERS = [
  {id:"bsh",  nom:"Bella'Secret Home",   tag:"Lingerie & Désir",      ico:"✦",  bg:"#2a0d1e", acc:BSH.bord,  acc2:"#8B2A3B", or:BSH.or,  badge:"+18", gate:true},
  {id:"bo",   nom:"Bella'Odyssée",       tag:"Beauté & Soins",         ico:"💅", bg:"#0b0d1a", acc:BO.acc,    acc2:BO.acc2,   or:BO.or,   badge:"RDV"},
  {id:"bev",  nom:"Bella'Events",        tag:"Événements & Soirées",   ico:"✨", bg:"#0d1a14", acc:"#065f46", acc2:"#059669", or:"#c9a84c",badge:"Events"},
  {id:"bfd",  nom:"Bella'Food",          tag:"Traiteur & Menus",       ico:"🍃", bg:"#0f1a0d", acc:"#15803d", acc2:"#16a34a", or:"#c9a84c",badge:"Food"},
  {id:"vilo", nom:"Vilo'Assistance",     tag:"Assistance Administrative",ico:"📋",bg:"#0d1520", acc:"#1d4ed8", acc2:"#2563eb", or:"#c9a84c",badge:"Admin"},
  {id:"bse",  nom:"Bella'Studio Éditions",tag:"Ebooks & Formations",  ico:"📚", bg:"#12100d", acc:"#92400e", acc2:"#b45309", or:"#c9a84c",badge:"Digital"},
  {id:"mtp",  nom:"Mo Ti-Péyi",          tag:"Livres jeunesse Guyane", ico:"🌺", bg:"#1a0d18", acc:"#7e22ce", acc2:"#9333ea", or:"#c9a84c",badge:"Pédago"},
];


function FAQItem({q, r}: any) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button onClick={() => setOpen(!open)} style={{width:"100%",background:BSH.verre,border:"1px solid "+(BSH.line),borderRadius:open?"10px 10px 0 0":10,padding:"11px 14px",color:BSH.creme,cursor:"pointer",textAlign:"left",display:"flex",justifyContent:"space-between",alignItems:"center",fontSize:12,fontFamily:SA}}>
        <span style={{lineHeight:1.4,flex:1,paddingRight:8}}>{q}</span>
        <span style={{color:BSH.or,flexShrink:0}}>{open?"▲":"▼"}</span>
      </button>
      {open && <div style={{background:(BSH.bord)+"0e",border:"1px solid "+(BSH.bord)+("30"),borderTop:"none",borderRadius:"0 0 10px 10px",padding:"11px 14px",fontSize:12,color:BSH.cremeF,lineHeight:1.75}}>{r}</div>}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// ── ESPACE CLIENT BSH
// ═══════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════════
// BSH MEMBERS — Composants client + admin
// Statuts : customer | member_pending | member | founding_member | vip(réservé)
// ═══════════════════════════════════════════════════════════════════

// ── Page publique + espace privé membre (côté client) ──────────────
function BSHMembersPage({ user, onBack }: { user: any; onBack?: () => void }) {
  const [statut, setStatut]     = React.useState<string>("loading");
  const [erreur, setErreur]     = React.useState("");
  const [loading, setLoading]   = React.useState(false);
  const [benefits, setBenefits] = React.useState<any[]>([]);
  const [charteSigned, setCharteSigned] = React.useState(false);
  const [confirme18, setConfirme18]     = React.useState(false);

  // Charger le statut depuis profiles.membership_status
  React.useEffect(() => {
    const charger = async () => {
      try {
        const tok    = localStorage.getItem("bellaia_token");
        const sbUrl  = process.env.NEXT_PUBLIC_SUPABASE_URL!;
        const sbKey  = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
        if (!tok || !user?.id) { setStatut("customer"); return; }
        const h = { "Authorization": `Bearer ${tok}`, "apikey": sbKey };
        // Lire le statut membre
        const r = await fetch(`${sbUrl}/rest/v1/profiles?id=eq.${user.id}&select=membership_status`, { headers: h });
        if (r.ok) {
          const d = await r.json();
          setStatut(d[0]?.membership_status || "customer");
        }
        // Charger les avantages actifs (si membre)
        if (["member","founding_member","vip"].includes(statut)) {
          const r2 = await fetch(`${sbUrl}/rest/v1/member_benefits?is_active=eq.true&order=created_at.desc`, { headers: h });
          if (r2.ok) setBenefits(await r2.json());
        }
      } catch { setStatut("customer"); }
    };
    charger();
  }, [user?.id, statut]);

  const demanderAdhesion = async () => {
    if (!confirme18 || !charteSigned) return;
    setLoading(true); setErreur("");
    try {
      const tok   = localStorage.getItem("bellaia_token")!;
      const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
      const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
      const h = { "Authorization": `Bearer ${tok}`, "apikey": sbKey, "Content-Type": "application/json", "Prefer": "return=minimal" };
      // Passer membership_status à member_pending
      const r = await fetch(`${sbUrl}/rest/v1/profiles?id=eq.${user.id}`, {
        method: "PATCH", headers: h,
        body: JSON.stringify({ membership_status: "member_pending" }),
      });
      if (r.ok) {
        setStatut("member_pending");
        // Notifier la fondatrice
        await fetch(`${sbUrl}/rest/v1/bellaia_notifications`, {
          method: "POST", headers: h,
          body: JSON.stringify({
            user_id: user.id, type: "bsh_members",
            titre: "Nouvelle demande BSH Members",
            contenu: `${user.prenom || ""} ${user.nom || ""} (${user.email}) a demandé à rejoindre BSH Members.`,
            lu: false,
          }),
        });
        // Trace de la demande (cahier §10.3) — best-effort, ne bloque
        // jamais l'adhésion. L'échec est loggé (pas juste avalé) : si
        // ça échoue, l'admin recrée la ligne au moment de la décision
        // (voir BSHMembersAdmin.assurerLigneDemande), mais on veut
        // pouvoir diagnostiquer la cause plutôt que deviner.
        fetch(`${sbUrl}/rest/v1/bsh_members_demandes`, {
          method: "POST", headers: h,
          body: JSON.stringify({
            user_id: user.id,
            confirmation_18: confirme18,
            charte_acceptee: charteSigned,
          }),
        }).then(async r => {
          if (!r.ok) console.error("[BSHMembersPage] Trace demande BSH Members échouée :", r.status, await r.text().catch(() => ""));
        }).catch(e => console.error("[BSHMembersPage] Trace demande BSH Members inaccessible :", e));
      } else {
        setErreur("Impossible d'enregistrer votre demande. Réessayez.");
      }
    } catch(e: any) { setErreur(e.message); }
    finally { setLoading(false); }
  };

  // ── Page publique ──────────────────────────────────────────────
  const renderPublique = () => (
    <div style={{display:"flex",flexDirection:"column",gap:0,color:"#f1e7e2",fontFamily:"'Jost',system-ui,sans-serif"}}>
      {/* Hero Members */}
      <div style={{background:"linear-gradient(160deg,#2e1a2e 0%,#17101a 50%,#0b0709 100%)",padding:"32px 20px 28px",position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",top:-40,right:-40,width:160,height:160,borderRadius:"50%",
          background:"radial-gradient(circle,rgba(198,161,91,0.15),transparent 70%)",pointerEvents:"none"}}/>
        <span style={{fontSize:8,letterSpacing:"0.2em",color:"#c6a15b",textTransform:"uppercase",display:"block",marginBottom:10}}>
          Programme exclusif
        </span>
        <h2 style={{fontFamily:"'Cormorant Garamond','Georgia',serif",fontSize:26,fontWeight:500,
          color:"#f1e7e2",margin:"0 0 8px",letterSpacing:"0.01em",lineHeight:1.2}}>
          BSH Members
        </h2>
        <p style={{fontSize:12,letterSpacing:"0.12em",color:"#c6a15b",margin:"0 0 14px",textTransform:"uppercase",fontWeight:400}}>
          Exclusivité · Privilèges · Accès réservé
        </p>
        <p style={{fontSize:13,color:"#cbb9b9",lineHeight:1.75,margin:"0 0 22px",maxWidth:320}}>
          BSH Members est le club privé de Bella'Secret Home. Rejoindre la communauté, c'est accéder à des découvertes en avant-première, participer à la vie de BSH et bénéficier d'avantages qui évoluent avec le programme.
        </p>
        <div style={{background:"rgba(198,161,91,0.06)",border:"1px solid rgba(198,161,91,0.2)",borderRadius:4,padding:"12px 14px",marginBottom:20}}>
          <div style={{fontSize:11,color:"#c6a15b",fontWeight:700,marginBottom:6,letterSpacing:"0.06em",textTransform:"uppercase"}}>Avantages au lancement</div>
          {[
            "Accès au programme BSH Members",
            "Informations et découvertes en avant-première",
            "Participation à certains votes, tests et sélections BSH",
            "Priorité d'information sur certaines nouveautés",
            "Contenus et opérations ponctuellement réservés aux membres",
          ].map(a => (
            <div key={a} style={{fontSize:12,color:"#cbb9b9",marginBottom:5,display:"flex",gap:8,alignItems:"flex-start"}}>
              <span style={{color:"#c6a15b",flexShrink:0,marginTop:1}}>✦</span>{a}
            </div>
          ))}
        </div>
        <p style={{fontSize:10,color:"rgba(203,185,185,0.45)",fontStyle:"italic",margin:"0 0 16px"}}>
          Le programme et ses avantages évolueront progressivement.
        </p>
      </div>

      {/* Formulaire adhésion */}
      <div style={{background:"#17101a",padding:"24px 20px",borderTop:"1px solid rgba(198,161,91,0.12)"}}>
        <div style={{fontWeight:700,color:"#f1e7e2",marginBottom:16,fontFamily:"'Cormorant Garamond','Georgia',serif",fontSize:18}}>
          Rejoindre BSH Members
        </div>

        {statut === "member_pending" ? (
          <div style={{background:"rgba(198,161,91,0.08)",border:"1px solid rgba(198,161,91,0.25)",borderRadius:6,padding:"16px 14px",textAlign:"center"}}>
            <div style={{fontSize:20,marginBottom:8}}>⏳</div>
            <div style={{fontSize:13,fontWeight:700,color:"#c6a15b",marginBottom:4}}>Demande en cours d'examen</div>
            <div style={{fontSize:12,color:"#cbb9b9",lineHeight:1.6}}>Votre demande a été transmise à la fondatrice. Vous serez notifiée dès qu'elle sera traitée.</div>
          </div>
        ) : (
          <>
            {/* Confirmation 18 ans */}
            <label style={{display:"flex",gap:10,alignItems:"flex-start",cursor:"pointer",marginBottom:12}}>
              <input type="checkbox" checked={confirme18} onChange={e=>setConfirme18(e.target.checked)}
                style={{width:18,height:18,accentColor:"#c6a15b",flexShrink:0,marginTop:1,cursor:"pointer"}}/>
              <span style={{fontSize:12,color:"#cbb9b9",lineHeight:1.6}}>
                Je confirme avoir <strong style={{color:"#f1e7e2"}}>18 ans ou plus</strong> et souhaiter rejoindre BSH Members.
              </span>
            </label>
            {/* Charte */}
            <label style={{display:"flex",gap:10,alignItems:"flex-start",cursor:"pointer",marginBottom:20}}>
              <input type="checkbox" checked={charteSigned} onChange={e=>setCharteSigned(e.target.checked)}
                style={{width:18,height:18,accentColor:"#c6a15b",flexShrink:0,marginTop:1,cursor:"pointer"}}/>
              <span style={{fontSize:12,color:"#cbb9b9",lineHeight:1.6}}>
                J'accepte la <strong style={{color:"#f1e7e2"}}>charte BSH Members</strong> : confidentialité, respect, discrétion. Je comprends que l'adhésion est validée par la fondatrice.
              </span>
            </label>

            {erreur && (
              <div style={{background:"rgba(248,113,113,0.1)",border:"1px solid rgba(248,113,113,0.3)",borderRadius:6,padding:"8px 12px",fontSize:11,color:"#f87171",marginBottom:12}}>
                ⚠️ {erreur}
              </div>
            )}

            <button onClick={demanderAdhesion}
              disabled={!confirme18 || !charteSigned || loading}
              style={{width:"100%",background:confirme18&&charteSigned&&!loading?"#c6a15b":"rgba(198,161,91,0.2)",
                border:"none",borderRadius:2,padding:"12px",color:confirme18&&charteSigned?"#0b0709":"rgba(198,161,91,0.5)",
                fontSize:12,fontWeight:500,letterSpacing:"0.06em",cursor:confirme18&&charteSigned&&!loading?"pointer":"not-allowed",
                fontFamily:"'Jost',system-ui,sans-serif",textTransform:"uppercase"}}>
              {loading ? "⏳ Envoi en cours..." : "Demander à rejoindre BSH Members"}
            </button>
            <p style={{fontSize:10,color:"rgba(203,185,185,0.4)",textAlign:"center",marginTop:12,fontStyle:"italic"}}>
              Aucun abonnement. Aucun paiement. Adhésion validée par la fondatrice.
            </p>
          </>
        )}
      </div>
    </div>
  );

  // ── Espace privé membre ────────────────────────────────────────
  const renderEspaceMembre = () => (
    <div style={{display:"flex",flexDirection:"column",gap:0,color:"#f1e7e2",fontFamily:"'Jost',system-ui,sans-serif"}}>
      <div style={{background:"linear-gradient(160deg,#2e1a2e,#17101a 60%,#0b0709 100%)",padding:"28px 20px"}}>
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16}}>
          <div style={{width:42,height:42,borderRadius:"50%",background:"linear-gradient(135deg,#c6a15b,#e0c17e)",
            display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>✦</div>
          <div>
            <div style={{fontSize:14,fontWeight:700,color:"#f1e7e2",fontFamily:"'Cormorant Garamond','Georgia',serif"}}>
              Espace BSH Members
            </div>
            <div style={{fontSize:10,color:"#c6a15b",letterSpacing:"0.1em",textTransform:"uppercase"}}>
              {statut === "founding_member" ? "💎 Membre Fondateur" : "✦ Membre"}
            </div>
          </div>
        </div>
        <p style={{fontSize:12,color:"#cbb9b9",lineHeight:1.7,margin:0}}>
          Bienvenue dans votre espace privé BSH Members. Les avantages et contenus exclusifs apparaissent ici au fur et à mesure qu'ils sont activés.
        </p>
      </div>

      {/* Badge Membre Fondateur */}
      {statut === "founding_member" && (
        <div style={{background:"rgba(198,161,91,0.08)",border:"1px solid rgba(198,161,91,0.3)",margin:"0",padding:"14px 20px",display:"flex",gap:10,alignItems:"center"}}>
          <span style={{fontSize:24}}>💎</span>
          <div>
            <div style={{fontSize:12,fontWeight:700,color:"#c6a15b"}}>Membre Fondateur</div>
            <div style={{fontSize:11,color:"#cbb9b9"}}>Vous faites partie des premiers membres à avoir rejoint BSH Members.</div>
          </div>
        </div>
      )}

      {/* Avantages actifs */}
      <div style={{padding:"20px"}}>
        {benefits.length > 0 ? (
          <div>
            <div style={{fontSize:10,letterSpacing:"0.12em",color:"#c6a15b",textTransform:"uppercase",marginBottom:12}}>Vos avantages actifs</div>
            {benefits.map((b: any) => (
              <div key={b.id} style={{background:"rgba(46,26,46,0.5)",border:"1px solid rgba(198,161,91,0.18)",
                borderRadius:4,padding:"14px",marginBottom:8}}>
                <div style={{fontSize:13,fontWeight:700,color:"#f1e7e2",marginBottom:4}}>{b.title}</div>
                {b.description && <div style={{fontSize:12,color:"#cbb9b9",lineHeight:1.6}}>{b.description}</div>}
                {b.valid_until && (
                  <div style={{fontSize:10,color:"rgba(198,161,91,0.6)",marginTop:6}}>
                    Jusqu'au {new Date(b.valid_until).toLocaleDateString("fr-FR")}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div style={{textAlign:"center",padding:"32px 0"}}>
            <div style={{fontSize:30,marginBottom:10}}>✦</div>
            <div style={{fontSize:13,color:"#f1e7e2",fontWeight:600,marginBottom:6}}>Des avantages arrivent bientôt</div>
            <div style={{fontSize:12,color:"#cbb9b9",lineHeight:1.6}}>La fondatrice activera les avantages membres progressivement.</div>
          </div>
        )}

        {/* Communauté WhatsApp — JAMAIS affiché aux non-membres */}
        <div style={{marginTop:20,background:"rgba(37,211,102,0.05)",border:"1px solid rgba(37,211,102,0.15)",borderRadius:4,padding:"14px"}}>
          <div style={{fontSize:12,fontWeight:700,color:"#f1e7e2",marginBottom:6}}>💬 Communauté BSH Members</div>
          <div style={{fontSize:11,color:"#cbb9b9",lineHeight:1.6,marginBottom:10}}>
            Rejoignez le groupe privé des membres BSH pour les échanges, les avant-premières et les discussions.
          </div>
          <button onClick={async () => {
            try {
              const tok = localStorage.getItem("bellaia_token") || "";
              const r = await fetch("/api/bsh-members/whatsapp-link", {
                headers: { Authorization: `Bearer ${tok}` },
              });
              const d = await r.json();
              if (d.link) window.open(d.link, "_blank");
              else alert(d.error || "Le lien de la communauté sera communiqué par la fondatrice.");
            } catch { alert("Impossible de récupérer le lien. Réessayez."); }
          }} style={{background:"rgba(37,211,102,0.1)",border:"1px solid rgba(37,211,102,0.25)",borderRadius:2,
            padding:"9px 16px",color:"#25d366",fontSize:12,fontWeight:500,cursor:"pointer",
            fontFamily:"'Jost',system-ui,sans-serif",width:"100%"}}>
            Accéder à la communauté BSH Members
          </button>
        </div>
      </div>
    </div>
  );

  if (statut === "loading") return (
    <div style={{textAlign:"center",padding:"48px 20px"}}>
      <div style={{width:24,height:24,borderRadius:"50%",border:"2px solid rgba(198,161,91,0.2)",
        borderTopColor:"#c6a15b",animation:"spin 0.7s linear infinite",margin:"0 auto"}}/>
    </div>
  );

  const isMember = ["member","founding_member","vip"].includes(statut);
  return isMember ? renderEspaceMembre() : renderPublique();
}

// ── Administration BSH Members (côté fondatrice) ───────────────────
function BSHMembersAdmin({ user }: { user: any }) {
  const [membres, setMembres]     = React.useState<any[]>([]);
  const [pendings, setPendings]   = React.useState<any[]>([]);
  const [loading, setLoading]     = React.useState(true);
  const [action, setAction]       = React.useState<{id:string;type:"accept"|"refuse"|"founding"|"revoke"}|null>(null);
  const [noteDraft, setNoteDraft] = React.useState<Record<string,string>>({});
  const [erreur, setErreur]       = React.useState("");
  const [succes, setSucces]       = React.useState("");
  const [onglet, setOnglet]       = React.useState<"pending"|"membres">("pending");

  // Décrit l'échec réel d'une requête Supabase (statut HTTP + message
  // PostgREST) au lieu d'un texte générique — un 401 (token expiré),
  // un 403 (RLS/policy) et un 400 (colonne/filtre invalide) n'ont pas
  // la même cause ni le même correctif, et le distinguer d'un coup
  // d'œil évite de deviner.
  const decrireErreur = async (r: Response, contexte: string) => {
    let detail = "";
    try {
      const d = await r.json();
      detail = d?.message || d?.hint || d?.details || (typeof d === "string" ? d : JSON.stringify(d));
    } catch {}
    return `${contexte} : échec HTTP ${r.status}${detail ? " — " + detail : ""}`;
  };

  // Garantit qu'une ligne bsh_members_demandes existe pour cet
  // utilisateur avant toute décision admin (Accepter/Refuser/Noter) —
  // cahier §10.3 : une décision ne doit jamais rester sans trace,
  // que la demande initiale ait ou non réussi à s'enregistrer côté
  // cliente. Ces écritures passent par le compte fondatrice/assistante
  // (policy demandes_staff_all, "for all"), pas par la policy
  // demandes_insert_own côté cliente — ça fonctionne même si cette
  // dernière est en cause dans l'échec initial.
  // `exigerEnAttente` : si la ligne la plus récente est déjà décidée
  // (acceptee/refusee) et qu'on doit justement prendre UNE décision,
  // on n'y touche pas (historique) — on en crée une nouvelle plutôt
  // que de réécrire une décision passée.
  const assurerLigneDemande = async (userId: string, h: Record<string,string>, sbUrl: string, exigerEnAttente = false) => {
    const rExistante = await fetch(
      `${sbUrl}/rest/v1/bsh_members_demandes?user_id=eq.${userId}&select=id,decision&order=demande_le.desc&limit=1`,
      { headers: h }
    );
    if (!rExistante.ok) throw new Error(await decrireErreur(rExistante, "Lecture de la demande"));
    const existantes = await rExistante.json();
    const derniere = existantes[0];
    if (derniere && (!exigerEnAttente || derniere.decision === "en_attente")) {
      return derniere.id as string;
    }

    // Aucune ligne réutilisable : on en crée une. La vraie date de
    // demande est perdue (l'insertion initiale a échoué) — on
    // récupère la date de la notification envoyée au même moment
    // (bien plus proche de la vérité que la date de création du
    // compte) plutôt que d'inventer ou de mal étiqueter une date.
    let demandeLe = new Date().toISOString();
    try {
      const rNotif = await fetch(
        `${sbUrl}/rest/v1/bellaia_notifications?user_id=eq.${userId}&type=eq.bsh_members&select=created_at&order=created_at.desc&limit=1`,
        { headers: h }
      );
      if (rNotif.ok) {
        const notifs = await rNotif.json();
        if (notifs[0]?.created_at) demandeLe = notifs[0].created_at;
      }
    } catch {}

    const rCree = await fetch(`${sbUrl}/rest/v1/bsh_members_demandes`, {
      method: "POST",
      headers: { ...h, "Prefer": "return=representation" },
      body: JSON.stringify({
        user_id: userId,
        demande_le: demandeLe,
        decision: "en_attente",
        note_interne: "[Trace reconstituée par l'admin — la demande initiale n'a pas été enregistrée ; date approximative]",
      }),
    });
    if (!rCree.ok) throw new Error(await decrireErreur(rCree, "Création de la trace de demande"));
    const cree = await rCree.json();
    return cree[0].id as string;
  };

  const charger = React.useCallback(async () => {
    setLoading(true);
    setErreur("");
    try {
      const tok    = localStorage.getItem("bellaia_token");
      if (!tok) { setErreur("Session expirée — reconnectez-vous."); return; }
      const sbUrl  = process.env.NEXT_PUBLIC_SUPABASE_URL!;
      const sbKey  = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
      const h = { "Authorization": `Bearer ${tok}`, "apikey": sbKey };
      // `profiles` n'a pas de colonne email (elle vit sur auth.users) —
      // ne jamais la demander ici, sinon PostgREST renvoie une erreur
      // et la liste reste silencieusement vide. L'e-mail est résolu
      // séparément via la route serveur /api/bsh-members/emails.
      const r1 = await fetch(`${sbUrl}/rest/v1/profiles?membership_status=eq.member_pending&select=id,prenom,nom,telephone,created_at,membership_status&order=created_at.asc`, { headers: h });
      let pendingsData: any[] = [];
      if (r1.ok) pendingsData = await r1.json();
      else setErreur(await decrireErreur(r1, "Demandes en attente"));
      const r2 = await fetch(`${sbUrl}/rest/v1/profiles?membership_status=in.(member,founding_member)&select=id,prenom,nom,telephone,created_at,membership_status&order=created_at.desc`, { headers: h });
      let membresData: any[] = [];
      if (r2.ok) membresData = await r2.json();
      else { const msg = await decrireErreur(r2, "Liste des membres"); setErreur(e => e || msg); }

      // `created_at` (profiles) est la date de CRÉATION DU COMPTE, pas
      // celle de la demande d'adhésion — un compte ancien qui demande
      // à rejoindre BSH Members aujourd'hui afficherait sa date de
      // compte, pas la date de sa demande. La vraie date vient de
      // bsh_members_demandes.demande_le (une ligne par demande) —
      // on prend la plus récente par personne.
      const r3 = await fetch(`${sbUrl}/rest/v1/bsh_members_demandes?select=user_id,demande_le,decision,decision_le&order=demande_le.desc`, { headers: h });
      let demandes: any[] = [];
      if (r3.ok) demandes = await r3.json();
      else { const msg = await decrireErreur(r3, "Dates des demandes"); setErreur(e => e || msg); }
      const derniereParUser = new Map<string, any>();
      for (const d of demandes) if (!derniereParUser.has(d.user_id)) derniereParUser.set(d.user_id, d);

      const enrichir = (p: any, isPending: boolean) => {
        const d = derniereParUser.get(p.id);
        return {
          ...p,
          demande_le: isPending ? (d?.demande_le || p.created_at) : p.created_at,
          decision_le: !isPending ? (d?.decision_le || null) : null,
        };
      };
      const pendingsEnrichies = pendingsData.map(p => enrichir(p, true));
      const membresEnrichis = membresData.map(p => enrichir(p, false));
      setPendings(pendingsEnrichies);
      setMembres(membresEnrichis);

      // E-mails — best-effort, jamais bloquant si la route échoue.
      const tousIds = [...pendingsEnrichies, ...membresEnrichis].map(p => p.id);
      if (tousIds.length > 0) {
        try {
          const rEmails = await fetch(`/api/bsh-members/emails`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${tok}` },
            body: JSON.stringify({ ids: tousIds }),
          });
          if (rEmails.ok) {
            const { emails } = await rEmails.json();
            setPendings(ps => ps.map(p => ({ ...p, email: emails[p.id] })));
            setMembres(ms => ms.map(p => ({ ...p, email: emails[p.id] })));
          } else {
            console.error("[BSHMembersAdmin] /api/bsh-members/emails a échoué :", rEmails.status, await rEmails.text().catch(() => ""));
          }
        } catch (e) { console.error("[BSHMembersAdmin] /api/bsh-members/emails inaccessible :", e); }
      }
    } catch(e: any) { setErreur(e.message); }
    finally { setLoading(false); }
  }, []);

  React.useEffect(() => { charger(); }, [charger]);

  const changerStatut = async (userId: string, nouveau: string) => {
    setErreur(""); setSucces("");
    try {
      const tok   = localStorage.getItem("bellaia_token")!;
      const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
      const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
      const h = { "Authorization": `Bearer ${tok}`, "apikey": sbKey, "Content-Type": "application/json", "Prefer": "return=minimal" };
      const r = await fetch(`${sbUrl}/rest/v1/profiles?id=eq.${userId}`, {
        method: "PATCH", headers: h,
        body: JSON.stringify({ membership_status: nouveau }),
      });
      if (!r.ok) throw new Error(await decrireErreur(r, "Mise à jour du statut"));
      // Notifier le membre
      const msg = nouveau === "member"
        ? "Votre demande BSH Members a été acceptée. Bienvenue ! 🎉"
        : nouveau === "customer"
        ? "Votre demande BSH Members n'a pas été retenue pour le moment."
        : nouveau === "founding_member"
        ? "Vous avez été désigné(e) Membre Fondateur BSH Members. ✦"
        : "Votre accès BSH Members a été modifié.";
      await fetch(`${sbUrl}/rest/v1/bellaia_notifications`, {
        method: "POST", headers: h,
        body: JSON.stringify({ user_id: userId, type: "bsh_members", titre: "BSH Members", contenu: msg, lu: false }),
      });
      // Trace de la décision (cahier §10.3/10.4) — la ligne en_attente
      // est créée si elle n'existe pas (voir assurerLigneDemande) :
      // une décision ne doit jamais rester sans trace, même si
      // l'insertion initiale côté cliente avait échoué en silence.
      if (nouveau === "member" || nouveau === "customer") {
        try {
          const idDemande = await assurerLigneDemande(userId, h, sbUrl, true);
          const rTrace = await fetch(`${sbUrl}/rest/v1/bsh_members_demandes?id=eq.${idDemande}`, {
            method: "PATCH", headers: h,
            body: JSON.stringify({
              decision: nouveau === "member" ? "acceptee" : "refusee",
              decision_le: new Date().toISOString(),
              decide_par: user.id,
            }),
          });
          if (!rTrace.ok) setErreur(await decrireErreur(rTrace, "Trace de la décision (statut appliqué malgré tout)"));
        } catch (eTrace: any) {
          setErreur(`Trace de la décision (statut appliqué malgré tout) : ${eTrace.message}`);
        }
      }
      setSucces(`Statut mis à jour : ${nouveau}`);
      setAction(null);
      charger();
    } catch(e: any) { setErreur(e.message); }
  };

  // Note interne (cahier §5) — jamais visible côté cliente (pas de
  // policy SELECT client sur bsh_members_demandes.note_interne).
  const sauvegarderNote = async (userId: string) => {
    const note = noteDraft[userId];
    if (note === undefined) return;
    setErreur(""); setSucces("");
    try {
      const tok   = localStorage.getItem("bellaia_token")!;
      const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
      const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
      const h = { "Authorization": `Bearer ${tok}`, "apikey": sbKey, "Content-Type": "application/json" };
      // Ne cible que la demande la plus récente — une note concerne
      // le contexte d'une décision précise, pas tout l'historique.
      // La ligne est créée si elle n'existe pas encore (voir
      // assurerLigneDemande) : sans ça, la note se perdait en silence
      // dès que la demande initiale n'avait pas été enregistrée.
      const idDemande = await assurerLigneDemande(userId, h, sbUrl);
      const r = await fetch(`${sbUrl}/rest/v1/bsh_members_demandes?id=eq.${idDemande}`, {
        method: "PATCH", headers: { ...h, "Prefer": "return=minimal" },
        body: JSON.stringify({ note_interne: note }),
      });
      if (!r.ok) throw new Error(await decrireErreur(r, "Enregistrement de la note"));
      setSucces("Note enregistrée.");
    } catch (e: any) { setErreur(e.message); }
  };

  const renderCard = (p: any, isPending = false) => (
    <div key={p.id} style={{background:"rgba(46,26,46,0.4)",border:"1px solid rgba(198,161,91,0.18)",
      borderRadius:6,padding:"12px 14px",marginBottom:8}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
        <div>
          <div style={{fontSize:13,fontWeight:700,color:"#f1e7e2"}}>{[p.prenom,p.nom].filter(Boolean).join(" ")||"—"}</div>
          <div style={{fontSize:10,color:"rgba(203,185,185,0.6)",marginTop:1}}>{p.email||"—"}</div>
          <div style={{fontSize:9,color:"rgba(198,161,91,0.5)",marginTop:1}}>
            {isPending
              ? "Demande le " + (p.demande_le ? new Date(p.demande_le).toLocaleDateString("fr-FR") : "—")
              : p.decision_le
                ? "Accepté(e) le " + new Date(p.decision_le).toLocaleDateString("fr-FR")
                : "Membre depuis le " + (p.created_at ? new Date(p.created_at).toLocaleDateString("fr-FR") : "—")}
          </div>
        </div>
        <span style={{background: p.membership_status==="founding_member"?"rgba(198,161,91,0.2)":"rgba(110,231,160,0.15)",
          color: p.membership_status==="founding_member"?"#c6a15b":"#6ee7a0",
          borderRadius:20,padding:"2px 8px",fontSize:9,fontWeight:700,whiteSpace:"nowrap"}}>
          {p.membership_status === "founding_member" ? "💎 Fondateur" : isPending ? "⏳ En attente" : "✦ Membre"}
        </span>
      </div>
      <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
        {isPending && (
          <>
            <button onClick={() => changerStatut(p.id,"member")}
              style={{background:"rgba(110,231,160,0.12)",border:"1px solid rgba(110,231,160,0.3)",borderRadius:4,
                padding:"5px 10px",color:"#6ee7a0",fontSize:10,fontWeight:700,cursor:"pointer",fontFamily:"'Jost',system-ui,sans-serif"}}>
              ✅ Accepter
            </button>
            <button onClick={() => changerStatut(p.id,"customer")}
              style={{background:"rgba(248,113,113,0.1)",border:"1px solid rgba(248,113,113,0.25)",borderRadius:4,
                padding:"5px 10px",color:"#f87171",fontSize:10,fontWeight:700,cursor:"pointer",fontFamily:"'Jost',system-ui,sans-serif"}}>
              ✕ Refuser
            </button>
          </>
        )}
        {!isPending && p.membership_status !== "founding_member" && (
          <button onClick={() => changerStatut(p.id,"founding_member")}
            style={{background:"rgba(198,161,91,0.1)",border:"1px solid rgba(198,161,91,0.25)",borderRadius:4,
              padding:"5px 10px",color:"#c6a15b",fontSize:10,fontWeight:700,cursor:"pointer",fontFamily:"'Jost',system-ui,sans-serif"}}>
            💎 Désigner Fondateur
          </button>
        )}
        {!isPending && (
          <button onClick={() => changerStatut(p.id,"customer")}
            style={{background:"rgba(139,127,168,0.1)",border:"1px solid rgba(139,127,168,0.25)",borderRadius:4,
              padding:"5px 10px",color:"#8b7fa8",fontSize:10,fontWeight:700,cursor:"pointer",fontFamily:"'Jost',system-ui,sans-serif"}}>
            Désactiver l'accès
          </button>
        )}
      </div>
      <div style={{marginTop:8,display:"flex",gap:6}}>
        <textarea
          value={noteDraft[p.id] ?? ""}
          onChange={e=>setNoteDraft(d=>({...d,[p.id]:e.target.value}))}
          placeholder="Note interne (visible admin uniquement)"
          rows={1}
          style={{flex:1,background:"rgba(255,255,255,0.04)",border:"1px solid rgba(198,161,91,0.15)",
            borderRadius:4,padding:"6px 8px",color:"#f1e7e2",fontSize:10,fontFamily:"'Jost',system-ui,sans-serif",
            outline:"none",resize:"vertical"}}
        />
        <button onClick={()=>sauvegarderNote(p.id)}
          style={{background:"rgba(198,161,91,0.1)",border:"1px solid rgba(198,161,91,0.25)",borderRadius:4,
            padding:"5px 10px",color:"#c6a15b",fontSize:10,fontWeight:700,cursor:"pointer",fontFamily:"'Jost',system-ui,sans-serif"}}>
          Noter
        </button>
      </div>
    </div>
  );

  return (
    <div style={{color:"#f1e7e2",fontFamily:"'Jost',system-ui,sans-serif",minHeight:"100%",background:"linear-gradient(180deg,#17101a,#0b0709 60%)"}}>
      {/* Header admin */}
      <div style={{padding:"16px 16px 12px",borderBottom:"1px solid rgba(198,161,91,0.15)"}}>
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:4}}>
          <span style={{fontSize:18}}>💎</span>
          <div style={{fontFamily:"'Cormorant Garamond','Georgia',serif",fontSize:18,fontWeight:500,color:"#f1e7e2"}}>BSH Members — Admin</div>
        </div>
        <div style={{fontSize:11,color:"rgba(198,161,91,0.7)"}}>
          {pendings.length} demande{pendings.length!==1?"s":""} en attente · {membres.length} membre{membres.length!==1?"s":""}
        </div>
      </div>

      {/* Messages */}
      {erreur && <div style={{margin:"8px 16px",background:"rgba(248,113,113,0.1)",border:"1px solid rgba(248,113,113,0.3)",borderRadius:6,padding:"8px 12px",fontSize:11,color:"#f87171"}}>{erreur}</div>}
      {succes && <div style={{margin:"8px 16px",background:"rgba(110,231,160,0.1)",border:"1px solid rgba(110,231,160,0.25)",borderRadius:6,padding:"8px 12px",fontSize:11,color:"#6ee7a0"}}>{succes}</div>}

      {/* Onglets */}
      <div style={{display:"flex",borderBottom:"1px solid rgba(198,161,91,0.12)"}}>
        {[{k:"pending",l:`⏳ En attente (${pendings.length})`},{k:"membres",l:`✦ Membres (${membres.length})`}].map(o => (
          <button key={o.k} onClick={() => setOnglet(o.k as any)}
            style={{flex:1,padding:"10px 0",border:"none",background:"transparent",
              color:onglet===o.k?"#c6a15b":"rgba(203,185,185,0.5)",
              fontSize:11,fontWeight:700,cursor:"pointer",letterSpacing:"0.04em",
              borderBottom:`2px solid ${onglet===o.k?"#c6a15b":"transparent"}`}}>
            {o.l}
          </button>
        ))}
      </div>

      <div style={{padding:"14px 16px"}}>
        {loading && (
          <div style={{textAlign:"center",padding:24}}>
            <div style={{width:24,height:24,borderRadius:"50%",border:"2px solid rgba(198,161,91,0.2)",
              borderTopColor:"#c6a15b",animation:"spin 0.7s linear infinite",margin:"0 auto"}}/>
          </div>
        )}
        {!loading && onglet === "pending" && (
          pendings.length === 0
            ? <div style={{textAlign:"center",padding:"32px 0",color:"rgba(203,185,185,0.5)",fontSize:12}}>Aucune demande en attente</div>
            : pendings.map(p => renderCard(p, true))
        )}
        {!loading && onglet === "membres" && (
          membres.length === 0
            ? <div style={{textAlign:"center",padding:"32px 0",color:"rgba(203,185,185,0.5)",fontSize:12}}>Aucun membre pour l'instant</div>
            : membres.map(p => renderCard(p, false))
        )}
      </div>
    </div>
  );
}


function ClientBSH({produits, evenements, onBack, onNewCommande, user}: any) {
  const [gate, setGate] = useState(false);
  const [page, setPage] = useState("accueil");
  const [cart, setCart] = useState([]);
  const [fav, setFav] = useState([]);
  const [modal, setModal] = useState(null);
  // Stripe neutralisé (18/11) : SumUp par défaut, montant recalculé par le serveur.
  const [pmtChoisi, setPmtChoisi] = useState("SumUp");
  const [nomClient, setNomClient] = useState("");
  const [codeBsh, setCodeBsh] = useState("");
  const cartN = cart.reduce((s,i) => s+i.qty, 0);
  const cartT = cart.reduce((s,i) => s+(i.promo||i.prix)*i.qty, 0);
  const addCart = p => setCart(c => { const e=c.find(x=>x.id===p.id); return e?c.map(x=>x.id===p.id?{...x,qty:x.qty+1}:x):[...c,{...p,qty:1}]; });
  const togFav = id => setFav(f => f.includes(id)?f.filter(x=>x!==id):[...f,id]);

  const genId = async () => { try { return await genererReference("BSH"); } catch(e) { alert(e.message); return null; } };

  const [paiementLoading, setPaiementLoading] = useState(false);
  const [paiementErreur, setPaiementErreur] = useState<string|null>(null);
  const [cmdConfirmee, setCmdConfirmee] = useState(null);

  const confirmerCommande = async () => {
    // ── Uniquement les articles sélectionnés
    const selectionnes = cart.filter(i => i.selected !== false);
    if (selectionnes.length === 0) return;

    const id = await genId();
    if (!id) return;
    const produitStr = selectionnes.map(i=>(i.name)+" ×"+(i.qty)).join(", ");
    const totalSel   = selectionnes.reduce((s,i) => s+(i.promo||i.prix)*i.qty, 0);
    const totalCts   = Math.round(totalSel * 100); // centimes pour Stripe

    const cmd = {
      id, client: nomClient || "Client web",
      produit: produitStr, montant: totalSel, acompte: 0,
      statut: "Demande reçue", date: today(), pmt: pmtChoisi,
      notes: "Commande web — "+(new Date().toLocaleString("fr-FR")),
    };
    if (onNewCommande) await onNewCommande(cmd);
    // Notification interne → fondatrice alertée d'une nouvelle commande
    creerNotification({
      pole:"BSH", type:"nouvelle_demande",
      titre:"Nouvelle commande BSH — "+id,
      message:"Client : "+(nomClient||"Client web")+"\nArticles : "+produitStr+"\nMontant : "+totalSel.toFixed(2)+"€\nRéférence : "+id,
      canal:"interne", sourceTable:"bellaia_commandes", sourceId:id, pushFondatrice:true,
    }).catch(e=>console.warn("[Bellaïa][non-bloquant]",e.message));

    // ── STRIPE — paiement sécurisé principal (mode test)
    if (pmtChoisi === "Stripe") {
      setPaiementLoading(true);
      setPaiementErreur(null);
      try {
        const tok   = localStorage.getItem("bellaia_token") || "";
        const base  = typeof window !== "undefined" ? window.location.origin : "";
        const r = await fetch("/api/payments/stripe", {
          method:  "POST",
          headers: { "Content-Type": "application/json", "Authorization": `Bearer ${tok}` },
          body: JSON.stringify({
            action:        "create-checkout",
            montant_cts:   totalCts,
            description:   `Commande BSH ${id} — ${produitStr}`,
            commande_id:   id,
            module:        "BSH",
            type_paiement: "integral",
            items:         selectionnes.map(i=>({nom:i.name,qty:i.qty,prix:(i.promo||i.prix)})),
            client_nom:    nomClient || undefined,
            success_url:   `${base}/paiement-succes`,
            cancel_url:    `${base}/paiement-annule`,
          }),
        });
        const d = await r.json();
        if (d.url) {
          setCart(c => c.filter(i => i.selected === false));
          setNomClient(""); setModal(null);
          window.location.href = d.url;  // Redirection vers page Stripe sécurisée
        } else {
          setPaiementErreur(d.error || "Erreur Stripe — réessayez ou choisissez un autre mode.");
          setPaiementLoading(false);
        }
      } catch(e: any) {
        setPaiementErreur("Impossible de contacter Stripe. Vérifiez votre connexion.");
        setPaiementLoading(false);
      }
      return;
    }

    // ── SUMUP — conservé en fallback (nécessite SUMUP_API_KEY dans Vercel)
    if (pmtChoisi === "SumUp") {
      setPaiementLoading(true);
      setPaiementErreur(null);
      try {
        const r = await fetch("/api/payments/sumup/create-checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          // Le serveur recalcule le montant depuis le catalogue (jamais celui du navigateur).
          body: JSON.stringify({
            source: "panier", univers: "BSH", reference_client: id, code_reduction: codeBsh.trim() || undefined,
            items: selectionnes.map(i=>({id:i.id,qte:i.qty})),
          }),
        });
        const d = await r.json();
        if (d.url) {
          setCart(c => c.filter(i => i.selected === false));
          setNomClient(""); setModal(null);
          window.location.href = d.url;
        } else {
          setPaiementErreur(d.error || "SumUp non configuré — utilisez Stripe ou un autre mode.");
          setPaiementLoading(false);
        }
      } catch {
        setPaiementErreur("SumUp indisponible.");
        setPaiementLoading(false);
      }
      return;
    }

    // ── Modes manuels (virement, espèces) — validation fondatrice requise
    setCart(c => c.filter(i => i.selected === false));
    setNomClient("");
    setCmdConfirmee({ id, produitStr, totalSel, pmt: pmtChoisi });
    setModal("confirmation");
  }

  // Gate +18
  if (!gate) return (
    <div style={{display:"flex",flexDirection:"column",height:"100dvh",paddingTop:"var(--bellaia-haut, env(safe-area-inset-top, 0px))",paddingBottom:"var(--bellaia-bas, env(safe-area-inset-bottom, 0px))",boxSizing:"border-box",background:"radial-gradient(ellipse at 20% 0%,"+(BSH.prune)+","+(BSH.fond)+")",alignItems:"center",justifyContent:"center",fontFamily:SA,padding:"20px"}}>
      <div style={{textAlign:"center",maxWidth:320,width:"100%"}}>
        <div style={{fontFamily:FS,fontSize:26,color:BSH.or,letterSpacing:3,marginBottom:4}}>✦ Bella'Secret Home</div>
        <div style={{fontSize:9,color:BSH.cremeD,letterSpacing:4,marginBottom:32}}>L'INTIMITÉ ÉLEVÉE AU RANG D'ART</div>
        <div style={{background:BSH.verre2,border:"1px solid "+(BSH.line),borderRadius:18,padding:"28px 22px"}}>
          <div style={{fontSize:40,marginBottom:12}}>🔞</div>
          <div style={{fontFamily:FS,fontSize:16,color:BSH.creme,marginBottom:8}}>Accès réservé aux adultes</div>
          <div style={{fontSize:12,color:BSH.cremeD,marginBottom:24,lineHeight:1.7}}>Ce site contient du contenu réservé aux personnes majeures. En entrant, vous certifiez avoir 18 ans ou plus.</div>
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <BBtn v="gold" sz="md" full onClick={() => setGate(true)}>✓ J'ai 18 ans ou plus — Entrer</BBtn>
            <BBtn v="ghost" sz="sm" full onClick={onBack}>✕ Retour au portail</BBtn>
          </div>
        </div>
      </div>
    </div>
  );

  const PAGES = [{id:"accueil",l:"🏠"},{id:"boutique",l:"🛍"},{id:"evenements",l:"✨"},{id:"games",l:"🎲",ext:"/bsh/secret-games"},{id:"membres",l:"💎"},{id:"faq",l:"❓"}];

  return (
    <div style={{display:"flex",flexDirection:"column",height:"100dvh",paddingTop:"var(--bellaia-haut, env(safe-area-inset-top, 0px))",paddingBottom:"var(--bellaia-bas, env(safe-area-inset-bottom, 0px))",boxSizing:"border-box",background:"radial-gradient(ellipse at 10% 0%,"+(BSH.prune)+","+(BSH.fond)+" 60%)",fontFamily:SA}}>
      {/* Header BSH */}
      <div style={{padding:"10px 14px",borderBottom:"1px solid "+(BSH.line),display:"flex",justifyContent:"space-between",alignItems:"center",background:"rgba(0,0,0,0.3)",flexShrink:0}}>
        <div>
          <div style={{fontFamily:FS,fontSize:14,color:BSH.or,letterSpacing:2}}>✦ Bella'Secret Home</div>
          <div style={{fontSize:8,color:BSH.cremeD,letterSpacing:3}}>INTIMITÉ · ÉLÉGANCE · DÉSIR</div>
        </div>
        <div style={{display:"flex",gap:7,alignItems:"center"}}>
          {cartN > 0 && <button onClick={() => setModal("cart")} style={{background:(BSH.bord)+"33",border:"1px solid "+(BSH.bord),borderRadius:8,padding:"5px 10px",color:BSH.creme,cursor:"pointer",fontSize:11,fontFamily:SA}}>🛍 {cartN} · {cartT}€</button>}
          <button onClick={onBack} style={{background:"none",border:"1px solid "+(BSH.line),borderRadius:8,padding:"8px 14px",minHeight:44,color:BSH.cremeD,cursor:"pointer",fontSize:13,fontFamily:SA}}>‹ Portail</button>
        </div>
      </div>

      {/* Nav BSH */}
      <div style={{display:"flex",justifyContent:"space-around",padding:"8px 12px",borderBottom:"1px solid "+(BSH.line),background:"rgba(0,0,0,0.2)",flexShrink:0}}>
        {PAGES.map(p => (
          <button key={p.id} onClick={() => p.ext ? (window.location.href = p.ext + (p.ext.includes("?") ? "&" : "?") + "depuis=app") : setPage(p.id)} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:2,background:"none",border:"none",cursor:"pointer",padding:"4px 8px",borderBottom:page===p.id ? "2px solid "+(BSH.or) : "2px solid transparent"}}>
            <span style={{fontSize:18}}>{p.l}</span>
            <span style={{fontSize:8,color:page===p.id?BSH.or:BSH.cremeD,fontWeight:700,textTransform:"capitalize"}}>{p.id==="games"?"games ↗":p.id}</span>
          </button>
        ))}
      </div>

      {/* Contenu */}
      <div style={{flex:1,overflowY:"auto",padding:"14px",color:BSH.creme}}>

        {/* ── ACCUEIL — Maquette Bella'Secret Home ── */}
        {page === "accueil" && (
          <div style={{display:"flex",flexDirection:"column",gap:0,margin:"-14px",color:"#f1e7e2",fontFamily:"'Jost',system-ui,sans-serif",fontWeight:300}}>

            {/* ── Hero ── */}
            <div style={{
              background:"linear-gradient(160deg,#2e1a2e 0%,#17101a 45%,#0b0709 100%)",
              padding:"36px 22px 40px",
              position:"relative",overflow:"hidden",
            }}>
              {/* Halo décoratif */}
              <div style={{position:"absolute",top:"-60px",right:"-60px",width:200,height:200,
                borderRadius:"50%",background:"radial-gradient(circle,rgba(92,21,34,0.35),transparent 70%)",
                pointerEvents:"none"}}/>
              <span style={{fontSize:9,letterSpacing:"0.18em",color:"#c6a15b",textTransform:"uppercase",
                display:"block",marginBottom:16}}>
                L'intimité élevée au rang d'art
              </span>
              <h1 style={{fontFamily:"'Cormorant Garamond','Georgia',serif",fontWeight:500,
                fontSize:26,lineHeight:1.25,margin:"0 0 14px",color:"#f1e7e2",letterSpacing:"0.01em"}}>
                Il y a ce que l'on montre.<br/>
                Et ce que l'on <em style={{color:"#e0c17e",fontStyle:"italic"}}>réserve</em> à BSH.
              </h1>
              <p style={{fontSize:13,lineHeight:1.75,color:"#cbb9b9",margin:"0 0 24px",maxWidth:320}}>
                Un univers pensé pour la découverte, le désir et la complicité — lingerie, jeux de couple, coffrets et expériences, loin des codes habituels du genre.
              </p>
              <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
                <button onClick={()=>setPage("boutique")}
                  style={{background:"#c6a15b",border:"none",borderRadius:2,padding:"11px 22px",
                    color:"#0b0709",fontSize:12,fontWeight:500,letterSpacing:"0.06em",cursor:"pointer",
                    fontFamily:"'Jost',system-ui,sans-serif"}}>
                  Découvrir BSH
                </button>
                <button onClick={()=>{window.location.href="/bsh/cercle";}}
                  style={{background:"transparent",border:"1px solid rgba(198,161,91,0.5)",borderRadius:2,
                    padding:"11px 22px",color:"#e0c17e",fontSize:12,fontWeight:400,
                    letterSpacing:"0.06em",cursor:"pointer",fontFamily:"'Jost',system-ui,sans-serif"}}>
                  Rejoindre Le Cercle
                </button>
              </div>
            </div>

            {/* ── Manifeste ── */}
            <div style={{
              background:"#0b0709",padding:"28px 22px",
              borderTop:"1px solid rgba(198,161,91,0.15)",
              borderBottom:"1px solid rgba(198,161,91,0.15)",
              textAlign:"center",
            }}>
              <p style={{fontFamily:"'Cormorant Garamond','Georgia',serif",fontSize:18,
                fontStyle:"italic",color:"#e0c17e",margin:0,lineHeight:1.6,letterSpacing:"0.02em"}}>
                "Certains secrets méritent d'être découverts."
              </p>
            </div>

            {/* ── Quatre univers ── */}
            <div style={{background:"#17101a",padding:"32px 22px"}}>
              <span style={{fontSize:9,letterSpacing:"0.15em",color:"#c6a15b",textTransform:"uppercase",
                display:"block",marginBottom:8}}>La boutique</span>
              <h2 style={{fontFamily:"'Cormorant Garamond','Georgia',serif",fontWeight:500,
                fontSize:22,margin:"0 0 24px",color:"#f1e7e2",letterSpacing:"0.01em"}}>
                Quatre univers à explorer
              </h2>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                {[
                  {ico:"🌸",titre:"Lingerie",desc:"Dentelle, satin et velours — des pièces pensées pour se sentir désirable, pas déguisée.",p:"boutique"},
                  {ico:"🎲",titre:"Jeux de couple",desc:"Accessoires choisis pour la complicité, jamais pour choquer.",p:"boutique"},
                  {ico:"🕯",titre:"Sensoriel",desc:"Huiles, produits et petites attentions pour prolonger la soirée.",p:"boutique"},
                  {ico:"🎁",titre:"Coffrets & Exp.",desc:"Des moments à vivre plutôt que de simples produits.",p:"evenements"},
                ].map(u => (
                  <div key={u.titre} onClick={()=>setPage(u.p)}
                    style={{background:"rgba(46,26,46,0.5)",border:"1px solid rgba(198,161,91,0.18)",
                      borderRadius:4,padding:"16px 14px",cursor:"pointer",
                      transition:"border-color 0.2s"}}>
                    <div style={{fontSize:22,marginBottom:8}}>{u.ico}</div>
                    <h3 style={{fontFamily:"'Cormorant Garamond','Georgia',serif",fontWeight:500,
                      fontSize:14,margin:"0 0 6px",color:"#f1e7e2",letterSpacing:"0.01em"}}>
                      {u.titre}
                    </h3>
                    <p style={{fontSize:11,color:"#cbb9b9",margin:0,lineHeight:1.6}}>{u.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Le Cercle BSH ── */}
            <div style={{
              background:"linear-gradient(135deg,#2e1a2e 0%,#17101a 100%)",
              padding:"32px 22px",
              borderTop:"1px solid rgba(198,161,91,0.15)",
            }}>
              <span style={{display:"inline-block",fontSize:9,letterSpacing:"0.14em",
                color:"#0b0709",background:"#c6a15b",padding:"3px 10px",borderRadius:2,
                textTransform:"uppercase",marginBottom:16}}>
                Communauté privée
              </span>
              <h2 style={{fontFamily:"'Cormorant Garamond','Georgia',serif",fontWeight:500,
                fontSize:22,margin:"0 0 12px",color:"#f1e7e2"}}>
                Le Cercle BSH
              </h2>
              <p style={{fontSize:13,color:"#cbb9b9",lineHeight:1.75,margin:"0 0 20px"}}>
                Hello Sweety's 🫦 — un espace confidentiel où l'on peut être curieuse, joueuse ou simplement observer, sans jamais être jugée. Sondages, questions, découvertes en avant-première.
              </p>
              <button onClick={()=>{window.location.href="/bsh/cercle";}}
                style={{background:"#c6a15b",border:"none",borderRadius:2,padding:"11px 22px",
                  color:"#0b0709",fontSize:12,fontWeight:500,letterSpacing:"0.06em",
                  cursor:"pointer",fontFamily:"'Jost',system-ui,sans-serif",width:"100%"}}>
                Rejoindre Le Cercle
              </button>
              <p style={{fontSize:11,fontStyle:"italic",color:"rgba(203,185,185,0.5)",
                textAlign:"center",marginTop:16,marginBottom:0,letterSpacing:"0.02em"}}>
                "Ce qui appartient au Cercle reste dans le Cercle."
              </p>
            </div>

            {/* ── Footer mini ── */}
            <div style={{background:"#0b0709",padding:"20px 22px",textAlign:"center",
              borderTop:"1px solid rgba(198,161,91,0.1)"}}>
              <div style={{fontFamily:"'Cormorant Garamond','Georgia',serif",fontSize:14,
                color:"#c6a15b",letterSpacing:2,marginBottom:4}}>✦ Bella'Secret Home</div>
              <div style={{fontSize:10,color:"rgba(203,185,185,0.4)",letterSpacing:"0.1em"}}>
                INTIMITÉ · ÉLÉGANCE · DÉSIR
              </div>
              <div style={{display:"flex",justifyContent:"center",gap:14,marginTop:14,flexWrap:"wrap"}}>
                {[{l:"Boutique",p:"boutique"},{l:"Événements",p:"evenements"},{l:"BSH Members",p:"membres"},{l:"FAQ",p:"faq"}].map(l=>(
                  <button key={l.l} onClick={()=>setPage(l.p)}
                    style={{background:"none",border:"none",color:"rgba(203,185,185,0.5)",
                      fontSize:10,cursor:"pointer",letterSpacing:"0.04em",
                      fontFamily:"'Jost',system-ui,sans-serif"}}>
                    {l.l}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── BOUTIQUE ── */}
        {page === "boutique" && (
          // Affiche la VRAIE page publique /bsh/boutique dans un cadre,
          // plutôt qu'une reconstitution séparée à maintenir en double —
          // deux implémentations distinctes de la même boutique ont fini
          // par diverger (images, prix, mise en page) malgré plusieurs
          // correctifs. Un iframe garantit un contenu identique, pour de
          // bon : c'est littéralement la même page, les mêmes données.
          <iframe
            src={(typeof window !== "undefined" ? window.location.origin : "") + "/bsh/boutique"}
            title="Boutique BSH (aperçu de la vraie page publique)"
            style={{width:"100%",height:"calc(100vh - 160px)",border:"none",borderRadius:12,background:BSH.fond}}
          />
        )}

        {/* ── ÉVÉNEMENTS ── */}
        {page === "evenements" && (
          <div style={{display:"flex",flexDirection:"column",gap:11}}>
            <h2 style={{fontFamily:FS,fontSize:18,color:BSH.or,margin:0}}>Événements</h2>
            {evenements.map(e => {
              const pct = Math.round(((e.cap-e.dispo)/e.cap)*100)||0;
              return (
                <BCard key={e.id} accent style={{cursor:"pointer"}} onClick={() => setModal({type:"evt",e})}>
                  <div style={{display:"flex",gap:12,alignItems:"flex-start"}}>
                    <div style={{fontSize:26,flexShrink:0,marginTop:2}}>{e.ico||"✨"}</div>
                    <div style={{flex:1}}>
                      <div style={{fontFamily:FS,fontSize:14,fontWeight:700,color:BSH.creme,marginBottom:3}}>{e.nom}</div>
                      <div style={{fontSize:11,color:BSH.cremeD,marginBottom:8,lineHeight:1.5}}>{e.desc}</div>
                      <div style={{display:"flex",gap:5,flexWrap:"wrap",marginBottom:9}}>
                        <BTag c={BSH.or} sz={9}>📅 {fmt(e.date)}</BTag>
                        <BTag c={BSH.bord} sz={9}>📍 {e.lieu}</BTag>
                        <BTag c={BSH.rose} sz={9}>🎟 {e.prix ? Number(e.prix).toFixed(2).replace(".",",")+" €" : "Prix à venir"}</BTag>
                      </div>
                      <div style={{background:"rgba(255,255,255,.05)",borderRadius:3,height:4,marginBottom:4}}><div style={{background:"linear-gradient(90deg,"+(BSH.bord)+","+(BSH.rose)+")",height:"100%",borderRadius:3,width:(pct)+"%"}}/></div>
                      <div style={{fontSize:10,color:BSH.cremeD}}>{e.dispo} place{e.dispo!==1?"s":""} restante{e.dispo!==1?"s":""}</div>
                    </div>
                  </div>
                </BCard>
              );
            })}
          </div>
        )}

        {/* ── CLUB VIP ── */}
        {page === "membres" && (
          <BSHMembersPage user={user} onBack={()=>setPage("accueil")}/>
        )}

        {/* ── FAQ ── */}
        {page === "faq" && (
          <div style={{display:"flex",flexDirection:"column",gap:9}}>
            <h2 style={{fontFamily:FS,fontSize:18,color:BSH.or,margin:0}}>Questions fréquentes</h2>
            {FAQ_BSH.map(([q,r]) => <FAQItem key={q} q={q} r={r}/>)}
          </div>
        )}
      </div>

      {/* MODALS */}
      {modal === "cart" && (
        <Mdl title="Ma commande 🛍️" onClose={() => setModal(null)}>
          {cart.length === 0
            ? <p style={{color:B.muted,textAlign:"center",padding:"16px"}}>Votre panier est vide.</p>
            : <>
              {/* ── Légende */}
              <div style={{fontSize:10,color:B.muted,marginBottom:8,lineHeight:1.6}}>
                Cochez les articles à payer. Les autres restent dans le panier.
              </div>

              {/* ── Liste articles avec sélection + quantités */}
              {cart.map(i => {
                const prixU = i.promo || i.prix;
                const selected = i.selected !== false; // true par défaut
                return (
                  <div key={i.id} style={{display:"flex",gap:8,alignItems:"center",padding:"10px 0",borderBottom:"1px solid "+(BSH.line)}}>
                    {/* Checkbox sélection */}
                    <input type="checkbox" checked={selected}
                      onChange={() => setCart(c => c.map(x => x.id===i.id ? {...x, selected:!selected} : x))}
                      style={{width:18,height:18,accentColor:BSH.or,flexShrink:0,cursor:"pointer"}}/>
                    {/* Icône + nom */}
                    <span style={{fontSize:20,flexShrink:0}}>{i.ico}</span>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontSize:12,fontWeight:600,color:selected?BSH.creme:B.muted,lineHeight:1.3}}>{i.name}</div>
                      <div style={{fontSize:11,color:B.gold}}>{prixU}€/u</div>
                    </div>
                    {/* Contrôles quantité */}
                    <div style={{display:"flex",alignItems:"center",gap:5,flexShrink:0}}>
                      <button
                        onClick={() => {
                          if (i.qty <= 1) {
                            if (window.confirm("Supprimer \""+(i.name)+"\" du panier ?")) {
                              setCart(c => c.filter(x => x.id !== i.id));
                            }
                          } else {
                            setCart(c => c.map(x => x.id===i.id ? {...x, qty:x.qty-1} : x));
                          }
                        }}
                        style={{width:28,height:28,borderRadius:8,border:"1px solid "+(BSH.line),background:"rgba(255,255,255,0.07)",color:BSH.creme,cursor:"pointer",fontSize:16,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:SA}}>
                        −
                      </button>
                      <span style={{minWidth:20,textAlign:"center",fontSize:13,fontWeight:700,color:selected?BSH.creme:B.muted}}>{i.qty}</span>
                      <button
                        onClick={() => setCart(c => c.map(x => x.id===i.id ? {...x, qty:x.qty+1} : x))}
                        style={{width:28,height:28,borderRadius:8,border:"1px solid "+(BSH.line),background:"rgba(255,255,255,0.07)",color:BSH.creme,cursor:"pointer",fontSize:16,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:SA}}>
                        +
                      </button>
                    </div>
                    {/* Sous-total article */}
                    <div style={{textAlign:"right",flexShrink:0,minWidth:48}}>
                      <div style={{fontSize:13,fontWeight:700,color:selected?B.gold:B.muted}}>{prixU*i.qty}€</div>
                      <button onClick={() => setCart(c => c.filter(x => x.id !== i.id))}
                        style={{background:"none",border:"none",cursor:"pointer",color:B.muted,fontSize:11,marginTop:2,fontFamily:SA,padding:0}}>
                        ✕
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* ── Total sélectionnés */}
              <div style={{margin:"14px 0 6px",padding:"10px 12px",background:(BSH.bord)+"15",border:"1px solid "+(BSH.line),borderRadius:10}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <span style={{fontSize:12,color:B.muted}}>
                    Total sélectionné ({cart.filter(i=>i.selected!==false).length} article{cart.filter(i=>i.selected!==false).length!==1?"s":""})
                  </span>
                  <span style={{fontSize:22,fontWeight:700,color:B.gold,fontFamily:FS}}>
                    {cart.filter(i=>i.selected!==false).reduce((s,i)=>(s+(i.promo||i.prix)*i.qty),0)}€
                  </span>
                </div>
                {cart.some(i=>i.selected===false) && (
                  <div style={{fontSize:10,color:B.muted,marginTop:4}}>
                    {cart.filter(i=>i.selected===false).length} article{cart.filter(i=>i.selected===false).length!==1?"s":""} non sélectionné{cart.filter(i=>i.selected===false).length!==1?"s":""} conservé{cart.filter(i=>i.selected===false).length!==1?"s":""} dans le panier.
                  </div>
                )}
              </div>

              {/* ── Nom client */}
              <div style={{marginBottom:12}}>
                <label style={{fontSize:11,fontWeight:700,color:B.mutedL,letterSpacing:"0.06em",textTransform:"uppercase",display:"block",marginBottom:5}}>Votre prénom (facultatif)</label>
                <input value={nomClient} onChange={e=>setNomClient(e.target.value)} placeholder="Prénom" style={{width:"100%",background:"rgba(255,255,255,0.05)",border:"1px solid "+(BSH.line),borderRadius:10,padding:"9px 12px",color:BSH.creme,fontSize:13,outline:"none",fontFamily:SA,boxSizing:"border-box"}}/>
              </div>

              {/* ── Mode de paiement — Stripe uniquement (les autres modes
                   ne sont pas utilisés par la fondatrice) ── */}
              <div style={{marginBottom:16}}>
                <label style={{fontSize:11,fontWeight:700,color:B.mutedL,letterSpacing:"0.06em",textTransform:"uppercase",display:"block",marginBottom:7}}>Mode de paiement</label>
                <div style={{fontSize:11,color:BSH.or,display:"flex",alignItems:"center",gap:6}}>
                  🔒 Paiement sécurisé par Stripe — vous serez redirigé vers la page de paiement
                </div>
                {/* Erreur paiement */}
                {paiementErreur && (
                  <div style={{background:"rgba(248,113,113,0.1)",border:"1px solid rgba(248,113,113,0.3)",borderRadius:8,padding:"8px 12px",marginTop:8,fontSize:11,color:B.danger}}>
                    ⚠️ {paiementErreur}
                  </div>
                )}
              </div>

              {/* ── Code de réduction (appliqué par le serveur au paiement) ── */}
              <div style={{display:"flex",gap:6,margin:"4px 0 10px"}}>
                <input value={codeBsh} onChange={e=>setCodeBsh(e.target.value.toUpperCase())} placeholder="Code de réduction" style={{flex:1,background:"rgba(255,255,255,0.06)",border:"1px solid "+B.border,borderRadius:8,padding:"9px 10px",color:B.cream,fontSize:14,outline:"none",fontFamily:SA}}/>
              </div>
              {/* ── Bouton payer ── */}
              {(() => {
                const selectionnes = cart.filter(i => i.selected !== false);
                const totalSel = selectionnes.reduce((s,i) => s+(i.promo||i.prix)*i.qty, 0);
                const disabled = selectionnes.length === 0 || totalSel <= 0;
                return (
                  <Btn v="gold" full onClick={confirmerCommande} disabled={paiementLoading||disabled}>
                    {disabled
                      ? "Sélectionnez au moins un article"
                      : paiementLoading ? "⏳ Redirection…" : "💳 Payer par carte — "+(totalSel)+"€"}
                  </Btn>
                );
              })()}
              <p style={{textAlign:"center",fontSize:10,color:B.muted,marginTop:8,lineHeight:1.6}}>
                Un numéro de commande sera généré automatiquement.<br/>La fondatrice recevra votre commande en temps réel.
              </p>
            </>}
        </Mdl>
      )}
      {modal === "confirmation" && cmdConfirmee && (
        <Mdl title="Commande enregistrée ✓" onClose={() => {setModal(null); setCmdConfirmee(null);}}>
          <div style={{textAlign:"center",fontSize:48,marginBottom:12}}>🌹</div>
          <p style={{textAlign:"center",fontSize:14,color:BSH.creme,marginBottom:6,fontWeight:600}}>
            Merci ! Votre commande <span style={{color:BSH.or}}>{cmdConfirmee.id}</span> est enregistrée.
          </p>
          <p style={{textAlign:"center",fontSize:12,color:B.muted,marginBottom:16,lineHeight:1.6}}>
            {cmdConfirmee.produitStr}<br/>
            <span style={{fontSize:18,fontWeight:700,color:BSH.or,fontFamily:FS}}>{cmdConfirmee.totalSel}€</span>
          </p>
          <Btn v="gold" full onClick={() => {setModal(null); setCmdConfirmee(null);}}>Terminé</Btn>
        </Mdl>
      )}
      {modal?.type === "prod" && (
        <Mdl title={modal.p.name} onClose={() => setModal(null)}>
          {modal.p.image ? (
            <img src={modal.p.image} alt={modal.p.name} style={{width:"100%",aspectRatio:"1/1",objectFit:"cover",borderRadius:10,marginBottom:10,display:"block"}}/>
          ) : (
            <div style={{textAlign:"center",fontSize:52,marginBottom:10}}>{modal.p.ico}</div>
          )}
          <p style={{color:B.muted,fontSize:13,textAlign:"center",marginBottom:14,lineHeight:1.6}}>{modal.p.desc}</p>
          <div style={{textAlign:"center",marginBottom:18,fontSize:13,color:B.gold,fontStyle:modal.p.prix?"normal":"italic",fontWeight:modal.p.prix?700:400}}>
            {modal.p.prix ? Number(modal.p.prix).toFixed(2).replace(".",",")+" €" : "Prix à venir"}
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:9}}>
            <Btn v="gold" full onClick={() => {addCart(modal.p); setModal(null);}}>🛒 Ajouter au panier</Btn>
            <Btn v="ghost" full onClick={() => { addCart(modal.p); setModal(null); }}>✉️ Envoyer la commande</Btn>
          </div>
        </Mdl>
      )}
      {modal?.type === "evt" && (
        <Mdl title={modal.e.nom} onClose={() => setModal(null)}>
          <div style={{textAlign:"center",fontSize:40,marginBottom:10}}>{modal.e.ico}</div>
          <p style={{color:B.muted,fontSize:13,textAlign:"center",marginBottom:16,lineHeight:1.6}}>{modal.e.desc}</p>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:18}}>
            {[["📅 Date",fmt(modal.e.date)],["📍 Lieu",modal.e.lieu],["🎟 Prix",modal.e.prix ? Number(modal.e.prix).toFixed(2).replace(".",",")+" €" : "Prix à venir"],["👥 Places",(modal.e.dispo)+" restante"+(modal.e.dispo!==1?"s":"")]].map(([l,v]) => (
              <div key={l} style={{background:B.surface,borderRadius:9,padding:"9px 11px",border:"1px solid "+(B.border)}}>
                <div style={{fontSize:9,color:B.gold,marginBottom:3,fontWeight:700}}>{l}</div>
                <div style={{fontSize:12,color:B.cream,fontWeight:600}}>{v}</div>
              </div>
            ))}
          </div>
          <Btn v="gold" full onClick={async () => {
            const id = await genId();
            if (!id) return;
            const cmd = {
              id,
              client: "Client web",
              produit: "Événement : "+(modal.e.nom)+" — "+(fmt(modal.e.date)),
              montant: modal.e.prix,
              acompte: 0,
              statut: "Demande reçue",
              date: today(),
              pmt: "À confirmer",
              notes: "Réservation événement web — "+(new Date().toLocaleString("fr-FR")),
            };
            if (onNewCommande) await onNewCommande(cmd);
            creerNotification({
              pole:"BSH", type:"nouvelle_demande",
              titre:"Nouvelle réservation événement BSH — "+(modal.e.nom),
              message:"Date : "+fmt(modal.e.date)+"\nLieu : "+modal.e.lieu+"\nTarif : "+modal.e.prix+"€/pers.\nRéférence : "+id,
              canal:"interne", sourceTable:"bellaia_commandes", sourceId:id, pushFondatrice:true,
            }).catch(e=>console.warn("[Bellaïa][non-bloquant]",e.message));
            const msg = "🌹 *RÉSERVATION "+(id)+"*\\n\\nÉvénement : "+(modal.e.nom)+"\\nDate : "+(fmt(modal.e.date))+"\\nLieu : "+(modal.e.lieu)+"\\nTarif : "+(modal.e.prix)+"€/pers.\\nDate réservation : "+(new Date().toLocaleString("fr-FR"))+"\\n\\nMerci de confirmer ma réservation.";
            setModal(null);
            window.open(WA(msg), "_blank");
          }}>Réserver via WhatsApp →</Btn>
        </Mdl>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// ── ESPACE CLIENT BELLA'ODYSSÉE
// ═══════════════════════════════════════════════════════════
function ClientOdyssee({user, rdvs, onBack}: any) {
  const mineur = estMineur(user?.date_naissance);
  const ageClient = calcAge(user?.date_naissance);
  const [page, setPage] = useState("accueil");
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({prestation:PRESTATIONS_BO[0],date:today(),heure:"10h00",nom:"",tel:"",parentalRequis:false,parentNom:"",parentLien:"",parentAccord:false,pourMineur:false});
  // Règle mineurs recalculée sur le soin réellement choisi (y compris s'il est changé dans la liste).
  // S'applique si la personne connectée est mineure OU si un adulte réserve pour une personne mineure.
  const regleRdv = (form.pourMineur && !estMineur(user?.date_naissance)) ? regleMineur(form.prestation) : regleAcces(form.prestation, user?.date_naissance);
  const accordParentalComplet = !regleRdv.parental || (form.parentNom.trim().length >= 3 && !!form.parentLien && form.parentAccord);
  const [rdvEnvoi,  setRdvEnvoi]  = useState(false);
  const [rdvSucces, setRdvSucces] = useState(null); // référence RDV créé
  const [paiementOd,setPaiementOd]= useState(null); // {dossier, facRef, cmdRef}
  const [produitsVente, setProduitsVente] = useState([]); // espace vente — stocks univers=ODYSSEE
  const [commandeVenteLoading, setCommandeVenteLoading] = useState(null); // id du produit en cours de commande

  const PAGES = [{id:"accueil",l:"🏠"},{id:"prestations",l:"💅"},{id:"boutique",l:"🛍"},{id:"rdv",l:"📅"},{id:"galerie",l:"📸"},{id:"contact",l:"📞"}];

  // Espace vente — produits physiques Bella'Odyssée (parfums, etc.), lus
  // depuis `stocks` (univers=ODYSSEE, statut=actif), même table/source
  // unique que la boutique BSH.
  useEffect(() => {
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey) return;
    let actif = true;
    fetch(`${sbUrl}/rest/v1/v_catalogue_public?univers=eq.ODYSSEE&statut=eq.actif&select=id,nom,categorie,notes,prix_vente,image_url&order=categorie.asc,nom.asc&limit=100`, {
      headers: { apikey: sbKey, Authorization: "Bearer " + sbKey },
    }).then(r => r.ok ? r.json() : [])
      .then(d => { if (actif) setProduitsVente(Array.isArray(d) ? d : []); })
      .catch(() => {});
    return () => { actif = false; };
  }, []);

  // Commande boutique — paiement SumUp si le produit a un prix réel,
  // sinon demande par WhatsApp ("Prix à venir"). Dans les deux cas,
  // la fondatrice est notifiée (badge + push) d'une nouvelle commande.
  const commanderProduitVente = async (p) => {
    setCommandeVenteLoading(p.id);
    let bouRef = "";
    try {
      bouRef = await genererReference("BOU");
      await sbPost("bellaia_commandes", {
        bu:"ODYSSEE", reference:bouRef,
        client_nom:[user?.prenom,user?.nom].filter(Boolean).join(" ")||"Client",
        statut:"BROUILLON", total:p.prix_vente||0,
        date_commande:new Date().toISOString().split("T")[0],
        notes:"Commande boutique — "+p.nom,
        lignes:JSON.stringify([{libelle:p.nom,qte:1,prixUnitaire:p.prix_vente||0,total:p.prix_vente||0}]),
      });
    } catch {}
    creerNotification({
      pole:"ODYSSEE", type:"nouvelle_demande",
      titre:"Nouvelle commande boutique Odyssée — "+p.nom,
      message:"Produit : "+p.nom+(p.prix_vente != null ? " · "+Number(p.prix_vente).toFixed(2).replace(".",",")+" €" : " · Prix à venir")+(bouRef?"\nRéférence : "+bouRef:""),
      canal:"interne", sourceTable:"bellaia_commandes", sourceId:p.id, pushFondatrice:true,
    }).catch(e=>console.warn("[Bellaïa][non-bloquant]",e.message));

    if (p.prix_vente != null) {
      try {
        const r = await fetch("/api/payments/sumup/create-checkout", {
          method:"POST", headers:{"Content-Type":"application/json"},
          body: JSON.stringify({ source:"panier", univers:"ODYSSEE", items:[{id:p.id,qte:1}] }),
        });
        const d = await r.json();
        if (r.ok && d.url) { window.open(d.url, "_blank"); setCommandeVenteLoading(null); return; }
      } catch {}
    }
    // Repli WhatsApp — prix à venir, ou SumUp indisponible
    window.open(WA(`Bonjour 🤝\n\nJe souhaite commander : ${p.nom}${p.prix_vente != null ? " ("+Number(p.prix_vente).toFixed(2).replace(".",",")+" €)" : ""} — Bella'Odyssée\n\nMerci`),"_blank");
    setCommandeVenteLoading(null);
  };

  // Écran paiement si demandé
  if (paiementOd) return <EcranPaiement paiement={paiementOd} onBack={()=>setPaiementOd(null)} bu="ODYSSEE"/>;

  return (
    <div style={{display:"flex",flexDirection:"column",height:"100dvh",paddingTop:"var(--bellaia-haut, env(safe-area-inset-top, 0px))",paddingBottom:"var(--bellaia-bas, env(safe-area-inset-bottom, 0px))",boxSizing:"border-box",background:"radial-gradient(ellipse at 20% 0%,"+(BO.prune)+","+(BO.fond)+" 65%)",fontFamily:SA}}>
      {/* Header */}
      <div style={{padding:"10px 14px",borderBottom:"1px solid "+(BO.line),display:"flex",justifyContent:"space-between",alignItems:"center",background:"rgba(0,0,0,0.35)",flexShrink:0}}>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <img src="/branding/bella-odyssee-logo-400.webp" alt="" style={{width:30,height:30,borderRadius:"50%",objectFit:"cover"}}/>
          <div>
            <div style={{fontFamily:FS,fontSize:14,color:BO.or,letterSpacing:2}}>Bella'Odyssée</div>
            <div style={{fontSize:8,color:BO.cremeD,letterSpacing:3}}>BEAUTÉ · SOINS · ÉLÉGANCE</div>
          </div>
        </div>
        <button onClick={onBack} style={{background:"none",border:"1px solid "+(BO.line),borderRadius:8,padding:"8px 14px",minHeight:44,color:BO.cremeD,cursor:"pointer",fontSize:13,fontFamily:SA}}>‹ Portail</button>
      </div>

      {/* Nav */}
      <div style={{display:"flex",justifyContent:"space-around",padding:"8px 12px",borderBottom:"1px solid "+(BO.line),background:"rgba(0,0,0,0.2)",flexShrink:0}}>
        {PAGES.map(p => (
          <button key={p.id} onClick={() => setPage(p.id)} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:2,background:"none",border:"none",cursor:"pointer",padding:"4px 8px",borderBottom:page===p.id ? "2px solid "+(BO.or) : "2px solid transparent"}}>
            <span style={{fontSize:18}}>{p.l}</span>
            <span style={{fontSize:8,color:page===p.id?BO.or:BO.cremeD,fontWeight:700,textTransform:"capitalize"}}>{p.id==="rdv"?"RDV":p.id}</span>
          </button>
        ))}
      </div>

      {/* Contenu */}
      <div style={{flex:1,overflowY:"auto",padding:"14px",color:BO.creme}}>

        {/* ── ACCUEIL ── */}
        {page === "accueil" && (
          <div style={{display:"flex",flexDirection:"column",gap:14}}>
            <div style={{textAlign:"center",padding:"16px 0 8px"}}>
              <div style={{fontSize:52,marginBottom:10}}>💅</div>
              <div style={{fontFamily:FS,fontSize:22,color:BO.or,letterSpacing:2,marginBottom:6}}>Bella'Odyssée</div>
              <div style={{fontSize:13,color:BO.cremeD,lineHeight:1.8}}>Studio beauté & soins à {ENV.VILLE}.<br/>Extensions de cils · Browlift · Lashlift<br/>Blanchiment · Strass dentaires</div>
            </div>
            <OCard accent style={{textAlign:"center",padding:"18px 16px"}}>
              <div style={{fontFamily:FS,fontSize:14,color:BO.or,marginBottom:8}}>Prendre rendez-vous ✦</div>
              <div style={{fontSize:12,color:BO.cremeD,marginBottom:14,lineHeight:1.7}}>Réservez votre soin en quelques secondes.<br/>Confirmation immédiate par WhatsApp.</div>
              <OBtn v="primary" sz="md" full onClick={() => setPage("rdv")}>📅 Réserver un rendez-vous</OBtn>
            </OCard>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:9}}>
              {[{ico:"💅",t:"Nos prestations",sub:"5 soins signature",p:"prestations"},{ico:"🛍",t:"Boutique",sub:"Nos produits",p:"boutique"},{ico:"📸",t:"Galerie",sub:"Avant / Après",p:"galerie"}].map(c => (
                <OCard key={c.t} style={{textAlign:"center",padding:"14px 8px",cursor:"pointer"}} onClick={() => setPage(c.p)}>
                  <div style={{fontSize:24,marginBottom:5}}>{c.ico}</div>
                  <div style={{fontFamily:FS,fontSize:11,fontWeight:700,color:BO.creme}}>{c.t}</div>
                  <div style={{fontSize:9,color:BO.cremeD,marginTop:2}}>{c.sub}</div>
                </OCard>
              ))}
            </div>
          </div>
        )}

        {/* ── PRESTATIONS ── */}
        {page === "prestations" && (
          <div style={{display:"flex",flexDirection:"column",gap:11}}>
            <h2 style={{fontFamily:FS,fontSize:18,color:BO.or,margin:0}}>Nos Prestations</h2>
            {PRESTATIONS_BO_DETAIL.map(p => (
              <OCard key={p.nom} accent>
                <div style={{display:"flex",gap:12,alignItems:"flex-start"}}>
                  <div style={{fontSize:28,flexShrink:0,marginTop:2}}>{p.ico}</div>
                  <div style={{flex:1}}>
                    <div style={{fontFamily:FS,fontSize:14,fontWeight:700,color:BO.creme,marginBottom:4}}>{p.nom}</div>
                    <div style={{fontSize:12,color:BO.cremeD,marginBottom:9,lineHeight:1.6}}>{p.desc}</div>
                    <div style={{display:"flex",gap:7,flexWrap:"wrap",marginBottom:10}}>
                      <OTag c={BO.acc} sz={9}>⏱ {p.duree}</OTag>
                      <OTag c={BO.or} sz={9}>💰 {p.affichage}</OTag>
                    </div>
                    {p.formules && p.formules.length > 0 && (
                      <div style={{marginBottom:10,padding:"8px 10px",background:"rgba(255,255,255,0.04)",borderRadius:8}}>
                        {p.formules.map((f,idx) => (
                          <div key={idx} style={{display:"flex",justifyContent:"space-between",fontSize:11,color:BO.cremeD,padding:"2px 0"}}>
                            <span>{f.l}</span>
                            <span style={{color:f.p?BO.or:BO.cremeD,fontWeight:f.p?700:400}}>{f.p  ? (f.p)+"€" : "Sur devis"}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {(() => {
                      const r = regleAcces(p.nom, user?.date_naissance);
                      if (r.bloque) return (
                        <div>
                          <div style={{fontSize:11,color:"#e07a7a",background:"rgba(224,68,68,0.1)",border:"1px solid rgba(224,68,68,0.3)",borderRadius:8,padding:"8px 10px",marginBottom:6,textAlign:"center"}}>🔒 {r.message}</div>
                          <OBtn v="primary" sz="sm" full onClick={() => { setModal("rdv"); setForm(f=>({...f,prestation:p.nom,prix:p.formules[0]?.p||p.prix})); }}>Réserver ce soin</OBtn>
                        </div>
                      );
                      return (
                        <div>
                          {r.parental && <div style={{fontSize:10,color:BO.or,background:"rgba(212,175,100,0.1)",borderRadius:8,padding:"6px 9px",marginBottom:6,textAlign:"center"}}>⚠ {r.message}</div>}
                          <OBtn v="primary" sz="sm" full onClick={() => {setForm({...form,prestation:p.nom,parentalRequis:r.parental});setPage("rdv");}}>Réserver ce soin →</OBtn>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </OCard>
            ))}
          </div>
        )}

        {/* ── RÉSERVATION ── */}
        {page === "rdv" && (
          <div style={{display:"flex",flexDirection:"column",gap:14}}>
            <h2 style={{fontFamily:FS,fontSize:18,color:BO.or,margin:0}}>Prendre rendez-vous</h2>
            <OCard accent>
              <div style={{marginBottom:14}}>
                <label style={{fontSize:11,fontWeight:700,color:BO.cremeD,letterSpacing:"0.06em",textTransform:"uppercase",display:"block",marginBottom:5}}>Votre prénom</label>
                <input value={form.nom} onChange={e=>setForm({...form,nom:e.target.value})} placeholder="Votre prénom" style={{width:"100%",background:"rgba(255,255,255,.06)",border:"1px solid "+(BO.line),borderRadius:10,padding:"9px 12px",color:BO.creme,fontSize:13,outline:"none",fontFamily:SA,boxSizing:"border-box"}}/>
              </div>
              <div style={{marginBottom:14}}>
                <label style={{fontSize:11,fontWeight:700,color:BO.cremeD,letterSpacing:"0.06em",textTransform:"uppercase",display:"block",marginBottom:5}}>Prestation souhaitée</label>
                <select value={form.prestation} onChange={e=>setForm({...form,prestation:e.target.value})} style={{width:"100%",background:"rgba(255,255,255,.06)",border:"1px solid "+(BO.line),borderRadius:10,padding:"9px 12px",color:BO.creme,fontSize:13,outline:"none",fontFamily:SA,boxSizing:"border-box"}}>
                  {PRESTATIONS_BO_DETAIL.map(p=><option key={p.nom} value={p.nom}>{p.nom}</option>)}
                </select>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14}}>
                <div>
                  <label style={{fontSize:11,fontWeight:700,color:BO.cremeD,letterSpacing:"0.06em",textTransform:"uppercase",display:"block",marginBottom:5}}>Date souhaitée</label>
                  <input type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})} style={{width:"100%",background:"rgba(255,255,255,.06)",border:"1px solid "+(BO.line),borderRadius:10,padding:"9px 12px",color:BO.creme,fontSize:13,outline:"none",fontFamily:SA,boxSizing:"border-box"}}/>
                </div>
                <div>
                  <label style={{fontSize:11,fontWeight:700,color:BO.cremeD,letterSpacing:"0.06em",textTransform:"uppercase",display:"block",marginBottom:5}}>Heure</label>
                  <select value={form.heure} onChange={e=>setForm({...form,heure:e.target.value})} style={{width:"100%",background:"rgba(255,255,255,.06)",border:"1px solid "+(BO.line),borderRadius:10,padding:"9px 12px",color:BO.creme,fontSize:13,outline:"none",fontFamily:SA,boxSizing:"border-box"}}>
                    {["8h00","9h00","10h00","11h00","13h00","14h00","15h00","16h00","17h00"].map(h=><option key={h}>{h}</option>)}
                  </select>
                </div>
              </div>
              <div style={{marginBottom:16}}>
                <label style={{fontSize:11,fontWeight:700,color:BO.cremeD,letterSpacing:"0.06em",textTransform:"uppercase",display:"block",marginBottom:5}}>Téléphone / WhatsApp</label>
                <input value={form.tel} onChange={e=>setForm({...form,tel:e.target.value})} placeholder="+594..." style={{width:"100%",background:"rgba(255,255,255,.06)",border:"1px solid "+(BO.line),borderRadius:10,padding:"9px 12px",color:BO.creme,fontSize:13,outline:"none",fontFamily:SA,boxSizing:"border-box"}}/>
              </div>
              {!estMineur(user?.date_naissance) && <label style={{display:"flex",gap:8,alignItems:"center",fontSize:13,color:BO.creme,marginBottom:14}}>
                <input type="checkbox" checked={form.pourMineur} onChange={e=>setForm({...form,pourMineur:e.target.checked})} style={{width:20,height:20}}/>
                Ce soin est pour une personne mineure
              </label>}
              {regleRdv.bloque && <div role="alert" style={{fontSize:13,color:"#e07a7a",background:"rgba(224,68,68,0.1)",border:"1px solid rgba(224,68,68,0.3)",borderRadius:10,padding:"10px 12px",marginBottom:14}}>🔒 {regleRdv.message} Choisissez un autre soin.</div>}
              {regleRdv.parental && <div style={{border:"1px solid "+BO.or,borderRadius:12,padding:12,marginBottom:16}}>
                <div style={{fontSize:13,color:BO.or,fontWeight:700,marginBottom:8}}>Accord du représentant légal obligatoire</div>
                <label style={{fontSize:11,fontWeight:700,color:BO.cremeD,display:"block",marginBottom:5}} htmlFor="od-parent-nom">Nom et prénom du représentant légal</label>
                <input id="od-parent-nom" value={form.parentNom} onChange={e=>setForm({...form,parentNom:e.target.value})} style={{width:"100%",boxSizing:"border-box",background:"rgba(255,255,255,.06)",border:"1px solid "+(BO.line),borderRadius:10,padding:"9px 12px",color:BO.creme,fontSize:16,marginBottom:10}}/>
                <label style={{fontSize:11,fontWeight:700,color:BO.cremeD,display:"block",marginBottom:5}} htmlFor="od-parent-lien">Lien avec la personne mineure</label>
                <select id="od-parent-lien" value={form.parentLien} onChange={e=>setForm({...form,parentLien:e.target.value})} style={{width:"100%",background:"rgba(255,255,255,.06)",border:"1px solid "+(BO.line),borderRadius:10,padding:"9px 12px",color:BO.creme,fontSize:16,marginBottom:10}}>
                  <option value="">Choisir…</option><option>Mère</option><option>Père</option><option>Tuteur ou tutrice légal(e)</option>
                </select>
                <label style={{display:"flex",gap:8,alignItems:"flex-start",fontSize:13,color:BO.creme,lineHeight:1.45}}>
                  <input type="checkbox" checked={form.parentAccord} onChange={e=>setForm({...form,parentAccord:e.target.checked})} style={{width:20,height:20,flexShrink:0}}/>
                  Je suis le représentant légal et j'autorise ce soin. J'ai été informé(e) des précautions (test d'allergie préalable pour les colles et teintures).
                </label>
                <div style={{fontSize:11,color:BO.cremeD,marginTop:8}}>L'accord sera vérifié en personne le jour du rendez-vous.</div>
              </div>}
              {ENV.SQUARE_BOOKING ? (
                <OBtn v="primary" sz="md" full onClick={() => window.open(ENV.SQUARE_BOOKING,"_blank")}>
                  📅 Réserver en ligne (planning)
                </OBtn>
              ) : (
                <OBtn v="primary" sz="md" full disabled={!form.nom.trim() || rdvEnvoi || regleRdv.bloque || !accordParentalComplet} onClick={async () => {
                  if (regleRdv.bloque || !accordParentalComplet) return;
                  const accordTexte = regleRdv.parental ? (form.pourMineur ? "Soin pour une personne mineure — " : "")+"Accord parental : "+form.parentNom.trim()+" ("+form.parentLien+"), donné dans l'application le "+new Date().toLocaleString("fr-FR") : "";
                  setRdvEnvoi(true);
                  let rdvRef = "";
                  try { rdvRef = await genererReference("BO"); }
                  catch(e) { alert(e.message); setRdvEnvoi(false); return; }
                  // Créer dans bellaia_commandes
                  const res = await sbPost("bellaia_commandes", {
                    bu:"ODYSSEE", reference:rdvRef,
                    client_nom:form.nom, client_tel:form.tel||null,
                    statut:"BROUILLON", total:0,
                    date_commande:new Date().toISOString().split("T")[0],
                    date_livraison:form.date,
                    notes:form.heure+" — "+form.prestation+(accordTexte?" — "+accordTexte:""),
                    lignes:JSON.stringify([{libelle:form.prestation,qte:1,prixUnitaire:0,total:0}]),
                  });
                  if (!res.ok) {
                    alert("Impossible d'enregistrer le RDV. "+( res.error||"Réessayez."));
                    setRdvEnvoi(false); return;
                  }
                  // GED auto-save
                  gedAutoSave({titre:"RDV "+rdvRef+" — "+form.nom, module:"ODYSSEE",
                    categorie:"bon_commande", reference:rdvRef, clientNom:form.nom,
                  }).catch(e=>console.warn('[Bellaïa][GED]',e.message));
                  // Notification interne → fondatrice alertée d'une nouvelle demande
                  creerNotification({
                    pole:"ODYSSEE", type:"nouvelle_demande",
                    titre:"Nouveau RDV Odyssée — "+form.prestation,
                    message:"Client : "+form.nom+(form.tel?" · Tél : "+form.tel:"")+"\nSoin : "+form.prestation+"\nDate : "+fmt(form.date)+" à "+form.heure+"\nRéférence : "+rdvRef+(accordTexte?"\n"+accordTexte:""),
                    canal:"interne", sourceTable:"bellaia_commandes", sourceId:rdvRef, pushFondatrice:true,
                  }).catch(e=>console.warn("[Bellaïa][non-bloquant]",e.message));
                  // WA avec référence
                  const msg="Bonjour, je souhaite prendre rendez-vous 💅\nRéf : "+rdvRef+"\nSoin : "+form.prestation+"\nDate : "+fmt(form.date)+" à "+form.heure+"\nPrénom : "+form.nom+(form.tel?"\nTél : "+form.tel:"");
                  window.open(WA(msg),"_blank");
                  setRdvSucces(rdvRef);
                  setRdvEnvoi(false);
                }}>
                  {rdvEnvoi ? "Envoi…" : "💬 Envoyer ma demande via WhatsApp"}
                </OBtn>
              )}
              <p style={{textAlign:"center",fontSize:10,color:BO.cremeD,marginTop:8}}>Confirmation rapide · Acompte possible</p>
            </OCard>
            <OCard style={{padding:"12px 14px"}}>
              <div style={{fontSize:12,fontWeight:700,color:BO.creme,marginBottom:6}}>📍 Nous trouver</div>
              <div style={{fontSize:11,color:BO.cremeD,lineHeight:1.8}}>{ENV.ADRESSE}<br/><br/>{ENV.VILLE}, {ENV.PAYS}</div>
            </OCard>
          </div>
        )}

        {/* ── GALERIE ── */}
        {page === "galerie" && (
          <div style={{display:"flex",flexDirection:"column",gap:11}}>
            <h2 style={{fontFamily:FS,fontSize:18,color:BO.or,margin:0}}>Galerie Avant / Après</h2>
            <p style={{fontSize:12,color:BO.cremeD,margin:0,lineHeight:1.7}}>Découvrez les transformations réalisées par Bella'Odyssée.</p>
            {[
              {presta:"Extensions de cils",avant:"Cils courts et clairsemés",apres:"Volume russe — regard magnétique"},
              {presta:"Browlift",avant:"Sourcils non dessinés",apres:"Arc parfait et regard ouvert"},
              {presta:"Blanchiment dentaire",avant:"Dents jaunies par le café",apres:"Sourire 3 teintes plus clair"},
              {presta:"Lashlift",avant:"Cils naturels tombants",apres:"Cils recourbés et allongés"},
            ].map((g,i) => (
              <OCard key={i} accent style={{padding:"12px 14px"}}>
                <div style={{fontFamily:FS,fontSize:12,fontWeight:700,color:BO.or,marginBottom:9}}>💅 {g.presta}</div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                  {[{l:"Avant",v:g.avant,c:"rgba(180,80,80,0.2)"},{l:"Après",v:g.apres,c:"rgba(80,180,120,0.2)"}].map(x=>(
                    <div key={x.l} style={{background:x.c,borderRadius:9,padding:"10px",textAlign:"center",border:"1px solid "+(x.l==="Avant"?BO.rouge||"#e84444":"rgba(80,180,120,0.3)")}}>
                      <div style={{fontSize:9,fontWeight:800,color:x.l==="Avant"?"#f4a0a0":"#80e0a0",marginBottom:4,letterSpacing:"0.08em"}}>{x.l.toUpperCase()}</div>
                      <div style={{fontSize:11,color:BO.creme,lineHeight:1.5}}>{x.v}</div>
                    </div>
                  ))}
                </div>
              </OCard>
            ))}
            <OBtn v="primary" sz="md" full onClick={() => setPage("rdv")}>📅 Réserver mon soin →</OBtn>
          </div>
        )}

        {/* ── BOUTIQUE (espace vente) ── */}
        {page === "boutique" && (
          <div style={{display:"flex",flexDirection:"column",gap:11}}>
            <h2 style={{fontFamily:FS,fontSize:18,color:BO.or,margin:0}}>Notre Boutique</h2>
            <p style={{fontSize:12,color:BO.cremeD,margin:0,lineHeight:1.7}}>Parfums et produits sélectionnés par Bella'Odyssée.</p>
            {produitsVente.length === 0 && (
              <div style={{textAlign:"center",padding:"32px 16px",color:BO.cremeD,fontSize:12,fontStyle:"italic"}}>La boutique se prépare — les premiers articles arrivent bientôt.</div>
            )}
            {produitsVente.map(p => (
              <OCard key={p.id} accent style={{padding:"12px 14px"}}>
                <div style={{display:"flex",gap:12,alignItems:"center"}}>
                  <div style={{fontSize:28,flexShrink:0}}>🌸</div>
                  <div style={{flex:1}}>
                    <div style={{fontFamily:FS,fontSize:14,fontWeight:700,color:BO.creme,marginBottom:2}}>{p.nom}</div>
                    {p.categorie && <div style={{fontSize:10,color:BO.cremeD,marginBottom:6}}>{p.categorie}</div>}
                    <div style={{fontSize:13,fontWeight:700,color:BO.or}}>{p.prix_vente != null ? Number(p.prix_vente).toFixed(2).replace(".",",")+" €" : "Prix à venir"}</div>
                  </div>
                  <OBtn v="primary" sz="sm" disabled={commandeVenteLoading===p.id} onClick={() => commanderProduitVente(p)}>{commandeVenteLoading===p.id ? "…" : "Commander"}</OBtn>
                </div>
              </OCard>
            ))}
          </div>
        )}

        {/* ── CONTACT ── */}
        {page === "contact" && (
          <div style={{display:"flex",flexDirection:"column",gap:11}}>
            <h2 style={{fontFamily:FS,fontSize:18,color:BO.or,margin:0}}>Contact</h2>
            {[
              {ico:"💬",t:"WhatsApp",v:ENV.TEL,action:()=>window.open(WA(),"_blank"),cta:"Envoyer un message"},
              {ico:"📧",t:"E-mail",v:ENV.EMAIL,action:()=>window.open("mailto:"+(ENV.EMAIL),"_blank"),cta:"Envoyer un e-mail"},
              {ico:"📍",t:"Adresse",v:(ENV.ADRESSE)+"\\n"+(ENV.VILLE)+", "+(ENV.PAYS),action:null,cta:null},
            ].map(c => (
              <OCard key={c.t} style={{padding:"14px 16px"}}>
                <div style={{display:"flex",gap:12,alignItems:"flex-start"}}>
                  <div style={{fontSize:24,flexShrink:0}}>{c.ico}</div>
                  <div style={{flex:1}}>
                    <div style={{fontFamily:FS,fontSize:12,fontWeight:700,color:BO.or,marginBottom:4}}>{c.t}</div>
                    <div style={{fontSize:12,color:BO.cremeD,lineHeight:1.7,whiteSpace:"pre-wrap",marginBottom:c.action?10:0}}>{c.v}</div>
                    {c.action && <OBtn v="primary" sz="sm" onClick={c.action}>{c.cta}</OBtn>}
                  </div>
                </div>
              </OCard>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// ── PLACEHOLDER UNIVERS (Events, Food, Vilo, Éditions, MTP)
// ═══════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════
// PORTAIL CLIENT VILO'ASSISTANCE
// ═══════════════════════════════════════════════════════════
function ClientVilo({ user, onBack }: any) {
  const [page,     setPage]     = React.useState("accueil");
  const [form,     setForm]     = React.useState({type:"Aide ménagère", adresse:"", date:"", heure:"", detail:""});
  const [envoi,    setEnvoi]    = React.useState(false);
  const [succes,   setSucces]   = React.useState(null);
  const [demandes, setDemandes] = React.useState([]);

  const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

  React.useEffect(() => {
    let actif = true;
    const charger = async () => {
      if (!SB_URL) return;
      try {
        const token = await getTokenAsync();
        const r = await fetch(`${SB_URL}/rest/v1/bellaia_commandes?bu=eq.VILO&client_nom=ilike.*${encodeURIComponent(user?.prenom||"")}*&order=created_at.desc&limit=10`, {
          headers:{ apikey:SB_KEY, Authorization:"Bearer "+token }
        });
        const d = r.ok ? await r.json() : [];
        if (actif) setDemandes(Array.isArray(d) ? d : []);
      } catch(e) { console.warn('[Bellaïa][chargement]', e.message); }
    };
    charger();
    return () => { actif = false; };
  }, []);

  const TYPES = ["Aide ménagère","Garde d'enfants","Assistance administrative","Courses","Accompagnement médical","Carte numérique simple","Carte personnalisée premium","Classement & organisation de documents","Modification / correction de document","Service express (moins de 24h)","Faire-part / invitation digitale","Flyer / carte de visite","Suivi de dossier simple","Prestation sur mesure","Autre"];
  // Prix de caisse SumUp réels (export du 12/11) — null = variable, toujours sur devis.
  const PRIX_VILO = {
    "Carte numérique simple": 15,
    "Carte personnalisée premium": 25,
    "Classement & organisation de documents": 25,
    "Modification / correction de document": 10,
    "Service express (moins de 24h)": 10,
    "Faire-part / invitation digitale": null,
    "Flyer / carte de visite": null,
    "Suivi de dossier simple": null,
    "Prestation sur mesure": null,
  };
  const fmtPrixVilo = (nom) => {
    const p = PRIX_VILO[nom];
    if (p === undefined) return null;
    return p === null ? "Sur devis" : (nom === "Classement & organisation de documents" ? p+"€/h" : p+"€");
  };
  const STATUTS_COL = { BROUILLON:"#60a5fa", COMMANDE:"#22c55e", PRODUCTION:"#fb923c", LIVRE:"#a855f7", ANNULE:"#f87171" };

  const envoyerDemande = async () => {
    if (!form.type || !form.date) return;
    setEnvoi(true);
    const ref = await genererReference("VILO");
    let saved = false;
    try {
      const r = await fetch(`${SB_URL}/rest/v1/bellaia_commandes`, {
        method:"POST",
        headers:{ apikey:SB_KEY, Authorization:"Bearer "+(await getTokenAsync()), "Content-Type":"application/json", Prefer:"return=representation" },
        body: JSON.stringify({ bu:"VILO", reference:ref, client_nom:[user?.prenom,user?.nom].filter(Boolean).join(" ")||"Client",
          statut:"BROUILLON", total:0, date_livraison:form.date,
          notes:`${form.heure||""} — ${form.type}${form.adresse?" — "+form.adresse:""}${form.detail?" — "+form.detail:""}` })
      });
      saved = r.ok;
      if (saved) {
        gedAutoSave({titre:"Demande "+ref+" — "+([user?.prenom,user?.nom].filter(Boolean).join(" ")||"Client"),
          module:"VILO", categorie:"bon_commande", reference:ref,
          clientNom:[user?.prenom,user?.nom].filter(Boolean).join(" ")||"Client",
        }).catch(e=>console.warn('[Bellaïa][GED]',e.message));
      }
    } catch {}
    // Notification interne → fondatrice alertée d'une nouvelle demande
    creerNotification({
      pole:"VILO", type:"nouvelle_demande",
      titre:"Nouvelle demande Vilo'Assistance — "+form.type,
      message:"Client : "+([user?.prenom,user?.nom].filter(Boolean).join(" ")||"Client")+"\nService : "+form.type+"\nDate : "+form.date+(form.heure?" à "+form.heure:"")+(fmtPrixVilo(form.type)?"\nTarif indicatif : "+fmtPrixVilo(form.type):"")+"\nRéférence : "+ref,
      canal:"interne", sourceTable:"bellaia_commandes", sourceId:ref, pushFondatrice:true,
    }).catch(e=>console.warn("[Bellaïa][non-bloquant]",e.message));
    const msg = `Bonjour 🤝\n\nDemande Vilo'Assistance (Réf: ${ref})\nService : ${form.type}\nDate : ${form.date}${form.heure?" à "+form.heure:""}${form.adresse?"\nAdresse : "+form.adresse:""}${form.detail?"\nDétail : "+form.detail:""}\n\nMerci`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
    setSucces(ref);
    setEnvoi(false);
  };

  const inp2: React.CSSProperties = { background:"rgba(255,255,255,0.07)", border:"1px solid rgba(29,78,216,0.3)", borderRadius:8, padding:"8px 10px", color:"#fff", fontSize:12, fontFamily:SA, outline:"none", width:"100%", boxSizing:"border-box" };
  const acc  = "#1d4ed8";

  return (
    <div style={{display:"flex",flexDirection:"column",height:"100dvh",paddingTop:"var(--bellaia-haut, env(safe-area-inset-top, 0px))",paddingBottom:"var(--bellaia-bas, env(safe-area-inset-bottom, 0px))",boxSizing:"border-box",background:"radial-gradient(ellipse at 20% 0%,#0d1a3a,"+B.night+" 65%)",fontFamily:SA,color:B.cream}}>
      <div style={{padding:"10px 14px",borderBottom:"1px solid rgba(29,78,216,0.2)",display:"flex",justifyContent:"space-between",alignItems:"center",background:"rgba(0,0,0,0.3)",flexShrink:0}}>
        <div style={{display:"flex",alignItems:"center",gap:7}}>
          <img src="/branding/vilo-assistance-logo-400.webp" alt="" style={{width:26,height:26,borderRadius:"50%",objectFit:"cover"}}/>
          <div style={{fontFamily:FS,fontSize:14,color:"#93c5fd"}}>Vilo'Assistance</div>
        </div>
        <button onClick={onBack} style={{background:"none",border:"1px solid rgba(255,255,255,0.15)",borderRadius:8,padding:"8px 14px",minHeight:44,color:B.muted,cursor:"pointer",fontSize:13,fontFamily:SA}}>‹ Portail</button>
      </div>
      <div style={{display:"flex",justifyContent:"space-around",padding:"7px 12px",borderBottom:"1px solid rgba(29,78,216,0.15)",background:"rgba(0,0,0,0.15)",flexShrink:0}}>
        {[["accueil","🏠","Accueil"],["demande","📋","Ma demande"],["suivi","📦","Suivi"],["contact","💬","Contact"]].map(([id,ico,l])=>(
          <button key={id} onClick={()=>setPage(id)} style={{background:"none",border:"none",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:2,padding:"4px 8px",borderBottom:page===id?"2px solid #93c5fd":"2px solid transparent"}}>
            <span style={{fontSize:16}}>{ico}</span>
            <span style={{fontSize:8,color:page===id?"#93c5fd":B.muted,fontWeight:700}}>{l}</span>
          </button>
        ))}
      </div>
      <div style={{flex:1,overflowY:"auto",padding:"16px 14px 24px"}}>

        {page==="accueil" && (
          <div style={{display:"flex",flexDirection:"column",gap:12}}>
            <div style={{fontFamily:FS,fontSize:18,color:"#fff",marginBottom:4}}>Bienvenue{user?.prenom?", "+user.prenom:""}</div>
            <div style={{fontSize:12,color:B.muted,marginBottom:8}}>Vilo'Assistance · Services à domicile & accompagnement</div>
            {[
              {ico:"🏠",nom:"Aide ménagère",desc:"Nettoyage, repassage, entretien"},
              {ico:"👶",nom:"Garde d'enfants",desc:"Babysitting, accompagnement scolaire"},
              {ico:"📋",nom:"Assistance administrative",desc:"Démarches, courriers, dossiers"},
              {ico:"🛒",nom:"Courses",desc:"Achats et livraison à domicile"},
              {ico:"🏥",nom:"Accompagnement médical",desc:"Transport, rendez-vous médicaux"},
            ].map(s=>(
              <div key={s.nom} onClick={()=>{setForm(f=>({...f,type:s.nom}));setPage("demande");}} style={{background:"rgba(29,78,216,0.08)",border:"1px solid rgba(29,78,216,0.2)",borderRadius:12,padding:"12px 14px",cursor:"pointer",display:"flex",gap:12,alignItems:"center"}}>
                <span style={{fontSize:22,flexShrink:0}}>{s.ico}</span>
                <div>
                  <div style={{fontSize:13,fontWeight:700,color:"#fff"}}>{s.nom}</div>
                  <div style={{fontSize:11,color:B.muted}}>{s.desc}</div>
                </div>
                <span style={{marginLeft:"auto",color:"rgba(147,197,253,0.5)",fontSize:16}}>›</span>
              </div>
            ))}

            <div style={{fontSize:11,color:"#93c5fd",fontWeight:700,letterSpacing:"0.08em",textTransform:"uppercase",marginTop:10,marginBottom:2}}>Aide administrative</div>
            {[
              {ico:"💳",nom:"Carte numérique simple",desc:"Carte digitale anniversaire, invitation, message personnalisé"},
              {ico:"✨",nom:"Carte personnalisée premium",desc:"Design sur mesure, personnalisation avancée"},
              {ico:"🗂",nom:"Classement & organisation de documents",desc:"Tri et organisation de vos documents"},
              {ico:"✏️",nom:"Modification / correction de document",desc:"Correction ou modification d'un document existant"},
              {ico:"⚡",nom:"Service express (moins de 24h)",desc:"Traitement prioritaire de votre demande"},
              {ico:"💌",nom:"Faire-part / invitation digitale",desc:"Mariage, naissance, événement"},
              {ico:"📇",nom:"Flyer / carte de visite",desc:"Supports de communication professionnels"},
              {ico:"📁",nom:"Suivi de dossier simple",desc:"CAF, Pôle emploi, logement, etc."},
              {ico:"🎯",nom:"Prestation sur mesure",desc:"Service adapté à vos besoins spécifiques"},
            ].map(s=>(
              <div key={s.nom} onClick={()=>{setForm(f=>({...f,type:s.nom}));setPage("demande");}} style={{background:"rgba(29,78,216,0.08)",border:"1px solid rgba(29,78,216,0.2)",borderRadius:12,padding:"12px 14px",cursor:"pointer",display:"flex",gap:12,alignItems:"center"}}>
                <span style={{fontSize:22,flexShrink:0}}>{s.ico}</span>
                <div>
                  <div style={{fontSize:13,fontWeight:700,color:"#fff"}}>{s.nom}</div>
                  <div style={{fontSize:11,color:B.muted}}>{s.desc}</div>
                </div>
                <span style={{marginLeft:"auto",flexShrink:0,fontSize:11,fontWeight:700,color:PRIX_VILO[s.nom]?"#93c5fd":B.muted}}>{fmtPrixVilo(s.nom)}</span>
              </div>
            ))}
          </div>
        )}

        {page==="demande" && !succes && (
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <div style={{fontFamily:FS,fontSize:16,color:"#fff",marginBottom:4}}>Nouvelle demande</div>
            <div style={{display:"flex",flexDirection:"column",gap:4}}>
              <label style={{fontSize:10,color:B.muted}}>Type de service</label>
              <select value={form.type} onChange={e=>setForm(f=>({...f,type:e.target.value}))} style={{...inp2,background:"#0d1a3a"}}>
                {TYPES.map(t=><option key={t} value={t}>{t}</option>)}
              </select>
              {fmtPrixVilo(form.type) && <div style={{fontSize:11,color:"#93c5fd",fontWeight:700}}>Tarif indicatif : {fmtPrixVilo(form.type)}</div>}
            </div>
            {[["Adresse","adresse","text","Ex: 12 rue des Flamboyants, Sinnamary"],["Date souhaitée","date","date",""],["Heure","heure","time",""]].map(([l,k,t,ph])=>(
              <div key={k} style={{display:"flex",flexDirection:"column",gap:4}}>
                <label style={{fontSize:10,color:B.muted}}>{l}</label>
                <input type={t} placeholder={ph} value={(form)[k]||""} onChange={e=>setForm(f=>({...f,[k]:e.target.value}))} style={inp2}/>
              </div>
            ))}
            <div style={{display:"flex",flexDirection:"column",gap:4}}>
              <label style={{fontSize:10,color:B.muted}}>Détails de la demande</label>
              <textarea rows={3} value={form.detail} onChange={e=>setForm(f=>({...f,detail:e.target.value}))} style={{...inp2,resize:"vertical"}} placeholder="Précisez vos besoins…"/>
            </div>
            <button onClick={envoyerDemande} disabled={envoi||!form.date} style={{background:"linear-gradient(135deg,"+acc+",#1e40af)",border:"none",borderRadius:12,padding:"13px",color:"#fff",fontWeight:700,fontSize:13,cursor:(!form.date||envoi)?"not-allowed":"pointer",opacity:(!form.date||envoi)?0.6:1,fontFamily:SA}}>
              {envoi?"Envoi…":"✅ Envoyer ma demande"}
            </button>
          </div>
        )}

        {page==="demande" && succes && (
          <div style={{textAlign:"center",padding:"32px 16px"}}>
            <div style={{fontSize:48,marginBottom:16}}>✅</div>
            <div style={{fontFamily:FS,fontSize:18,color:"#fff",marginBottom:8}}>Demande envoyée !</div>
            <div style={{fontSize:12,color:B.muted,marginBottom:4}}>Référence : <strong style={{color:"#93c5fd"}}>{succes}</strong></div>
            <div style={{fontSize:11,color:B.muted,marginBottom:24}}>Notre équipe vous contactera dans les 24h.</div>
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              <button onClick={()=>{setSucces(null);setForm({type:"Aide ménagère",adresse:"",date:"",heure:"",detail:""});}} style={{background:"rgba(29,78,216,0.2)",border:"1px solid rgba(29,78,216,0.4)",borderRadius:12,padding:"11px",color:"#93c5fd",fontWeight:700,cursor:"pointer",fontFamily:SA}}>+ Nouvelle demande</button>
              <button onClick={()=>setPage("suivi")} style={{background:"transparent",border:"1px solid rgba(255,255,255,0.15)",borderRadius:12,padding:"11px",color:B.muted,cursor:"pointer",fontFamily:SA}}>Voir mon suivi</button>
            </div>
          </div>
        )}

        {page==="suivi" && (
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            <div style={{fontFamily:FS,fontSize:16,color:"#fff",marginBottom:8}}>Mes demandes</div>
            {demandes.length===0&&<div style={{textAlign:"center",padding:"28px",color:B.muted,fontStyle:"italic"}}>Aucune demande enregistrée.</div>}
            {demandes.map(d=>(
              <div key={d.id} style={{background:"rgba(29,78,216,0.08)",border:"1px solid rgba(29,78,216,0.2)",borderRadius:12,padding:"12px 13px"}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                  <div style={{fontSize:12,fontWeight:700,color:"#fff"}}>{d.reference}</div>
                  <span style={{fontSize:9,color:(STATUTS_COL[d.statut]||B.muted),fontWeight:700}}>{d.statut}</span>
                </div>
                <div style={{fontSize:11,color:B.muted}}>{d.notes?.split("—")[1]?.trim()||"Service à domicile"}</div>
                <div style={{fontSize:10,color:"rgba(255,255,255,0.35)",marginTop:3}}>{d.date_livraison||""}</div>
              </div>
            ))}
          </div>
        )}

        {page==="contact" && (
          <div style={{display:"flex",flexDirection:"column",gap:12,paddingTop:8}}>
            <div style={{fontFamily:FS,fontSize:16,color:"#fff",marginBottom:4}}>Nous contacter</div>
            {[
              {ico:"💬",label:"WhatsApp",desc:"Réponse rapide 7j/7",onClick:()=>window.open(WA("Bonjour, je souhaite des informations sur Vilo'Assistance"),"_blank")},
              {ico:"📧",label:"Email",desc:"contact@bellastudio.fr",onClick:()=>window.open("mailto:contact@bellastudio.fr")},
            ].map(c=>(
              <button key={c.label} onClick={c.onClick} style={{background:"rgba(29,78,216,0.1)",border:"1px solid rgba(29,78,216,0.25)",borderRadius:12,padding:"14px",display:"flex",gap:12,alignItems:"center",cursor:"pointer",textAlign:"left",width:"100%"}}>
                <span style={{fontSize:24}}>{c.ico}</span>
                <div>
                  <div style={{fontSize:13,fontWeight:700,color:"#fff"}}>{c.label}</div>
                  <div style={{fontSize:11,color:B.muted}}>{c.desc}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// PORTAIL CLIENT BELLA'STUDIO ÉDITIONS
// ═══════════════════════════════════════════════════════════
function ClientEditions({ user, onBack }: any) {
  const [page,    setPage]    = React.useState("catalogue");
  const [commandes,setCommandes]=React.useState([]);
  const acc = "#6366f1";

  const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

  React.useEffect(() => {
    let actif = true;
    const charger = async () => {
      if (!SB_URL) return;
      try {
        const token = await getTokenAsync();
        const r = await fetch(`${SB_URL}/rest/v1/bellaia_commandes?bu=eq.EDITIONS&order=created_at.desc&limit=10`, {
          headers:{ apikey:SB_KEY, Authorization:"Bearer "+token }
        });
        const d = r.ok ? await r.json() : [];
        if (actif) setCommandes(Array.isArray(d) ? d : []);
      } catch(e) { console.warn('[Bellaïa][chargement]', e.message); }
    };
    charger();
    return () => { actif = false; };
  }, []);

  const CATALOGUE = [
    {ico:"📖",titre:"Ebook Bellaïa — Gestion d'activité",cat:"Ebook",prix:14.90,desc:"Guide complet pour gérer votre activité créative au quotidien.",pages:85},
    {ico:"🎓",titre:"Formation — Création de contenu",cat:"Formation",prix:29.90,desc:"5 modules pour créer du contenu engageant sur les réseaux sociaux.",modules:5},
    {ico:"📋",titre:"Pack Modèles Business",cat:"Template",prix:9.90,desc:"10 modèles professionnels : devis, factures, contrats.",pages:10},
    {ico:"🎙",titre:"Podcast — Entrepreneur en Guyane",cat:"Audio",prix:0,desc:"Série de 8 épisodes sur l'entrepreneuriat en Guyane. Gratuit.",modules:8},
    {ico:"📚",titre:"Guide — Réseaux sociaux Antilles-Guyane",cat:"Ebook",prix:19.90,desc:"Stratégie adaptée au marché des Antilles-Guyane.",pages:65},
  ];

  const acheter = (p) => {
    // GED auto-save — non bloquant
    gedAutoSave({titre:"Achat Éditions — "+p.titre, module:"EDITIONS",
      categorie:"bon_commande", clientNom:[user?.prenom,user?.nom].filter(Boolean).join(" ")||"Client"
    }).catch(e=>console.warn("[GED]",e.message));
    if (p.prix===0) {
      window.open(WA(`Bonjour, je souhaite accéder gratuitement à : ${p.titre}`), "_blank");
    } else {
      window.open(WA(`Bonjour, je souhaite acheter : ${p.titre} — ${p.prix}€`), "_blank");
    }
  };

  return (
    <div style={{display:"flex",flexDirection:"column",height:"100dvh",paddingTop:"var(--bellaia-haut, env(safe-area-inset-top, 0px))",paddingBottom:"var(--bellaia-bas, env(safe-area-inset-bottom, 0px))",boxSizing:"border-box",background:"radial-gradient(ellipse at 20% 0%,#1e1b4b,"+B.night+" 65%)",fontFamily:SA,color:B.cream}}>
      <div style={{padding:"10px 14px",borderBottom:"1px solid rgba(99,102,241,0.2)",display:"flex",justifyContent:"space-between",alignItems:"center",background:"rgba(0,0,0,0.3)",flexShrink:0}}>
        <div style={{fontFamily:FS,fontSize:14,color:"#a5b4fc"}}>📚 Bella'Studio Éditions</div>
        <button onClick={onBack} style={{background:"none",border:"1px solid rgba(255,255,255,0.15)",borderRadius:8,padding:"8px 14px",minHeight:44,color:B.muted,cursor:"pointer",fontSize:13,fontFamily:SA}}>‹ Portail</button>
      </div>
      <div style={{display:"flex",justifyContent:"space-around",padding:"7px 12px",borderBottom:"1px solid rgba(99,102,241,0.15)",background:"rgba(0,0,0,0.15)",flexShrink:0}}>
        {[["catalogue","📚","Catalogue"],["commandes","📦","Mes achats"],["contact","💬","Contact"]].map(([id,ico,l])=>(
          <button key={id} onClick={()=>setPage(id)} style={{background:"none",border:"none",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:2,padding:"4px 8px",borderBottom:page===id?"2px solid #a5b4fc":"2px solid transparent"}}>
            <span style={{fontSize:16}}>{ico}</span>
            <span style={{fontSize:8,color:page===id?"#a5b4fc":B.muted,fontWeight:700}}>{l}</span>
          </button>
        ))}
      </div>
      <div style={{flex:1,overflowY:"auto",padding:"16px 14px 24px"}}>
        {page==="catalogue" && (
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <div style={{fontFamily:FS,fontSize:16,color:"#fff",marginBottom:8}}>Notre catalogue</div>
            {CATALOGUE.map(p=>(
              <div key={p.titre} style={{background:"rgba(99,102,241,0.08)",border:"1px solid rgba(99,102,241,0.2)",borderRadius:13,padding:"13px 14px"}}>
                <div style={{display:"flex",gap:10,marginBottom:8}}>
                  <span style={{fontSize:26,flexShrink:0}}>{p.ico}</span>
                  <div style={{flex:1}}>
                    <div style={{fontSize:13,fontWeight:700,color:"#fff"}}>{p.titre}</div>
                    <div style={{fontSize:10,color:"#a5b4fc",marginTop:1}}>{p.cat}{p.pages?" · "+p.pages+" pages":""}{p.modules?" · "+p.modules+" modules":""}</div>
                    <div style={{fontSize:11,color:B.muted,marginTop:4,lineHeight:1.5}}>{p.desc}</div>
                  </div>
                </div>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <div style={{fontSize:16,fontWeight:700,color:p.prix===0?"#22c55e":"#c9a96e"}}>
                    {p.prix===0?"Gratuit":p.prix.toFixed(2).replace(".",",")+" €"}
                  </div>
                  <button onClick={()=>acheter(p)} style={{background:"linear-gradient(135deg,"+acc+",#4f46e5)",border:"none",borderRadius:9,padding:"8px 14px",color:"#fff",fontWeight:700,fontSize:12,cursor:"pointer",fontFamily:SA}}>
                    {p.prix===0?"📥 Obtenir":"🛒 Acheter"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        {page==="commandes" && (
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            <div style={{fontFamily:FS,fontSize:16,color:"#fff",marginBottom:8}}>Mes achats</div>
            {commandes.length===0&&<div style={{textAlign:"center",padding:"28px",color:B.muted,fontStyle:"italic"}}>Aucun achat enregistré.{" "}
              <button onClick={()=>setPage("catalogue")} style={{background:"none",border:"none",color:"#a5b4fc",cursor:"pointer",fontSize:11,fontFamily:SA}}>Voir le catalogue →</button>
            </div>}
            {commandes.map(c=>(
              <div key={c.id} style={{background:"rgba(99,102,241,0.08)",border:"1px solid rgba(99,102,241,0.2)",borderRadius:12,padding:"11px 13px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div>
                  <div style={{fontSize:12,fontWeight:700,color:"#fff"}}>{c.reference}</div>
                  <div style={{fontSize:10,color:B.muted}}>{c.notes?.slice(0,40)||"Achat Éditions"}</div>
                </div>
                <div style={{fontSize:13,fontWeight:700,color:"#c9a96e"}}>{(c.total||0).toFixed(2).replace(".",",")}€</div>
              </div>
            ))}
          </div>
        )}
        {page==="contact" && (
          <div style={{display:"flex",flexDirection:"column",gap:10,paddingTop:8}}>
            <div style={{fontFamily:FS,fontSize:16,color:"#fff",marginBottom:4}}>Support & Questions</div>
            <button onClick={()=>window.open(WA("Bonjour, j'ai une question sur Bella'Studio Éditions"),"_blank")} style={{background:"rgba(99,102,241,0.12)",border:"1px solid rgba(99,102,241,0.3)",borderRadius:12,padding:"14px",display:"flex",gap:12,alignItems:"center",cursor:"pointer",textAlign:"left",width:"100%"}}>
              <span style={{fontSize:24}}>💬</span><div><div style={{fontSize:13,fontWeight:700,color:"#fff"}}>WhatsApp</div><div style={{fontSize:11,color:B.muted}}>Questions, accès fichiers, support</div></div>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// PORTAIL CLIENT MO TI-PÉYI
// ═══════════════════════════════════════════════════════════
// Histoires du soir (espace familles) — module chargé à la demande
function HistoiresClientLazy() {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => { import("../modules/histoires/HistoiresClient").then(m => setComp(() => m.default)).catch(e => rechargerSiVersionObsolete(e, "HistoiresClient")); }, []);
  return Comp ? <Comp/> : <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:30,fontSize:12}}>Chargement…</div>;
}

// Mo Ti-Péyi : les 5 articles ci-dessous ne sont PAS dans le catalogue validé (aucune fiche en base, tarifs non validés
// par la fondatrice le 23/11). Ils restent présentés sans prix ni commande jusqu'à leur intégration au vrai catalogue.
const MTP_CATALOGUE_VALIDE = false;
function ClientMoTiPeyi({ user, onBack }: any) {
  const [page,     setPage]     = React.useState("catalogue");
  const [commandes,setCommandes]= React.useState([]);
  const [modal,    setModal]    = React.useState(null);
  const [form,     setForm]     = React.useState({clientNom:[user?.prenom,user?.nom].filter(Boolean).join(" ")||"",clientTel:"",produit:"",qte:1,prix:0,date:""});
  const [succes,   setSucces]   = React.useState(null);
  const acc = "#22c55e";

  const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

  React.useEffect(()=>{
    let actif = true;
    const charger = async () => {
      if (!SB_URL) return;
      try {
        const token = await getTokenAsync();
        const r = await fetch(`${SB_URL}/rest/v1/bellaia_commandes?bu=eq.MOTIPY&order=created_at.desc&limit=10`,{
          headers:{apikey:SB_KEY,Authorization:"Bearer "+token}
        });
        const d = r.ok ? await r.json() : [];
        if (actif) setCommandes(Array.isArray(d) ? d : []);
      } catch(e){ console.warn('[Bellaïa][chargement]',e.message); }
    };
    charger();
    return () => { actif = false; };
  },[]);

  const PRODUITS = [
    {nom:"Boîte complète Mo Ti-Péyi",desc:"120 cartes pédagogiques · PS à CP · Guyane",prix:29.90,ico:"🎴"},
    {nom:"Pack Démarreur — 30 cartes",desc:"30 cartes essentielles pour découvrir le jeu",prix:12.90,ico:"🌱"},
    {nom:"Extension Familles",desc:"Nouvelles familles de cartes thématiques",prix:14.90,ico:"🃏"},
    {nom:"Fiche pédagogique PDF",desc:"Guide enseignant · Progressions PS-CP",prix:4.90,ico:"📋"},
    {nom:"Poster A2 — Univers Mo Ti-Péyi",desc:"Affiche illustrée des personnages",prix:9.90,ico:"🖼"},
  ];

  const commander = async () => {
    if (!MTP_CATALOGUE_VALIDE) return;  // aucun produit Mo Ti-Péyi commandable tant que les fiches et tarifs ne sont pas validés
    if (!form.produit || !form.clientNom) return;
    const ref = await genererReference("MTP");
    const total = form.qte * form.prix;
    let saved = false;
    try {
      const r = await fetch(`${SB_URL}/rest/v1/bellaia_commandes`,{
        method:"POST",
        headers:{apikey:SB_KEY,Authorization:"Bearer "+(await getTokenAsync()),"Content-Type":"application/json",Prefer:"return=representation"},
        body:JSON.stringify({bu:"MOTIPY",reference:ref,client_nom:form.clientNom,client_tel:form.clientTel,statut:"BROUILLON",total,date_commande:form.date||new Date().toISOString().split("T")[0],
          lignes:JSON.stringify([{libelle:form.produit,qte:form.qte,prixUnitaire:form.prix,total}])})
      });
      saved = r.ok;
    } catch {}
    // GED auto-save bon de commande — non bloquant
    gedAutoSave({titre:"Commande "+ref+" — "+form.clientNom, module:"MOTIPY",
      categorie:"bon_commande", reference:ref, clientNom:form.clientNom,
    }).catch(e=>console.warn("[GED]",e.message));
    window.open(WA(`Bonjour 🌿\n\nCommande Mo Ti-Péyi (Réf: ${ref})\n${form.produit} × ${form.qte}\nTotal : ${total.toFixed(2).replace(".",",")}€\n\nClient : ${form.clientNom}${form.clientTel?"\nTél : "+form.clientTel:""}\n\nMerci !`), "_blank");
    setSucces(ref);
    setModal(null);
  };

  const inp3: React.CSSProperties = { background:"rgba(255,255,255,0.07)", border:"1px solid rgba(34,197,94,0.2)", borderRadius:8, padding:"8px 10px", color:"#fff", fontSize:12, fontFamily:SA, outline:"none", width:"100%", boxSizing:"border-box" };

  return (
    <div style={{display:"flex",flexDirection:"column",height:"100dvh",paddingTop:"var(--bellaia-haut, env(safe-area-inset-top, 0px))",paddingBottom:"var(--bellaia-bas, env(safe-area-inset-bottom, 0px))",boxSizing:"border-box",background:"radial-gradient(ellipse at 20% 0%,#0b1f0d,"+B.night+" 65%)",fontFamily:SA,color:B.cream}}>
      <div style={{padding:"10px 14px",borderBottom:"1px solid rgba(34,197,94,0.2)",display:"flex",justifyContent:"space-between",alignItems:"center",background:"rgba(0,0,0,0.3)",flexShrink:0}}>
        <div style={{fontFamily:FS,fontSize:14,color:"#4ade80"}}>🌿 Mo Ti-Péyi</div>
        <button onClick={onBack} style={{background:"none",border:"1px solid rgba(255,255,255,0.15)",borderRadius:8,padding:"8px 14px",minHeight:44,color:B.muted,cursor:"pointer",fontSize:13,fontFamily:SA}}>‹ Portail</button>
      </div>
      <div style={{display:"flex",justifyContent:"space-around",padding:"7px 12px",borderBottom:"1px solid rgba(34,197,94,0.15)",background:"rgba(0,0,0,0.15)",flexShrink:0}}>
        {[["catalogue","🃏","Catalogue"],["histoires","🌙","Histoires"],["commandes","📦","Mes commandes"],["projet","🌿","Le projet"],["contact","💬","Contact"]].map(([id,ico,l])=>(
          <button key={id} onClick={()=>setPage(id)} style={{background:"none",border:"none",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:2,padding:"4px 8px",borderBottom:page===id?"2px solid #4ade80":"2px solid transparent"}}>
            <span style={{fontSize:15}}>{ico}</span>
            <span style={{fontSize:11,color:page===id?"#4ade80":B.muted,fontWeight:700}}>{l}</span>
          </button>
        ))}
      </div>
      <div style={{flex:1,overflowY:"auto",padding:"14px 14px 24px"}}>

        {page==="histoires" && <HistoiresClientLazy/>}
        {page==="catalogue" && !succes && (
          <div style={{display:"flex",flexDirection:"column",gap:9}}>
            <div style={{fontFamily:FS,fontSize:16,color:"#fff",marginBottom:6}}>Nos produits</div>
            {PRODUITS.map(p=>(
              <div key={p.nom} style={{background:"rgba(34,197,94,0.07)",border:"1px solid rgba(34,197,94,0.18)",borderRadius:13,padding:"12px 13px"}}>
                <div style={{display:"flex",gap:10,marginBottom:8}}>
                  <span style={{fontSize:24,flexShrink:0}}>{p.ico}</span>
                  <div style={{flex:1}}>
                    <div style={{fontSize:13,fontWeight:700,color:"#fff"}}>{p.nom}</div>
                    <div style={{fontSize:11,color:B.muted,marginTop:2,lineHeight:1.5}}>{p.desc}</div>
                  </div>
                </div>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  {!MTP_CATALOGUE_VALIDE ? <>
                    <div style={{fontSize:12,color:B.muted}}>Tarif en cours de validation</div>
                    <span style={{border:"1px solid rgba(255,255,255,0.2)",borderRadius:9,padding:"8px 14px",color:B.muted,fontWeight:700,fontSize:12}}>Bientôt disponible</span>
                  </> : <>
                  <div style={{fontSize:16,fontWeight:700,color:"#c9a96e"}}>{p.prix.toFixed(2).replace(".",",")} €</div>
                  <button onClick={()=>{setForm(f=>({...f,produit:p.nom,prix:p.prix,qte:1}));setModal("commande");}} style={{background:"linear-gradient(135deg,"+acc+",#16a34a)",border:"none",borderRadius:9,padding:"8px 14px",color:"#fff",fontWeight:700,fontSize:12,cursor:"pointer",fontFamily:SA}}>
                    🛒 Commander
                  </button>
                  </>}
                </div>
              </div>
            ))}
          </div>
        )}

        {page==="catalogue" && succes && (
          <div style={{textAlign:"center",padding:"32px 16px"}}>
            <div style={{fontSize:48,marginBottom:12}}>🎉</div>
            <div style={{fontFamily:FS,fontSize:18,color:"#fff",marginBottom:8}}>Commande envoyée !</div>
            <div style={{fontSize:12,color:B.muted,marginBottom:4}}>Réf : <strong style={{color:"#4ade80"}}>{succes}</strong></div>
            <div style={{fontSize:11,color:B.muted,marginBottom:24}}>WhatsApp ouvert pour finaliser votre commande.</div>
            <button onClick={()=>setSucces(null)} style={{background:"rgba(34,197,94,0.15)",border:"1px solid rgba(34,197,94,0.3)",borderRadius:12,padding:"11px 20px",color:"#4ade80",fontWeight:700,cursor:"pointer",fontFamily:SA}}>+ Autre commande</button>
          </div>
        )}

        {page==="commandes" && (
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            <div style={{fontFamily:FS,fontSize:16,color:"#fff",marginBottom:6}}>Mes commandes</div>
            {commandes.length===0&&<div style={{textAlign:"center",padding:"24px",color:B.muted,fontStyle:"italic"}}>Aucune commande.<button onClick={()=>setPage("catalogue")} style={{background:"none",border:"none",color:"#4ade80",cursor:"pointer",fontFamily:SA}}> Commander →</button></div>}
            {commandes.map(c=>(
              <div key={c.id} style={{background:"rgba(34,197,94,0.07)",border:"1px solid rgba(34,197,94,0.18)",borderRadius:12,padding:"11px 13px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div>
                  <div style={{fontSize:12,fontWeight:700,color:"#fff"}}>{c.reference}</div>
                  <div style={{fontSize:10,color:B.muted}}>{c.date_commande||""} · {c.statut}</div>
                </div>
                <div style={{fontSize:13,fontWeight:700,color:"#c9a96e"}}>{(c.total||0).toFixed(2).replace(".",",")}€</div>
              </div>
            ))}
          </div>
        )}

        {page==="projet" && (
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <div style={{fontFamily:FS,fontSize:16,color:"#fff",marginBottom:4}}>À propos de Mo Ti-Péyi</div>
            <div style={{background:"rgba(34,197,94,0.07)",border:"1px solid rgba(34,197,94,0.18)",borderRadius:12,padding:"13px 14px",fontSize:12,color:B.muted,lineHeight:1.7}}>
              Mo Ti-Péyi est un jeu de cartes pédagogique créé en Guyane pour enseigner la pensée computationnelle aux enfants de la Petite Section au CP.{" "}
              Illustré avec les personnages, la faune et la flore de Guyane, il fait partie de la collection <strong style={{color:"#4ade80"}}>Mo Ti-Péyi</strong> de Bella'Studio.
            </div>
            {[{ico:"🌿",l:"Personnages guyanais"},
              {ico:"🃏",l:"8 familles de cartes"},
              {ico:"👶",l:"Adapté PS à CP"},
              {ico:"🧠",l:"Pensée computationnelle"},
            ].map(f=>(
              <div key={f.l} style={{display:"flex",gap:10,alignItems:"center",padding:"8px 12px",background:"rgba(34,197,94,0.05)",border:"1px solid rgba(34,197,94,0.12)",borderRadius:9}}>
                <span style={{fontSize:20}}>{f.ico}</span>
                <span style={{fontSize:12,color:"#fff"}}>{f.l}</span>
              </div>
            ))}
          </div>
        )}

        {page==="contact" && (
          <div style={{display:"flex",flexDirection:"column",gap:10,paddingTop:8}}>
            <div style={{fontFamily:FS,fontSize:16,color:"#fff",marginBottom:4}}>Contact</div>
            <button onClick={()=>window.open(WA("Bonjour, j'ai une question sur Mo Ti-Péyi"),"_blank")} style={{background:"rgba(34,197,94,0.1)",border:"1px solid rgba(34,197,94,0.25)",borderRadius:12,padding:"14px",display:"flex",gap:12,alignItems:"center",cursor:"pointer",textAlign:"left",width:"100%"}}>
              <span style={{fontSize:24}}>💬</span><div><div style={{fontSize:13,fontWeight:700,color:"#fff"}}>WhatsApp</div><div style={{fontSize:11,color:B.muted}}>Commandes, livraisons, questions</div></div>
            </button>
          </div>
        )}

        {/* Modal commande */}
        {modal==="commande" && (
          <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.85)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:"calc(env(safe-area-inset-top, 0px) + 16px) 16px calc(env(safe-area-inset-bottom, 0px) + 16px)",boxSizing:"border-box"}}>
            <div style={{background:"#0b1f0d",border:"1px solid rgba(34,197,94,0.2)",borderRadius:16,padding:18,width:"100%",maxWidth:400}}>
              <div style={{fontFamily:FS,fontSize:14,color:"#4ade80",marginBottom:14}}>{form.produit}</div>
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                {[["Votre nom","clientNom","text"],["Téléphone","clientTel","tel"]].map(([l,k,t])=>(
                  <div key={k} style={{display:"flex",flexDirection:"column",gap:3}}>
                    <label style={{fontSize:10,color:B.muted}}>{l}</label>
                    <input type={t} value={form[k]||""} onChange={e=>setForm(f=>({...f,[k]:e.target.value}))} style={inp3}/>
                  </div>
                ))}
                <div style={{display:"flex",flexDirection:"column",gap:3}}>
                  <label style={{fontSize:10,color:B.muted}}>Quantité</label>
                  <input type="number" min="1" value={form.qte} onChange={e=>setForm(f=>({...f,qte:Number(e.target.value)}))} style={inp3}/>
                </div>
                <div style={{background:"rgba(34,197,94,0.1)",border:"1px solid rgba(34,197,94,0.2)",borderRadius:8,padding:"8px 10px",fontSize:13,color:"#4ade80",fontWeight:700}}>
                  Total : {(form.qte*form.prix).toFixed(2).replace(".",",")} €
                </div>
                <div style={{display:"flex",gap:8}}>
                  <button onClick={commander} style={{flex:1,background:"linear-gradient(135deg,"+acc+",#16a34a)",border:"none",borderRadius:10,padding:"10px",color:"#fff",fontWeight:700,fontSize:12,cursor:"pointer",fontFamily:SA}}>✅ Commander</button>
                  <button onClick={()=>setModal(null)} style={{flex:1,background:"rgba(255,255,255,0.06)",border:"none",borderRadius:10,padding:"10px",color:B.muted,fontSize:12,cursor:"pointer",fontFamily:SA}}>Annuler</button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}



// ═══════════════════════════════════════════════════════════
// COMPOSANT RÉUTILISABLE — EcranPaiement
// Utilisé par ClientFood, ClientEvents (PortailSuiviClient), BSH, Odyssée...
// ═══════════════════════════════════════════════════════════
function EcranPaiement({ paiement, onBack, bu="EVENTS", onSucces }: any) {
  const [payMode,    setPayMode]   = React.useState(null);
  const [payLoading, setPayLoading]= React.useState(false);
  const [paySucces,  setPaySucces] = React.useState(null);

  const dos     = paiement?.dossier || {};
  const total   = dos.montant_estime || dos.total || 0;
  const acompte = paiement?.acompte || Math.round(total * 0.3);
  const facRef  = paiement?.facRef  || "";

  const fmtPx = (n) => n ? Number(n).toFixed(2).replace(".",",")+" €" : "—";

  const MODES_PAY = [
    {id:"virement", ico:"🏦", label:"Virement bancaire",  desc:"Coordonnées envoyées par WhatsApp"},
    {id:"especes",  ico:"💵", label:"Espèces",            desc:"En boutique sur rendez-vous"},
    {id:"sumup",    ico:"💳", label:"SumUp (carte)",      desc:"Non configuré — utiliser virement"},
  ];

  const confirmerPay = async (option) => {
    setPayLoading(true);
    const montant = option==="total" ? total : acompte;
    const payRef  = await genererReference("PAY");
    // Enregistrer dans bellaia_paiements
    // Colonnes réelles de bellaia_paiements (l'ancien envoi utilisait des colonnes
    // inexistantes et échouait). Statut « en attente » : seule la fondatrice valide.
    const resPAY = await sbPost("bellaia_paiements", {
        business_unit:bu, module:bu, reference:payRef, montant,
        montant_total: total, montant_acompte: acompte,
        mode:payMode, type_paiement: option==="total"?"total":"acompte", statut:"en_attente",
        dossier_ref: dos.reference || null,
        client_nom: dos.client_nom||[dos.client_prenom,dos.client_nom].filter(Boolean).join(" ")||null,
        motif:(option==="total"?"Paiement intégral":"Acompte 30%"),
        notes:(option==="total"?"Paiement intégral":"Acompte 30%")+" — "+dos.reference,
        date_paiement:new Date().toISOString(),
    });
    if (!resPAY?.ok) {
      setPayLoading(false);
      alert(
        "La demande de paiement n'a pas pu être enregistrée.\n"+
        (resPAY?.error || "Erreur Supabase "+resPAY?.status)
      );
      return; // Pas de WA ni de succès si Supabase a refusé
    }
    // GED auto-save du reçu
    await gedAutoSave({
      titre:"Reçu "+payRef+" — "+(option==="total"?"Paiement intégral":"Acompte 30%"),
      module:bu, categorie:"recu_paiement", reference:payRef,
      clientNom:dos.client_nom||[dos.client_prenom,dos.client_nom].filter(Boolean).join(" ")||"",
      entiteId:dos.id, entiteTable:bu==="FOOD"?"bellaia_commandes":"events_demandes",
    }).catch(e=>console.warn("[Bellaïa][non-bloquant]",e.message));
    // Mode avec instructions WhatsApp
    if (["virement","especes","cheque"].includes(payMode)) {
      const instruc = payMode==="virement"
        ? `Virement bancaire — Réf : ${payRef}\nMontant : ${montant.toFixed(2)} €\nCoordonnées bancaires envoyées par WhatsApp.`
        : payMode==="especes"
        ? `Paiement en espèces — Réf : ${payRef}\nMontant : ${montant.toFixed(2)} €\nÀ régler en boutique sur rendez-vous.`
        : `Chèque — Réf : ${payRef}\nMontant : ${montant.toFixed(2)} €\nÀ l'ordre de Bella'Studio.`;
      window.open(WA(instruc), "_blank");
    }
    // Notification fondatrice
    await creerNotification({
      pole:bu, type:"paiement_recu", titre:"Paiement "+payRef,
      message:"Mode: "+payMode+" · "+montant.toFixed(2)+"€ · "+dos.reference+" — en attente de confirmation",
      canal:"interne", sourceTable:bu==="FOOD"?"bellaia_commandes":"events_demandes", sourceId:dos.id, pushFondatrice:true,
    }).catch(e=>console.warn("[Bellaïa][non-bloquant]",e.message));
    setPayLoading(false);
    setPaySucces(payRef);
    if (onSucces) onSucces(payRef);
  };

  if (paySucces) return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.92)",zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",padding:"calc(env(safe-area-inset-top, 0px) + 24px) 24px calc(env(safe-area-inset-bottom, 0px) + 24px)",flexDirection:"column",textAlign:"center"}}>
      <div style={{fontSize:56,marginBottom:12}}>🎉</div>
      <div style={{fontFamily:FS,fontSize:20,color:"#fff",marginBottom:8}}>Paiement enregistré !</div>
      <div style={{fontSize:12,color:"rgba(255,255,255,0.6)",marginBottom:4}}>Réf : <strong style={{color:"#c9a96e"}}>{paySucces}</strong></div>
      <div style={{fontSize:11,color:"rgba(255,255,255,0.5)",lineHeight:1.7,marginBottom:24,maxWidth:300}}>Demande de paiement enregistrée — en attente de confirmation.<br/>Vous serez notifié(e) par WhatsApp une fois validé.</div>
      <button onClick={onBack} style={{background:"rgba(21,128,61,0.2)",border:"1px solid rgba(21,128,61,0.4)",borderRadius:12,padding:"11px 24px",color:"#22c55e",fontWeight:700,cursor:"pointer",fontFamily:SA}}>Fermer</button>
    </div>
  );

  return (
    <div style={{position:"fixed", paddingTop:"env(safe-area-inset-top, 0px)", paddingBottom:"env(safe-area-inset-bottom, 0px)", boxSizing:"border-box",inset:0,background:"rgba(0,0,0,0.92)",zIndex:2000,display:"flex",flexDirection:"column",overflowY:"auto"}}>
      <div style={{padding:"12px 16px",borderBottom:"1px solid rgba(255,255,255,0.1)",display:"flex",justifyContent:"space-between",alignItems:"center",background:"rgba(0,0,0,0.5)"}}>
        <div style={{fontFamily:FS,fontSize:14,color:"#c9a96e"}}>💳 Finaliser le paiement</div>
        <button onClick={onBack} style={{background:"none",border:"1px solid rgba(255,255,255,0.15)",borderRadius:8,padding:"4px 10px",color:"rgba(255,255,255,0.6)",cursor:"pointer",fontSize:10,fontFamily:SA}}>✕ Fermer</button>
      </div>
      <div style={{flex:1,padding:"16px 14px 28px",maxWidth:480,margin:"0 auto",width:"100%"}}>
        {/* Récap */}
        <div style={{background:"rgba(21,128,61,0.08)",border:"1px solid rgba(21,128,61,0.2)",borderRadius:12,padding:"12px 14px",marginBottom:18}}>
          <div style={{fontSize:11,color:"rgba(255,255,255,0.5)",marginBottom:3}}>Dossier</div>
          <div style={{fontSize:14,fontWeight:700,color:"#fff"}}>{dos.reference}</div>
          {total>0&&<div style={{fontSize:13,color:"#c9a96e",fontWeight:700,marginTop:4}}>Total : {fmtPx(total)}</div>}
        </div>

        {!payMode ? (
          <>
            <div style={{fontSize:13,fontWeight:700,color:"#fff",marginBottom:12}}>Choisissez votre option :</div>
            <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:16}}>
              <div onClick={()=>setPayMode("acompte")} style={{background:"rgba(201,168,76,0.1)",border:"1px solid rgba(201,168,76,0.3)",borderRadius:12,padding:"14px",cursor:"pointer"}}>
                <div style={{fontSize:12,fontWeight:700,color:"#c9a96e",marginBottom:3}}>Option A — Acompte (30%)</div>
                <div style={{fontSize:20,fontWeight:800,color:"#fff"}}>{fmtPx(acompte)}</div>
                <div style={{fontSize:10,color:"rgba(255,255,255,0.5)",marginTop:2}}>Solde restant : {fmtPx(total-acompte)}</div>
              </div>
              <div onClick={()=>setPayMode("total")} style={{background:"rgba(21,128,61,0.1)",border:"1px solid rgba(21,128,61,0.3)",borderRadius:12,padding:"14px",cursor:"pointer"}}>
                <div style={{fontSize:12,fontWeight:700,color:"#22c55e",marginBottom:3}}>Option B — Paiement intégral</div>
                <div style={{fontSize:20,fontWeight:800,color:"#fff"}}>{fmtPx(total)}</div>
                <div style={{fontSize:10,color:"rgba(255,255,255,0.5)",marginTop:2}}>Règlement complet · Solde 0€</div>
              </div>
            </div>
          </>
        ) : (
          <>
            <div style={{background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:9,padding:"9px 12px",marginBottom:14,display:"flex",justifyContent:"space-between"}}>
              <span style={{fontSize:11,color:"rgba(255,255,255,0.6)"}}>Montant</span>
              <span style={{fontSize:14,fontWeight:700,color:"#c9a96e"}}>{fmtPx(payMode==="total"?total:acompte)}</span>
            </div>
            <div style={{fontSize:12,fontWeight:700,color:"#fff",marginBottom:10}}>Mode de paiement :</div>
            <div style={{display:"flex",flexDirection:"column",gap:7,marginBottom:16}}>
              {MODES_PAY.map(m=>{
                const nc = m.id==="sumup";
                return (
                  <div key={m.id} onClick={()=>!nc&&!payLoading&&confirmerPay(payMode)}
                    style={{background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:10,padding:"11px 13px",cursor:nc?"not-allowed":"pointer",opacity:nc?0.45:1,display:"flex",gap:10,alignItems:"center"}}>
                    <span style={{fontSize:20}}>{m.ico}</span>
                    <div style={{flex:1}}>
                      <div style={{fontSize:12,fontWeight:700,color:"#fff"}}>{m.label}</div>
                      <div style={{fontSize:10,color:"rgba(255,255,255,0.5)"}}>{nc?"Non configuré — utiliser virement bancaire":m.desc}</div>
                    </div>
                    {!nc&&<span style={{color:"rgba(255,255,255,0.3)",fontSize:16}}>›</span>}
                  </div>
                );
              })}
            </div>
            <button onClick={()=>setPayMode(null)} style={{background:"transparent",border:"1px solid rgba(255,255,255,0.1)",borderRadius:9,padding:"8px",color:"rgba(255,255,255,0.5)",fontSize:11,cursor:"pointer",fontFamily:SA,width:"100%"}}>‹ Changer d'option</button>
            {payLoading&&<div style={{textAlign:"center",padding:12,color:"rgba(255,255,255,0.6)",fontSize:12}}>Enregistrement…</div>}
          </>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// PORTAIL CLIENT BELLA'FOOD
// Catalogue · Commande · Suivi · Facture · Paiement
// ═══════════════════════════════════════════════════════════
function ClientFood({ user, onBack }: any) {
  const [page,      setPage]     = React.useState("catalogue");
  const [commandes, setCommandes]= React.useState([]);
  const [panier,    setPanier]   = React.useState([]);
  // Base choisie pour "Frites maison" (manioc/patate douce/plantain/
  // pomme de terre) — obligatoire avant de choisir la garniture, ne
  // change aucun prix (les 4 bases partagent les mêmes tarifs de
  // garniture déjà validés). Map produitId -> baseId, remise à zéro
  // à chaque session — un choix par visite, pas persistant.
  const [baseFritesChoisie, setBaseFritesChoisie] = React.useState<any>({});
  // Clé anti-double-envoi : générée une fois par tentative de
  // commande, réutilisée telle quelle si l'utilisatrice retape sur
  // "Envoyer" (double clic, retry réseau), remise à zéro seulement
  // après un succès confirmé ou un nouveau panier.
  const idempotencyRef = React.useRef(null);
  const BASES_FRITES = [
    {id:"manioc", l:"Manioc"}, {id:"patate_douce", l:"Patate douce"},
    {id:"plantain", l:"Plantain"}, {id:"pomme_terre", l:"Pomme de terre"},
  ];
  const [modal,     setModal]    = React.useState(null); // "commande"|"paiement"
  const [form,      setForm]     = React.useState({nom:"",tel:"",message:"",date:""});
  const [succes,    setSucces]   = React.useState(null);
  const [paiement,  setPaiement] = React.useState(null);
  const [payMode,   setPayMode]  = React.useState(null);
  const [payLoading,setPayLoading]=React.useState(false);

  const FC = "#15803d"; const FC2 = "#22c55e"; const FC3 = "#c9a96e";

  // Catalogue réel — catalogue_produits (zone 2, migration 0050),
  // business_unit='FOOD', visible_client=true, disponible=true,
  // statut='actif' uniquement (lecture publique, clé anonyme).
  // Remplace l'ancienne liste figée en dur (Layer Cake, Bento Cake...)
  // qui ne correspondait plus à l'offre réelle de Bella'Food.
  const [CATALOGUE_FOOD, setCatalogueFood] = React.useState([]);
  const [catalogueDiag,  setCatalogueDiag] = React.useState(null);
  const [catalogueCharge,setCatalogueCharge]=React.useState(true);

  // Menu(s) du jour + lieu(x) de vente (migration 0060) — doit être
  // visible dès l'ouverture de la session, pas seulement sur demande.
  const [allergenesFood, setAllergenesFood] = React.useState<Record<string, string[]>>({});
  const [codePromo, setCodePromo] = React.useState("");
  const [promo, setPromo] = React.useState<any>(null);
  const allergenesDe = (id: string) => allergenesFood[String(id).split("::")[0]];
  const [menusJour, setMenusJour] = React.useState<MenuJour[]>([]);
  const [menuJourCharge, setMenuJourCharge] = React.useState(true);

  React.useEffect(() => {
    let actif = true;
    (async () => {
      // Offre du jour (24/11) : seuls les plats cochés et les menus publiés aujourd'hui sont proposés
      const [{ produits: tous, diagnostic }, o] = await Promise.all([getCatalogueFoodPublic(), getOffrePublique()]);
      if (!actif) return;
      const { produits, menus } = appliquerOffre(tous, o.offre);
      const mapped = [...menus.map(m => ({ id: "menu::" + m.cle, ico: "🍱", nom: m.nom, cat: "Menus du jour", desc: (m.composition || []).map(c => c.nom).join(" + "), prix: m.prix, tags: [], photo: null, variantes: [], commandable: (m.prix ?? 0) > 0 })), ...produits.map(p => {
        const catInfo = FOOD_CATEGORIES.find(c => c.id === p.categorie);
        return { id: p.id, ico: catInfo?.ico || "🍽", nom: p.nom, cat: catInfo?.nom || "Autres", desc: p.description || "", prix: p.prix, tags: p.tags || [], photo: p.photo || null, variantes: [], commandable: (p as any).commandable !== false, mention: (p as any).mention || null };
      })];
      setCatalogueFood(mapped);
      setCatalogueDiag(diagnostic);
      setCatalogueCharge(false);
      // Variantes (tailles/formats à prix différents) — requête séparée
      // pour ne jamais bloquer l'affichage du catalogue si elle échoue.
      const idsProduits = mapped.filter(p => !String(p.id).startsWith("menu::")).map(p => p.id);
      if (idsProduits.length > 0) {
        // Allergènes (fiche + recette) : affichés avant l'achat ; liste
        // vide = non renseignés (jamais « sans allergène »).
        getAllergenesFoodPublic(idsProduits).then(al => { if (actif) setAllergenesFood(al || {}); }).catch(() => {});
        const variantes = await getVariantesFoodPublic(idsProduits);
        if (!actif || variantes.length === 0) return;
        setCatalogueFood(prev => prev.map(p => ({ ...p, variantes: variantes.filter(v => v.produitId === p.id) })));
      }
    })();
    (async () => {
      const { menusJour: m } = await getMenuJourPublicAujourdhui();
      if (!actif) return;
      setMenusJour(m);
      setMenuJourCharge(false);
    })();
    return () => { actif = false; };
  }, []);

  React.useEffect(() => {
    if (!SB_URL || !user) return;
    let actif = true;
    const charger = async () => {
      try {
        const token = await getTokenAsync();
        const nom   = [user?.prenom,user?.nom].filter(Boolean).join(" ");
        let params  = "bu=eq.FOOD&order=created_at.desc&limit=20";
        if (nom) params += "&client_nom=ilike.*"+encodeURIComponent(nom)+"*";
        const r = await fetch(SB_URL+"/rest/v1/bellaia_commandes?"+params, {
          headers:{apikey:SB_KEY, Authorization:"Bearer "+token}
        });
        const d = r.ok ? await r.json() : [];
        if (actif) setCommandes(Array.isArray(d) ? d : []);
      } catch(e){ console.warn('[Bellaïa][chargement]',e.message); }
    };
    charger();
    return () => { actif = false; };
  }, [user]);

  // Commande impossible tant que les allergènes obligatoires manquent
  // (règle en base : v_catalogue_food_public.commandable ; revérifiée par le serveur).
  const ajouterPanier = (p) => setPanier(prev => {
    if (p?.commandable === false) return prev;
    const idx = prev.findIndex(x=>x.id===p.id);
    if (idx>=0) return prev.map((x,i)=>i===idx?{...x,qte:x.qte+1}:x);
    return [...prev, {...p, qte:1}];
  });

  // Produit avec variantes (tailles/formats à prix différents, ex.
  // Colombo de poulet Petit/Moyen/Grand) : chaque variante devient sa
  // propre ligne de panier (id composite, pour ne jamais fusionner
  // deux tailles différentes du même produit).
  const ajouterPanierVariante = (p, v) => {
    if (p?.commandable === false) return;
    const baseId = baseFritesChoisie[p.id];
    const baseLabel = baseId ? BASES_FRITES.find(b=>b.id===baseId)?.l : null;
    ajouterPanier({
      id: p.id+"::"+v.id+(baseId?"::"+baseId:""),
      ico: p.ico, nom: p.nom+(baseLabel?" ("+baseLabel+")":"")+" — "+v.nom, cat: p.cat,
      desc: p.desc, prix: v.prix, photo: p.photo,
    });
  };

  const totalPanier = panier.reduce((s,p)=>s+(p.prix||0)*p.qte,0);

  const envoyerCommande = async () => {
    if (!form.nom?.trim()) return;
    setPayLoading(true);
    if (!idempotencyRef.current) {
      idempotencyRef.current = (typeof crypto !== "undefined" && crypto.randomUUID) ? crypto.randomUUID() : "food-"+Date.now()+"-"+Math.random().toString(36).slice(2);
    }
    // Le panier n'envoie que des identifiants + quantités — jamais de
    // prix : la route recalcule chaque ligne depuis le catalogue réel
    // au moment de la commande (jamais le prix affiché côté client,
    // qui peut être périmé ou trafiqué). L'identité du client vient
    // du token, pas d'un champ du corps de la requête.
    const r = await fetch("/api/food/commandes/create", {
      method:"POST",
      headers:{"Content-Type":"application/json", Authorization:"Bearer "+(await getTokenAsync())},
      body: JSON.stringify({
        lignes: panier.map(p=>({id:p.id, qte:p.qte})),
        clientNom: form.nom, clientTel: form.tel,
        dateLivraison: form.date || null, notes: form.message,
        idempotencyKey: idempotencyRef.current,
        codeReduction: promo?.valide ? promo.code : null,
      }),
    }).catch(()=>null);
    const d = r ? await r.json().catch(()=>null) : null;
    if (!r || !r.ok || !d?.ok) {
      console.error("[ClientFood] Commande non créée:", d?.error);
      setPayLoading(false);
      alert("La commande n'a pas pu être enregistrée.\n"+(d?.error||"Réessayez."));
      return; // Pas de succès si la route refuse
    }
    const { reference: ref, total, lignes, remise, codeReduction: codeOk, allergenes: algs, allergenesAVerifier } = d;
    // GED auto-save — non bloquant
    gedAutoSave({titre:"Commande "+ref+" — "+form.nom, module:"FOOD",
      categorie:"bon_commande", reference:ref, clientNom:form.nom,
      contenuHtml:"<p>Commande "+ref+"</p><p>"+lignes.map(l=>l.libelle+" ×"+l.qte).join(", ")+"</p>",
    }).catch(e=>console.warn("[Bellaïa][non-bloquant]",e.message));
    // Notif WhatsApp — reprend les lignes/total confirmés par le serveur
    const msg = "Bonjour 🍃\n\nCommande Bella'Food (Réf: "+ref+")\n"+
      lignes.map(l=>l.libelle+" × "+l.qte+" ("+l.total.toFixed(2)+"€)").join("\n")+
      (remise?"\nRéduction "+codeOk+" : −"+Number(remise).toFixed(2)+"€":"")+
      "\nTotal : "+total.toFixed(2)+"€"+
      "\nAllergènes : "+((algs&&algs.length)?algs.join(", "):"—")+(allergenesAVerifier?" (à confirmer pour certains produits)":"")+
      (form.date?"\nDate souhaitée : "+form.date:"")+
      (form.message?"\nMessage : "+form.message:"")+
      "\n\nClient : "+form.nom+(form.tel?" · "+form.tel:"");
    window.open(WA(msg), "_blank");
    setPayLoading(false);
    setSucces(ref);
    setModal(null);
    setCommandes(prev=>[{reference:ref,client_nom:form.nom,statut:"BROUILLON",total,created_at:new Date().toISOString(),...(form.date?{date_livraison:form.date}:{})}, ...prev]);
    setPanier([]); setForm({nom:"",tel:"",message:"",date:""}); setCodePromo(""); setPromo(null);
    idempotencyRef.current = null; // commande confirmée — une prochaine sera une nouvelle tentative
  };

  const fmtPx = (n) => n?Number(n).toFixed(2).replace(".",",")+" €":"Sur devis";
  const fmtDt = (s) => { try{return new Date(s).toLocaleDateString("fr-FR",{day:"2-digit",month:"short",year:"numeric"})}catch{return s||""} };
  const colSt = (s) => ({BROUILLON:"#60a5fa",COMMANDE:"#22c55e",FACTURE:"#c9a96e",ACOMPTE_RECU:"#22c55e",SOLDE_RECU:"#16a34a",PRODUCTION:"#fb923c",PRET:"#a855f7",LIVRE:"#22c55e",ANNULE:"#f87171"})[s]||"rgba(255,255,255,0.4)";

  const inp4: React.CSSProperties = {background:"rgba(255,255,255,0.07)",border:"1px solid rgba(21,128,61,0.2)",borderRadius:8,padding:"8px 10px",color:"#fff",fontSize:12,fontFamily:SA,outline:"none",width:"100%",boxSizing:"border-box"};

  const ONGLETS = [["catalogue","🍃","Catalogue"],["panier","🛒","Panier"],["commandes","📦","Mes commandes"],["contact","💬","Contact"]];

  return (
    <div style={{display:"flex",flexDirection:"column",height:"100dvh",paddingTop:"var(--bellaia-haut, env(safe-area-inset-top, 0px))",paddingBottom:"var(--bellaia-bas, env(safe-area-inset-bottom, 0px))",boxSizing:"border-box",background:"radial-gradient(ellipse at 20% 0%,#0d1a0d,#070d0a 65%)",fontFamily:SA,color:"rgba(245,240,232,0.95)"}}>
      <div style={{padding:"10px 14px",borderBottom:"1px solid rgba(21,128,61,0.2)",display:"flex",justifyContent:"space-between",alignItems:"center",background:"rgba(0,0,0,0.3)",flexShrink:0}}>
        <div style={{display:"flex",alignItems:"center",gap:7}}>
          <img src="/branding/bellafood-logo-400.webp" alt="" style={{width:26,height:26,borderRadius:"50%",objectFit:"cover"}}/>
          <div style={{fontFamily:FS,fontSize:14,color:"#4ade80"}}>Bella'Food</div>
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center"}}>
          {panier.length>0&&<span style={{background:"rgba(21,128,61,0.2)",border:"1px solid rgba(21,128,61,0.4)",borderRadius:99,padding:"2px 8px",fontSize:10,color:"#4ade80",fontWeight:700}}>🛒 {panier.length}</span>}
          <button onClick={onBack} style={{background:"none",border:"1px solid rgba(255,255,255,0.15)",borderRadius:8,padding:"8px 14px",minHeight:44,color:"rgba(245,240,232,0.6)",cursor:"pointer",fontSize:13,fontFamily:SA}}>‹ Portail</button>
        </div>
      </div>
      <div style={{display:"flex",justifyContent:"space-around",padding:"6px 10px",borderBottom:"1px solid rgba(21,128,61,0.15)",background:"rgba(0,0,0,0.15)",flexShrink:0}}>
        {ONGLETS.map(([id,ico,l])=>(
          <button key={id} onClick={()=>setPage(id)} style={{background:"none",border:"none",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:2,padding:"4px 8px",borderBottom:page===id?"2px solid #4ade80":"2px solid transparent"}}>
            <span style={{fontSize:16}}>{ico}</span>
            <span style={{fontSize:8,color:page===id?"#4ade80":"rgba(255,255,255,0.45)",fontWeight:700}}>{l}</span>
          </button>
        ))}
      </div>
      <div style={{flex:1,overflowY:"auto",padding:"14px 14px 24px"}}>

        {/* ── CATALOGUE ── */}
        {page==="catalogue" && !succes && (
          <div style={{display:"flex",flexDirection:"column",gap:9}}>
            {/* Menu du jour + lieux de vente — tout en haut, visible
                sans avoir à chercher, dès l'ouverture de la session. */}
            {!menuJourCharge && menusJour.length>0 && menusJour.map(m=>(
              <div key={m.id} style={{background:"linear-gradient(135deg,rgba(21,128,61,0.18),rgba(201,168,76,0.08))",border:"1px solid rgba(21,128,61,0.35)",borderRadius:14,padding:"13px 15px",marginBottom:4}}>
                <div style={{fontFamily:FS,fontSize:15,color:"#4ade80",marginBottom:8}}>☀️ Aujourd'hui chez Bella'Food</div>
                {m.items.length>0 && (
                  <div style={{display:"flex",flexDirection:"column",gap:6,marginBottom:m.lieux.length>0?10:0}}>
                    {m.items.map((it,i)=>(
                      <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"baseline"}}>
                        <div>
                          <span style={{fontSize:13,color:"#fff",fontWeight:600}}>{it.nom}</span>
                          {it.description && <span style={{fontSize:11,color:"rgba(245,240,232,0.6)"}}> — {it.description}</span>}
                        </div>
                        {it.prix!=null && <span style={{fontSize:12,color:"#c9a96e",fontWeight:700,flexShrink:0,marginLeft:8}}>{it.prix}€</span>}
                      </div>
                    ))}
                  </div>
                )}
                {m.lieux.length>0 && (
                  <div style={{borderTop:"1px solid rgba(21,128,61,0.25)",paddingTop:9,display:"flex",flexDirection:"column",gap:5}}>
                    {m.lieux.map((l,i)=>(
                      <div key={i} style={{fontSize:11,color:"rgba(245,240,232,0.85)"}}>
                        📍 <span style={{fontWeight:700}}>{l.nom}</span>
                        {l.adresse && <> — {l.adresse}</>}
                        {l.horaires && <div style={{marginLeft:16,color:"rgba(245,240,232,0.55)"}}>🕐 {l.horaires}</div>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <div style={{fontFamily:FS,fontSize:16,color:"#4ade80",marginBottom:6}}>Notre catalogue</div>
            {catalogueCharge && (
              <div style={{textAlign:"center",padding:"28px",color:"rgba(245,240,232,0.5)",fontStyle:"italic"}}>Chargement du catalogue…</div>
            )}
            {catalogueDiag && !catalogueCharge && (
              <div style={{fontSize:10,color:"#f87171",fontFamily:"monospace"}}>{catalogueDiag}</div>
            )}
            {!catalogueCharge && !catalogueDiag && CATALOGUE_FOOD.length===0 && (
              <div style={{textAlign:"center",padding:"28px",color:"rgba(245,240,232,0.5)",fontStyle:"italic"}}>Aucun plat n'est proposé aujourd'hui — revenez bientôt.</div>
            )}
            {Array.from(new Set(CATALOGUE_FOOD.map(p=>p.cat))).map(cat=>(
              <div key={cat}>
                <div style={{fontSize:10,color:"rgba(255,255,255,0.4)",fontWeight:700,letterSpacing:1,marginBottom:6,marginTop:10}}>{cat.toUpperCase()}</div>
                {CATALOGUE_FOOD.filter(p=>p.cat===cat).map(p=>(
                  <div key={p.id} style={{background:"rgba(21,128,61,0.07)",border:"1px solid rgba(21,128,61,0.18)",borderRadius:12,padding:"11px 13px",marginBottom:7}}>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:p.variantes?.length?8:5}}>
                      <div style={{display:"flex",gap:9}}>
                        {p.photo ? (
                          <img src={p.photo} alt={p.nom} style={{width:40,height:40,borderRadius:9,objectFit:"cover",flexShrink:0}}/>
                        ) : (
                          <span style={{fontSize:22,flexShrink:0}}>{p.ico}</span>
                        )}
                        <div>
                          <div style={{fontSize:13,fontWeight:700,color:"#fff"}}>{p.nom}</div>
                          <div style={{fontSize:11,color:"rgba(245,240,232,0.6)",lineHeight:1.4,marginTop:2}}>{p.desc}</div>
                        </div>
                      </div>
                      {!p.variantes?.length && (
                        <div style={{textAlign:"right",flexShrink:0}}>
                          {p.prix ? (
                            <>
                              <div style={{fontSize:13,fontWeight:700,color:"#c9a96e",marginBottom:4}}>{fmtPx(p.prix)}</div>
                              {p.commandable === false ? (
                                <div style={{fontSize:10,fontStyle:"italic",color:"rgba(201,169,110,0.85)",maxWidth:120,lineHeight:1.3}}>{p.mention || "Fiche produit en cours de finalisation"}</div>
                              ) : (
                              <button onClick={()=>ajouterPanier(p)} style={{background:"linear-gradient(135deg,"+FC+",#16a34a)",border:"none",borderRadius:8,padding:"5px 11px",color:"#fff",fontWeight:700,fontSize:11,cursor:"pointer",fontFamily:SA}}>
                                + Ajouter
                              </button>)}
                            </>
                          ) : (
                            // Produit sans prix de base ET sans variante chargée : soit un
                            // produit réellement mal configuré, soit (cas visé ici) un
                            // produit à variantes dont le chargement a échoué — jamais
                            // commandable sans prix réel, pas de panier à "Sur devis".
                            <div style={{fontSize:10,color:"rgba(245,240,232,0.4)",fontStyle:"italic"}}>Indisponible</div>
                          )}
                        </div>
                      )}
                    </div>
                    {/* "Frites maison" : choix de la base obligatoire avant la garniture — ne change aucun prix, juste conservé dans le libellé de la ligne de panier */}
                    {p.nom === "Frites maison" && p.variantes?.length > 0 && (
                      <div style={{display:"flex",flexDirection:"column",gap:6}}>
                        <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                          {BASES_FRITES.map(b=>(
                            <button key={b.id} onClick={()=>setBaseFritesChoisie(prev=>({...prev,[p.id]:b.id}))}
                              style={{background:baseFritesChoisie[p.id]===b.id?"rgba(201,169,110,0.25)":"rgba(255,255,255,0.06)",border:"1px solid "+(baseFritesChoisie[p.id]===b.id?"#c9a96e":"rgba(255,255,255,0.15)"),borderRadius:8,padding:"5px 10px",color:"#fff",fontWeight:700,fontSize:10,cursor:"pointer",fontFamily:SA}}>
                              {b.l}
                            </button>
                          ))}
                        </div>
                        {!baseFritesChoisie[p.id] ? (
                          <div style={{fontSize:10,color:"rgba(245,240,232,0.45)",fontStyle:"italic"}}>Choisissez une base pour voir les formules de garniture.</div>
                        ) : (
                          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                            {p.variantes.map(v=>(
                              <button key={v.id} disabled={p.commandable === false} onClick={()=>ajouterPanierVariante(p,v)} style={{opacity:p.commandable === false ? 0.45 : 1,background:"rgba(21,128,61,0.15)",border:"1px solid rgba(21,128,61,0.35)",borderRadius:8,padding:"6px 10px",color:"#fff",fontWeight:700,fontSize:11,cursor:"pointer",fontFamily:SA,display:"flex",flexDirection:"column",alignItems:"center",gap:1}}>
                                <span>{v.nom}</span>
                                <span style={{color:"#c9a96e"}}>{fmtPx(v.prix)}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    {/* Produit à tailles/formats multiples (hors Frites maison) — un bouton par variante, chacun avec son propre prix */}
                    {p.nom !== "Frites maison" && p.variantes?.length > 0 && (
                      <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                        {p.variantes.map(v=>(
                          <button key={v.id} disabled={p.commandable === false} onClick={()=>ajouterPanierVariante(p,v)} style={{opacity:p.commandable === false ? 0.45 : 1,background:"rgba(21,128,61,0.15)",border:"1px solid rgba(21,128,61,0.35)",borderRadius:8,padding:"6px 10px",color:"#fff",fontWeight:700,fontSize:11,cursor:"pointer",fontFamily:SA,display:"flex",flexDirection:"column",alignItems:"center",gap:1}}>
                            <span>{v.nom}</span>
                            <span style={{color:"#c9a96e"}}>{fmtPx(v.prix)}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}

        {/* ── PANIER ── */}
        {page==="panier" && (
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <div style={{fontFamily:FS,fontSize:16,color:"#4ade80",marginBottom:4}}>Mon panier</div>
            {panier.length===0&&(
              <div style={{textAlign:"center",padding:"28px",color:"rgba(245,240,232,0.6)",fontStyle:"italic"}}>
                Panier vide. <button onClick={()=>setPage("catalogue")} style={{background:"none",border:"none",color:"#4ade80",cursor:"pointer",fontFamily:SA}}>Voir le catalogue →</button>
              </div>
            )}
            {panier.map((p,i)=>(
              <div key={p.id} style={{background:"rgba(21,128,61,0.08)",border:"1px solid rgba(21,128,61,0.2)",borderRadius:11,padding:"10px 13px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div>
                  <div style={{fontSize:12,fontWeight:700,color:"#fff"}}>{p.ico} {p.nom}</div>
                  {p.prix&&<div style={{fontSize:11,color:"#c9a96e"}}>×{p.qte} = {((p.prix||0)*p.qte).toFixed(2)}€</div>}
                  {allergenesDe(p.id)!==undefined&&<div style={{fontSize:10,color:allergenesDe(p.id).length?"#fbbf24":"rgba(245,240,232,0.55)",marginTop:2}}>{allergenesDe(p.id).length?"⚠️ Allergènes : "+allergenesDe(p.id).join(", "):"Allergènes non renseignés — demandez-nous"}</div>}
                </div>
                <div style={{display:"flex",gap:6,alignItems:"center"}}>
                  <button onClick={()=>setPanier(prev=>prev.map((x,j)=>j===i?{...x,qte:Math.max(1,x.qte-1)}:x))} style={{background:"rgba(255,255,255,0.08)",border:"none",borderRadius:5,width:24,height:24,color:"#fff",cursor:"pointer",fontSize:14}}>−</button>
                  <span style={{fontSize:13,color:"#fff",fontWeight:700,minWidth:20,textAlign:"center"}}>{p.qte}</span>
                  <button onClick={()=>setPanier(prev=>prev.map((x,j)=>j===i?{...x,qte:x.qte+1}:x))} style={{background:"rgba(21,128,61,0.2)",border:"none",borderRadius:5,width:24,height:24,color:"#4ade80",cursor:"pointer",fontSize:14}}>+</button>
                  <button onClick={()=>setPanier(prev=>prev.filter((_,j)=>j!==i))} style={{background:"rgba(248,113,113,0.1)",border:"none",borderRadius:5,width:24,height:24,color:"#f87171",cursor:"pointer",fontSize:12,marginLeft:4}}>✕</button>
                </div>
              </div>
            ))}
            {panier.length>0&&(
              <>
                <div style={{background:"rgba(201,168,76,0.1)",border:"1px solid rgba(201,168,76,0.25)",borderRadius:10,padding:"10px 13px",display:"flex",justifyContent:"space-between"}}>
                  <span style={{fontSize:13,color:"rgba(245,240,232,0.6)"}}>Total estimé</span>
                  <span style={{fontSize:15,fontWeight:700,color:"#c9a96e"}}>{totalPanier>0?totalPanier.toFixed(2)+"€":"Sur devis"}</span>
                </div>
                <button onClick={()=>setModal("commande")} style={{background:"linear-gradient(135deg,"+FC+",#16a34a)",border:"none",borderRadius:12,padding:"13px",color:"#fff",fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:SA}}>
                  ✅ Commander ({panier.length} article{panier.length>1?"s":""})
                </button>
              </>
            )}
          </div>
        )}

        {/* ── MES COMMANDES ── */}
        {page==="commandes" && (
          <div style={{display:"flex",flexDirection:"column",gap:9}}>
            <div style={{fontFamily:FS,fontSize:16,color:"#4ade80",marginBottom:6}}>Mes commandes</div>
            {commandes.length===0&&<div style={{textAlign:"center",padding:"24px",color:"rgba(245,240,232,0.6)",fontStyle:"italic"}}>Aucune commande. Passez votre première commande !</div>}
            {commandes.map(c=>(
              <div key={c.id||c.reference} style={{background:"rgba(21,128,61,0.07)",border:"1px solid rgba(21,128,61,0.18)",borderRadius:12,padding:"12px 13px"}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                  <div>
                    <div style={{fontSize:12,fontWeight:700,color:"#fff"}}>{c.reference}</div>
                    <div style={{fontSize:10,color:"rgba(245,240,232,0.55)",marginTop:2}}>{fmtDt(c.created_at)}{c.date_livraison?" · Livraison : "+fmtDt(c.date_livraison):""}</div>
                  </div>
                  <div style={{textAlign:"right"}}>
                    <div style={{fontSize:12,fontWeight:700,color:"#c9a96e"}}>{fmtPx(c.total)}</div>
                    <span style={{fontSize:8,color:colSt(c.statut),fontWeight:700}}>{c.statut}</span>
                  </div>
                </div>
                {!c.acompte_paye && c.total>0 && (
                  <button onClick={()=>setPaiement({dossier:{...c,montant_estime:c.total,reference:c.reference,numero_devis:c.reference,client_prenom:"",client_nom:c.client_nom},facRef:c.facture_ref||c.reference})}
                    style={{fontSize:10,padding:"5px 10px",borderRadius:7,cursor:"pointer",border:"1px solid rgba(21,128,61,0.4)",background:"rgba(21,128,61,0.12)",color:"#4ade80",fontFamily:SA,marginTop:4}}>
                    💳 Payer l'acompte
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* ── CONTACT ── */}
        {page==="contact" && (
          <div style={{display:"flex",flexDirection:"column",gap:10,paddingTop:4}}>
            <div style={{fontFamily:FS,fontSize:16,color:"#4ade80",marginBottom:4}}>Contacter Bella'Food</div>
            <button onClick={()=>window.open(WA("Bonjour 🍃 Je souhaite une information sur Bella'Food"),"_blank")} style={{background:"rgba(21,128,61,0.1)",border:"1px solid rgba(21,128,61,0.25)",borderRadius:12,padding:"14px",display:"flex",gap:12,alignItems:"center",cursor:"pointer",textAlign:"left",width:"100%"}}>
              <span style={{fontSize:24}}>💬</span>
              <div><div style={{fontSize:13,fontWeight:700,color:"#fff"}}>WhatsApp</div><div style={{fontSize:11,color:"rgba(245,240,232,0.6)"}}>Commandes, gâteaux personnalisés, devis</div></div>
            </button>
            <div style={{fontSize:11,color:"rgba(245,240,232,0.55)",textAlign:"center",lineHeight:1.6,padding:"8px 0"}}>
              Bella'Food · Bella'Studio<br/>Sinnamary, Guyane
            </div>
          </div>
        )}

        {/* Succès commande */}
        {succes && (
          <div style={{textAlign:"center",padding:"32px 16px"}}>
            <div style={{fontSize:56,marginBottom:12}}>🎉</div>
            <div style={{fontFamily:FS,fontSize:18,color:"#fff",marginBottom:8}}>Commande envoyée !</div>
            <div style={{fontSize:12,color:"rgba(245,240,232,0.6)",marginBottom:4}}>Référence : <strong style={{color:"#4ade80"}}>{succes}</strong></div>
            <div style={{fontSize:11,color:"rgba(245,240,232,0.55)",lineHeight:1.7,marginBottom:24}}>Votre commande a bien été enregistrée.<br/>Bella'Food vous contactera pour confirmer.</div>
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              <button onClick={()=>{setSucces(null);setPage("commandes");}} style={{background:"rgba(21,128,61,0.2)",border:"1px solid rgba(21,128,61,0.4)",borderRadius:12,padding:"11px 20px",color:"#4ade80",fontWeight:700,cursor:"pointer",fontFamily:SA}}>Voir mes commandes</button>
              <button onClick={()=>{setSucces(null);setPage("catalogue");}} style={{background:"transparent",border:"1px solid rgba(255,255,255,0.12)",borderRadius:12,padding:"11px 20px",color:"rgba(245,240,232,0.6)",cursor:"pointer",fontFamily:SA}}>Nouvelle commande</button>
            </div>
          </div>
        )}
      </div>

      {/* ── MODAL COMMANDE ── */}
      {modal==="commande" && (
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.85)",zIndex:1000,display:"flex",alignItems:"flex-start",justifyContent:"center",padding:"calc(env(safe-area-inset-top, 0px) + 16px) 16px calc(env(safe-area-inset-bottom, 0px) + 16px)",overflowY:"auto"}}>
          <div style={{background:"#0d1a0d",border:"1px solid rgba(21,128,61,0.2)",borderRadius:16,padding:18,width:"100%",maxWidth:440,marginTop:8}}>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:12}}>
              <div style={{fontFamily:FS,fontSize:14,color:"#4ade80"}}>Confirmer la commande</div>
              <button onClick={()=>setModal(null)} style={{background:"none",border:"none",color:"rgba(245,240,232,0.6)",cursor:"pointer",fontSize:20}}>✕</button>
            </div>
            <div style={{background:"rgba(21,128,61,0.07)",border:"1px solid rgba(21,128,61,0.15)",borderRadius:9,padding:"9px 11px",marginBottom:14,fontSize:11,color:"rgba(245,240,232,0.7)"}}>
              {panier.map(p=><div key={p.id}>{p.ico} {p.nom} ×{p.qte}{p.prix?" — "+((p.prix||0)*p.qte).toFixed(2)+"€":""}</div>)}
              {totalPanier>0&&!promo?.valide&&<div style={{fontWeight:700,color:"#c9a96e",marginTop:5}}>Total : {totalPanier.toFixed(2)}€</div>}
              {totalPanier>0&&promo?.valide&&<div style={{marginTop:5}}>
                <div style={{color:"#4ade80"}}>🎁 {promo.libelle} : −{(promo.remise_centimes/100).toFixed(2)}€</div>
                <div style={{fontWeight:700,color:"#c9a96e"}}>Total estimé : {((Math.round(totalPanier*100)-promo.remise_centimes)/100).toFixed(2)}€</div>
              </div>}
            </div>
            <div style={{background:"rgba(251,191,36,0.07)",border:"1px solid rgba(251,191,36,0.25)",borderRadius:9,padding:"9px 11px",marginBottom:12,fontSize:11,color:"rgba(245,240,232,0.8)",lineHeight:1.5}}>
              <div style={{fontWeight:700,color:"#fbbf24",marginBottom:3}}>⚠️ Allergènes</div>
              {panier.map(p=>{const a=allergenesDe(p.id);return <div key={p.id}>{p.nom} : {a&&a.length?a.join(", "):"non renseignés — précisez vos allergies dans le message"}</div>;})}
            </div>
            <div style={{display:"flex",gap:6,marginBottom:12}}>
              <input value={codePromo} onChange={e=>{setCodePromo(e.target.value.toUpperCase());setPromo(null);}} placeholder="Code de réduction" style={{...inp4,flex:1}}/>
              <button disabled={!codePromo.trim()} onClick={async()=>{setPromo(await apercuReduction(codePromo.trim(),"FOOD",Math.round(totalPanier*100),await getTokenAsync()));}} style={{background:"rgba(21,128,61,0.2)",border:"1px solid rgba(21,128,61,0.4)",borderRadius:8,padding:"8px 12px",color:"#4ade80",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:SA}}>Appliquer</button>
            </div>
            {promo&&!promo.valide&&<div style={{fontSize:11,color:"#f87171",marginTop:-6,marginBottom:10}}>{promo.message}</div>}
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              {[["Votre nom *","nom","text"],["Téléphone","tel","tel"],["Date souhaitée","date","date"]].map(([l,k,t])=>(
                <div key={k} style={{display:"flex",flexDirection:"column",gap:3}}>
                  <label style={{fontSize:10,color:"rgba(245,240,232,0.6)"}}>{l}</label>
                  <input type={t} value={form[k]||""} onChange={e=>setForm(f=>({...f,[k]:e.target.value}))} style={inp4}/>
                </div>
              ))}
              <div style={{display:"flex",flexDirection:"column",gap:3}}>
                <label style={{fontSize:10,color:"rgba(245,240,232,0.6)"}}>Message (personnalisation, allergies…)</label>
                <textarea rows={2} value={form.message||""} onChange={e=>setForm(f=>({...f,message:e.target.value}))} style={{...inp4,resize:"vertical"}}/>
              </div>
              <div style={{display:"flex",gap:8,marginTop:4}}>
                <button onClick={envoyerCommande} disabled={!form.nom?.trim()||payLoading} style={{flex:1,background:"linear-gradient(135deg,"+FC+",#16a34a)",border:"none",borderRadius:10,padding:"11px",color:"#fff",fontWeight:700,fontSize:12,cursor:(!form.nom?.trim()||payLoading)?"not-allowed":"pointer",fontFamily:SA,opacity:(!form.nom?.trim()||payLoading)?0.6:1}}>
                  {payLoading?"Envoi…":"✅ Confirmer"}
                </button>
                <button onClick={()=>setModal(null)} style={{flex:1,background:"rgba(255,255,255,0.06)",border:"none",borderRadius:10,padding:"11px",color:"rgba(245,240,232,0.6)",fontSize:12,cursor:"pointer",fontFamily:SA}}>Annuler</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── ÉCRAN PAIEMENT RÉUTILISÉ ── */}
      {paiement && <EcranPaiement paiement={paiement} onBack={()=>setPaiement(null)} bu="FOOD"/>}
    </div>
  );
}

function PlaceholderUnivers({univers, onBack}: any) {
  const u = UNIVERS.find(x => x.id === univers);
  if (!u) return null;
  return (
    <div style={{display:"flex",flexDirection:"column",height:"100dvh",paddingTop:"var(--bellaia-haut, env(safe-area-inset-top, 0px))",paddingBottom:"var(--bellaia-bas, env(safe-area-inset-bottom, 0px))",boxSizing:"border-box",background:"radial-gradient(ellipse at 20% 0%,"+(u.bg)+","+(B.night)+" 65%)",fontFamily:SA,alignItems:"center",justifyContent:"center",padding:"24px"}}>
      <div style={{textAlign:"center",maxWidth:320}}>
        <div style={{width:72,height:72,borderRadius:20,background:(u.acc)+"30",border:"1px solid "+(u.acc)+("50"),display:"flex",alignItems:"center",justifyContent:"center",fontSize:36,margin:"0 auto 20px"}}>{u.ico}</div>
        <div style={{fontFamily:FS,fontSize:22,color:"#fff",marginBottom:6}}>{u.nom}</div>
        <div style={{fontSize:13,color:"rgba(255,255,255,0.6)",marginBottom:8}}>{u.tag}</div>
        <div style={{background:(u.acc)+"20",border:"1px solid "+(u.acc)+("40"),borderRadius:12,padding:"16px",marginBottom:24}}>
          <div style={{fontSize:11,color:"rgba(255,255,255,0.7)",lineHeight:1.8}}>
            ✦ Espace client en préparation<br/>
            <span style={{color:u.or,fontWeight:700}}>Prochainement disponible</span><br/>
            <br/>
            En attendant, contactez-nous<br/>directement via WhatsApp
          </div>
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          <button onClick={() => window.open(WA("Bonjour, je suis intéressé(e) par "+(u.nom)),"_blank")} style={{background:"linear-gradient(135deg,"+(u.acc)+","+(u.acc2)+")",border:"none",borderRadius:12,padding:"12px 20px",color:"#fff",cursor:"pointer",fontWeight:700,fontSize:13,fontFamily:SA}}>
            💬 Nous contacter via WhatsApp
          </button>
          <button onClick={onBack} style={{background:"none",border:"1px solid rgba(255,255,255,0.2)",borderRadius:12,padding:"10px 20px",color:"rgba(255,255,255,0.7)",cursor:"pointer",fontSize:12,fontFamily:SA}}>
            ‹ Retour au portail
          </button>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// ── ESPACE FONDATRICE — DASHBOARD + PROJETS + TÂCHES + BSH + HUB + IA
// ═══════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════
// HELPERS SUPABASE — Phase 1
// ═══════════════════════════════════════════════════════════
const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

// ── Garde-fou mode aperçu ────────────────────────────────────
// Le mode aperçu utilisateur (fondatrice) réutilise la vraie session
// et le vrai profil de la fondatrice — voir ClientBSH/BSHMembersPage
// etc. Plutôt que d'ajouter une vérification dans chaque bouton
// d'écriture du fichier (trop de points, trop facile d'en oublier
// un), on intercepte au seul endroit où l'aperçu démarre/s'arrête
// (BellaiaApp, effet sur `preview`) : toute écriture (POST/PATCH/
// PUT/DELETE) vers l'API REST/Storage Supabase, ET vers les routes
// internes /api/... du site (paiements Stripe/SumUp,
// journal IA, proxy Supabase générique...), est bloquée pendant
// l'aperçu. Deux exceptions explicites, jamais bloquées quel que
// soit le mode HTTP : l'authentification (/api/auth/..., et
// /auth/v1/... côté Supabase pour le refresh de session — sinon
// l'aperçu déconnecterait la fondatrice) et le chat Bellaïa
// (/api/chat), qui ne doit jamais casser.
let apercuEcrituresBloquees = false;
const SB_URL_APERCU = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
let fetchAvantApercu: typeof fetch | null = null;
const APERCU_API_EXCEPTIONS = ["/api/auth/login", "/api/auth/logout", "/api/auth/signup", "/api/chat"];

// Session jointe automatiquement aux appels internes /api/... : les
// routes serveur vérifient ainsi qui appelle (IA, alertes, paiements)
// sans modifier chaque écran. Jamais vers un autre site, jamais si un
// en-tête Authorization est déjà fourni, jamais pour /api/auth/.
let jetonApiInstalle = false;
function installerJetonApi() {
  if (typeof window === "undefined" || jetonApiInstalle) return;
  jetonApiInstalle = true;
  const origine = window.fetch.bind(window);
  window.fetch = (input: any, init?: RequestInit) => {
    try {
      if (typeof input === "string" || input instanceof URL) {
        const u = new URL(String(input), window.location.origin);
        if (u.origin === window.location.origin && u.pathname.startsWith("/api/") && !u.pathname.startsWith("/api/auth/")) {
          const jeton = localStorage.getItem("bellaia_token");
          const entetes = new Headers(init?.headers || {});
          if (jeton && !entetes.has("authorization")) {
            entetes.set("Authorization", "Bearer " + jeton);
            return origine(input, { ...(init || {}), headers: entetes });
          }
        }
      }
    } catch {}
    return origine(input, init);
  };
}
installerJetonApi();

function setApercuActif(actif: boolean) {
  apercuEcrituresBloquees = actif;
  if (typeof window === "undefined") return;
  if (actif && !fetchAvantApercu) {
    fetchAvantApercu = window.fetch.bind(window);
    window.fetch = (input: any, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input?.url || String(input);
      const methode = (init?.method || input?.method || "GET").toUpperCase();
      const estEcriture = methode !== "GET" && methode !== "HEAD";
      let chemin = url;
      try { chemin = new URL(url, window.location.origin).pathname; } catch {}
      // Fonctions de LECTURE seule autorisées pendant l'aperçu (POST technique,
      // aucune écriture) : sans elles les écrans d'aperçu restent vides.
      const rpcLecture = /\/rest\/v1\/rpc\/(fondatrice_equipe|mes_acces|food_allergenes_produits|reduction_apercu|partenaire_mes_produits|partenaire_mes_commandes|mes_commandes_missions|client_mes_dossiers_events|histoires_catalogue)(\?|$)/.test(url);
      const estDonneesSupabase = !!SB_URL && url.startsWith(SB_URL) && (url.includes("/rest/v1/") || url.includes("/storage/v1/")) && !rpcLecture;
      const estApiInterne = chemin.startsWith("/api/") && !APERCU_API_EXCEPTIONS.includes(chemin);
      if (apercuEcrituresBloquees && estEcriture && (estDonneesSupabase || estApiInterne)) {
        alert("Action désactivée en mode aperçu.");
        return Promise.resolve(new Response(JSON.stringify({ error: "Action désactivée en mode aperçu" }), {
          status: 409,
          headers: { "Content-Type": "application/json" },
        }));
      }
      // Lectures : jamais avec les droits de la fondatrice (sauf exceptions de apercuDroits.ts) — clé publique à la place
      const droits = droitsRequeteApercu(url, methode, SB_URL_APERCU, window.location.origin);
      if (droits === "visiteur") {
        const entetes = new Headers(init?.headers || (input instanceof Request ? input.headers : undefined));
        entetes.set("Authorization", "Bearer " + SB_KEY);
        if (SB_URL_APERCU && url.startsWith(SB_URL_APERCU)) entetes.set("apikey", SB_KEY);
        return input instanceof Request ? fetchAvantApercu!(new Request(input, { headers: entetes })) : fetchAvantApercu!(input, { ...(init || {}), headers: entetes });
      }
      return fetchAvantApercu!(input, init);
    };
  } else if (!actif && fetchAvantApercu) {
    window.fetch = fetchAvantApercu;
    fetchAvantApercu = null;
  }
}

// ── Gestion de session Supabase ─────────────────────────────
// Clés localStorage
const LS_TOKEN   = "bellaia_token";
const LS_REFRESH = "bellaia_refresh";
const LS_EXPIRY  = "bellaia_expiry";  // timestamp Unix (secondes)

function saveSession(session) {
  if (typeof window === "undefined" || !session) return;
  if (session.access_token)  localStorage.setItem(LS_TOKEN,   session.access_token);
  if (session.refresh_token) localStorage.setItem(LS_REFRESH, session.refresh_token);
  if (session.expires_at)    localStorage.setItem(LS_EXPIRY,  String(session.expires_at));
  else if (session.expires_in) {
    const exp = Math.floor(Date.now()/1000) + session.expires_in - 60;
    localStorage.setItem(LS_EXPIRY, String(exp));
  }
}

function clearSession() {
  if (typeof window === "undefined") return;
  [LS_TOKEN, LS_REFRESH, LS_EXPIRY, "bellaia_user"].forEach(k => localStorage.removeItem(k));
}

// Date d'expiration lue dans le jeton lui-même (champ "exp" du JWT).
function expirationDuJeton(token) {
  try {
    const p = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const exp = JSON.parse(atob(p + "===".slice((p.length + 3) % 4))).exp;
    return typeof exp === "number" ? exp : null;
  } catch { return null; }
}

function isTokenExpired() {
  if (typeof window === "undefined") return false;
  // Les sessions ouvertes avant le correctif du 18/11 n'ont pas de date
  // stockée : on la lit alors dans le jeton. Marge de 60 s pour ne pas
  // envoyer un jeton qui expire pendant la requête.
  const stocke = parseInt(localStorage.getItem(LS_EXPIRY) || "", 10);
  const exp = Number.isFinite(stocke) ? stocke : expirationDuJeton(localStorage.getItem(LS_TOKEN) || "");
  if (!exp) return false;
  return Date.now()/1000 > exp - 60;
}

// Rafraîchit le token via l'API Supabase Auth
async function refreshSessionSb() {
  const refreshToken = typeof window !== "undefined" ? localStorage.getItem(LS_REFRESH) : null;
  if (!refreshToken) {
    console.warn("[Bellaïa][Auth] Refresh tenté — aucun refresh_token disponible");
    return false;
  }
  if (process.env.NODE_ENV==="development") console.info("[Bellaïa][Auth] Refresh tenté…");
  try {
    const r = await fetch(SB_URL+"/auth/v1/token?grant_type=refresh_token", {
      method: "POST",
      headers: { "Content-Type": "application/json", "apikey": SB_KEY },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    const d = await r.json();
    if (r.ok && d.access_token) {
      saveSession(d);
      if (process.env.NODE_ENV==="development") console.info("[Bellaïa][Auth] Refresh réussi ✅");
      return true;
    }
    console.error("[Bellaïa][Auth] Refresh échoué ❌", r.status, d);
    clearSession();
    return false;
  } catch (e) {
    console.error("[Bellaïa][Auth] Refresh — erreur réseau", e);
    return false;
  }
}

// Retourne le meilleur token disponible.
// Si le token est expiré → tente un refresh automatique.
// Si pas de token → retourne SB_KEY (mode anon, pour les clients non connectés).
async function getTokenAsync() {
  if (typeof window === "undefined") return SB_KEY;
  const stored = localStorage.getItem(LS_TOKEN);
  if (!stored) return SB_KEY; // mode anon
  if (isTokenExpired()) {
    if (process.env.NODE_ENV==="development") console.info("[Bellaïa][Auth] JWT expiré — refresh…");
    const ok = await refreshSessionSb();
    if (!ok) {
      console.warn("[Bellaïa][Auth] Session expirée — retour en mode anon");
      return SB_KEY;
    }
  }
  const fresh = localStorage.getItem(LS_TOKEN);
  if (process.env.NODE_ENV==="development") console.info("[Bellaïa][Auth] Session OK");
  return fresh || SB_KEY;
}

// Exposé sur window pour les modules "autonomes" (ex. Bella'Food —
// foodApi.ts, FoodImport.tsx, FoodStocks.tsx) qui appellent
// window.getTokenAsync() pour obtenir le vrai jeton de session sans
// dépendre de BellaiaApp.tsx. Sans ça, ces modules retombaient
// silencieusement sur la clé anonyme — jamais "la fondatrice" pour
// les policies RLS, d'où les refus "new row violates row-level
// security policy" malgré une session active.
if (typeof window !== "undefined") (window as any).getTokenAsync = getTokenAsync;

/** Relit le rôle, le prénom et le nom du profil en base. Renvoie le nouvel utilisateur s'il a changé
 *  (rôle modifié par la fondatrice depuis la dernière connexion), sinon null. N'élève jamais un droit :
 *  les données restent protégées par la base (RLS) quel que soit le rôle affiché. */
async function actualiserProfilServeur(u: any): Promise<any | null> {
  try {
    if (!u?.id) return null;
    const tok = await getTokenAsync(); if (!tok || tok === SB_KEY) return null;
    const r = await fetch(`${SB_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(u.id)}&select=role,prenom,nom`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${tok}` }, cache: "no-store" });
    if (!r.ok) return null;
    const p = (await r.json())?.[0]; if (!p?.role) return null;
    // Seuls les rôles que l'application sait router sont repris ; un rôle inconnu laisse l'affichage inchangé.
    if (!["fondatrice", "assistante", "cliente", "client", "partenaire", "hote", "prestataire"].includes(p.role)) return null;
    if (p.role === u.role && (p.prenom ?? u.prenom) === u.prenom && (p.nom ?? u.nom) === u.nom) return null;
    const n = { ...u, role: p.role, prenom: p.prenom ?? u.prenom, nom: p.nom ?? u.nom };
    localStorage.setItem("bellaia_user", JSON.stringify(n));
    return n;
  } catch { return null; }
}

// Compatibilité synchrone (pour les rares cas qui ne peuvent pas await)
function getToken() {
  if (typeof window === "undefined") return SB_KEY;
  return localStorage.getItem(LS_TOKEN) || SB_KEY;
}


async function sbGet(table, params: any = {}) {
  const { select = "*", filters = {}, order = "created_at.desc", limit = 100 } = params;
  const token = await getTokenAsync();
  let url = (SB_URL)+"/rest/v1/"+(table)+"?select="+(encodeURIComponent(select));
  Object.entries(filters).forEach(([k, v]) => { url += "&"+(k)+"=eq."+(encodeURIComponent(String(v))); });
  if (order) url += "&order="+(order);
  if (limit) url += "&limit="+(limit);
  // Réseau indisponible (iPhone hors ligne, coupure) : même résultat qu'une erreur HTTP — liste vide —
  // au lieu d'une promesse rejetée qui remplaçait toute l'application par l'écran « Erreur capturée ».
  try {
    const r = await fetch(url, { headers: { "apikey": SB_KEY, "Authorization": "Bearer "+(token), "Content-Type": "application/json" } });
    if (!r.ok) return [];
    const d = await r.json();
    return Array.isArray(d) ? d : [];
  } catch { return []; }
}

// Message d'erreur compréhensible (jamais "[object Object]").
function messageErreurSb(status, d) {
  if (status === 401) return "ta session a expiré — déconnecte-toi puis reconnecte-toi, puis réessaie.";
  if (status === 403) return "action non autorisée pour ce compte.";
  const brut = d?.message || d?.details || d?.hint || d?.error_description || (typeof d === "string" ? d : "");
  return brut || ("erreur Supabase " + status);
}

async function sbPost(table, data) {
  const token = await getTokenAsync();
  const url = (SB_URL)+"/rest/v1/"+(table);
  const headers = { "apikey": SB_KEY, "Authorization": "Bearer "+(token), "Content-Type": "application/json", "Prefer": "return=representation" };
  const r = await fetch(url, { method: "POST", headers, body: JSON.stringify(data) });
  let d = null;
  try { d = await r.json(); } catch { d = null; }
  if (!r.ok) {
    console.error("[sbPost] Erreur Supabase table="+table+" status="+r.status, d);
  }
  return { ok: r.ok, status: r.status, data: d, error: r.ok ? null : messageErreurSb(r.status, d) };
}

async function sbPatch(table, id, data) {
  const token = await getTokenAsync();
  let r;
  try {
    r = await fetch((SB_URL)+"/rest/v1/"+(table)+"?id=eq."+(id), {
      method: "PATCH",
      headers: { "apikey": SB_KEY, "Authorization": "Bearer "+(token),
        "Content-Type": "application/json", "Prefer": "return=representation" },
      body: JSON.stringify(data),
    });
  } catch(e) {
    return { ok:false, status:0, data:null, error:e.message };
  }
  let d = null;
  try { d = await r.json(); } catch {}
  if (!r.ok) {
    const msg = messageErreurSb(r.status, d);
    console.error("[sbPatch:"+table+":"+id+"] "+r.status+" — "+msg);
    return { ok:false, status:r.status, data:null, error:msg };
  }
  return { ok:true, status:r.status, data:Array.isArray(d)?d[0]:d, error:null };
}

async function sbDelete(table, id) {
  const token = await getTokenAsync();
  const r = await fetch((SB_URL)+"/rest/v1/"+(table)+"?id=eq."+(id), {
    method: "DELETE",
    headers: { "apikey": SB_KEY, "Authorization": "Bearer "+(token) },
  });
  return { ok: r.ok };
}

// ═══════════════════════════════════════════════════════════
// FONDATIONS TRANSVERSES — Références métier + journal d'audit
// Réutilisables par tous les pôles (Events, Odyssée, BSH, Food...)
// ═══════════════════════════════════════════════════════════

// Génère une référence lisible via la fonction SQL prochaine_reference()
// Ex: genererReference("BE") → "BE-2026-000001"
// Lance une erreur si la RPC échoue — aucun fallback horloge pour les références métier
async function genererReference(prefixe) {
  const token = await getTokenAsync();
  let errMsg = "RPC prochaine_reference indisponible";
  try {
    const r = await fetch((SB_URL)+"/rest/v1/rpc/prochaine_reference", {
      method: "POST",
      headers: { "apikey": SB_KEY, "Authorization": "Bearer "+(token),
        "Content-Type": "application/json" },
      body: JSON.stringify({ p_prefixe: prefixe }),
    });
    if (r.ok) {
      const d = await r.json();
      if (typeof d === "string" && d.length > 0) return d;
      errMsg = "RPC retournée vide ou format inattendu: "+JSON.stringify(d);
    } else {
      const txt = await r.text().catch(()=>"");
      errMsg = "HTTP "+r.status+" — "+txt.slice(0,120);
    }
  } catch(e) {
    errMsg = "Erreur réseau: "+e.message;
  }
  // Aucun fallback — une référence métier invalide corromprait les données
  throw new Error(
    "Impossible de générer la référence "+prefixe+". "+errMsg+
    "\nVérifiez que la fonction SQL prochaine_reference() existe dans Supabase."
  );
}

// ── Helper events_demandes — aligne le payload sur la vraie structure Supabase
// Colonnes réelles confirmées par information_schema (2026-07-01).
// Ne jamais envoyer id (uuid auto), created_at, updated_at.
function sanitizeEventsDemandePayload(p) {
  // Convertisseurs
  const toInt = (v) => { const n = parseInt(v, 10); return isNaN(n) ? null : n; };
  const toNum = (v) => { const n = parseFloat(v); return isNaN(n) ? null : n; };
  const toHeure = (v) => {
    if (!v) return null;
    const s = String(v).replace("h", ":").trim();
    return /^\d{1,2}:\d{2}$/.test(s) ? (s.length === 4 ? "0"+s : s) : null;
  };
  const toDate = (v) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

  return {
    reference:        p.reference        || null,
    statut:           p.statut           || "nouvelle_demande",
    client_prenom:    p.client_prenom    || null,
    client_nom:       p.client_nom       || null,
    client_tel:       p.client_tel       || null,
    client_email:     p.client_email     || null,
    date_souhaitee:   toDate(p.date_souhaitee),
    heure_souhaitee:  toHeure(p.heure_souhaitee),
    type_evenement:   p.type_evenement   || null,
    nb_invites:       toInt(p.nb_invites),
    theme:            p.theme            || null,
    couleurs:         p.couleurs         || null,
    budget:           toNum(p.budget),
    message:          p.message          || null,
    pole:             p.pole             || "Bella'Events",
    categorie:        p.categorie        || null,
    prestation:       p.prestation       || null,
    prix:             p.prix             || null,
    acompte:          p.acompte          || null,
    delai:            p.delai            || null,
    type_prestation:  p.type_prestation  || null,
    numero_devis:     p.numero_devis     || null,
    montant_estime:   toNum(p.montant_estime),
    montant_acompte:  toNum(p.montant_acompte),
    montant_solde:    toNum(p.montant_solde),
    mode_paiement:    p.mode_paiement    || null,
    statut_paiement:  p.statut_paiement  || "non_paye",
    liaison_comptable:p.liaison_comptable|| null,
    // commande_id et planning_event_id : uuid, non envoyés à la création initiale
  };
}

// Écrit une entrée dans le journal d'audit (audit_log)
// module: ex "events_demandes" | action: ex "changement_statut"
async function ecrireAudit({ module, entiteId = undefined, entiteRef = undefined, action, ancienStatut = undefined, nouveauStatut = undefined, champ = undefined, ancienneValeur = undefined, nouvelleValeur = undefined, commentaire = undefined, user = undefined }) {
  try {
    await sbPost("audit_log", {
      module, entite_id: entiteId, entite_ref: entiteRef || null,
      action,
      ancien_statut: ancienStatut || null, nouveau_statut: nouveauStatut || null,
      champ: champ || null, ancienne_valeur: ancienneValeur || null, nouvelle_valeur: nouvelleValeur || null,
      commentaire: commentaire || null,
      user_id: user?.id || null, user_nom: user ? ((user.prenom||"")+" "+(user.nom||"")).trim() : null, user_role: user?.role || null,
    });
  } catch {}
}

// ═══════════════════════════════════════════════════════════
// MOTEUR NOTIFICATIONS — Réutilisable par tous les pôles
// Canal 'interne' actif. Email/SMS/WhatsApp branchés en Phase 2.
// ═══════════════════════════════════════════════════════════

// Types de notifications disponibles
const NOTIF_TYPES = [
  "rappel_rdv",
  "validation_devis",
  "refus_devis",
  "confirmation_commande",
  "refus_commande",
  "demande_paiement",
  "rappel_prestation",
  "message_post_prestation",
  "commande_prete",
  "anniversaire_client",
  "fete_noel",
  "fete_saint_valentin",
  "fete_meres",
  "fete_peres",
  "fete_grands_meres",
  "fete_grands_peres",
  "autre",
];

// Modèles de message proposés dans "+ Créer" (Notifications) — demande
// explicite de Renée-Lise ("menu déroulant pour me faire des
// propositions"). {prenom}/{nom} sont substitués automatiquement si
// une cliente est sélectionnée dans le même formulaire ; sinon ils
// restent tels quels, modifiables à la main avant envoi. Textes
// indicatifs, à ajuster librement : pas un ton officiel imposé.
const MODELES_NOTIF = [
  { id:"",                    label:"— Message libre —" },
  { id:"commande_prete",      label:"🍽 Commande prête",           titre:"Votre commande est prête !",        message:"Bonjour {prenom}, votre commande Bella'Food est prête. Vous pouvez venir la récupérer quand vous voulez. Merci et à bientôt !" },
  { id:"anniversaire_client", label:"🎂 Anniversaire cliente",     titre:"Joyeux anniversaire !",              message:"Bonjour {prenom}, toute l'équipe Bella'Studio vous souhaite un très joyeux anniversaire ! 🎉" },
  { id:"fete_noel",           label:"🎄 Noël",                     titre:"Joyeux Noël !",                      message:"Bonjour {prenom}, nous vous souhaitons un joyeux Noël entouré(e) de vos proches ! 🎄" },
  { id:"fete_saint_valentin", label:"💝 Saint-Valentin",           titre:"Joyeuse Saint-Valentin",             message:"Bonjour {prenom}, joyeuse Saint-Valentin ! 💝" },
  { id:"fete_meres",          label:"💐 Fête des Mères",           titre:"Bonne fête des Mères",               message:"Bonjour {prenom}, toute l'équipe vous souhaite une très bonne fête des Mères ! 💐" },
  { id:"fete_peres",          label:"🎁 Fête des Pères",           titre:"Bonne fête des Pères",               message:"Bonjour {prenom}, bonne fête des Pères ! 🎁" },
  { id:"fete_grands_meres",   label:"🌸 Fête des Grands-Mères",    titre:"Bonne fête des Grands-Mères",        message:"Bonjour {prenom}, bonne fête des Grands-Mères ! 🌸" },
  { id:"fete_grands_peres",   label:"🎩 Fête des Grands-Pères",    titre:"Bonne fête des Grands-Pères",        message:"Bonjour {prenom}, bonne fête des Grands-Pères ! 🎩" },
];

// Crée une notification interne (et future email/SMS/WhatsApp)
async function creerNotification({ pole, type, titre, message, canal, userId = undefined, clientEmail = undefined, clientTel = undefined, datePrevue = undefined, sourceTable = undefined, sourceId = undefined, pushFondatrice = undefined }) {
  try {
    const reference = await genererReference("NOTIF");
    const payload = {
      reference,
      user_id:           userId     || null,
      client_email:      clientEmail|| null,
      client_tel:        clientTel  || null,
      pole:              pole       || null,
      type_notification: type       || "autre",
      titre:             titre,
      message:           message,
      canal:             canal      || "interne",
      statut:            "a_envoyer",
      date_prevue:       datePrevue ? new Date(datePrevue).toISOString() : null,
      source_table:      sourceTable|| null,
      source_id:         sourceId   || null,
    };
    const res = await sbPost("notifications", payload);
    if (!res.ok) {
      console.error("[Bellaïa][creerNotification] Échec:", res.error);
    }
    // Vraie notification push (téléphone) en plus du badge interne —
    // uniquement pour les alertes "nouvelle commande/demande" destinées
    // à la fondatrice (pushFondatrice:true explicite à l'appel), jamais
    // pour les envois manuels/ciblés clientes (anniversaires, etc.).
    if (pushFondatrice) {
      fetch("/api/notifications/push", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({titre, message, tag:pole||"notification", source_table:sourceTable||null, source_id:sourceId||null}),
      }).catch(()=>{});
    }
    return res;
  } catch (e) {
    console.error("[Bellaïa][creerNotification] Erreur réseau:", e);
    return { ok: false };
  }
}

// ═══════════════════════════════════════════════════════════
// PLANNING CENTRAL — Moteur de détection de conflits
// Réutilisable par tous les pôles (Events, Odyssée, Food, BSH...)
// ═══════════════════════════════════════════════════════════

// Marges par défaut par pôle — utilisées si planning_config_marges
// n'est pas (encore) chargée en base.
const PLANNING_MARGES_DEFAUT = {
  ODYSSEE:   { prepa:10, nettoyage:10, deplacement:20, marge:15 },
  EVENTS:    { prepa:30, nettoyage:30, deplacement:30, marge:30 },
  FOOD:      { prepa:30, nettoyage:20, deplacement:25, marge:20 },
  BSH:       { prepa:10, nettoyage:10, deplacement:20, marge:15 },
  VILO:      { prepa:5,  nettoyage:5,  deplacement:15, marge:10 },
  STRUCTURE: { prepa:0,  nettoyage:0,  deplacement:0,  marge:10 },
  GENERAL:   { prepa:0,  nettoyage:0,  deplacement:0,  marge:10 },
};

// Récupère la config de marges pour un pôle (base si possible, sinon défaut local)
async function getPlanningMarges(pole) {
  try {
    const rows = await sbGet("planning_config_marges", { select:"*", filters:{pole}, order:null, limit:1 });
    if (rows && rows[0]) {
      const r = rows[0];
      return { prepa:r.temps_preparation_min, nettoyage:r.temps_nettoyage_min, deplacement:r.temps_deplacement_min, marge:r.marge_securite_min };
    }
  } catch {}
  return PLANNING_MARGES_DEFAUT[pole] || PLANNING_MARGES_DEFAUT.GENERAL;
}

// Calcule les bornes de blocage réelles (début préparation → fin nettoyage + marge)
// à partir d'un créneau brut et des temps additionnels.
function calculerBlocagePlanning(dateDebut, dateFin, temps) {
  const debut = new Date(dateDebut);
  const fin = new Date(dateFin);
  const blocageDebut = new Date(debut.getTime() - (temps.deplacement + temps.prepa) * 60000);
  const blocageFin = new Date(fin.getTime() + (temps.nettoyage + temps.marge) * 60000);
  return { blocageDebut, blocageFin };
}

// Vérifie si un créneau est en conflit avec un événement existant du planning.
// Retourne le ou les événements en conflit (tableau vide = aucun conflit).
async function verifierConflitPlanning(blocageDebut, blocageFin, excludeId) {
  try {
    const url = (SB_URL)+"/rest/v1/planning_events?select=*&statut=neq.annulé"
      +"&blocage_debut=lt."+(encodeURIComponent(blocageFin.toISOString()))
      +"&blocage_fin=gt."+(encodeURIComponent(blocageDebut.toISOString()));
    const token = await getTokenAsync();
    const r = await fetch(url, { headers: { apikey: SB_KEY, Authorization: "Bearer "+(token), "Content-Type": "application/json" } });
    if (!r.ok) return [];
    const rows = await r.json();
    return (rows || []).filter(ev => ev.id !== excludeId);
  } catch {
    return [];
  }
}

// Crée un événement planning après vérification de conflit.
// Si conflit détecté et force=false → ne crée rien, retourne {ok:false, conflits}.
// Si force=true (passage outre, fondatrice uniquement) → crée quand même, marque conflit_force.
async function creerEvenementPlanning(params, { force = false, user = undefined } = {}) {
  const { pole, titre, dateDebut, dateFin, typeActivite, sourceTable, sourceId, lieu, necessitePresence } = params;
  const temps = await getPlanningMarges(pole);
  const { blocageDebut, blocageFin } = calculerBlocagePlanning(dateDebut, dateFin, temps);

  const conflits = await verifierConflitPlanning(blocageDebut, blocageFin, null);
  if (conflits.length > 0 && !force) {
    return { ok: false, conflits };
  }

  let reference;
  try { reference = await genererReference("PL"); }
  catch(e) { alert(e.message); return null; }
  const evt = {
    reference,
    type_activite: typeActivite || "evenement",
    pole, titre,
    source_table: sourceTable || null, source_id: sourceId || null,
    date_debut: new Date(dateDebut).toISOString(),
    date_fin: new Date(dateFin).toISOString(),
    temps_preparation_min: temps.prepa, temps_nettoyage_min: temps.nettoyage,
    temps_deplacement_min: temps.deplacement, marge_securite_min: temps.marge,
    blocage_debut: blocageDebut.toISOString(), blocage_fin: blocageFin.toISOString(),
    lieu: lieu || null,
    statut: "confirmé",
    necessite_presence_fondatrice: necessitePresence !== false,
    conflit_force: conflits.length > 0,
    conflit_commentaire: conflits.length > 0 ? "Créé malgré "+(conflits.length)+" conflit(s) détecté(s) — validé manuellement" : null,
    fondatrice_id: user?.id || null,
  };
  const res = await sbPost("planning_events", evt);
  if (res?.ok !== false) {
    await ecrireAudit({
      module: "planning_events", entiteId: res?.data?.[0]?.id || reference, entiteRef: reference,
      action: "creation", commentaire: titre + (conflits.length>0 ? " (conflit forcé)" : ""), user,
    });
  }
  return { ok: true, conflits, reference };
}

// ── Hook BSH Supabase avec fallback localStorage
function useBSHSupabase(table, localKey, init, mapRow = r => r, filtre = "") {
  const [data, setData] = useState(init);
  const [loaded, setLoaded] = useState(false);
  const tablePrecedente = useRef(table + "|" + filtre);

  useEffect(() => {
    // Changement de table (ex. stocks de la fondatrice → catalogue public pendant un aperçu client) : les lignes
    // précédentes ne restent jamais affichées en attendant la nouvelle lecture.
    if (tablePrecedente.current !== table + "|" + filtre) { tablePrecedente.current = table + "|" + filtre; setLoaded(false); setData(init); }
    // `table` peut changer (catalogue public → table complète quand la
    // fondatrice se connecte) : une lecture devenue périmée est ignorée.
    let actif = true;
    // Essayer Supabase d'abord
    const load = async () => {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const token = await getTokenAsync();
      if (!url) { setLoaded(true); return; }
      try {
        // `filtre` (ex. "univers=eq.BSH") est indispensable pour une table
        // partagée entre pôles comme `stocks` — sans lui, "order=…&limit=200"
        // renvoie les 200 lignes les plus récentes TOUS pôles confondus, et
        // les articles BSH peuvent ne jamais apparaître dans cette fenêtre
        // si d'autres pôles ont davantage de mouvements de stock récents.
        const q = filtre ? `${filtre}&order=created_at.desc&limit=200` : `order=created_at.desc&limit=200`;
        const r = await fetch((url)+"/rest/v1/"+(table)+"?"+q, {
          headers: {
            apikey: SB_KEY,
            Authorization: "Bearer "+(token),
            "Content-Type": "application/json",
          },
        });
        if (r.ok) {
          const rows = await r.json();
          if (Array.isArray(rows)) {
            // Une réponse réussie avec un tableau vide est une vraie
            // donnée (aucun article, aucun client) — pas un échec.
            // Retomber sur le cache localStorage dans ce cas-là a
            // provoqué un mirage persistant : un produit supprimé/jamais
            // réellement enregistré restait affiché indéfiniment, relu
            // puis réécrit dans le cache à chaque chargement, alors que
            // la vraie base était vide (constaté en diagnostiquant
            // pourquoi /bsh/boutique restait vide malgré des policies et
            // des colonnes pourtant correctes).
            if (!actif) return;
            setData(rows.map(mapRow));
            setLoaded(true);
            return;
          }
        }
      } catch {}
      if (!actif) return;
      // Fallback localStorage — uniquement si la requête a vraiment
      // échoué (réseau, erreur HTTP), jamais sur un succès vide.
      try {
        const s = typeof window !== "undefined" ? localStorage.getItem(localKey) : null;
        if (s) setData(JSON.parse(s));
      } catch {}
      setLoaded(true);
    };
    load();
    return () => { actif = false; };
  }, [table, filtre]);

  // Sauvegarder en localStorage à chaque changement (cache local)
  useEffect(() => {
    if (!loaded) return;
    try {
      if (typeof window !== "undefined") localStorage.setItem(localKey, JSON.stringify(data));
    } catch {}
  }, [data, loaded]);

  return [data, setData];
}

// Commandes BSH réelles — table stripe_payment_intents, filtrée par
// module=BSH (seul module qui l'utilise aujourd'hui, via ClientBSH →
// /api/payments/stripe). Remplace l'ancien useBSHSupabase("invoices",...)
// qui lisait toute la table invoices sans filtre (mélangeait les
// commandes de tous les pôles) et dont les modifications ne
// persistaient jamais côté serveur — statut_suivi (migration 0002)
// est la vraie colonne de suivi, éditable par la fondatrice/assistante.
function mapCommandeBsh(r) {
  const items = Array.isArray(r.items_json) ? r.items_json : [];
  const produit = items.length > 0
    ? items.map(i => (i.nom || "Article")+" ×"+(i.qty || 1)).join(", ")
    : (r.description || "Commande BSH");
  return {
    _uuid:   r.id,
    id:      r.commande_id || (r.id ? r.id.slice(0,8) : ""),
    client:  r.client_nom || "Client",
    produit,
    montant: (parseFloat(r.montant_total_cts) || 0) / 100,
    statut:  r.statut_suivi || "Demande reçue",
    paiement: r.statut || "created",
    date:    r.created_at ? r.created_at.slice(0,10) : today(),
    pmt:     r.type_paiement === "integral" ? "Stripe" : (r.type_paiement || "Stripe"),
    notes:   "",
  };
}

function useBshCommandesReel(moduleId) {
  const [data, setData] = useState([]);
  const [loaded, setLoaded] = useState(false);

  const charger = useCallback(async () => {
    const rows = await sbGet("stripe_payment_intents", {
      filters: { module: moduleId },
      order: "created_at.desc",
      limit: 200,
    });
    setData(rows.map(mapCommandeBsh));
    setLoaded(true);
  }, [moduleId]);

  useEffect(() => { charger(); }, [charger]);

  return { commandes: data, setCommandesLocal: setData, loaded, recharger: charger };
}

function useP1Data(table, params, deps = []) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    const d = await sbGet(table, params);
    setData(d);
    setLoading(false);
  }, [table, JSON.stringify(params), ...deps]);
  useEffect(() => { load(); }, [load]);
  return { data, loading, reload: load, setData };
}

// ═══════════════════════════════════════════════════════════
// TABLEAU DE BORD IA — Phase 1 Supabase
// ═══════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════
// DASHBOARD FONDATRICE — Vue centrale professionnelle
// ═══════════════════════════════════════════════════════════
function DashF({ user, goto }: any) {
  const [kpis, setKpis] = useState({
    ca_mois:0, encaisse_mois:0, en_attente:0, nb_retard:0,
    nb_clientes:0, nb_prospects:0, nb_vip:0, depenses_mois:0
  });
  const [events, setEvents] = useState([]);
  const [invoicesRetard, setInvoicesRetard] = useState([]);
  const [briefs, setBriefs] = useState("");
  const [briefLoading, setBriefLoading] = useState(false);
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(()=>setNow(new Date()),1000); return ()=>clearInterval(t); }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const [fin, crm, cal, inv] = await Promise.all([
          sbGet("v_dashboard_finances", { select:"*", order:null, limit:1 }),
          sbGet("v_dashboard_crm", { select:"*", order:null, limit:1 }),
          sbGet("v_calendar_upcoming", { select:"*", order:"date_debut.asc", limit:5 }),
          sbGet("invoices", { select:"*", filters:{statut:"en_retard"}, order:"date_echeance.asc", limit:3 }),
        ]);
        if (fin[0]) setKpis(k=>({...k,...fin[0]}));
        if (crm[0]) setKpis(k=>({...k,...crm[0]}));
        setEvents(cal||[]);
        setInvoicesRetard(inv||[]);
      } catch {}
    };
    load();
  }, []);

  const genBrief = async () => {
    setBriefLoading(true);
    try {
      const ctx = [
        "Tu es Bellaïa, assistante de Renée-Lise Vilosa, fondatrice de Bella Studio.",
        "Données temps réel :",
        "CA facturé ce mois : "+(kpis.ca_mois||0)+"€ | Encaissé : "+(kpis.encaisse_mois||0)+"€",
        "En attente paiement : "+(kpis.en_attente||0)+"€ | Factures en retard : "+(kpis.nb_retard||0),
        "Clientes actives : "+(kpis.nb_clientes||0)+" | Prospects : "+(kpis.nb_prospects||0)+" | VIP : "+(kpis.nb_vip||0),
        "Evenements a venir : "+(events.length),
        "Genere un brief matinal motivant, elegant, direct. 5 lignes max. Priorites du jour."
      ].join(" | ");
      const r = await fetch("/api/chat", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({system:ctx,messages:[{role:"user",content:"Brief du matin"}]})});
      const d = await r.json();
      setBriefs(d.content?.[0]?.text||"");
    } catch { setBriefs("Connexion IA indisponible."); }
    setBriefLoading(false);
  };

  const countdown = (ds) => {
    const diff = new Date(ds).getTime() - now.getTime();
    if (diff <= 0) return "Jour J ✦";
    const j = Math.floor(diff/86400000);
    const h = Math.floor((diff%86400000)/3600000);
    const m = Math.floor((diff%3600000)/60000);
    const s = Math.floor((diff%60000)/1000);
    if (j>1) return "J-"+(j);
    if (j===1) return "Demain";
    return (h)+"h "+(String(m).padStart(2,"0"))+"m "+(String(s).padStart(2,"0"))+"s";
  };

  const POLES = [
    {id:"bsh",     ico:"✦",  nom:"BSH",          col:"#6B1A2B"},
    {id:"odyssee", ico:"💅", nom:"Odyssée",       col:"#3730a3"},
    {id:"events",  ico:"✨", nom:"Events",        col:"#065f46"},
    {id:"food",    ico:"🍃", nom:"Food",          col:"#15803d"},
    {id:"vilo",    ico:"📋", nom:"Vilo",          col:"#1d4ed8"},
    {id:"editions",ico:"📚", nom:"Éditions",      col:"#92400e"},
    {id:"mtp",     ico:"🌺", nom:"Mo Ti-Péyi",    col:"#7e22ce"},
    {id:"struct",  ico:"🏗", nom:"Structure",     col:"#0f766e"},
  ];

  return (
    <div style={{display:"flex",flexDirection:"column",gap:18}}>
      {/* En-tête */}
      <div>
        <div style={{fontSize:11,color:B.muted,textTransform:"uppercase",letterSpacing:"0.1em"}}>{now.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"})}</div>
        <h1 style={{margin:"4px 0 0",fontSize:22,fontWeight:900,color:B.cream,fontFamily:FS}}>Bonjour, {user?.prenom||"Renée-Lise"} ✦</h1>
        <div style={{fontSize:12,color:B.muted}}>Bellaïa prépare. Toi, tu décides.</div>
      </div>

      {/* Brief IA */}
      <div style={{background:"linear-gradient(135deg,"+(B.violet)+"20,"+(B.gold)+"10)",border:"1px solid "+(B.border),borderRadius:14,padding:"13px 15px"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:briefs?8:0}}>
          <span style={{fontSize:12,fontWeight:700,color:B.gold}}>✦ Brief Bellaïa</span>
          <Btn sm v="ghost" onClick={genBrief} disabled={briefLoading}>{briefLoading?"…":briefs?"Actualiser":"Générer"}</Btn>
        </div>
        {briefs && <p style={{margin:0,fontSize:12,color:B.cream,lineHeight:1.7,whiteSpace:"pre-wrap"}}>{briefs}</p>}
        {!briefs && !briefLoading && <p style={{margin:0,fontSize:11,color:B.muted}}>Génère ton brief quotidien avec l'IA.</p>}
      </div>

      {/* Agenda — tout en haut, visible dès l'ouverture sans scroller, et
          les factures en retard juste en dessous (les deux informations
          qu'on veut voir d'un coup d'œil en arrivant). */}
      {events.length>0&&(
        <div>
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:8}}>
            <span style={{fontSize:12,fontWeight:800,color:B.cream}}>📅 Agenda</span>
            <span style={{fontSize:11,color:B.violetL,cursor:"pointer"}} onClick={()=>goto("calendrier")}>Voir tout →</span>
          </div>
          {events.slice(0,3).map(e=>(
            <div key={e.id} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:11,padding:"10px 13px",marginBottom:6,borderLeft:"3px solid "+(e.couleur||B.violet)}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div>
                  <div style={{fontSize:12,fontWeight:700,color:B.cream}}>{e.titre}</div>
                  {e.lieu&&<div style={{fontSize:10,color:B.muted}}>📍 {e.lieu}</div>}
                </div>
                <div style={{textAlign:"right"}}>
                  <div style={{fontSize:e.compte_rebours?13:11,fontWeight:700,color:e.compte_rebours?B.gold:B.violetL,fontFamily:e.compte_rebours?FS:SA}}>{countdown(e.date_debut)}</div>
                  <div style={{fontSize:9,color:B.muted}}>{new Date(e.date_debut).toLocaleDateString("fr-FR",{day:"2-digit",month:"short"})}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {invoicesRetard.length>0&&(
        <div style={{background:"rgba(180,80,80,0.1)",border:"1px solid rgba(180,80,80,0.3)",borderRadius:12,padding:"11px 14px"}}>
          <div style={{fontSize:12,fontWeight:800,color:B.danger,marginBottom:6}}>⚠ {invoicesRetard.length} facture{invoicesRetard.length>1?"s":""} en retard</div>
          {invoicesRetard.map(i=><div key={i.id} style={{fontSize:11,color:B.danger,marginBottom:3}}>{i.client_nom} — {i.solde_restant}€</div>)}
          <div style={{marginTop:8}}><Btn sm v="danger" onClick={()=>goto("finances")}>Traiter →</Btn></div>
        </div>
      )}

      {/* KPIs Finances */}
      <div>
        <div style={{display:"flex",justifyContent:"space-between",marginBottom:8}}>
          <span style={{fontSize:12,fontWeight:800,color:B.cream}}>€ Finances</span>
          <span style={{fontSize:11,color:B.violetL,cursor:"pointer"}} onClick={()=>goto("finances")}>Voir tout →</span>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
          {[
            {l:"CA facturé",v:((kpis.ca_mois||0).toLocaleString("fr"))+"€",acc:true},
            {l:"Encaissé",v:((kpis.encaisse_mois||0).toLocaleString("fr"))+"€",acc:true},
            {l:"En attente",v:((kpis.en_attente||0).toLocaleString("fr"))+"€"},
            {l:"Retards",v:kpis.nb_retard||0,warn:(kpis.nb_retard||0)>0},
          ].map(s=>(
            <div key={s.l} style={{background:B.card,border:"1px solid "+(s.warn?"rgba(180,80,80,0.5)":s.acc?B.borderG:B.border),borderRadius:11,padding:"11px 12px"}}>
              <div style={{fontSize:20,fontWeight:900,color:s.warn?B.danger:s.acc?B.gold:B.violetL,fontFamily:FS}}>{s.v}</div>
              <div style={{fontSize:10,color:B.muted,marginTop:2}}>{s.l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* KPIs CRM */}
      <div>
        <div style={{display:"flex",justifyContent:"space-between",marginBottom:8}}>
          <span style={{fontSize:12,fontWeight:800,color:B.cream}}>👥 CRM</span>
          <span style={{fontSize:11,color:B.violetL,cursor:"pointer"}} onClick={()=>goto("crm")}>Voir tout →</span>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:7}}>
          {[{l:"Clientes",v:kpis.nb_clientes||0},{l:"Prospects",v:kpis.nb_prospects||0},{l:"VIP",v:kpis.nb_vip||0}].map(s=>(
            <div key={s.l} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:11,padding:"10px 9px",textAlign:"center"}}>
              <div style={{fontSize:19,fontWeight:900,color:B.violetL,fontFamily:FS}}>{s.v}</div>
              <div style={{fontSize:10,color:B.muted,marginTop:2}}>{s.l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Accès rapides pôles — même habillage visuel que les cartes KPI
          (bordure haute colorée, pas latérale) pour une page cohérente de
          haut en bas, avec un chevron qui rend la navigation évidente. */}
      <div>
        <div style={{fontSize:12,fontWeight:800,color:B.cream,marginBottom:10}}>Pôles Bella'Studio</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
          {POLES.map(p=>(
            <div key={p.id} style={{background:B.card,border:"1px solid "+(B.border),borderTop:"3px solid "+(p.col),borderRadius:11,padding:"11px 12px",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"space-between"}} onClick={()=>goto(p.id)}>
              <div>
                <div style={{fontSize:18,marginBottom:4}}>{p.ico}</div>
                <div style={{fontSize:12,fontWeight:700,color:B.cream}}>{p.nom}</div>
              </div>
              <span style={{fontSize:14,color:B.muted}}>›</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// ACTIVITÉS CLIENT — CRM Phase 1
// ═══════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════
// FICHE CLIENT COMPLÈTE — Historique chronologique complet
// ═══════════════════════════════════════════════════════════
function FicheClientF({ client, onClose }: any) {
  const [ong, setOng] = useState("apercu");
  const [invoices, setInvoices]   = useState([]);
  const [quotes, setQuotes]       = useState([]);
  const [payments, setPayments]   = useState([]);
  const [activities, setActivities] = useState([]);
  const [cmds, setCmds]           = useState([]);
  const [loading, setLoading]     = useState(true);

  useEffect(() => {
    if (!client?.id) return;
    const load = async () => {
      setLoading(true);
      const [inv, quo, pay, act, cmd] = await Promise.all([
        sbGet("invoices",          { select:"*", order:"date_emission.desc", limit:50 }).then(d=>(d||[]).filter(x=>x.client_id===client.id||x.client_nom===(client.prenom||"")+" "+(client.nom||"").trim())),
        sbGet("quotes",            { select:"*", order:"date_emission.desc", limit:50 }).then(d=>(d||[]).filter(x=>x.client_id===client.id||x.client_nom===(client.prenom||"")+" "+(client.nom||"").trim())),
        sbGet("payments",          { select:"*", order:"date_paiement.desc", limit:50 }).then(d=>(d||[]).filter(x=>x.client_id===client.id)),
        sbGet("client_activities", { select:"*", order:"date_activite.desc", limit:50 }).then(d=>(d||[]).filter(x=>x.client_id===client.id)),
        sbGet("events_commandes",  { select:"*", order:"created_at.desc",   limit:50 }).then(d=>(d||[]).filter(x=>x.client_email===client.email||x.client_nom===(client.prenom||"")+" "+(client.nom||"").trim())),
      ]);
      setInvoices(inv); setQuotes(quo); setPayments(pay);
      setActivities(act); setCmds(cmd);
      setLoading(false);
    };
    load();
  }, [client?.id]);

  const totalEncaisse = payments.filter(p=>p.statut==="reçu").reduce((s,p)=>s+(parseFloat(p.montant)||0),0);
  const totalFacture  = invoices.reduce((s,i)=>s+(parseFloat(i.total_ttc)||0),0);

  const ONGS = [
    {id:"apercu",    l:"📊 Aperçu"},
    {id:"factures",  l:"💰 Factures ("+(invoices.length)+")"},
    {id:"devis",     l:"📋 Devis ("+(quotes.length)+")"},
    {id:"paiements", l:"💳 Paiements ("+(payments.length)+")"},
    {id:"commandes", l:"🛒 Commandes ("+(cmds.length)+")"},
    {id:"activites", l:"⚡ Activités ("+(activities.length)+")"},
  ];

  const nomComplet = (client.prenom||"")+" "+(client.nom||"").trim() || client.email || "—";

  return (
    <div style={{position:"fixed", paddingTop:"env(safe-area-inset-top, 0px)", paddingBottom:"env(safe-area-inset-bottom, 0px)", boxSizing:"border-box",inset:0,background:"rgba(0,0,0,0.85)",zIndex:300,display:"flex",flexDirection:"column"}}>
      {/* Header */}
      <div style={{background:B.deep,borderBottom:"1px solid "+(B.border),padding:"14px 16px",display:"flex",justifyContent:"space-between",alignItems:"center",flexShrink:0}}>
        <div>
          <div style={{fontSize:18,fontWeight:800,color:B.cream,fontFamily:FS}}>{nomComplet}</div>
          <div style={{fontSize:11,color:B.muted,marginTop:2}}>{client.email||"—"} · {client.ville||"—"} · {client.vip_level||"Bronze"}</div>
        </div>
        <button onClick={onClose} style={{background:"rgba(255,255,255,0.08)",border:"none",borderRadius:10,padding:"8px 14px",color:B.cream,cursor:"pointer",fontSize:14,fontFamily:SA}}>✕</button>
      </div>

      {/* Navigation onglets */}
      <div style={{display:"flex",gap:6,overflowX:"auto",WebkitOverflowScrolling:"touch",padding:"10px 14px",borderBottom:"1px solid "+(B.border),background:B.deep,flexShrink:0}}>
        {ONGS.map(o=>(
          <button key={o.id} onClick={()=>setOng(o.id)}
            style={{padding:"5px 11px",borderRadius:99,border:"1px solid "+(ong===o.id?B.gold:B.border),background:ong===o.id?(B.gold+"18"):"transparent",color:ong===o.id?B.gold:B.muted,cursor:"pointer",fontSize:10,fontWeight:ong===o.id?700:400,whiteSpace:"nowrap",fontFamily:SA}}>
            {o.l}
          </button>
        ))}
      </div>

      {/* Contenu */}
      <div style={{flex:1,overflowY:"auto",padding:"14px"}}>
        {loading && <div style={{textAlign:"center",color:B.muted,padding:30}}>Chargement…</div>}

        {/* Aperçu */}
        {!loading && ong==="apercu" && (
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
              {[
                {l:"Total facturé",  v:(totalFacture.toFixed(2))+"€",  c:B.gold},
                {l:"Total encaissé", v:(totalEncaisse.toFixed(2))+"€", c:"#4ade80"},
                {l:"Devis",          v:quotes.length,                   c:B.violetL},
                {l:"Commandes",      v:cmds.length,                     c:"#0d9488"},
              ].map(k=>(
                <div key={k.l} style={{flex:1,minWidth:70,background:(k.c)+"12",border:"1px solid "+(k.c)+("30"),borderRadius:12,padding:"12px 10px",textAlign:"center"}}>
                  <div style={{fontSize:16,fontWeight:700,color:k.c,fontFamily:FS}}>{k.v}</div>
                  <div style={{fontSize:9,color:B.muted,marginTop:2}}>{k.l}</div>
                </div>
              ))}
            </div>
            {/* Infos client */}
            <div style={{background:"rgba(255,255,255,0.04)",border:"1px solid "+(B.border),borderRadius:12,padding:"12px 14px"}}>
              <div style={{fontSize:11,fontWeight:700,color:B.muted,marginBottom:8,textTransform:"uppercase",letterSpacing:"0.05em"}}>Informations</div>
              {[
                ["Email",        client.email],
                ["Téléphone",    client.telephone],
                ["Ville",        client.ville],
                ["Canal",        client.canal_acquisition],
                ["Client depuis",client.created_at?.slice(0,10)],
                ["Notes",        client.notes_internes],
              ].filter(([,v])=>v).map(([l,v])=>(
                <div key={l} style={{display:"flex",justifyContent:"space-between",marginBottom:5,fontSize:12}}>
                  <span style={{color:B.muted}}>{l}</span>
                  <span style={{color:B.cream,fontWeight:500,maxWidth:"60%",textAlign:"right"}}>{v}</span>
                </div>
              ))}
            </div>
            {/* Chronologie récente */}
            <div style={{fontSize:11,fontWeight:700,color:B.muted,textTransform:"uppercase",letterSpacing:"0.05em",marginTop:4}}>Activité récente</div>
            {[
              ...invoices.slice(0,3).map(i=>({date:i.date_emission,ico:"💰",txt:"Facture "+(i.numero||i.id?.slice(0,8)||"—")+" — "+(parseFloat(i.total_ttc||0).toFixed(0))+"€",statut:i.statut})),
              ...quotes.slice(0,2).map(q=>({date:q.date_emission,ico:"📋",txt:"Devis "+(q.numero||q.id?.slice(0,8)||"—")+" — "+(parseFloat(q.total_ttc||0).toFixed(0))+"€",statut:q.statut})),
              ...activities.slice(0,3).map(a=>({date:a.date_activite,ico:"⚡",txt:a.notes||a.type_activite,statut:""})),
            ].sort((a,b)=>(b.date||"").localeCompare(a.date||"")).slice(0,6).map((item,i)=>(
              <div key={i} style={{display:"flex",gap:10,alignItems:"flex-start",padding:"8px 0",borderBottom:"1px solid "+(B.border)}}>
                <span style={{fontSize:16,flexShrink:0}}>{item.ico}</span>
                <div style={{flex:1}}>
                  <div style={{fontSize:11,color:B.cream}}>{item.txt}</div>
                  {item.statut&&<span style={{fontSize:9,color:B.muted}}>{item.statut}</span>}
                </div>
                <div style={{fontSize:10,color:B.muted,flexShrink:0}}>{item.date||"—"}</div>
              </div>
            ))}
          </div>
        )}

        {/* Factures */}
        {!loading && ong==="factures" && (
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {invoices.length===0?<div style={{textAlign:"center",color:B.muted,padding:20}}>Aucune facture</div>:
            invoices.map(inv=>(
              <div key={inv.id} style={{background:"rgba(255,255,255,0.04)",border:"1px solid "+(B.border),borderRadius:12,padding:"11px 13px"}}>
                <div style={{display:"flex",justifyContent:"space-between"}}>
                  <div><div style={{fontSize:12,fontWeight:600,color:B.cream}}>{inv.numero||inv.id?.slice(0,8)||"—"}</div><div style={{fontSize:10,color:B.muted}}>{inv.objet||"—"} · {inv.date_emission||"—"}</div></div>
                  <div style={{textAlign:"right"}}><div style={{fontSize:14,fontWeight:700,color:B.gold}}>{parseFloat(inv.total_ttc||0).toFixed(2)}€</div><div style={{fontSize:10,color:B.muted}}>{inv.statut}</div></div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Devis */}
        {!loading && ong==="devis" && (
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {quotes.length===0?<div style={{textAlign:"center",color:B.muted,padding:20}}>Aucun devis</div>:
            quotes.map(q=>(
              <div key={q.id} style={{background:"rgba(255,255,255,0.04)",border:"1px solid "+(B.border),borderRadius:12,padding:"11px 13px"}}>
                <div style={{display:"flex",justifyContent:"space-between"}}>
                  <div><div style={{fontSize:12,fontWeight:600,color:B.cream}}>{q.numero||q.id?.slice(0,8)||"—"}</div><div style={{fontSize:10,color:B.muted}}>{q.objet||"—"} · {q.date_emission||"—"}</div></div>
                  <div style={{textAlign:"right"}}><div style={{fontSize:14,fontWeight:700,color:B.gold}}>{parseFloat(q.total_ttc||0).toFixed(2)}€</div><div style={{fontSize:10,color:B.muted}}>{q.statut}</div></div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Paiements */}
        {!loading && ong==="paiements" && (
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {payments.length===0?<div style={{textAlign:"center",color:B.muted,padding:20}}>Aucun paiement</div>:
            payments.map(p=>(
              <div key={p.id} style={{background:"rgba(255,255,255,0.04)",border:"1px solid "+(B.border),borderRadius:12,padding:"11px 13px"}}>
                <div style={{display:"flex",justifyContent:"space-between"}}>
                  <div><div style={{fontSize:12,fontWeight:600,color:B.cream}}>{p.mode_paiement||p.provider||"—"}</div><div style={{fontSize:10,color:B.muted}}>{p.date_paiement||"—"} · {p.reference||"—"}</div></div>
                  <div style={{textAlign:"right"}}><div style={{fontSize:14,fontWeight:700,color:p.statut==="reçu"?"#4ade80":B.gold}}>{parseFloat(p.montant||0).toFixed(2)}€</div><div style={{fontSize:10,color:B.muted}}>{p.statut}</div></div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Commandes */}
        {!loading && ong==="commandes" && (
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {cmds.length===0?<div style={{textAlign:"center",color:B.muted,padding:20}}>Aucune commande</div>:
            cmds.map(cmd=>(
              <div key={cmd.id} style={{background:"rgba(255,255,255,0.04)",border:"1px solid "+(B.border),borderRadius:12,padding:"11px 13px"}}>
                <div style={{display:"flex",justifyContent:"space-between"}}>
                  <div><div style={{fontSize:12,fontWeight:600,color:B.cream}}>{cmd.type_evenement||"Commande"}</div><div style={{fontSize:10,color:B.muted}}>{cmd.date_evenement||"—"}</div></div>
                  <div style={{textAlign:"right"}}><div style={{fontSize:14,fontWeight:700,color:B.gold}}>{parseFloat(cmd.montant_total||0).toFixed(2)}€</div><div style={{fontSize:10,color:B.muted}}>{cmd.statut}</div></div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Activités */}
        {!loading && ong==="activites" && (
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {activities.length===0?<div style={{textAlign:"center",color:B.muted,padding:20}}>Aucune activité enregistrée</div>:
            activities.map(a=>(
              <div key={a.id} style={{background:"rgba(255,255,255,0.04)",border:"1px solid "+(B.border),borderRadius:12,padding:"11px 13px",borderLeft:"3px solid "+(B.violetL)}}>
                <div style={{display:"flex",justifyContent:"space-between"}}>
                  <div><div style={{fontSize:12,fontWeight:600,color:B.cream,textTransform:"capitalize"}}>{a.type_activite}</div><div style={{fontSize:10,color:B.muted}}>{a.notes||"—"}</div></div>
                  <div style={{fontSize:10,color:B.muted}}>{a.date_activite||"—"}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ActivitesCrmF() {
  const [activites, setActivites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState<any>({});

  const TYPES_ACT = ["appel","email","rdv","devis","commande","paiement","relance","note","autre"];

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await sbGet("client_activities", {
          select: "*, clients(nom,prenom)",
          order: "date_activite.desc",
          limit: 100,
        });
        setActivites(data || []);
      } catch {}
      setLoading(false);
    };
    load();
  }, []);

  const save = async () => {
    if (!form.type_activite) return;
    await sbPost("client_activities", {
      ...form,
      date_activite: form.date_activite || new Date().toISOString().split("T")[0],
    });
    setModal(false);
    setForm({});
    // Recharger
    const data = await sbGet("client_activities", { select: "*, clients(nom,prenom)", order: "date_activite.desc", limit: 100 });
    setActivites(data || []);
  };

  const TYPE_ICO = {appel:"📞",email:"📧",rdv:"📅",devis:"📋",commande:"🛒",paiement:"💳",relance:"🔔",note:"📝",autre:"⚡"};

  return (
    <div style={{display:"flex",flexDirection:"column",gap:12}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div>
          <div style={{fontSize:15,fontWeight:800,color:B.cream,fontFamily:FS}}>⚡ Activités clients</div>
          <div style={{fontSize:10,color:B.muted}}>{activites.length} activité{activites.length>1?"s":""} enregistrée{activites.length>1?"s":""}</div>
        </div>
        <Btn v="gold" onClick={()=>{setForm({type_activite:"note",date_activite:new Date().toISOString().split("T")[0]});setModal(true);}}>
          + Activité
        </Btn>
      </div>

      {loading && <div style={{textAlign:"center",color:B.muted,padding:20}}>Chargement…</div>}

      {!loading && activites.length === 0 && (
        <div style={{textAlign:"center",color:B.muted,padding:24,fontSize:13}}>
          Aucune activité enregistrée.<br/>
          <span style={{fontSize:11}}>Enregistrez vos appels, emails, rdv et notes clients ici.</span>
        </div>
      )}

      <div style={{display:"flex",flexDirection:"column",gap:8}}>
        {activites.map(a => (
          <div key={a.id} style={{background:"rgba(255,255,255,0.04)",border:"1px solid "+(B.border),borderRadius:12,padding:"10px 13px",borderLeft:"3px solid "+(B.violetL)}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
              <div style={{flex:1}}>
                <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:3}}>
                  <span style={{fontSize:14}}>{TYPE_ICO[a.type_activite]||"⚡"}</span>
                  <span style={{fontSize:11,fontWeight:700,color:B.cream,textTransform:"capitalize"}}>{a.type_activite}</span>
                  {a.clients?.nom&&<span style={{fontSize:10,color:B.muted}}>· {a.clients.prenom||""} {a.clients.nom}</span>}
                </div>
                {a.notes&&<div style={{fontSize:11,color:B.muted,lineHeight:1.5}}>{a.notes}</div>}
              </div>
              <div style={{fontSize:10,color:B.muted,flexShrink:0,marginLeft:8}}>{a.date_activite||"—"}</div>
            </div>
          </div>
        ))}
      </div>

      {modal&&(
        <Mdl title="Nouvelle activité" onClose={()=>setModal(false)}>
          <Fld label="Type *">
            <Sel value={form.type_activite||"note"} onChange={e=>setForm({...form,type_activite:e.target.value})} options={TYPES_ACT}/>
          </Fld>
          <Fld label="Date"><Inp type="date" value={form.date_activite||""} onChange={e=>setForm({...form,date_activite:e.target.value})}/></Fld>
          <Fld label="Notes"><Inp value={form.notes||""} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Description de l'activité" rows={3}/></Fld>
          <Fld label="Résultat"><Inp value={form.resultat||""} onChange={e=>setForm({...form,resultat:e.target.value})} placeholder="Ex : devis envoyé, RDV confirmé…"/></Fld>
          <div style={{display:"flex",gap:8}}>
            <Btn onClick={save} full v="gold">Enregistrer</Btn>
            <Btn onClick={()=>setModal(false)} v="ghost">Annuler</Btn>
          </div>
        </Mdl>
      )}
    </div>
  );
}

function CrmF({ user }: any) {
  const [ong, setOng] = useOngletMemorise<string>("crm", "clients");
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState<any>({});
  const [ficheClient, setFicheClient] = useState(null); // FicheClientF ouverte
  const [search, setSearch] = useState("");
  const [poles, setPoles] = useState([]);

  const { data: clients, loading: lCli, reload: rCli } = useP1Data("clients", { select: "*", order: "nom.asc", limit: 200 }, []);
  const { data: prospects, loading: lPro, reload: rPro } = useP1Data("prospects", { select: "*", order: "date_relance.asc", limit: 200 }, []);

  useEffect(() => { sbGet("business_units", { select: "code,nom", order: "ordre.asc" }).then(setPoles); }, []);

  const getFondId = () => user?.id || "";

  // Clients filtrés
  const clientsFiltres = clients.filter(c =>
    !search || (c.nom)+" "+(c.prenom)+" "+(c.email)+" "+(c.tel).toLowerCase().includes(search.toLowerCase())
  );
  const prospectsFiltres = prospects.filter(p =>
    !search || (p.nom)+" "+(p.prenom)+" "+(p.email).toLowerCase().includes(search.toLowerCase())
  );

  const saveClient = async () => {
    if (!form.nom?.trim()) return;
    const d = { ...form, fondatrice_id: getFondId(), updated_at: new Date().toISOString() };
    delete d._edit; delete d._type;
    if (form._edit) {
      const rp = await sbPatch("clients", form._edit, d);
      if (!rp.ok) { alert("Erreur mise à jour client.\n"+(rp.error||"")); return; }
    } else {
      const rc = await sbPost("clients", d);
      if (!rc.ok) { alert("Erreur création client.\n"+(rc.error||"")); return; }
    }
    rCli(); setModal(null);
  };

  const convertirProspect = async (prospect) => {
    if (!confirm("Convertir "+(prospect.prenom||"")+" "+(prospect.nom)+" en client ?")) return;
    // 1. Créer le client depuis le prospect
    const clientData = {
      nom:               prospect.nom,
      prenom:            prospect.prenom || "",
      email:             prospect.email  || "",
      telephone:         prospect.telephone || "",
      ville:             prospect.ville  || "",
      type_client:       "cliente",
      statut:            "actif",
      canal_acquisition: prospect.source || "WhatsApp",
      notes_internes:    prospect.notes  || "",
      fondatrice_id:     getFondId(),
    };
    const rcConv = await sbPost("clients", clientData);
    if (!rcConv.ok) { alert("Erreur conversion prospect.\n"+(rcConv.error||"")); return; }
    // 2. Marquer le prospect comme converti
    const rProspConv = await sbPatch("prospects", prospect.id, { statut: "converti", updated_at: new Date().toISOString() });
    if (!rProspConv.ok) console.error("[convertirProspect] sbPatch prospects:", rProspConv.error);
    // 3. Enregistrer l'activité (non bloquant)
    sbPost("client_activities", {
      type_activite: "note",
      notes:         "Converti depuis prospect le "+(today()),
      date_activite: today(),
      fondatrice_id: getFondId(),
    });
    rPro();
    alert("✅ "+(prospect.prenom||"")+" "+(prospect.nom)+" converti en client !");
  };

  const saveProspect = async () => {
    if (!form.nom?.trim()) return;
    const d = { ...form, fondatrice_id: getFondId(), updated_at: new Date().toISOString() };
    delete d._edit; delete d._type;
    if (form._edit) {
      const rpp = await sbPatch("prospects", form._edit, d);
      if (!rpp.ok) { alert("Erreur mise à jour prospect.\n"+(rpp.error||"")); return; }
    } else {
      const rpn = await sbPost("prospects", d);
      if (!rpn.ok) { alert("Erreur création prospect.\n"+(rpn.error||"")); return; }
    }
    rPro(); setModal(null);
  };

  const delClient = async (id) => { if (confirm("Supprimer cette cliente ?")) { await sbDelete("clients", id); rCli(); } };
  const delProspect = async (id) => { if (confirm("Supprimer ce prospect ?")) { await sbDelete("prospects", id); rPro(); } };

  const STATUTS_CLI = ["actif","inactif","archivé"];
  const TYPES_CLI = ["cliente","prospect","vip","prestataire","partenaire"];
  const SOURCES = ["WhatsApp","Instagram","TikTok","Événement","Recommandation","Web","Autre"];
  const FIDELITES = ["standard","Bronze","Argent","Or","Diamant"];
  const STATUTS_PRO = ["nouveau","contacté","en discussion","devis envoyé","converti","perdu"];
  const fideliteColor = f => ({Or:B.gold,Diamant:"#90d0f0",Argent:"#8a9ab0",Bronze:"#8B6030"}[f]||B.muted);

  return (
    <div style={{display:"flex",flexDirection:"column",gap:16}}>
      <SH t="CRM" s={(clients.length)+" cliente"+(clients.length!==1?"s":"")+" · "+(prospects.length)+" prospect"+(prospects.length!==1?"s":"")}/>

      {/* Onglets */}
      <div style={{display:"flex",gap:6}}>
        {[["clients","👥 Clientes"],["prospects","🎯 Prospects"],["relances","🔔 Relances"],["activites","⚡ Activités"]].map(([id,l])=>(
          <button key={id} onClick={()=>setOng(id)} style={{padding:"6px 12px",borderRadius:99,border:"none",cursor:"pointer",fontSize:11,fontWeight:700,background:ong===id?B.violet:B.card,color:ong===id?"#fff":B.muted,fontFamily:SA}}>{l}</button>
        ))}
      </div>

      {/* Recherche */}
      <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Rechercher..." style={{width:"100%",background:B.surface,border:"1px solid "+(B.border),borderRadius:10,padding:"8px 12px",color:B.cream,fontSize:13,outline:"none",fontFamily:SA,boxSizing:"border-box"}}/>

      {/* ── CLIENTES ── */}
      {ong==="clients"&&(
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          <div style={{display:"flex",justifyContent:"flex-end"}}>
            <Btn sm onClick={()=>{setForm({type_client:"cliente",statut:"actif",pays:"France",fondatrice_id:getFondId()});setModal("cli");}}>+ Nouvelle cliente</Btn>
          </div>
          {lCli&&<div style={{textAlign:"center",padding:"20px",color:B.muted,fontSize:12}}>Chargement…</div>}
          {!lCli&&clientsFiltres.length===0&&<div style={{textAlign:"center",padding:"28px",color:B.muted,fontSize:13}}>Aucune cliente</div>}
          {clientsFiltres.map(c=>(
            <div key={c.id} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:13,padding:"13px 14px"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                <div style={{flex:1}}>
                  <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:3}}>
                    <span style={{fontSize:14,fontWeight:800,color:B.cream,fontFamily:FS}}>{c.nom}{c.prenom ? " "+(c.prenom) : ""}</span>
                    {c.niveau_fidelite&&c.niveau_fidelite!=="standard"&&<span style={{fontSize:9,fontWeight:700,color:fideliteColor(c.niveau_fidelite),background:(fideliteColor(c.niveau_fidelite))+"22",borderRadius:4,padding:"1px 6px"}}>{c.niveau_fidelite}</span>}
                  </div>
                  {c.tel&&<div style={{fontSize:11,color:B.muted}}>{c.tel}</div>}
                  {c.ville&&<div style={{fontSize:11,color:B.muted}}>📍 {c.ville}{c.pole ? " · "+(c.pole) : ""}</div>}
                  {c.adresse&&<div style={{fontSize:11,color:B.muted}}>🏠 {c.adresse}</div>}
                  {c.date_naissance&&<div style={{fontSize:11,color:B.muted}}>🎂 {fmt(c.date_naissance)}</div>}
                  {c.preferences&&<div style={{fontSize:11,color:B.muted,marginTop:2}}>💫 {c.preferences}</div>}
                </div>
                <div style={{textAlign:"right",flexShrink:0}}>
                  {(c.ca_total||0)>0&&<div style={{fontSize:14,fontWeight:700,color:B.gold,marginBottom:4}}>{c.ca_total}€</div>}
                  <Bdg s={c.statut||"actif"}/>
                  <div style={{display:"flex",gap:4,marginTop:6,justifyContent:"flex-end"}}>
                    <Btn sm v="ghost" onClick={()=>setFicheClient(c)}>📋 Fiche</Btn>
                    <Btn sm v="ghost" onClick={()=>{setForm({...c,_edit:c.id});setModal("cli");}}>✏</Btn>
                    <Btn sm v="danger" onClick={()=>delClient(c.id)}>✕</Btn>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── PROSPECTS ── */}
      {ong==="prospects"&&(
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          <div style={{display:"flex",justifyContent:"flex-end"}}>
            <Btn sm onClick={()=>{setForm({statut:"nouveau",probabilite:50,date_contact:today(),fondatrice_id:getFondId()});setModal("pro");}}>+ Nouveau prospect</Btn>
          </div>
          {lPro&&<div style={{textAlign:"center",padding:"20px",color:B.muted,fontSize:12}}>Chargement…</div>}
          {!lPro&&prospectsFiltres.length===0&&<div style={{textAlign:"center",padding:"28px",color:B.muted,fontSize:13}}>Aucun prospect</div>}
          {prospectsFiltres.map(p=>(
            <div key={p.id} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:13,padding:"13px 14px"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                <div style={{flex:1}}>
                  <div style={{fontSize:13,fontWeight:800,color:B.cream,fontFamily:FS,marginBottom:3}}>{p.nom}{p.prenom ? " "+(p.prenom) : ""}</div>
                  {p.tel&&<div style={{fontSize:11,color:B.muted}}>{p.tel}</div>}
                  {p.interet&&<div style={{fontSize:11,color:B.muted,marginTop:2}}>💡 {p.interet}</div>}
                  {p.date_relance&&<div style={{fontSize:11,color:new Date(p.date_relance)<new Date()?B.warning:B.muted,marginTop:2}}>🔔 Relance : {fmt(p.date_relance)}</div>}
                </div>
                <div style={{textAlign:"right",flexShrink:0}}>
                  <Bdg s={p.statut||"nouveau"}/>
                  {p.probabilite&&<div style={{fontSize:10,color:B.muted,marginTop:3}}>{p.probabilite}% conv.</div>}
                  <div style={{display:"flex",gap:4,marginTop:6,justifyContent:"flex-end"}}>
                    {p.statut!=="converti"&&<Btn sm v="gold" onClick={()=>convertirProspect(p)}>→ Client</Btn>}
                    <Btn sm v="ghost" onClick={()=>{setForm({...p,_edit:p.id});setModal("pro");}}>✏</Btn>
                    <Btn sm v="danger" onClick={()=>delProspect(p.id)}>✕</Btn>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── RELANCES ── */}
      {ong==="relances"&&(
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          <div style={{fontSize:11,color:B.muted,marginBottom:4}}>Prospects à relancer aujourd'hui ou en retard</div>
          {prospects.filter(p=>p.statut!=="converti"&&p.statut!=="perdu"&&(!p.date_relance||new Date(p.date_relance)<=new Date())).length===0&&(
            <div style={{textAlign:"center",padding:"28px",color:B.muted,fontSize:13}}>✅ Aucune relance en attente</div>
          )}
          {prospects.filter(p=>p.statut!=="converti"&&p.statut!=="perdu"&&(!p.date_relance||new Date(p.date_relance)<=new Date())).map(p=>(
            <div key={p.id} style={{background:B.card,border:"1px solid rgba(201,168,76,0.4)",borderRadius:13,padding:"12px 14px",borderLeft:"3px solid "+(B.gold)}}>
              <div style={{display:"flex",justifyContent:"space-between"}}>
                <div>
                  <div style={{fontSize:13,fontWeight:700,color:B.cream}}>{p.nom}{p.prenom ? " "+(p.prenom) : ""}</div>
                  {p.tel&&<div style={{fontSize:11,color:B.muted}}>{p.tel}</div>}
                  {p.interet&&<div style={{fontSize:11,color:B.muted,marginTop:2}}>{p.interet}</div>}
                </div>
                <Btn sm v="gold" onClick={()=>window.open("https://wa.me/"+((p.tel||ENV.WA).replace(/\D/g,""))+"?text=Bonjour "+(p.prenom||p.nom)+", suite à notre échange...","_blank")}>💬 Relancer</Btn>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL CLIENT */}
      {modal==="cli"&&(
        <Mdl title={form._edit?"Modifier cliente":"Nouvelle cliente"} onClose={()=>setModal(null)}>
          <Fld label="Nom *"><Inp value={form.nom||""} onChange={e=>setForm({...form,nom:e.target.value})} placeholder="Nom de famille"/></Fld>
          <Fld label="Prénom"><Inp value={form.prenom||""} onChange={e=>setForm({...form,prenom:e.target.value})} placeholder="Prénom"/></Fld>
          <Fld label="Téléphone"><Inp value={form.tel||""} onChange={e=>setForm({...form,tel:e.target.value})} placeholder="+594..."/></Fld>
          <Fld label="Email"><Inp type="email" value={form.email||""} onChange={e=>setForm({...form,email:e.target.value})} placeholder="email@..."/></Fld>
          <Fld label="Ville"><Inp value={form.ville||""} onChange={e=>setForm({...form,ville:e.target.value})} placeholder={ENV.VILLE||"Ville"}/></Fld>
          <Fld label="Adresse"><Inp value={form.adresse||""} onChange={e=>setForm({...form,adresse:e.target.value})} placeholder="Adresse complète" rows={2}/></Fld>
          <Fld label="Date de naissance"><Inp type="date" value={form.date_naissance||""} onChange={e=>setForm({...form,date_naissance:e.target.value||null})}/></Fld>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Pôle"><Sel value={form.pole||""} onChange={e=>setForm({...form,pole:e.target.value})} options={["", ...poles.map(p=>p.code)]}/></Fld>
            <Fld label="Fidélité"><Sel value={form.niveau_fidelite||"standard"} onChange={e=>setForm({...form,niveau_fidelite:e.target.value})} options={FIDELITES}/></Fld>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Source"><Sel value={form.source||"WhatsApp"} onChange={e=>setForm({...form,source:e.target.value})} options={SOURCES}/></Fld>
            <Fld label="Statut"><Sel value={form.statut||"actif"} onChange={e=>setForm({...form,statut:e.target.value})} options={STATUTS_CLI}/></Fld>
          </div>
          <Fld label="Préférences"><Inp value={form.preferences||""} onChange={e=>setForm({...form,preferences:e.target.value})} placeholder="Style, taille, goûts..." rows={2}/></Fld>
          <Fld label="Notes"><Inp value={form.notes||""} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Notes internes" rows={2}/></Fld>
          <Fld label="CA total (€)"><Inp type="number" value={form.ca_total||0} onChange={e=>setForm({...form,ca_total:parseFloat(e.target.value)||0})}/></Fld>
          <div style={{display:"flex",gap:8}}><Btn onClick={saveClient} full>Enregistrer</Btn><Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn></div>
        </Mdl>
      )}

      {/* MODAL PROSPECT */}
      {modal==="pro"&&(
        <Mdl title={form._edit?"Modifier prospect":"Nouveau prospect"} onClose={()=>setModal(null)}>
          <Fld label="Nom *"><Inp value={form.nom||""} onChange={e=>setForm({...form,nom:e.target.value})} placeholder="Nom"/></Fld>
          <Fld label="Prénom"><Inp value={form.prenom||""} onChange={e=>setForm({...form,prenom:e.target.value})} placeholder="Prénom"/></Fld>
          <Fld label="Téléphone"><Inp value={form.tel||""} onChange={e=>setForm({...form,tel:e.target.value})} placeholder="+594..."/></Fld>
          <Fld label="Intérêt"><Inp value={form.interet||""} onChange={e=>setForm({...form,interet:e.target.value})} placeholder="Ce qu'il/elle recherche" rows={2}/></Fld>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Statut"><Sel value={form.statut||"nouveau"} onChange={e=>setForm({...form,statut:e.target.value})} options={STATUTS_PRO}/></Fld>
            <Fld label="Pôle"><Sel value={form.pole||""} onChange={e=>setForm({...form,pole:e.target.value})} options={["", ...poles.map(p=>p.code)]}/></Fld>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Source"><Sel value={form.source||"WhatsApp"} onChange={e=>setForm({...form,source:e.target.value})} options={SOURCES}/></Fld>
            <Fld label="Relance"><Inp type="date" value={form.date_relance||""} onChange={e=>setForm({...form,date_relance:e.target.value})}/></Fld>
          </div>
          <Fld label={"Probabilité : "+(form.probabilite||50)+"%"}><input type="range" min={0} max={100} value={form.probabilite||50} onChange={e=>setForm({...form,probabilite:parseInt(e.target.value)})} style={{width:"100%",accentColor:B.violet}}/></Fld>
          <Fld label="Budget estimé (€)"><Inp type="number" value={form.budget_estime||""} onChange={e=>setForm({...form,budget_estime:parseFloat(e.target.value)||null})}/></Fld>
          <Fld label="Notes"><Inp value={form.notes||""} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Notes" rows={2}/></Fld>
          <div style={{display:"flex",gap:8}}><Btn onClick={saveProspect} full>Enregistrer</Btn><Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn></div>
        </Mdl>
      )}
      {ong==="activites"&&(
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          <ActivitesCrmF/>
        </div>
      )}
      {ficheClient && (
        <FicheClientF
          client={ficheClient}
          onClose={() => setFicheClient(null)}
        />
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// FINANCES — Phase 1 Supabase
// ═══════════════════════════════════════════════════════════
function FinancesP1({ user }: any) {
  const [ong, setOng] = useOngletMemorise<string>("finances", "factures");
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState<any>({});
  const [clients, setClients] = useState([]);

  const { data: invoices, loading: lInv, reload: rInv } = useP1Data("invoices", { select: "*", order: "date_emission.desc", limit: 100 }, []);
  const { data: quotes, loading: lQuo, reload: rQuo } = useP1Data("quotes", { select: "*", order: "date_emission.desc", limit: 100 }, []);
  const { data: payments, loading: lPay, reload: rPay } = useP1Data("payments", { select: "*", order: "date_paiement.desc", limit: 100 }, []);
  const { data: expenses, loading: lExp, reload: rExp } = useP1Data("expenses", { select: "*", order: "date_depense.desc", limit: 100 }, []);

  useEffect(() => { sbGet("clients", { select: "id,nom,prenom", order: "nom.asc", limit: 200 }).then(setClients); }, []);

  const getFondId = () => user?.id || "";

  const caTotal = invoices.filter(i=>i.statut==="payée").reduce((s,i)=>s+(parseFloat(i.total_ttc)||0),0);
  const enAttente = invoices.filter(i=>["envoyée","partiellement_payée"].includes(i.statut)).reduce((s,i)=>s+(parseFloat(i.solde_restant)||0),0);
  const depTotal = expenses.reduce((s,e)=>s+(parseFloat(e.montant)||0),0);

  const STATUTS_INV = ["brouillon","envoyée","partiellement_payée","payée","annulée","en_retard"];
  const STATUTS_DEV = ["brouillon","envoyé","accepté","refusé","expiré","converti"];
  const MODES_PMT = ["WhatsApp","SumUp","Virement","Revolut","Espèces","Stripe"];
  const CATS_DEP = ["achat_stock","prestataire","transport","marketing","logiciel","bureau","formation","autre"];
  const POLES_CODES = ["BSH","ODYSSEE","EVENTS","FOOD","VILO","INVEST","STRUCTURE","GENERAL"];

  const statutInvColor = s => ({payée:"rgba(80,180,120,0.2)",partiellement_payée:"rgba(201,168,76,0.2)",envoyée:"rgba(124,58,237,0.2)",en_retard:"rgba(180,80,80,0.2)",annulée:"rgba(80,80,80,0.2)",brouillon:"rgba(139,127,168,0.15)"}[s]||"rgba(139,127,168,0.15)");
  const statutInvText = s => ({payée:B.success,partiellement_payée:B.warning,envoyée:B.violetL,en_retard:B.danger,annulée:B.muted,brouillon:B.muted}[s]||B.muted);

  // ── Items multi-lignes (état partagé pour devis et factures)
  const [formItems, setFormItems] = useState([]);

  const addItem = () => setFormItems(it => [...it, {desc:"",qte:1,pu:0,tva:20}]);
  const removeItem = (i) => setFormItems(it => it.filter((_,j)=>j!==i));
  const updateItem = (i, k, v) => setFormItems(it => it.map((x,j)=>j===i?{...x,[k]:v}:x));
  const calcTotalHT = () => formItems.reduce((s,i)=>(parseFloat(i.qte)||0)*(parseFloat(i.pu)||0)+s,0);
  const calcTotalTTC = () => formItems.reduce((s,i)=>{
    const ht=(parseFloat(i.qte)||0)*(parseFloat(i.pu)||0);
    const tva=ht*(parseFloat(i.tva)||20)/100;
    return s+ht+tva;
  },0);

  // ── Ouvrir modal avec items vides
  const ouvrirModalInv = (doc=null) => {
    setForm(doc||{});
    setFormItems(doc?[{desc:doc.objet||"",qte:1,pu:parseFloat(doc.total_ttc)||0,tva:20}]:[{desc:"",qte:1,pu:0,tva:20}]);
    setModal("inv");
  };
  const ouvrirModalDev = (doc=null) => {
    setForm(doc||{});
    setFormItems(doc?[{desc:doc.objet||"",qte:1,pu:parseFloat(doc.total_ttc)||0,tva:20}]:[{desc:"",qte:1,pu:0,tva:20}]);
    setModal("dev");
  };

  const createInvoice = async () => {
    if (!form.client_nom?.trim()) { alert("Le nom du client est obligatoire."); return; }
    const totalTTC = formItems.length > 0 ? calcTotalTTC() : parseFloat(form.total_ttc)||0;
    const totalHT  = formItems.length > 0 ? calcTotalHT()  : totalTTC/1.2;
    const res = await sbPost("invoices", {
      ...form,
      fondatrice_id: getFondId(),
      total_ht:      parseFloat(totalHT.toFixed(2)),
      total_ttc:     parseFloat(totalTTC.toFixed(2)),
      solde_restant: parseFloat(totalTTC.toFixed(2)),
      objet:         formItems.map(i=>i.desc).filter(Boolean).join(", ") || form.objet || "",
    });
    if (!res.ok) {
      alert("La facture n'a pas pu être enregistrée.\n"+(JSON.stringify(res.error)||"Réessayez."));
      return; // modale laissée ouverte, rien n'a été créé
    }
    // sbPost renvoie {ok,status,data,error} — la ligne créée est dans res.data (array via return=representation)
    const inv = Array.isArray(res.data) ? res.data[0] : res.data;
    if (inv?.id && formItems.length > 0) {
      for (const [idx, item] of formItems.entries()) {
        if (!item.desc) continue;
        await sbPost("invoice_items", {
          invoice_id:   inv.id,
          designation:  item.desc,
          quantite:     parseFloat(item.qte)||1,
          prix_unitaire:parseFloat(item.pu)||0,
          taux_tva:     parseFloat(item.tva)||20,
          montant_ht:   (parseFloat(item.qte)||1)*(parseFloat(item.pu)||0),
          montant_ttc:  (parseFloat(item.qte)||1)*(parseFloat(item.pu)||0)*(1+(parseFloat(item.tva)||20)/100),
          ordre:        idx+1,
        });
      }
    }
    rInv(); setModal(null); setFormItems([]);
  };

  const createQuote = async () => {
    if (!form.client_nom?.trim()) { alert("Le nom du client est obligatoire."); return; }
    const totalTTC = formItems.length > 0 ? calcTotalTTC() : parseFloat(form.total_ttc)||0;
    const totalHT  = formItems.length > 0 ? calcTotalHT()  : totalTTC/1.2;
    const res = await sbPost("quotes", {
      ...form,
      fondatrice_id: getFondId(),
      total_ht:      parseFloat(totalHT.toFixed(2)),
      total_ttc:     parseFloat(totalTTC.toFixed(2)),
      objet:         formItems.map(i=>i.desc).filter(Boolean).join(", ") || form.objet || "",
    });
    if (!res.ok) {
      alert("Le devis n'a pas pu être enregistré.\n"+(JSON.stringify(res.error)||"Réessayez."));
      return;
    }
    const q = Array.isArray(res.data) ? res.data[0] : res.data;
    if (q?.id && formItems.length > 0) {
      for (const [idx, item] of formItems.entries()) {
        if (!item.desc) continue;
        await sbPost("quote_items", {
          quote_id:     q.id,
          designation:  item.desc,
          quantite:     parseFloat(item.qte)||1,
          prix_unitaire:parseFloat(item.pu)||0,
          taux_tva:     parseFloat(item.tva)||20,
          montant_ht:   (parseFloat(item.qte)||1)*(parseFloat(item.pu)||0),
          montant_ttc:  (parseFloat(item.qte)||1)*(parseFloat(item.pu)||0)*(1+(parseFloat(item.tva)||20)/100),
          ordre:        idx+1,
        });
      }
    }
    rQuo(); setModal(null); setFormItems([]);
  };

  // ── Export PDF (window.print avec mise en forme)
  const exportPDF = (doc, type) => {
    const lignes = formItems.length > 0 ? formItems : [{desc:doc.objet||"—",qte:1,pu:parseFloat(doc.total_ttc)||0,tva:20}];
    const html = "<!DOCTYPE html><html><head><meta charset=\"utf-8\">\n<title>"+(type)+" "+(doc.numero||doc.id?.slice(0,8)||"")+"</title>\n<style>\n  body{font-family:Georgia,serif;padding:40px;color:#1a1a1a;max-width:700px;margin:auto}\n  h1{font-size:24px;color:#9d2539;margin-bottom:4px}\n  .meta{font-size:12px;color:#666;margin-bottom:24px}\n  .client{background:#f5f5f5;padding:12px 16px;border-radius:8px;margin-bottom:24px}\n  table{width:100%;border-collapse:collapse;margin-bottom:16px}\n  th{background:#9d2539;color:#fff;padding:8px 10px;text-align:left;font-size:12px}\n  td{padding:8px 10px;border-bottom:1px solid #eee;font-size:12px}\n  .total{text-align:right;font-size:14px;font-weight:700;margin-top:8px}\n  .footer{margin-top:40px;font-size:10px;color:#999;border-top:1px solid #eee;padding-top:12px}\n</style></head><body>\n<h1>Bella'Studio — "+(type)+"</h1>\n<div class=\"meta\">N° "+(doc.numero||doc.id?.slice(0,8)||"—")+" · "+(doc.date_emission||new Date().toLocaleDateString("fr-FR"))+" · Pôle : "+(doc.pole||"—")+"</div>\n<div class=\"client\"><strong>Client :</strong> "+(doc.client_nom||"—")+"<br/><strong>Objet :</strong> "+(doc.objet||"—")+"</div>\n<table>\n<thead><tr><th>Désignation</th><th>Qté</th><th>PU HT</th><th>TVA</th><th>Total TTC</th></tr></thead>\n<tbody>"+(lignes.map(i=>"<tr><td>"+(i.desc||"—")+"</td><td>"+(i.qte||1)+"</td><td>"+parseFloat(i.pu||0).toFixed(2)+"€</td><td>"+(i.tva||20)+"%</td><td>"+((parseFloat(i.qte)||1)*(parseFloat(i.pu)||0)*(1+(parseFloat(i.tva)||20)/100)).toFixed(2)+"€</td></tr>").join(""))+"</tbody>\n</table>\n<div class=\"total\">Total TTC : <span style=\"color:#9d2539\">"+(parseFloat(doc.total_ttc||0).toFixed(2))+" €</span></div>\n"+(doc.conditions ? "<p style=\"font-size:11px;color:#666;margin-top:16px\">Conditions : "+(doc.conditions)+"</p>" : "")+"\n<div class=\"footer\">Bella'Studio · Sinnamary, Guyane française · bella.studio973@hotmail.com</div>\n</body></html>";
    const win = window.open("","_blank");
    if (win) { win.document.write(html); win.document.close(); win.print(); }
  };

  const createPayment = async () => {
    if (!form.montant) { alert("Le montant est obligatoire."); return; }
    // Variable renommée (resPay, pas rPay) : "rPay" écrasait la fonction
    // de rechargement reload:rPay du hook useP1Data("payments", ...)
    // ci-dessus — l'appeler plantait silencieusement juste après
    // l'enregistrement (TypeError: rPay is not a function), laissant
    // la modale ouverte comme si rien ne s'était passé alors que le
    // paiement était bien créé en base.
    const resPay = await sbPost("payments", { ...form, fondatrice_id: getFondId() });
    if (!resPay.ok) { alert("Erreur enregistrement paiement.\n"+(JSON.stringify(resPay.error)||"")); return; }
    rPay(); rInv(); setModal(null);
  };

  const createExpense = async () => {
    if (!form.designation?.trim() || !form.montant) { alert("Désignation et montant sont obligatoires."); return; }
    // Même bug de collision de nom que createPayment — voir commentaire ci-dessus.
    const resExp = await sbPost("expenses", { ...form, fondatrice_id: getFondId() });
    if (!resExp.ok) { alert("Erreur enregistrement dépense.\n"+(JSON.stringify(resExp.error)||"")); return; }
    rExp(); setModal(null);
  };

  const patchInvoiceStatut = async (id, statut) => { await sbPatch("invoices", id, { statut, updated_at: new Date().toISOString() }); rInv(); };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:16}}>
      <SH t="Finances" s="Devis · Factures · Paiements · Dépenses"/>

      {/* KPIs */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:9}}>
        {[{l:"CA encaissé",v:(caTotal.toLocaleString("fr"))+"€",acc:true},{l:"En attente",v:(enAttente.toLocaleString("fr"))+"€"},{l:"Dépenses",v:(depTotal.toLocaleString("fr"))+"€"},{l:"Factures",v:invoices.length}].map(s=>(
          <div key={s.l} style={{background:B.card,border:"1px solid "+(s.acc?B.borderG:B.border),borderRadius:12,padding:"12px 11px"}}>
            <div style={{fontSize:20,fontWeight:900,color:s.acc?B.gold:B.violetL,fontFamily:FS}}>{s.v}</div>
            <div style={{fontSize:10,color:B.muted,marginTop:2}}>{s.l}</div>
          </div>
        ))}
      </div>

      {/* Onglets */}
      <div style={{display:"flex",gap:5,overflowX:"auto",paddingBottom:2}}>
        {[["factures","🧾 Factures"],["devis","📋 Devis"],["paiements","💳 Paiements"],["depenses","💸 Dépenses"]].map(([id,l])=>(
          <button key={id} onClick={()=>setOng(id)} style={{padding:"5px 11px",borderRadius:99,border:"none",cursor:"pointer",fontSize:11,fontWeight:700,background:ong===id?B.violet:B.card,color:ong===id?"#fff":B.muted,fontFamily:SA,flexShrink:0}}>{l}</button>
        ))}
      </div>

      {/* ── FACTURES ── */}
      {ong==="factures"&&(
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          <div style={{display:"flex",justifyContent:"flex-end"}}><Btn sm onClick={()=>{setForm({statut:"brouillon",date_emission:today(),total_ht:0,total_ttc:0,tva_pct:0,remise_pct:0});setModal("inv");}}>+ Facture</Btn></div>
          {lInv&&<div style={{textAlign:"center",padding:"16px",color:B.muted,fontSize:12}}>Chargement…</div>}
          {invoices.map(inv=>(
            <div key={inv.id} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:13,padding:"13px 14px"}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                <div>
                  <div style={{display:"flex",gap:6,alignItems:"center",marginBottom:2}}>
                    <span style={{fontSize:11,color:B.gold,fontWeight:700}}>{inv.numero||"—"}</span>
                    <span style={{background:statutInvColor(inv.statut),color:statutInvText(inv.statut),borderRadius:99,padding:"2px 8px",fontSize:10,fontWeight:700}}>{inv.statut}</span>
                  </div>
                  <div style={{fontSize:13,fontWeight:700,color:B.cream}}>{inv.client_nom}</div>
                  {inv.objet&&<div style={{fontSize:11,color:B.muted}}>{inv.objet}</div>}
                  <div style={{fontSize:10,color:B.muted,marginTop:2}}>📅 {fmt(inv.date_emission)}{inv.date_echeance ? " · Échéance "+(fmt(inv.date_echeance)) : ""}</div>
                </div>
                <div style={{textAlign:"right",flexShrink:0}}>
                  <div style={{fontSize:16,fontWeight:900,color:B.gold,fontFamily:FS}}>{(inv.total_ttc||0).toLocaleString("fr")}€</div>
                  {(inv.solde_restant||0)>0&&<div style={{fontSize:10,color:B.warning}}>Reste : {inv.solde_restant}€</div>}
                </div>
              </div>
              <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
                {inv.statut==="envoyée"&&<Btn sm v="gold" onClick={()=>{setForm({invoice_id:inv.id,client_id:inv.client_id,montant:inv.solde_restant,type_paiement:"paiement",date_paiement:today(),statut:"reçu"});setModal("pay");}}>+ Paiement</Btn>}
                {inv.statut==="brouillon"&&<Btn sm v="ghost" onClick={()=>patchInvoiceStatut(inv.id,"envoyée")}>Marquer envoyée</Btn>}
                <Btn sm v="ghost" onClick={()=>exportPDF(inv,"Facture")}>📄 PDF</Btn>
                <Btn sm v="ghost" onClick={()=>{setForm({...inv,_edit:inv.id});setModal("inv");}}>✏</Btn>
                <Btn sm v="danger" onClick={()=>{if(confirm("Supprimer ?"))sbDelete("invoices",inv.id).then(rInv);}}>✕</Btn>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── DEVIS ── */}
      {ong==="devis"&&(
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          <div style={{display:"flex",justifyContent:"flex-end"}}><Btn sm onClick={()=>{setForm({statut:"brouillon",date_emission:today(),total_ht:0,total_ttc:0,tva_pct:0,remise_pct:0});setModal("dev");}}>+ Devis</Btn></div>
          {lQuo&&<div style={{textAlign:"center",padding:"16px",color:B.muted,fontSize:12}}>Chargement…</div>}
          {quotes.map(q=>(
            <div key={q.id} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:13,padding:"13px 14px"}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
                <div>
                  <div style={{display:"flex",gap:6,alignItems:"center",marginBottom:2}}>
                    <span style={{fontSize:11,color:B.gold,fontWeight:700}}>{q.numero||"—"}</span>
                    <Bdg s={q.statut}/>
                  </div>
                  <div style={{fontSize:13,fontWeight:700,color:B.cream}}>{q.client_nom}</div>
                  {q.objet&&<div style={{fontSize:11,color:B.muted}}>{q.objet}</div>}
                  <div style={{fontSize:10,color:B.muted}}>📅 {fmt(q.date_emission)}{q.date_validite ? " · Valide jusqu'au "+(fmt(q.date_validite)) : ""}</div>
                </div>
                <div style={{fontSize:16,fontWeight:900,color:B.gold,fontFamily:FS}}>{(q.total_ttc||0).toLocaleString("fr")}€</div>
              </div>
              <div style={{display:"flex",gap:5}}>
                <Btn sm v="ghost" onClick={()=>exportPDF(q,"Devis")}>📄 PDF</Btn>
                <Btn sm v="ghost" onClick={()=>{setForm({...q,_edit:q.id});setModal("dev");}}>✏</Btn>
                <Btn sm v="danger" onClick={()=>{if(confirm("Supprimer ?"))sbDelete("quotes",q.id).then(rQuo);}}>✕</Btn>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── PAIEMENTS ── */}
      {ong==="paiements"&&(
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          <div style={{display:"flex",justifyContent:"flex-end"}}><Btn sm onClick={()=>{setForm({type_paiement:"paiement",statut:"reçu",date_paiement:today()});setModal("pay");}}>+ Paiement</Btn></div>
          {lPay&&<div style={{textAlign:"center",padding:"16px",color:B.muted,fontSize:12}}>Chargement…</div>}
          {payments.map(p=>(
            <div key={p.id} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:12,padding:"11px 13px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <div>
                <div style={{fontSize:12,fontWeight:700,color:B.cream}}>{p.type_paiement} · {p.mode_paiement}</div>
                <div style={{fontSize:10,color:B.muted}}>📅 {fmt(p.date_paiement)}{p.reference ? " · Réf: "+(p.reference) : ""}</div>
                {p.notes&&<div style={{fontSize:10,color:B.muted}}>{p.notes}</div>}
              </div>
              <div style={{textAlign:"right"}}>
                <div style={{fontSize:15,fontWeight:700,color:B.gold}}>{(p.montant||0).toLocaleString("fr")}€</div>
                <Bdg s={p.statut}/>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── DÉPENSES ── */}
      {ong==="depenses"&&(
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          <div style={{display:"flex",justifyContent:"flex-end"}}><Btn sm onClick={()=>{setForm({categorie:"autre",date_depense:today(),mode_paiement:"Espèces"});setModal("dep");}}>+ Dépense</Btn></div>
          {lExp&&<div style={{textAlign:"center",padding:"16px",color:B.muted,fontSize:12}}>Chargement…</div>}
          {expenses.map(e=>(
            <div key={e.id} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:12,padding:"11px 13px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <div>
                <div style={{fontSize:12,fontWeight:700,color:B.cream}}>{e.designation}</div>
                <div style={{fontSize:10,color:B.muted}}>{e.categorie}{e.pole ? " · "+(e.pole) : ""} · {fmt(e.date_depense)}</div>
              </div>
              <div style={{textAlign:"right"}}>
                <div style={{fontSize:15,fontWeight:700,color:B.danger}}>-{(e.montant||0).toLocaleString("fr")}€</div>
                <Btn sm v="danger" onClick={()=>{if(confirm("Supprimer ?"))sbDelete("expenses",e.id).then(rExp);}}>✕</Btn>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODALS */}
      {modal==="inv"&&(
        <Mdl title={form._edit?"Modifier facture":"Nouvelle facture"} onClose={()=>{setModal(null);setFormItems([])}}>
          <Fld label="Client *"><Inp value={form.client_nom||""} onChange={e=>setForm({...form,client_nom:e.target.value})} placeholder="Nom du client"/></Fld>
          <Fld label="Objet (résumé)"><Inp value={form.objet||""} onChange={e=>setForm({...form,objet:e.target.value})} placeholder="Objet global"/></Fld>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Pôle"><Sel value={form.pole||"GENERAL"} onChange={e=>setForm({...form,pole:e.target.value})} options={POLES_CODES}/></Fld>
            <Fld label="Statut"><Sel value={form.statut||"brouillon"} onChange={e=>setForm({...form,statut:e.target.value})} options={STATUTS_INV}/></Fld>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Date émission"><Inp type="date" value={form.date_emission||today()} onChange={e=>setForm({...form,date_emission:e.target.value})}/></Fld>
            <Fld label="Date échéance"><Inp type="date" value={form.date_echeance||""} onChange={e=>setForm({...form,date_echeance:e.target.value})}/></Fld>
          </div>
          {/* Lignes multi-produits */}
          <div style={{marginTop:10}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
              <div style={{fontSize:11,fontWeight:700,color:B.muted,textTransform:"uppercase",letterSpacing:"0.05em"}}>Lignes de facturation</div>
              <button onClick={addItem} style={{fontSize:11,padding:"3px 10px",borderRadius:8,border:"1px solid "+(B.gold),background:(B.gold)+"18",color:B.gold,cursor:"pointer",fontFamily:SA}}>+ Ligne</button>
            </div>
            {formItems.map((it,i)=>(
              <div key={i} style={{display:"grid",gridTemplateColumns:"3fr 1fr 1fr 1fr auto",gap:5,marginBottom:5,alignItems:"center"}}>
                <Inp value={it.desc} onChange={e=>updateItem(i,"desc",e.target.value)} placeholder="Désignation"/>
                <Inp type="number" value={it.qte} onChange={e=>updateItem(i,"qte",e.target.value)} placeholder="Qté"/>
                <Inp type="number" value={it.pu} onChange={e=>updateItem(i,"pu",e.target.value)} placeholder="PU HT"/>
                <Inp type="number" value={it.tva} onChange={e=>updateItem(i,"tva",e.target.value)} placeholder="TVA%"/>
                <button onClick={()=>removeItem(i)} style={{background:"rgba(239,68,68,0.15)",border:"none",borderRadius:6,padding:"4px 7px",color:"#ef4444",cursor:"pointer",fontSize:12}}>✕</button>
              </div>
            ))}
            {formItems.length===0&&<div style={{fontSize:11,color:B.muted,padding:"8px 0"}}>Aucune ligne — cliquez "+ Ligne" ou saisissez un total manuel ci-dessous.</div>}
            {formItems.length>0&&(
              <div style={{textAlign:"right",fontSize:13,fontWeight:700,color:B.gold,marginTop:6}}>
                Total TTC calculé : {calcTotalTTC().toFixed(2)}€
              </div>
            )}
          </div>
          {formItems.length===0&&<Fld label="Total TTC (€) — manuel"><Inp type="number" value={form.total_ttc||0} onChange={e=>setForm({...form,total_ttc:parseFloat(e.target.value)||0})}/></Fld>}
          <Fld label="Conditions"><Inp value={form.conditions||"Paiement à réception."} onChange={e=>setForm({...form,conditions:e.target.value})}/></Fld>
          <div style={{display:"flex",gap:8}}>
            <Btn onClick={createInvoice} full v="gold">Enregistrer</Btn>
            <Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn>
          </div>
        </Mdl>
      )}
      {modal==="dev"&&(
        <Mdl title={form._edit?"Modifier devis":"Nouveau devis"} onClose={()=>{setModal(null);setFormItems([])}}>
          <Fld label="Client *"><Inp value={form.client_nom||""} onChange={e=>setForm({...form,client_nom:e.target.value})} placeholder="Nom du client"/></Fld>
          <Fld label="Objet (résumé)"><Inp value={form.objet||""} onChange={e=>setForm({...form,objet:e.target.value})} placeholder="Objet global"/></Fld>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Pôle"><Sel value={form.pole||"GENERAL"} onChange={e=>setForm({...form,pole:e.target.value})} options={POLES_CODES}/></Fld>
            <Fld label="Statut"><Sel value={form.statut||"brouillon"} onChange={e=>setForm({...form,statut:e.target.value})} options={STATUTS_DEV}/></Fld>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Date émission"><Inp type="date" value={form.date_emission||today()} onChange={e=>setForm({...form,date_emission:e.target.value})}/></Fld>
            <Fld label="Validité"><Inp type="date" value={form.date_validite||""} onChange={e=>setForm({...form,date_validite:e.target.value})}/></Fld>
          </div>
          <div style={{marginTop:10}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
              <div style={{fontSize:11,fontWeight:700,color:B.muted,textTransform:"uppercase",letterSpacing:"0.05em"}}>Lignes du devis</div>
              <button onClick={addItem} style={{fontSize:11,padding:"3px 10px",borderRadius:8,border:"1px solid "+(B.gold),background:(B.gold)+"18",color:B.gold,cursor:"pointer",fontFamily:SA}}>+ Ligne</button>
            </div>
            {formItems.map((it,i)=>(
              <div key={i} style={{display:"grid",gridTemplateColumns:"3fr 1fr 1fr 1fr auto",gap:5,marginBottom:5,alignItems:"center"}}>
                <Inp value={it.desc} onChange={e=>updateItem(i,"desc",e.target.value)} placeholder="Désignation"/>
                <Inp type="number" value={it.qte} onChange={e=>updateItem(i,"qte",e.target.value)} placeholder="Qté"/>
                <Inp type="number" value={it.pu} onChange={e=>updateItem(i,"pu",e.target.value)} placeholder="PU HT"/>
                <Inp type="number" value={it.tva} onChange={e=>updateItem(i,"tva",e.target.value)} placeholder="TVA%"/>
                <button onClick={()=>removeItem(i)} style={{background:"rgba(239,68,68,0.15)",border:"none",borderRadius:6,padding:"4px 7px",color:"#ef4444",cursor:"pointer",fontSize:12}}>✕</button>
              </div>
            ))}
            {formItems.length===0&&<div style={{fontSize:11,color:B.muted,padding:"8px 0"}}>Aucune ligne — cliquez "+ Ligne" ou saisissez un total manuel.</div>}
            {formItems.length>0&&<div style={{textAlign:"right",fontSize:13,fontWeight:700,color:B.gold,marginTop:6}}>Total TTC : {calcTotalTTC().toFixed(2)}€</div>}
          </div>
          {formItems.length===0&&<Fld label="Total TTC (€) — manuel"><Inp type="number" value={form.total_ttc||0} onChange={e=>setForm({...form,total_ttc:parseFloat(e.target.value)||0})}/></Fld>}
          <Fld label="Conditions"><Inp value={form.conditions||"30% d\'acompte à la signature."} onChange={e=>setForm({...form,conditions:e.target.value})}/></Fld>
          <div style={{display:"flex",gap:8}}>
            <Btn onClick={createQuote} full v="gold">Enregistrer</Btn>
            <Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn>
          </div>
        </Mdl>
      )}
      {modal==="pay"&&(
        <Mdl title="Enregistrer un paiement" onClose={()=>setModal(null)}>
          <Fld label="Montant (€) *"><Inp type="number" value={form.montant||0} onChange={e=>setForm({...form,montant:parseFloat(e.target.value)||0})}/></Fld>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Type"><Sel value={form.type_paiement||"paiement"} onChange={e=>setForm({...form,type_paiement:e.target.value})} options={["acompte","paiement","solde","remboursement"]}/></Fld>
            <Fld label="Mode"><Sel value={form.mode_paiement||"WhatsApp"} onChange={e=>setForm({...form,mode_paiement:e.target.value})} options={MODES_PMT}/></Fld>
          </div>
          <Fld label="Date"><Inp type="date" value={form.date_paiement||today()} onChange={e=>setForm({...form,date_paiement:e.target.value})}/></Fld>
          <Fld label="Référence"><Inp value={form.reference||""} onChange={e=>setForm({...form,reference:e.target.value})} placeholder="N° transaction"/></Fld>
          <Fld label="Facture liée (ID)"><Inp value={form.invoice_id||""} onChange={e=>setForm({...form,invoice_id:e.target.value})} placeholder="UUID de la facture (optionnel)"/></Fld>
          <Fld label="Notes"><Inp value={form.notes||""} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Notes" rows={2}/></Fld>
          <div style={{display:"flex",gap:8}}><Btn onClick={createPayment} full>Enregistrer</Btn><Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn></div>
        </Mdl>
      )}
      {modal==="dep"&&(
        <Mdl title="Nouvelle dépense" onClose={()=>setModal(null)}>
          <Fld label="Désignation *"><Inp value={form.designation||""} onChange={e=>setForm({...form,designation:e.target.value})} placeholder="Nom de la dépense"/></Fld>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Montant (€) *"><Inp type="number" value={form.montant||0} onChange={e=>setForm({...form,montant:parseFloat(e.target.value)||0})}/></Fld>
            <Fld label="Catégorie"><Sel value={form.categorie||"autre"} onChange={e=>setForm({...form,categorie:e.target.value})} options={CATS_DEP}/></Fld>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Pôle"><Sel value={form.pole||"GENERAL"} onChange={e=>setForm({...form,pole:e.target.value})} options={POLES_CODES}/></Fld>
            <Fld label="Mode"><Sel value={form.mode_paiement||"Espèces"} onChange={e=>setForm({...form,mode_paiement:e.target.value})} options={MODES_PMT}/></Fld>
          </div>
          <Fld label="Date"><Inp type="date" value={form.date_depense||today()} onChange={e=>setForm({...form,date_depense:e.target.value})}/></Fld>
          <Fld label="Notes"><Inp value={form.notes||""} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Notes" rows={2}/></Fld>
          <div style={{display:"flex",gap:8}}><Btn onClick={createExpense} full>Enregistrer</Btn><Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn></div>
        </Mdl>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════
// NOTIFICATIONS — Centre de notifications fondatrice
// ═══════════════════════════════════════════════════════════
function NotificationsF({ user }: any) {
  const { data: notifs, loading, reload } = useP1Data("notifications", { select:"*", order:"created_at.desc", limit:100 }, []);
  const { data: clientsNotif } = useP1Data("clients", { select:"id,nom,prenom,tel,email", order:"nom.asc", limit:500 }, []);
  const CANAUX = ["tous","interne","email","whatsapp","sms"];
  const STATUTS_NOTIF = ["brouillon","a_envoyer","envoye","echoue","lu"];
  const COL_STATUT_N = {
    brouillon:"rgba(255,255,255,0.08)", a_envoyer:"rgba(201,168,76,0.2)",
    envoye:"rgba(16,185,129,0.2)", echoue:"rgba(180,80,80,0.2)", lu:"rgba(255,255,255,0.05)"
  };
  const TXT_STATUT_N = {
    brouillon:B.muted, a_envoyer:B.warning, envoye:B.success, echoue:B.danger, lu:B.mutedL
  };
  const ICO_CANAL = { interne:"🔔", email:"✉️", whatsapp:"💬", sms:"📱" };
  const [filtre, setFiltre] = useState("tous");
  const [form, setForm] = useState<any>({});
  const [modal, setModal] = useState(false);
  // Alertes reçues (nouvelles commandes, demandes, rendez-vous) : table bellaia_notifications, alimentée côté serveur
  const [alertes, setAlertes] = useState<any[]>([]);
  const chargerAlertes = React.useCallback(async () => {
    try {
      const t = await getTokenAsync();
      const r = await fetch(`${SB_URL}/rest/v1/bellaia_notifications?user_id=eq.${user?.id}&select=id,type,titre,contenu,lu,created_at&order=created_at.desc&limit=50`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${t}` } });
      if (r.ok) setAlertes(await r.json());
    } catch {}
  }, [user?.id]);
  useEffect(() => { if (user?.id) chargerAlertes(); }, [user?.id, chargerAlertes]);
  const alerteLue = async (a: any) => {
    setAlertes(l => l.map(x => x.id === a.id ? { ...x, lu: true } : x));
    try { const t = await getTokenAsync(); await fetch(`${SB_URL}/rest/v1/bellaia_notifications?id=eq.${a.id}`, { method: "PATCH", headers: { apikey: SB_KEY, Authorization: `Bearer ${t}`, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify({ lu: true }) }); } catch {}
  };

  const affichees = notifs.filter(n => filtre==="tous" || n.canal===filtre);
  const nbNonLues = notifs.filter(n => n.statut==="a_envoyer").length;

  const marquerLu = async (n) => {
    await sbPatch("notifications", n.id, { statut:"lu", date_envoi: new Date().toISOString() });
    reload();
  };

  // Substitue {prenom}/{nom} par ceux de la cliente choisie — ou les
  // laisse tels quels (visibles, pas d'erreur silencieuse) si aucune
  // cliente n'est sélectionnée.
  const substituer = (texte, cli) => !texte ? texte : texte
    .split("{prenom}").join(cli?.prenom || "{prenom}")
    .split("{nom}").join(cli?.nom || "{nom}");

  const appliquerModele = (id) => {
    const m = MODELES_NOTIF.find(x => x.id === id);
    const cli = clientsNotif.find(c => c.id === form.client_id);
    setForm(f => ({
      ...f, modele: id,
      titre:   m?.id ? substituer(m.titre, cli)   : f.titre,
      message: m?.id ? substituer(m.message, cli) : f.message,
      type:    m?.id || f.type,
    }));
  };

  const appliquerClient = (id) => {
    const cli = clientsNotif.find(c => c.id === id);
    const m = MODELES_NOTIF.find(x => x.id === form.modele);
    setForm(f => ({
      ...f, client_id: id,
      client_tel:   cli?.tel   || f.client_tel,
      client_email: cli?.email || f.client_email,
      titre:   m?.id ? substituer(m.titre, cli)   : f.titre,
      message: m?.id ? substituer(m.message, cli) : f.message,
    }));
  };

  // Plusieurs destinataires en une fois — demande explicite : pouvoir
  // sélectionner plusieurs clientes et leur envoyer, chacune, une
  // notification personnalisée (titre/message gardent {prenom}/{nom}
  // comme gabarit tant qu'aucune cliente unique n'est choisie ;
  // chaque destinataire reçoit sa propre substitution).
  const [modeDestinataires, setModeDestinataires] = useState("un"); // "un" | "plusieurs"
  const [destinataires, setDestinataires] = useState([]); // [clientId,...]
  const basculerDestinataire = (id) => setDestinataires(ds => ds.includes(id) ? ds.filter(x=>x!==id) : [...ds, id]);

  const creerManuelle = async () => {
    if (!form.titre?.trim() || !form.message?.trim()) { alert("Titre et message requis."); return; }
    if (modeDestinataires === "plusieurs" && destinataires.length > 0) {
      for (const id of destinataires) {
        const cli = clientsNotif.find(c => c.id === id);
        await creerNotification({
          pole: form.pole || null, type: form.type || "autre",
          titre: substituer(form.titre, cli), message: substituer(form.message, cli), canal: form.canal || "interne",
          clientEmail: cli?.email || null, clientTel: cli?.tel || null,
          datePrevue: form.date_prevue || null,
        });
      }
    } else {
      await creerNotification({
        pole: form.pole || null, type: form.type || "autre",
        titre: form.titre, message: form.message, canal: form.canal || "interne",
        clientEmail: form.client_email || null, clientTel: form.client_tel || null,
        datePrevue: form.date_prevue || null,
      });
    }
    setModal(false); setForm({}); setDestinataires([]); setModeDestinataires("un"); reload();
  };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:12}}>
      <div style={{background:"rgba(201,168,76,0.06)",border:"1px solid rgba(201,168,76,0.25)",borderRadius:12,padding:12}}>
        <div style={{fontSize:13,fontWeight:800,color:B.cream,marginBottom:6}}>🔔 Alertes reçues {alertes.filter(a=>!a.lu).length>0 && <span style={{fontSize:11,color:B.warning}}>· {alertes.filter(a=>!a.lu).length} non lue(s)</span>}</div>
        {alertes.length===0 ? <div style={{fontSize:12,color:B.muted}}>Aucune alerte pour le moment. Les nouvelles commandes, demandes et rendez-vous apparaîtront ici.</div>
          : alertes.slice(0,20).map(a => <div key={a.id} style={{display:"flex",gap:8,alignItems:"flex-start",padding:"8px 0",borderTop:"1px solid rgba(255,255,255,0.06)",opacity:a.lu?0.55:1}}>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontSize:12.5,fontWeight:700,color:B.cream}}>{a.titre}</div>
                <div style={{fontSize:11.5,color:B.muted,whiteSpace:"pre-line"}}>{a.contenu}</div>
                <div style={{fontSize:10,color:B.muted,marginTop:2}}>{new Date(a.created_at).toLocaleString("fr-FR",{dateStyle:"short",timeStyle:"short"})}</div>
              </div>
              {!a.lu && <button onClick={()=>alerteLue(a)} style={{minHeight:36,background:"none",border:"1px solid rgba(255,255,255,0.15)",borderRadius:8,color:B.cream,fontSize:11,padding:"4px 10px",cursor:"pointer"}}>Lu</button>}
            </div>)}
      </div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div>
          <SH t="Notifications" s="Alertes internes — Email / WhatsApp / SMS en Phase 2"/>
          {nbNonLues>0 && <span style={{fontSize:10,background:"rgba(201,168,76,0.2)",color:B.warning,borderRadius:99,padding:"2px 10px",fontWeight:700}}>{nbNonLues} à envoyer</span>}
        </div>
        <Btn sm v="gold" onClick={()=>{setForm({canal:"interne",type:"autre"});setModal(true);}}>+ Créer</Btn>
      </div>
      <div style={{display:"flex",gap:5,overflowX:"auto"}}>
        {CANAUX.map(c=>(
          <button key={c} onClick={()=>setFiltre(c)} style={{padding:"4px 10px",borderRadius:99,border:"1px solid "+B.border,cursor:"pointer",fontSize:10,fontWeight:700,background:filtre===c?B.surface:"transparent",color:filtre===c?B.cream:B.muted,flexShrink:0,fontFamily:SA}}>
            {ICO_CANAL[c]||"◈"} {c==="tous"?"Toutes":c}
          </button>
        ))}
      </div>
      {loading && <div style={{textAlign:"center",padding:20,color:B.muted,fontSize:12}}>Chargement…</div>}
      {!loading && affichees.length===0 && <div style={{textAlign:"center",padding:24,color:B.muted,fontSize:13}}>Aucune notification pour le moment.</div>}
      {affichees.map(n=>(
        <div key={n.id} style={{background:B.card,border:"1px solid "+B.border,borderRadius:12,padding:"12px 14px",opacity:n.statut==="lu"?0.6:1}}>
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
            <div style={{display:"flex",gap:6,alignItems:"center"}}>
              <span style={{fontSize:11}}>{ICO_CANAL[n.canal]||"🔔"}</span>
              <span style={{fontSize:9,background:COL_STATUT_N[n.statut]||"rgba(255,255,255,0.05)",color:TXT_STATUT_N[n.statut]||B.muted,borderRadius:4,padding:"2px 7px",fontWeight:700}}>{n.statut}</span>
              {n.pole && <span style={{fontSize:9,color:B.muted}}>{n.pole}</span>}
            </div>
            <span style={{fontSize:10,color:B.muted}}>{n.created_at?fmt(n.created_at.split("T")[0]):""}</span>
          </div>
          <div style={{fontSize:12,fontWeight:700,color:B.cream,marginBottom:3}}>{n.titre}</div>
          <div style={{fontSize:11,color:B.muted,lineHeight:1.5,whiteSpace:"pre-line"}}>{n.message}</div>
          {n.statut!=="lu" && (
            <div style={{marginTop:8}}>
              <Btn sm v="ghost" onClick={()=>marquerLu(n)}>✓ Marquer lu</Btn>
            </div>
          )}
        </div>
      ))}
      {modal && (
        <Mdl title="Nouvelle notification" onClose={()=>setModal(false)}>
          <Fld label="Modèle (optionnel — pré-remplit titre/message)">
            <Sel value={form.modele||""} onChange={e=>appliquerModele(e.target.value)} options={MODELES_NOTIF.map(m=>({value:m.id,label:m.label}))}/>
          </Fld>
          <div style={{display:"flex",gap:6,marginBottom:8}}>
            {[{id:"un",l:"Une cliente"},{id:"plusieurs",l:"Plusieurs clientes"}].map(o=>(
              <button key={o.id} onClick={()=>{setModeDestinataires(o.id); setDestinataires([]);}} style={{flex:1,padding:"7px",borderRadius:8,border:"1px solid "+(modeDestinataires===o.id?B.gold:B.border),background:modeDestinataires===o.id?B.gold+"20":"transparent",color:modeDestinataires===o.id?B.gold:B.muted,cursor:"pointer",fontSize:11,fontWeight:700,fontFamily:SA}}>{o.l}</button>
            ))}
          </div>
          {modeDestinataires==="un" ? (
            <Fld label="Cliente (optionnel — remplit tél/email, et {prenom} dans le modèle)">
              <Sel value={form.client_id||""} onChange={e=>appliquerClient(e.target.value)} options={[{value:"",label:"— Aucune —"}, ...clientsNotif.map(c=>({value:c.id,label:(c.nom||"")+" "+(c.prenom||"")}))]}/>
            </Fld>
          ) : (
            <Fld label={"Destinataires — "+destinataires.length+" sélectionnée(s). {prenom}/{nom} seront remplacés individuellement pour chacune."}>
              <div style={{maxHeight:160,overflowY:"auto",display:"flex",flexDirection:"column",gap:4,background:"rgba(255,255,255,0.03)",borderRadius:8,padding:8}}>
                {clientsNotif.map(c=>(
                  <label key={c.id} style={{display:"flex",alignItems:"center",gap:7,fontSize:11,color:B.cream,cursor:"pointer"}}>
                    <input type="checkbox" checked={destinataires.includes(c.id)} onChange={()=>basculerDestinataire(c.id)}/>
                    {(c.nom||"")+" "+(c.prenom||"")}
                  </label>
                ))}
                {clientsNotif.length===0 && <div style={{fontSize:10,color:B.muted,fontStyle:"italic"}}>Aucune cliente enregistrée.</div>}
              </div>
            </Fld>
          )}
          <Fld label="Titre *"><Inp value={form.titre||""} onChange={e=>setForm({...form,titre:e.target.value})}/></Fld>
          <Fld label="Message *"><Inp value={form.message||""} onChange={e=>setForm({...form,message:e.target.value})} rows={3}/></Fld>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Canal"><Sel value={form.canal||"interne"} onChange={e=>setForm({...form,canal:e.target.value})} options={["interne","email","whatsapp","sms"]}/></Fld>
            <Fld label="Type"><Sel value={form.type||"autre"} onChange={e=>setForm({...form,type:e.target.value})} options={NOTIF_TYPES}/></Fld>
          </div>
          {form.canal && form.canal!=="interne" && (
            <div style={{fontSize:10,color:B.warning,background:"rgba(201,168,76,0.1)",borderRadius:8,padding:"8px 10px",marginBottom:4}}>
              ⚠ L'envoi réel par {form.canal} n'est pas encore branché (Phase 2) — ceci reste une note interne tant que ce n'est pas construit. Pour prévenir la cliente aujourd'hui, envoyez-lui le message vous-même (WhatsApp, etc.) une fois le texte prêt ci-dessus.
            </div>
          )}
          <Fld label="Email client"><Inp type="email" value={form.client_email||""} onChange={e=>setForm({...form,client_email:e.target.value})}/></Fld>
          <Fld label="Tél client"><Inp value={form.client_tel||""} onChange={e=>setForm({...form,client_tel:e.target.value})}/></Fld>
          <Fld label="Date prévue (optionnel — informatif, ne déclenche rien automatiquement)"><Inp type="datetime-local" value={form.date_prevue||""} onChange={e=>setForm({...form,date_prevue:e.target.value})}/></Fld>
          <div style={{display:"flex",gap:8}}>
            <Btn onClick={creerManuelle} full v="gold">Créer</Btn>
            <Btn onClick={()=>setModal(false)} v="ghost">Annuler</Btn>
          </div>
        </Mdl>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// PLANNING HORAIRES — Configuration des plages par pôle
// ═══════════════════════════════════════════════════════════
function PlanningHorairesF({ user }: any) {
  const { data: horaires, loading, reload } = useP1Data("planning_horaires", { select:"*", order:"pole.asc,jour_semaine.asc", limit:100 }, []);
  const [form, setForm] = useState<any>({});
  const [modal, setModal] = useState(false);
  const JOURS = ["Dimanche","Lundi","Mardi","Mercredi","Jeudi","Vendredi","Samedi"];
  const POLES_H = ["GENERAL","ODYSSEE","EVENTS","FOOD","BSH","VILO","STRUCTURE"];

  const sauvegarder = async () => {
    const d = {
      pole: form.pole, jour_semaine: parseInt(form.jour_semaine),
      heure_ouverture: form.est_ferme ? null : (form.heure_ouverture||null),
      heure_fermeture: form.est_ferme ? null : (form.heure_fermeture||null),
      pause_debut: form.pause_debut || null, pause_fin: form.pause_fin || null,
      est_ferme: !!form.est_ferme,
    };
    if (form._id) {
      const rPH = await sbPatch("planning_horaires", form._id, d);
      if (!rPH.ok) console.error("[planning_horaires] patch:", rPH.error);
    } else {
      const rPHn = await sbPost("planning_horaires", d);
      if (!rPHn.ok) console.error("[planning_horaires] post:", rPHn.error);
    }
    setModal(false); setForm({}); reload();
  };

  const groupes = POLES_H.map(pole => ({
    pole, jours: horaires.filter(h => h.pole===pole).sort((a,b)=>a.jour_semaine-b.jour_semaine)
  })).filter(g => g.jours.length > 0);

  return (
    <div style={{display:"flex",flexDirection:"column",gap:12}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <SH t="Horaires & disponibilités" s="Configuration par pôle — compatibles Square Bookings"/>
        <Btn sm v="gold" onClick={()=>{setForm({pole:"GENERAL",jour_semaine:1,est_ferme:false});setModal(true);}}>+ Ajouter</Btn>
      </div>
      {loading && <div style={{textAlign:"center",padding:20,color:B.muted,fontSize:12}}>Chargement…</div>}
      {groupes.map(g=>(
        <div key={g.pole} style={{background:B.card,border:"1px solid "+B.border,borderRadius:12,padding:"12px 14px"}}>
          <div style={{fontSize:12,fontWeight:700,color:B.cream,marginBottom:8}}>{g.pole}</div>
          {g.jours.map(h=>(
            <div key={h.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"5px 0",borderBottom:"1px solid "+B.border+"33"}}>
              <span style={{fontSize:11,color:B.muted,minWidth:80}}>{JOURS[h.jour_semaine]}</span>
              <span style={{fontSize:11,color:h.est_ferme?B.danger:B.success,fontWeight:600}}>
                {h.est_ferme ? "Fermé" : (h.heure_ouverture||"?")+" – "+(h.heure_fermeture||"?")}
                {h.pause_debut && !h.est_ferme ? " (pause "+h.pause_debut+"–"+h.pause_fin+")" : ""}
              </span>
              <Btn sm v="ghost" onClick={()=>{setForm({...h,_id:h.id,pole:h.pole,jour_semaine:h.jour_semaine});setModal(true);}}>✏</Btn>
            </div>
          ))}
        </div>
      ))}
      {!loading && groupes.length===0 && <div style={{textAlign:"center",padding:24,color:B.muted,fontSize:13}}>Aucun horaire configuré — exécutez d'abord planning_horaires.sql dans Supabase.</div>}
      {modal && (
        <Mdl title={(form._id?"Modifier":"Ajouter")+" un horaire"} onClose={()=>setModal(false)}>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Pôle"><Sel value={form.pole||"GENERAL"} onChange={e=>setForm({...form,pole:e.target.value})} options={POLES_H}/></Fld>
            <Fld label="Jour"><Sel value={String(form.jour_semaine||1)} onChange={e=>setForm({...form,jour_semaine:e.target.value})} options={JOURS.map((j,i)=>({value:String(i),label:j}))}/></Fld>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:10}}>
            <input type="checkbox" checked={!!form.est_ferme} onChange={e=>setForm({...form,est_ferme:e.target.checked})} style={{width:16,height:16,accentColor:B.danger}}/>
            <label style={{fontSize:12,color:B.cream}}>Jour fermé</label>
          </div>
          {!form.est_ferme && (
            <>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                <Fld label="Ouverture"><Inp type="time" value={form.heure_ouverture||""} onChange={e=>setForm({...form,heure_ouverture:e.target.value})}/></Fld>
                <Fld label="Fermeture"><Inp type="time" value={form.heure_fermeture||""} onChange={e=>setForm({...form,heure_fermeture:e.target.value})}/></Fld>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                <Fld label="Pause début (opt.)"><Inp type="time" value={form.pause_debut||""} onChange={e=>setForm({...form,pause_debut:e.target.value})}/></Fld>
                <Fld label="Pause fin (opt.)"><Inp type="time" value={form.pause_fin||""} onChange={e=>setForm({...form,pause_fin:e.target.value})}/></Fld>
              </div>
            </>
          )}
          <div style={{display:"flex",gap:8}}>
            <Btn onClick={sauvegarder} full v="gold">Sauvegarder</Btn>
            <Btn onClick={()=>setModal(false)} v="ghost">Annuler</Btn>
          </div>
        </Mdl>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// PLANNING CENTRAL BELLAÏA — Vue unifiée tous pôles
// Distinct de CalendrierP1 (agenda général) — celui-ci est
// alimenté par planning_events avec détection de conflits.
// ═══════════════════════════════════════════════════════════
function PlanningCentralF({ user }: any) {
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState<any>({});
  const [filtrePole, setFiltrePole] = useState("tous");
  const [conflitApercu, setConflitApercu] = useState(null);
  const [ongletPlanning, setOngletPlanning] = useState("calendrier");
  const [vue, setVue] = useState("semaine"); // "jour" | "semaine" | "liste"
  const [dateRef, setDateRef] = useState(new Date());

  const { data: events, loading, reload } = useP1Data("planning_events", { select:"*", order:"date_debut.asc", limit:200 }, []);

  const POLES_PLANNING = ["tous","ODYSSEE","EVENTS","FOOD","BSH","VILO","STRUCTURE","GENERAL"];
  const POLE_ICO = { ODYSSEE:"💅", EVENTS:"✨", FOOD:"🍃", BSH:"✦", VILO:"📋", STRUCTURE:"🏗", GENERAL:"◈" };
  const POLE_COL = { ODYSSEE:"#3730a3", EVENTS:"#065f46", FOOD:"#15803d", BSH:"#6B1A2B", VILO:"#1d4ed8", STRUCTURE:"#0f766e", GENERAL:B.violet };

  // ── Helpers grille calendrier ──
  const HEURE_DEBUT = 7;   // 7h
  const HEURE_FIN = 21;    // 21h
  const HEURES = Array.from({length: HEURE_FIN-HEURE_DEBUT+1}, (_,i) => HEURE_DEBUT+i);

  const debutSemaine = (d) => { const x=new Date(d); const jour=x.getDay()||7; x.setDate(x.getDate()-jour+1); x.setHours(0,0,0,0); return x; };
  const joursSemaine = (d) => { const lundi=debutSemaine(d); return Array.from({length:7},(_,i)=>{ const j=new Date(lundi); j.setDate(lundi.getDate()+i); return j; }); };
  const memeJour = (a,b) => a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth() && a.getDate()===b.getDate();

  const eventsDuJour = (jour) => events.filter(e => e.statut!=="annulé" && memeJour(new Date(e.date_debut), jour) && (filtrePole==="tous"||e.pole===filtrePole));

  // Position verticale en % depuis HEURE_DEBUT, pour placer un événement dans la grille
  const positionEvt = (ev) => {
    const debut = new Date(ev.date_debut);
    const fin = new Date(ev.date_fin);
    const minDebut = (debut.getHours()-HEURE_DEBUT)*60 + debut.getMinutes();
    const minFin = (fin.getHours()-HEURE_DEBUT)*60 + fin.getMinutes();
    const totalMin = (HEURE_FIN-HEURE_DEBUT)*60;
    const top = Math.max(0, (minDebut/totalMin)*100);
    const height = Math.max(2, ((minFin-minDebut)/totalMin)*100);
    return { top, height };
  };

  const conflitsDuJour = (jour) => {
    const evs = eventsDuJour(jour);
    const conf = new Set();
    for (let i=0;i<evs.length;i++) for (let j=i+1;j<evs.length;j++) {
      const a=evs[i], b=evs[j];
      if (new Date(a.blocage_debut||a.date_debut) < new Date(b.blocage_fin||b.date_fin) && new Date(a.blocage_fin||a.date_fin) > new Date(b.blocage_debut||b.date_debut)) {
        conf.add(a.id); conf.add(b.id);
      }
    }
    return conf;
  };

  const naviguer = (sens) => {
    const d = new Date(dateRef);
    if (vue==="jour") d.setDate(d.getDate()+sens);
    else d.setDate(d.getDate()+sens*7);
    setDateRef(d);
  };

  const aVenir = events.filter(e => new Date(e.date_fin) >= new Date() && e.statut !== "annulé" && (filtrePole==="tous" || e.pole===filtrePole));

  const ouvrirNouveau = () => {
    setForm({ pole:"GENERAL", typeActivite:"tache", date:today(), heure:"10:00", dureeMin:60, necessitePresence:true });
    setModal("nouveau");
  };

  const creer = async () => {
    if (!form.titre?.trim() || !form.date) { alert("Titre et date requis."); return; }
    const dateDebut = new Date(form.date+"T"+(form.heure||"10:00"));
    const dateFin = new Date(dateDebut.getTime() + (parseInt(form.dureeMin)||60)*60000);
    const res = await creerEvenementPlanning({
      pole: form.pole, titre: form.titre, dateDebut, dateFin,
      typeActivite: form.typeActivite || "tache", lieu: form.lieu,
      necessitePresence: form.necessitePresence !== false,
    }, { user });
    if (!res.ok) {
      setConflitApercu({ conflits: res.conflits, form: {...form} });
      return;
    }
    setModal(null); setForm({});
    reload();
  };

  const forcer = async () => {
    if (!conflitApercu) return;
    const f = conflitApercu.form;
    const dateDebut = new Date(f.date+"T"+(f.heure||"10:00"));
    const dateFin = new Date(dateDebut.getTime() + (parseInt(f.dureeMin)||60)*60000);
    await creerEvenementPlanning({
      pole: f.pole, titre: f.titre, dateDebut, dateFin,
      typeActivite: f.typeActivite || "tache", lieu: f.lieu,
      necessitePresence: f.necessitePresence !== false,
    }, { force: true, user });
    setConflitApercu(null); setModal(null); setForm({});
    reload();
  };

  const annulerEvenement = async (ev) => {
    if (!confirm("Annuler cet événement du planning ?")) return;
    await sbPatch("planning_events", ev.id, { statut: "annulé" });
    await ecrireAudit({ module:"planning_events", entiteId:ev.id, entiteRef:ev.reference, action:"changement_statut", ancienStatut:ev.statut, nouveauStatut:"annulé", user });
    reload();
  };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:14}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
        <SH t="Planning central" s="Tous les pôles · Détection automatique des conflits"/>
        {ongletPlanning==="calendrier" && <Btn sm onClick={ouvrirNouveau}>+ Activité</Btn>}
      </div>

      {/* Onglets principaux planning */}
      <div style={{display:"flex",gap:5}}>
        {[["calendrier","📅 Calendrier"],["horaires","🕐 Horaires"],["notifications","🔔 Notifications"]].map(([id,l])=>(
          <button key={id} onClick={()=>setOngletPlanning(id)} style={{flex:1,padding:"7px 10px",borderRadius:10,border:"1px solid "+(ongletPlanning===id?B.gold:B.border),background:ongletPlanning===id?(B.gold+"18"):"transparent",color:ongletPlanning===id?B.gold:B.muted,cursor:"pointer",fontSize:11,fontWeight:ongletPlanning===id?700:400,fontFamily:SA}}>{l}</button>
        ))}
      </div>

      {ongletPlanning==="horaires" && <PlanningHorairesF user={user}/>}
      {ongletPlanning==="notifications" && <NotificationsF user={user}/>}

      {ongletPlanning==="calendrier" && <>

      {/* Sélecteur de vue */}
      <div style={{display:"flex",gap:5}}>
        {[["jour","📆 Jour"],["semaine","🗓 Semaine"],["liste","📋 Liste"]].map(([id,l])=>(
          <button key={id} onClick={()=>setVue(id)} style={{flex:1,padding:"7px 10px",borderRadius:10,border:"1px solid "+(vue===id?B.gold:B.border),background:vue===id?(B.gold+"18"):"transparent",color:vue===id?B.gold:B.muted,cursor:"pointer",fontSize:11,fontWeight:vue===id?700:400,fontFamily:SA}}>{l}</button>
        ))}
      </div>

      {/* Navigation temporelle (jour/semaine uniquement) */}
      {vue!=="liste" && (
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",background:B.surface,border:"1px solid "+B.border,borderRadius:10,padding:"8px 12px"}}>
          <button onClick={()=>naviguer(-1)} style={{background:"none",border:"none",color:B.cream,fontSize:16,cursor:"pointer",padding:"2px 8px"}}>‹</button>
          <div style={{textAlign:"center"}}>
            <div style={{fontSize:12,fontWeight:700,color:B.cream}}>
              {vue==="jour" ? dateRef.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"}) : (()=>{ const js=joursSemaine(dateRef); return js[0].toLocaleDateString("fr-FR",{day:"numeric",month:"short"})+" – "+js[6].toLocaleDateString("fr-FR",{day:"numeric",month:"short",year:"numeric"}); })()}
            </div>
            <button onClick={()=>setDateRef(new Date())} style={{background:"none",border:"none",color:B.gold,fontSize:9,cursor:"pointer",marginTop:2}}>Aujourd'hui</button>
          </div>
          <button onClick={()=>naviguer(1)} style={{background:"none",border:"none",color:B.cream,fontSize:16,cursor:"pointer",padding:"2px 8px"}}>›</button>
        </div>
      )}

      {/* Filtres pôle */}
      <div style={{display:"flex",gap:5,overflowX:"auto",paddingBottom:2}}>
        {POLES_PLANNING.map(p=>(
          <button key={p} onClick={()=>setFiltrePole(p)} style={{padding:"5px 11px",borderRadius:99,border:"1px solid "+(B.border),cursor:"pointer",fontSize:10,fontWeight:700,background:filtrePole===p?B.surface:"transparent",color:filtrePole===p?B.cream:B.muted,flexShrink:0,fontFamily:SA}}>
            {p==="tous"?"Tous":(POLE_ICO[p]||"◈")+" "+p}
          </button>
        ))}
      </div>

      {/* ── Panneau Square Bookings — synchronisation désactivée tant qu'OAuth non configuré ── */}
      <div style={{background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:12,padding:"12px 14px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div>
          <div style={{display:"flex",gap:8,alignItems:"center",marginBottom:3}}>
            <span style={{fontSize:12}}>□</span>
            <span style={{fontSize:12,fontWeight:700,color:B.muted}}>Square Bookings</span>
            <span style={{fontSize:9,padding:"2px 8px",borderRadius:99,background:"rgba(255,255,255,0.06)",color:B.muted,fontWeight:700}}>Non connecté</span>
          </div>
          <div style={{fontSize:11,color:B.muted}}>Synchronisation à configurer plus tard — le planning Bellaïa reste pleinement utilisable.</div>
        </div>
        {ENV.SQUARE_BOOKING && <a href={ENV.SQUARE_BOOKING} target="_blank" rel="noreferrer" style={{fontSize:10,color:B.gold,textDecoration:"none",flexShrink:0,marginLeft:12}}>Voir →</a>}
      </div>

      {loading && <div style={{textAlign:"center",padding:"20px",color:B.muted,fontSize:12}}>Chargement…</div>}

      {/* ── VUE JOUR ── */}
      {!loading && vue==="jour" && (()=>{ const conf = conflitsDuJour(dateRef); const evs = eventsDuJour(dateRef);
        return (
        <div style={{display:"flex",border:"1px solid "+B.border,borderRadius:12,overflow:"hidden",background:B.surface}}>
          <div style={{width:42,flexShrink:0,borderRight:"1px solid "+B.border}}>
            {HEURES.map(h=>(
              <div key={h} style={{height:48,fontSize:9,color:B.muted,textAlign:"right",paddingRight:5,paddingTop:2,borderBottom:"1px solid "+B.border+"55"}}>{h}h</div>
            ))}
          </div>
          <div style={{flex:1,position:"relative"}}>
            {HEURES.map(h=>(<div key={h} style={{height:48,borderBottom:"1px solid "+B.border+"55"}}/>))}
            {evs.map(ev=>{
              const {top,height} = positionEvt(ev);
              const totalPx = HEURES.length*48;
              return (
                <div key={ev.id} onClick={()=>setModal({type:"detail",ev})}
                  style={{position:"absolute",top:(top/100*totalPx)+"px",height:Math.max(20,height/100*totalPx)+"px",left:4,right:4,background:(POLE_COL[ev.pole]||B.violet)+(conf.has(ev.id)?"cc":"dd"),border:conf.has(ev.id)?"2px solid "+B.danger:"1px solid rgba(255,255,255,0.2)",borderRadius:6,padding:"3px 6px",overflow:"hidden",cursor:"pointer"}}>
                  <div style={{fontSize:9,fontWeight:700,color:"#fff",lineHeight:1.3}}>{POLE_ICO[ev.pole]} {ev.titre}</div>
                  <div style={{fontSize:8,color:"rgba(255,255,255,0.8)"}}>{new Date(ev.date_debut).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})}</div>
                  {conf.has(ev.id) && <div style={{fontSize:8,color:"#fff",fontWeight:700}}>⚠ Conflit</div>}
                </div>
              );
            })}
          </div>
        </div>
        ); })()}

      {/* ── VUE SEMAINE ── */}
      {!loading && vue==="semaine" && (
        <div style={{display:"flex",border:"1px solid "+B.border,borderRadius:12,overflow:"hidden",background:B.surface,overflowX:"auto"}}>
          <div style={{width:36,flexShrink:0,borderRight:"1px solid "+B.border,paddingTop:28}}>
            {HEURES.map(h=>(<div key={h} style={{height:38,fontSize:8,color:B.muted,textAlign:"right",paddingRight:4,borderBottom:"1px solid "+B.border+"55"}}>{h}h</div>))}
          </div>
          {joursSemaine(dateRef).map(jour=>{
            const conf = conflitsDuJour(jour);
            const evs = eventsDuJour(jour);
            const totalPx = HEURES.length*38;
            return (
              <div key={jour.toISOString()} style={{flex:1,minWidth:70,borderRight:"1px solid "+B.border+"55"}}>
                <div style={{height:28,textAlign:"center",borderBottom:"1px solid "+B.border,background:memeJour(jour,new Date())?(B.gold+"15"):"transparent"}}>
                  <div style={{fontSize:8,color:B.muted,textTransform:"uppercase"}}>{jour.toLocaleDateString("fr-FR",{weekday:"short"})}</div>
                  <div style={{fontSize:11,fontWeight:700,color:memeJour(jour,new Date())?B.gold:B.cream}}>{jour.getDate()}</div>
                </div>
                <div style={{position:"relative"}}>
                  {HEURES.map(h=>(<div key={h} style={{height:38,borderBottom:"1px solid "+B.border+"33"}}/>))}
                  {evs.map(ev=>{
                    const {top,height} = positionEvt(ev);
                    return (
                      <div key={ev.id} onClick={()=>setModal({type:"detail",ev})}
                        style={{position:"absolute",top:(top/100*totalPx)+"px",height:Math.max(14,height/100*totalPx)+"px",left:2,right:2,background:(POLE_COL[ev.pole]||B.violet)+(conf.has(ev.id)?"cc":"dd"),border:conf.has(ev.id)?"2px solid "+B.danger:"none",borderRadius:4,padding:"1px 3px",overflow:"hidden",cursor:"pointer"}}>
                        <div style={{fontSize:7,fontWeight:700,color:"#fff",lineHeight:1.2}}>{POLE_ICO[ev.pole]}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── VUE LISTE (existante, conservée) ── */}
      {!loading && vue==="liste" && aVenir.length===0 && <div style={{textAlign:"center",padding:"28px",color:B.muted,fontSize:13}}>Aucune activité planifiée.</div>}

      {!loading && vue==="liste" && aVenir.map(ev=>(
        <div key={ev.id} style={{background:B.card,border:"1px solid "+(ev.conflit_force?"rgba(180,80,80,0.5)":B.border),borderRadius:13,padding:"13px 14px",borderLeft:"3px solid "+(POLE_COL[ev.pole]||B.violet)}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
            <div style={{flex:1}}>
              <div style={{display:"flex",gap:6,alignItems:"center",marginBottom:3}}>
                <span style={{fontSize:14}}>{POLE_ICO[ev.pole]||"◈"}</span>
                <span style={{fontSize:13,fontWeight:700,color:B.cream}}>{ev.titre}</span>
                {ev.conflit_force && <span style={{fontSize:8,background:"rgba(180,80,80,0.2)",color:B.danger,borderRadius:4,padding:"2px 6px",fontWeight:700}}>⚠ Conflit forcé</span>}
              </div>
              <div style={{fontSize:10,color:B.muted}}>
                {new Date(ev.date_debut).toLocaleDateString("fr-FR",{weekday:"short",day:"2-digit",month:"short"})} · {new Date(ev.date_debut).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})} → {new Date(ev.date_fin).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})}
              </div>
              {ev.lieu && <div style={{fontSize:10,color:B.muted,marginTop:1}}>📍 {ev.lieu}</div>}
              <div style={{fontSize:9,color:B.muted,marginTop:3}}>
                Préparation {ev.temps_preparation_min}min · Nettoyage {ev.temps_nettoyage_min}min · Marge {ev.marge_securite_min}min
              </div>
            </div>
            <Btn sm v="danger" onClick={()=>annulerEvenement(ev)}>✕</Btn>
          </div>
        </div>
      ))}

      {/* Modal détail événement (clic sur un bloc de la grille) */}
      {modal?.type==="detail" && (
        <Mdl title={modal.ev.titre} onClose={()=>setModal(null)}>
          <div style={{display:"flex",gap:6,alignItems:"center",marginBottom:12}}>
            <span style={{fontSize:18}}>{POLE_ICO[modal.ev.pole]||"◈"}</span>
            <span style={{fontSize:12,fontWeight:700,color:B.cream}}>{modal.ev.pole}</span>
            {modal.ev.conflit_force && <span style={{fontSize:9,background:"rgba(180,80,80,0.2)",color:B.danger,borderRadius:4,padding:"2px 7px",fontWeight:700}}>⚠ Conflit forcé</span>}
          </div>
          <div style={{background:B.surface,border:"1px solid "+B.border,borderRadius:10,padding:"11px 13px",marginBottom:10}}>
            <div style={{fontSize:11,color:B.muted,marginBottom:3}}>Horaire</div>
            <div style={{fontSize:13,color:B.cream,fontWeight:600}}>
              {new Date(modal.ev.date_debut).toLocaleString("fr-FR",{weekday:"long",day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"})}<br/>
              → {new Date(modal.ev.date_fin).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})}
            </div>
          </div>
          {modal.ev.lieu && <div style={{fontSize:12,color:B.muted,marginBottom:8}}>📍 {modal.ev.lieu}</div>}
          <div style={{fontSize:10,color:B.muted,marginBottom:14}}>
            Préparation {modal.ev.temps_preparation_min}min · Déplacement {modal.ev.temps_deplacement_min}min · Nettoyage {modal.ev.temps_nettoyage_min}min · Marge {modal.ev.marge_securite_min}min
          </div>
          {modal.ev.reference && <div style={{fontSize:10,color:B.gold,marginBottom:14}}>Réf. {modal.ev.reference}</div>}
          <Btn v="danger" full onClick={()=>{annulerEvenement(modal.ev);setModal(null);}}>Annuler cette activité</Btn>
        </Mdl>
      )}

      {/* Modal nouvelle activité */}
      {modal==="nouveau" && (
        <Mdl title="Nouvelle activité planning" onClose={()=>setModal(null)}>
          <Fld label="Titre *"><Inp value={form.titre||""} onChange={e=>setForm({...form,titre:e.target.value})} placeholder="Titre de l'activité"/></Fld>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Pôle"><Sel value={form.pole||"GENERAL"} onChange={e=>setForm({...form,pole:e.target.value})} options={POLES_PLANNING.slice(1)}/></Fld>
            <Fld label="Type"><Sel value={form.typeActivite||"tache"} onChange={e=>setForm({...form,typeActivite:e.target.value})} options={["prestation","evenement","livraison","production","tache"]}/></Fld>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Date *"><Inp type="date" value={form.date||""} onChange={e=>setForm({...form,date:e.target.value})}/></Fld>
            <Fld label="Heure"><Inp type="time" value={form.heure||"10:00"} onChange={e=>setForm({...form,heure:e.target.value})}/></Fld>
          </div>
          <Fld label="Durée (minutes)"><Inp type="number" value={form.dureeMin||60} onChange={e=>setForm({...form,dureeMin:e.target.value})}/></Fld>
          <Fld label="Lieu"><Inp value={form.lieu||""} onChange={e=>setForm({...form,lieu:e.target.value})} placeholder="Lieu (optionnel)"/></Fld>
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
            <input type="checkbox" checked={form.necessitePresence!==false} onChange={e=>setForm({...form,necessitePresence:e.target.checked})} style={{accentColor:B.violet,width:16,height:16}}/>
            <label style={{fontSize:12,color:B.cream,cursor:"pointer"}}>Nécessite la présence de la fondatrice</label>
          </div>
          <div style={{display:"flex",gap:8}}>
            <Btn onClick={creer} full v="gold">Créer</Btn>
            <Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn>
          </div>
        </Mdl>
      )}

      {/* Modal conflit (création directe planning) */}
      {conflitApercu && (
        <Mdl title="⚠ Conflit de planning détecté" onClose={()=>setConflitApercu(null)}>
          <div style={{background:"rgba(180,80,80,0.12)",border:"1px solid rgba(180,80,80,0.35)",borderRadius:12,padding:"12px 14px",marginBottom:14}}>
            <div style={{fontSize:12,color:B.danger,fontWeight:700,marginBottom:6}}>Ce créneau chevauche déjà :</div>
            {conflitApercu.conflits.map(c=>(
              <div key={c.id} style={{fontSize:12,color:B.cream,marginBottom:4,paddingLeft:6,borderLeft:"2px solid "+B.danger}}>
                <strong>{c.titre}</strong> ({c.pole})<br/>
                <span style={{fontSize:10,color:B.muted}}>{new Date(c.date_debut).toLocaleString("fr-FR")} → {new Date(c.date_fin).toLocaleString("fr-FR")}</span>
              </div>
            ))}
          </div>
          {user?.role !== "assistante" ? (
            <div style={{display:"flex",gap:8}}>
              <Btn v="danger" full onClick={forcer}>Forcer malgré le conflit</Btn>
              <Btn v="ghost" onClick={()=>setConflitApercu(null)}>Choisir une autre date</Btn>
            </div>
          ) : (
            <div>
              <div style={{fontSize:11,color:B.warning,marginBottom:10}}>Seule la fondatrice peut forcer un créneau en conflit.</div>
              <Btn v="ghost" full onClick={()=>setConflitApercu(null)}>Choisir une autre date</Btn>
            </div>
          )}
        </Mdl>
      )}

      </>}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// CALENDRIER — Phase 1 Supabase + compte à rebours
// ═══════════════════════════════════════════════════════════
function CalendrierP1({ user }: any) {
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState<any>({});
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);

  const { data: events, loading, reload } = useP1Data("calendar_events", { select: "*", order: "date_debut.asc", limit: 200 }, []);
  const aVenir = events.filter(e => new Date(e.date_debut) >= new Date(now.toDateString()) && e.statut !== "annulé");
  const passes = events.filter(e => new Date(e.date_debut) < new Date(now.toDateString()) || e.statut === "annulé");

  const TYPES = ["rdv","evenement","tache","echeance","rappel","autre"];
  const STATUTS = ["planifié","confirmé","annulé","terminé"];
  const COULEURS = [B.violet,"#065f46","#6B1A2B","#1d4ed8","#92400e","#0d9488","#7e22ce"];
  const POLES_CODES = ["BSH","ODYSSEE","EVENTS","FOOD","VILO","INVEST","STRUCTURE","GENERAL"];

  const countdown = (dateStr) => {
    const target = new Date(dateStr);
    const diff = target.getTime() - now.getTime();
    if (diff <= 0) return { label: "Jour J ✦", urgent: true };
    const j = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    if (j === 0) return { label: (h)+"h "+(String(m).padStart(2,"0"))+"m "+(String(s).padStart(2,"0"))+"s", urgent: true };
    if (j <= 7)  return { label: "J-"+(j), urgent: true };
    if (j <= 30) return { label: "J-"+(j), urgent: false };
    return { label: "J-"+(j), urgent: false };
  };

  const save = async () => {
    if (!form.titre?.trim() || !form.date_debut) return;
    const d = { ...form, fondatrice_id: user?.id, updated_at: new Date().toISOString() };
    delete d._edit;
    if (form._edit) await sbPatch("calendar_events", form._edit, d);
    else (await sbPost("calendar_events", d)).ok || console.error("[calendar_eve] post échec");
    reload(); setModal(null);
  };

  const TYPE_ICO = { rdv:"📋", evenement:"✨", tache:"◫", echeance:"⏰", rappel:"🔔", autre:"◈" };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:16}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
        <SH t="Calendrier" s={(aVenir.length)+" événement"+(aVenir.length!==1?"s":"")+" à venir"}/>
        <Btn sm onClick={()=>{setForm({type_event:"evenement",statut:"planifié",couleur:B.violet,toute_journee:false,compte_rebours:false,alertes_jours:[30,15,7,3,1],date_debut:today()});setModal("evt");}}>+ Événement</Btn>
      </div>

      {/* Heure actuelle */}
      <div style={{background:B.surface,border:"1px solid "+(B.border),borderRadius:12,padding:"10px 14px",textAlign:"center"}}>
        <div style={{fontSize:22,fontWeight:900,color:B.cream,fontFamily:FS,letterSpacing:"0.05em"}}>{now.toLocaleTimeString("fr-FR")}</div>
        <div style={{fontSize:11,color:B.muted}}>{now.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</div>
      </div>

      {loading&&<div style={{textAlign:"center",padding:"20px",color:B.muted,fontSize:12}}>Chargement…</div>}

      {/* Événements à venir */}
      {aVenir.length===0&&!loading&&<div style={{textAlign:"center",padding:"28px",color:B.muted,fontSize:13}}>Aucun événement planifié</div>}
      {aVenir.map(e => {
        const cd = countdown(e.date_debut);
        return (
          <div key={e.id} style={{background:B.card,border:"1px solid "+(cd.urgent?"rgba(201,168,76,0.4)":B.border),borderRadius:13,padding:"13px 14px",borderLeft:"3px solid "+(e.couleur||B.violet)}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
              <div style={{flex:1}}>
                <div style={{display:"flex",gap:6,alignItems:"center",marginBottom:4}}>
                  <span style={{fontSize:16}}>{TYPE_ICO[e.type_event]||"◈"}</span>
                  <span style={{fontSize:13,fontWeight:700,color:B.cream}}>{e.titre}</span>
                </div>
                {e.lieu&&<div style={{fontSize:10,color:B.muted}}>📍 {e.lieu}</div>}
                <div style={{fontSize:10,color:B.muted,marginTop:1}}>
                  {new Date(e.date_debut).toLocaleDateString("fr-FR",{weekday:"short",day:"2-digit",month:"short"})} {!e.toute_journee&&new Date(e.date_debut).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})}
                </div>
                <div style={{marginTop:4}}><Bdg s={e.statut}/></div>
              </div>
              <div style={{textAlign:"right",flexShrink:0}}>
                <div style={{fontSize:cd.urgent?16:13,fontWeight:800,color:cd.urgent?B.gold:B.violetL,fontFamily:cd.urgent&&FS}}>{cd.label}</div>
                <div style={{display:"flex",gap:4,marginTop:6,justifyContent:"flex-end"}}>
                  <Btn sm v="ghost" onClick={()=>{setForm({...e,_edit:e.id});setModal("evt");}}>✏</Btn>
                  <Btn sm v="danger" onClick={()=>{if(confirm("Supprimer ?"))sbDelete("calendar_events",e.id).then(reload);}}>✕</Btn>
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {/* Événements passés / terminés */}
      {passes.length > 0 && (
        <div>
          <div style={{fontSize:11,fontWeight:700,color:B.muted,marginBottom:7,letterSpacing:"0.06em",textTransform:"uppercase"}}>Terminés / Annulés</div>
          {passes.slice(0,5).map(e=>(
            <div key={e.id} style={{background:B.surface,border:"1px solid "+(B.border),borderRadius:11,padding:"10px 13px",marginBottom:6,opacity:0.6}}>
              <div style={{display:"flex",justifyContent:"space-between"}}>
                <div>
                  <div style={{fontSize:12,fontWeight:600,color:B.cream}}>{TYPE_ICO[e.type_event]||"◈"} {e.titre}</div>
                  <div style={{fontSize:10,color:B.muted}}>{fmt(e.date_debut)}</div>
                </div>
                <Bdg s={e.statut}/>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL */}
      {modal==="evt"&&(
        <Mdl title={form._edit?"Modifier":"Nouvel événement"} onClose={()=>setModal(null)}>
          <Fld label="Titre *"><Inp value={form.titre||""} onChange={e=>setForm({...form,titre:e.target.value})} placeholder="Titre de l'événement"/></Fld>
          <Fld label="Description"><Inp value={form.description||""} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Description" rows={2}/></Fld>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Type"><Sel value={form.type_event||"evenement"} onChange={e=>setForm({...form,type_event:e.target.value})} options={TYPES}/></Fld>
            <Fld label="Pôle"><Sel value={form.pole||""} onChange={e=>setForm({...form,pole:e.target.value})} options={["", ...POLES_CODES]}/></Fld>
          </div>
          <Fld label="Date et heure de début *"><Inp type="datetime-local" value={form.date_debut||""} onChange={e=>setForm({...form,date_debut:e.target.value})}/></Fld>
          <Fld label="Date et heure de fin"><Inp type="datetime-local" value={form.date_fin||""} onChange={e=>setForm({...form,date_fin:e.target.value})}/></Fld>
          <Fld label="Lieu"><Inp value={form.lieu||""} onChange={e=>setForm({...form,lieu:e.target.value})} placeholder="Lieu"/></Fld>
          <Fld label="Statut"><Sel value={form.statut||"planifié"} onChange={e=>setForm({...form,statut:e.target.value})} options={STATUTS}/></Fld>
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
            <input type="checkbox" checked={!!form.compte_rebours} onChange={e=>setForm({...form,compte_rebours:e.target.checked})} id="cr" style={{accentColor:B.violet,width:16,height:16}}/>
            <label htmlFor="cr" style={{fontSize:12,color:B.cream,cursor:"pointer"}}>Afficher le compte à rebours sur le dashboard</label>
          </div>
          <div style={{display:"flex",gap:8}}><Btn onClick={save} full>Enregistrer</Btn><Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn></div>
        </Mdl>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// DOCUMENTS — Phase 1 Supabase
// ═══════════════════════════════════════════════════════════
function DocumentsP1({ user }: any) {
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState<any>({});
  const [filtre, setFiltre] = useState("tous");
  const [search, setSearch] = useState("");

  // Connecté aux vraies tables Supabase
  const { data: docs, loading, reload } = useP1Data("bellaia_documents", { select: "*", order: "created_at.desc", limit: 200 }, []);
  const { data: categories } = useP1Data("doc_categories", { select: "*", order: "libelle.asc", limit: 50 }, []);
  const { data: demandes, reload: reloadDemandes } = useP1Data("doc_requests", { select: "*", order: "created_at.desc", limit: 100 }, []);

  const TYPES = ["devis","facture","contrat","reçu","courrier","attestation","checklist","rapport","bon_commande","autre"];
  const STATUTS = ["actif","brouillon","archivé"];
  const POLES = ["BSH","ODYSSEE","EVENTS","FOOD","VILO","INVEST","STRUCTURE","GENERAL"];
  const TYPE_ICO: Record<string,string> = { devis:"📋", facture:"💰", contrat:"📝", reçu:"🧾", courrier:"✉️", attestation:"📜", checklist:"✅", rapport:"📊", bon_commande:"📦", autre:"📄" };

  const docsFiltres = docs.filter((d: any) => {
    const matchFiltre = filtre === "tous" || d.categorie === filtre || d.type_mime?.includes(filtre);
    const matchSearch = !search || (d.titre||"").toLowerCase().includes(search.toLowerCase());
    return matchFiltre && matchSearch;
  });

  const save = async () => {
    if (!form.titre?.trim()) return;
    const ref = "GED-" + Date.now().toString(36).toUpperCase();
    const d = {
      titre:       form.titre,
      categorie:   form.categorie || "autre",
      module:      form.pole || null,
      statut:      form.statut || "actif",
      version:     1,
      signe:       !!form.signe,
      cree_par:    user?.id,
      updated_at:  new Date().toISOString(),
    };
    if (form._edit) {
      await sbPatch("bellaia_documents", form._edit, d);
    } else {
      const res = await sbPost("bellaia_documents", { ...d, reference: ref });
      if (!res.ok) console.error("[documents] post échec");
    }
    reload(); setModal(null);
  };

  const validerDemande = async (demandeId: string, statut: "accepte"|"refuse") => {
    await sbPatch("doc_requests", demandeId, { statut });
    reloadDemandes();
  };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:16}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
        <SH t="Documents" s={(docs.length)+" document"+(docs.length!==1?"s":"")+" · "+(demandes.filter((d:any)=>d.statut==="depose").length)+" en attente"}/>
        <Btn sm onClick={()=>{setForm({categorie:"autre",statut:"actif"});setModal("doc");}}>+ Document</Btn>
      </div>

      {/* Recherche */}
      <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Rechercher un document..." style={{width:"100%",background:B.surface,border:"1px solid "+(B.border),borderRadius:10,padding:"8px 12px",color:B.cream,fontSize:13,outline:"none",fontFamily:SA,boxSizing:"border-box"}}/>

      {/* Filtres type */}
      <div style={{display:"flex",gap:4,overflowX:"auto",paddingBottom:2}}>
        {["tous",...TYPES].map(t=>(
          <button key={t} onClick={()=>setFiltre(t)} style={{padding:"4px 9px",borderRadius:99,border:"1px solid "+(B.border),cursor:"pointer",fontSize:10,fontWeight:700,background:filtre===t?B.surface:"transparent",color:filtre===t?B.cream:B.muted,flexShrink:0,whiteSpace:"nowrap",fontFamily:SA}}>
            {t==="tous"?"Tous":(TYPE_ICO[t]||"📄")+" "+(t)}
          </button>
        ))}
      </div>

      {/* Modèles disponibles */}
      {categories.length > 0 && (
        <div style={{background:B.surface,border:"1px solid "+(B.border),borderRadius:12,padding:"12px 14px"}}>
          <div style={{fontSize:11,fontWeight:700,color:B.mutedL,marginBottom:8,letterSpacing:"0.06em",textTransform:"uppercase"}}>Filtrer par catégorie</div>
          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
            {categories.slice(0,8).map((c:any)=>(
              <button key={c.code} onClick={()=>setFiltre(filtre===c.code?"tous":c.code)}
                style={{background:filtre===c.code?(B.violet)+"30":"transparent",
                  border:"1px solid "+(filtre===c.code?B.violet:B.border),
                  borderRadius:8,padding:"4px 10px",color:filtre===c.code?B.violetL:B.muted,
                  cursor:"pointer",fontSize:10,fontFamily:SA,fontWeight:700}}>
                {c.libelle}
              </button>
            ))}
          </div>
        </div>
      )}
      {/* Demandes en attente de traitement */}
      {demandes.filter((d:any)=>d.statut==="depose"||d.statut==="a_verifier").length > 0 && (
        <div style={{background:"rgba(251,191,36,0.08)",border:"1px solid rgba(251,191,36,0.2)",borderRadius:12,padding:"12px 14px"}}>
          <div style={{fontSize:11,fontWeight:700,color:"#fbbf24",marginBottom:8}}>⏳ Demandes à traiter</div>
          {demandes.filter((d:any)=>d.statut==="depose"||d.statut==="a_verifier").map((d:any)=>(
            <div key={d.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"6px 0",borderBottom:"1px solid rgba(255,255,255,0.05)"}}>
              <div>
                <div style={{fontSize:12,color:B.cream,fontWeight:600}}>{d.titre}</div>
                <div style={{fontSize:10,color:B.muted}}>{d.destinataire_nom||"—"} · {d.reference}</div>
              </div>
              <div style={{display:"flex",gap:5}}>
                <Btn sm v="success" onClick={()=>validerDemande(d.id,"accepte")}>✅</Btn>
                <Btn sm v="danger" onClick={()=>validerDemande(d.id,"refuse")}>✕</Btn>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Liste documents */}
      {loading&&<div style={{textAlign:"center",padding:"20px",color:B.muted,fontSize:12}}>Chargement…</div>}
      {!loading&&docsFiltres.length===0&&<div style={{textAlign:"center",padding:"28px",color:B.muted,fontSize:13}}>Aucun document</div>}
      {docsFiltres.map(d=>(
        <div key={d.id} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:13,padding:"13px 14px"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
            <div style={{flex:1}}>
              <div style={{display:"flex",gap:7,alignItems:"center",marginBottom:4}}>
                <span style={{fontSize:18}}>{TYPE_ICO[d.categorie]||"📄"}</span>
                <span style={{fontSize:13,fontWeight:700,color:B.cream}}>{d.titre}</span>
              </div>
              <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                <Bdg s={d.statut}/>
                {d.module&&<span style={{fontSize:9,background:(B.violet)+"18",color:B.violetL,borderRadius:4,padding:"2px 6px",fontWeight:700}}>{d.module}</span>}
                {d.client_id&&<span style={{fontSize:9,background:"rgba(80,180,120,0.15)",color:B.success,borderRadius:4,padding:"2px 6px",fontWeight:700}}>Partagé</span>}
                {d.signe&&<span style={{fontSize:9,background:"rgba(201,168,76,0.15)",color:B.gold,borderRadius:4,padding:"2px 6px",fontWeight:700}}>Signé</span>}
              </div>
              {d.notes&&<div style={{fontSize:10,color:B.muted,marginTop:4}}>{d.notes}</div>}
              <div style={{fontSize:9,color:B.muted,marginTop:3}}>Créé le {fmt(d.created_at?.split("T")[0])}</div>
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:4}}>
              <Btn sm v="ghost" onClick={()=>{setForm({...d,_edit:d.id,categorie:d.categorie||"autre"});setModal("doc");}}>✏</Btn>
              <Btn sm v="danger" onClick={()=>{if(confirm("Supprimer ?"))sbDelete("bellaia_documents",d.id).then(reload);}}>✕</Btn>
            </div>
          </div>
        </div>
      ))}

      {/* MODAL */}
      {modal==="doc"&&(
        <Mdl title={form._edit?"Modifier document":"Nouveau document"} onClose={()=>setModal(null)}>
          <Fld label="Titre *"><Inp value={form.titre||""} onChange={e=>setForm({...form,titre:e.target.value})} placeholder="Titre du document"/></Fld>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Type *"><Sel value={form.type_doc||"autre"} onChange={e=>setForm({...form,type_doc:e.target.value})} options={TYPES}/></Fld>
            <Fld label="Pôle"><Sel value={form.pole||""} onChange={e=>setForm({...form,pole:e.target.value})} options={["", ...POLES]}/></Fld>
          </div>
          <Fld label="Statut"><Sel value={form.statut||"actif"} onChange={e=>setForm({...form,statut:e.target.value})} options={STATUTS}/></Fld>
          <Fld label="Notes"><Inp value={form.notes||""} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Notes ou description" rows={3}/></Fld>
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
            <input type="checkbox" checked={!!form.client_id} onChange={e=>setForm({...form,client_id:e.target.checked?user?.id:null})} id="pc" style={{accentColor:B.violet,width:16,height:16}}/>
            <label htmlFor="pc" style={{fontSize:12,color:B.cream,cursor:"pointer"}}>Visible par la cliente concernée</label>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
            <input type="checkbox" checked={!!form.signe} onChange={e=>setForm({...form,signe:e.target.checked})} id="sg" style={{accentColor:B.violet,width:16,height:16}}/>
            <label htmlFor="sg" style={{fontSize:12,color:B.cream,cursor:"pointer"}}>Document signé</label>
          </div>
          <div style={{display:"flex",gap:8}}><Btn onClick={save} full>Enregistrer</Btn><Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn></div>
        </Mdl>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// MODULES EXISTANTS — conservés intégralement
// ═══════════════════════════════════════════════════════════

function BSHF({produits,setProduits,commandes,setCommandes,clientes,setClientes,evenements,setEvenements}: any) {
  // Onglet BSH mémorisé : après une mise à jour, une actualisation ou une réouverture, Secret Agenda (ou
  // l'onglet ouvert) est rouvert au lieu de l'accueil BSH.
  const[sec,setSecBrut]=useState(()=>ecranMemorise("bsh-sec")||"dash");
  const setSec=(id:string)=>{ setSecBrut(id); memoriserEcran("bsh-sec", id); memoriserEcran("dernier", "bsh/"+id); };const[modal,setModal]=useState(null);const[form,setForm]=useState<any>({});
  const[detailCmd,setDetailCmd]=useState(null);
  const majStatut=async(cmd,nouveauStatut)=>{
    setCommandes(p=>p.map(x=>x.id===cmd.id?{...x,statut:nouveauStatut}:x));
    setDetailCmd(d=>d&&d.id===cmd.id?{...d,statut:nouveauStatut}:d);
    if(cmd._uuid){
      const res=await sbPatch("stripe_payment_intents",cmd._uuid,{statut_suivi:nouveauStatut});
      if(!res.ok) alert("Le nouveau statut n'a pas pu être enregistré : "+(res.error||"erreur inconnue"));
    }
  };
  const ca=commandes.filter(c=>c.statut==="Paiement complet reçu"||c.statut==="Terminée").reduce((s,c)=>s+(parseFloat(c.montant)||0),0);
  const crit=produits.filter(p=>p.stock<=p.min);
  const SECS=[{id:"dash",l:"🏠",t:"Accueil"},{id:"bsh_edit",l:"✒",t:"BSH Edit"},{id:"agenda",l:"🗓",t:"Secret Agenda"},{id:"cmds",l:"🧾",t:"Commandes"},{id:"crm",l:"👥",t:"Clientes"},{id:"stock",l:"📦",t:"Stock"},{id:"evts",l:"📅",t:"Events"},{id:"hotes",l:"👤",t:"Hôtes"},{id:"centre_hotes",l:"✨",t:"Centre hôtes (aperçu)"},{id:"secret_stories",l:"📖",t:"Secret Stories (aperçu)"},{id:"jeux",l:"🎲",t:"Jeux"},{id:"docs",l:"🗂",t:"Documents"},{id:"com",l:"📢",t:"Communication"},{id:"fin",l:"€",t:"Finances"},{id:"experiences",l:"💎",t:"Experiences"},{id:"params",l:"⚙",t:"Réglages"}];

  // ── Communication BSH (annonces, notifications, publications) ──
  // Phase 1 de la mission "BSH Communications & Automatisations" :
  // étend bsh_communications (déjà réelle, migration 0023) plutôt que
  // de créer un nouveau système — espace Chaîne/Cercle/Lounge,
  // programmation, workflow de statuts complet, lien Secret Games,
  // interrupteur global d'automatisations (migration 0051).
  const [coms, setComs] = useState([]);
  const [comsChargees, setComsChargees] = useState(false);
  const [comFiltreEspace, setComFiltreEspace] = useState("tous");
  const [parametresCom, setParametresCom] = useState(null);
  useEffect(() => {
    if (sec !== "com" || comsChargees) return;
    setComsChargees(true);
    sbGet("bsh_communications", { order: "created_at.desc", limit: 200 }).then(setComs).catch(()=>{});
    sbGet("bsh_communications_parametres", { limit: 1 }).then(r => setParametresCom(r?.[0]||null)).catch(()=>{});
  }, [sec, comsChargees]);

  const sauvegarderCom = async () => {
    if (!form.titre?.trim() || !form.contenu?.trim()) return;
    const payload = {
      titre:form.titre, contenu:form.contenu, type:form.type||"annonce", cible:form.cible||"tous",
      espace: form.espace || null, date_programmee: form.date_programmee || null,
      jeu_id: form.jeu_id || null, lien_externe: form.lien_externe || null, visuel_url: form.visuel_url || null,
    };
    if (form._edit) {
      const res = await sbPatch("bsh_communications", form._edit, payload);
      if (!res.ok) { alert("Erreur : "+(res.error||"inconnue")); return; }
      setComs(cs => cs.map(x => x.id===form._edit ? {...x,...payload} : x));
    } else {
      const res = await sbPost("bsh_communications", {...payload, statut:"brouillon"});
      if (!res.ok) { alert("Erreur : "+(res.error||"inconnue")); return; }
      const row = Array.isArray(res.data)?res.data[0]:res.data;
      if (row) setComs(cs => [row,...cs]);
    }
    setModal(null);
  };

  // Workflow : brouillon → en_attente → valide → programme → pret → publie → archive.
  // Un bouton = l'étape suivante logique ; "pret" propose en plus le
  // partage WhatsApp manuel (jamais un envoi automatique prétendu).
  const COM_STATUT_ORDRE = ["brouillon","en_attente","valide","programme","pret","publie","archive"];
  const COM_STATUT_LABEL = {brouillon:"Brouillon",en_attente:"En attente de validation",valide:"Validé",programme:"Programmé",pret:"Prêt à partager",publie:"Publié",archive:"Archivé"};
  const COM_STATUT_SUIVANT = {brouillon:"en_attente",en_attente:"valide",valide:"programme",programme:"pret",pret:"publie"};

  const avancerStatutCom = async (c) => {
    const suivant = COM_STATUT_SUIVANT[c.statut];
    if (!suivant) return;
    // Une publication n'est « publiée » qu'avec une preuve : confirmation dans Secret Agenda › Publications.
    if (suivant === "publie") { alert("Pour déclarer cette publication envoyée, ouvre Secret Agenda › Publications › « Confirmer la publication » : une preuve est demandée (lien, capture, confirmation de l'hôte)."); return; }
    // Validation datée (0141 : la programmation exige une validation enregistrée) ; repli sans la colonne avant 0141.
    const extra = suivant==="valide" ? { valide_le:new Date().toISOString() } : {};
    let res = await sbPatch("bsh_communications", c.id, { statut:suivant, ...extra });
    if (!res.ok && suivant==="valide" && /valide_le|schema cache|PGRST204/i.test(String(res.error||""))) res = await sbPatch("bsh_communications", c.id, { statut:suivant });
    if (!res.ok) { alert("Erreur : "+(res.error||"inconnue")); return; }
    setComs(cs => cs.map(x => x.id===c.id ? {...x,statut:suivant,...extra} : x));
  };

  const archiverCom = async (c) => {
    const res = await sbPatch("bsh_communications", c.id, { statut:"archive" });
    if (!res.ok) { alert("Erreur : "+(res.error||"inconnue")); return; }
    setComs(cs => cs.map(x => x.id===c.id ? {...x,statut:"archive"} : x));
  };

  const copierTexteCom = (c) => {
    navigator.clipboard?.writeText(c.contenu + (c.lien_externe ? "\n\n"+c.lien_externe : "")).then(
      () => alert("Texte copié — collez-le dans la Chaîne, le Cercle ou la Lounge."),
      () => alert("Impossible de copier automatiquement — sélectionnez le texte manuellement.")
    );
  };

  // Lien de partage WhatsApp SANS numéro fixe : ouvre le sélecteur de
  // discussion/canal WhatsApp de la fondatrice (pas un envoi à un
  // contact précis) — adapté à "coller dans ma Chaîne/Cercle/Lounge",
  // contrairement à bshWaLink (côté client) qui vise un numéro fixe.
  const partagerWaCom = (c) => {
    const msg = c.contenu + (c.lien_externe ? "\n\n"+c.lien_externe : "");
    window.open("https://wa.me/?text="+encodeURIComponent(msg), "_blank");
  };

  const toggleAutomatisationsSuspendues = async () => {
    if (!parametresCom) return;
    const nv = !parametresCom.automatisations_suspendues;
    const res = await sbPatch("bsh_communications_parametres", parametresCom.id, { automatisations_suspendues: nv });
    if (!res.ok) { alert("Erreur : "+(res.error||"inconnue")); return; }
    setParametresCom(p => ({...p, automatisations_suspendues: nv}));
  };

  // ── Produit (stock) BSH — sauvegarde RÉELLE dans Supabase.
  // Avant ce correctif, le bouton "Enregistrer" de "+ Produit" ne
  // faisait que setProduits(...) : un setState local (useBSHSupabase
  // renvoie le setter brut de useState, jamais un écrivain Supabase).
  // Le produit semblait créé (visible dans cet onglet, dans l'aperçu
  // client) mais ne survivait pas à un rechargement et n'existait pas
  // pour la vraie page publique /bsh/boutique, qui lit directement la
  // base. Corrigé en écrivant réellement dans "stocks", comme le fait
  // déjà StocksF pour l'admin Stocks global.
  const [uploadEnCoursProd, setUploadEnCoursProd] = useState(false);
  const [erreurProd, setErreurProd] = useState("");
  const [enregistrementProd, setEnregistrementProd] = useState(false);

  const uploaderImageProd = async (file) => {
    setUploadEnCoursProd(true);
    try {
      const token = await getTokenAsync();
      const SB_URL_local = process.env.NEXT_PUBLIC_SUPABASE_URL || SB_URL;
      const chemin = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.\-_]/g,"_")}`;
      const r = await fetch(`${SB_URL_local}/storage/v1/object/stocks-images/${chemin}`, {
        method: "POST",
        headers: { apikey: SB_KEY, Authorization: "Bearer "+token, "Content-Type": file.type || "application/octet-stream" },
        body: file,
      });
      if (r.ok) {
        setForm(f => ({...f, image: `${SB_URL_local}/storage/v1/object/public/stocks-images/${chemin}`}));
      } else {
        alert("Échec de l'envoi de la photo. Réessayez.");
      }
    } catch { alert("Erreur lors de l'envoi de la photo."); }
    setUploadEnCoursProd(false);
  };

  const sauvegarderProduitBsh = async () => {
    if (!form.name?.trim()) return;
    setErreurProd("");
    setEnregistrementProd(true);
    try {
      const payload = {
        nom: form.name, nom_produit: form.name,
        categorie: form.cat || "Lingerie", univers: "BSH",
        quantite: parseFloat(form.stock) || 0,
        quantite_min: parseFloat(form.min) || 3,
        prix_vente: parseFloat(form.prix) || 0,
        prix_achat: parseFloat(form.achat) || 0,
        unite: "unité", statut: "actif",
        notes: form.desc || "",
        image_url: form.image || null,
      };
      const SB_URL_local = process.env.NEXT_PUBLIC_SUPABASE_URL || SB_URL;
      const token = await getTokenAsync();
      if (form._edit) {
        const r = await fetch(SB_URL_local+"/rest/v1/stocks?id=eq."+form._edit, {
          method: "PATCH",
          headers: { apikey: SB_KEY, Authorization: "Bearer "+token, "Content-Type": "application/json", Prefer: "return=representation" },
          body: JSON.stringify({...payload, updated_at: new Date().toISOString()}),
        });
        if (!r.ok) { const d = await r.json().catch(()=>null); throw new Error(d?.message || d?.hint || "Échec HTTP "+r.status); }
      } else {
        const r = await fetch(SB_URL_local+"/rest/v1/stocks", {
          method: "POST",
          headers: { apikey: SB_KEY, Authorization: "Bearer "+token, "Content-Type": "application/json", Prefer: "return=representation" },
          body: JSON.stringify(payload),
        });
        if (!r.ok) { const d = await r.json().catch(()=>null); throw new Error(d?.message || d?.hint || "Échec HTTP "+r.status); }
      }
      // Recharge depuis Supabase plutôt que de deviner la forme locale —
      // garantit que ce qui s'affiche correspond à ce qui est vraiment en base.
      const rAll = await fetch(SB_URL_local+"/rest/v1/stocks?univers=eq.BSH&order=created_at.desc&limit=200", {
        headers: { apikey: SB_KEY, Authorization: "Bearer "+token },
      });
      if (rAll.ok) {
        const rows = await rAll.json();
        setProduits(rows.map(r => ({
          id: r.id, name: r.nom, cat: r.categorie || "Lingerie",
          ico: "✨", image: r.image_url || null,
          prix: parseFloat(r.prix_vente) || 0, achat: parseFloat(r.prix_achat) || 0,
          stock: parseFloat(r.quantite) || 0, min: parseFloat(r.quantite_min) || 3,
          desc: r.notes || "",
        })));
      }
      setModal(null);
    } catch (e) {
      setErreurProd(e.message || "Erreur lors de l'enregistrement.");
    }
    setEnregistrementProd(false);
  };

  // ── Cliente BSH — même correctif que les produits : setClientes
  // seul (useBSHSupabase) ne touche jamais Supabase.
  const [erreurCli, setErreurCli] = useState("");
  const [enregistrementCli, setEnregistrementCli] = useState(false);

  const sauvegarderClienteBsh = async () => {
    if (!form.nom?.trim()) return;
    setErreurCli("");
    setEnregistrementCli(true);
    try {
      const payload = {
        nom: form.nom, ville: form.ville || null,
        canal_acquisition: form.canal || "WhatsApp",
        vip_level: form.vip || "Bronze",
        notes: form.preferences || null,
        notes_internes: form.notes || null,
      };
      const SB_URL_local = process.env.NEXT_PUBLIC_SUPABASE_URL || SB_URL;
      const token = await getTokenAsync();
      const url = form._edit ? SB_URL_local+"/rest/v1/clients?id=eq."+form._edit : SB_URL_local+"/rest/v1/clients";
      const r = await fetch(url, {
        method: form._edit ? "PATCH" : "POST",
        headers: { apikey: SB_KEY, Authorization: "Bearer "+token, "Content-Type": "application/json", Prefer: "return=representation" },
        body: JSON.stringify(form._edit ? {...payload, updated_at:new Date().toISOString()} : payload),
      });
      if (!r.ok) { const d = await r.json().catch(()=>null); throw new Error(d?.message || d?.hint || "Échec HTTP "+r.status); }
      const rAll = await fetch(SB_URL_local+"/rest/v1/clients?order=created_at.desc&limit=200", {
        headers: { apikey: SB_KEY, Authorization: "Bearer "+token },
      });
      if (rAll.ok) {
        const rows = await rAll.json();
        setClientes(rows.map(r => ({
          id: r.id, nom: r.prenom ? (r.prenom)+" "+(r.nom||"").trim() : r.nom||"Client",
          ville: r.ville||"", canal: r.canal_acquisition||"WhatsApp", vip: r.vip_level||"Bronze",
          total: parseFloat(r.total_achats)||0, preferences: r.notes||"", notes: r.notes_internes||"",
        })));
      }
      setModal(null);
    } catch (e) {
      setErreurCli(e.message || "Erreur lors de l'enregistrement.");
    }
    setEnregistrementCli(false);
  };

  const supprimerClienteBsh = async (id) => {
    if (!confirm("Supprimer cette cliente ?")) return;
    const SB_URL_local = process.env.NEXT_PUBLIC_SUPABASE_URL || SB_URL;
    const token = await getTokenAsync();
    const r = await fetch(SB_URL_local+"/rest/v1/clients?id=eq."+id, {
      method: "DELETE",
      headers: { apikey: SB_KEY, Authorization: "Bearer "+token },
    });
    if (!r.ok) { alert("La suppression a échoué."); return; }
    setClientes(cs => cs.filter(x => x.id !== id));
  };

  // ── Événement BSH — même correctif : bshEvts était 100% local
  // (useStore = localStorage pur), jamais visible d'un appareil à
  // l'autre ni par une vraie cliente. Table bsh_evenements (migration
  // 0020).
  const [erreurEvt, setErreurEvt] = useState("");
  const [enregistrementEvt, setEnregistrementEvt] = useState(false);

  const sauvegarderEvenementBsh = async () => {
    if (!form.nom?.trim()) return;
    setErreurEvt("");
    setEnregistrementEvt(true);
    try {
      const payload = {
        nom: form.nom, ico: form.ico || "✨",
        date_evenement: form.date || null, lieu: form.lieu || ENV.VILLE,
        capacite: parseInt(form.cap) || 20,
        places_restantes: parseInt(form.dispo) || 20,
        prix: parseFloat(form.prix) || 0,
        statut: form.statut || "actif",
      };
      const SB_URL_local = process.env.NEXT_PUBLIC_SUPABASE_URL || SB_URL;
      const token = await getTokenAsync();
      if (token === SB_KEY) throw new Error("Votre session a expiré. Déconnectez-vous puis reconnectez-vous, et réessayez.");
      const url = form._edit ? SB_URL_local+"/rest/v1/bsh_evenements?id=eq."+form._edit : SB_URL_local+"/rest/v1/bsh_evenements";
      const r = await fetch(url, {
        method: form._edit ? "PATCH" : "POST",
        headers: { apikey: SB_KEY, Authorization: "Bearer "+token, "Content-Type": "application/json", Prefer: "return=representation" },
        body: JSON.stringify(form._edit ? {...payload, updated_at:new Date().toISOString()} : payload),
      });
      if (r.status === 401) throw new Error("Votre session a expiré. Déconnectez-vous puis reconnectez-vous, et réessayez.");
      if (!r.ok) { const d = await r.json().catch(()=>null); throw new Error(d?.message || d?.hint || "Échec HTTP "+r.status); }
      const rAll = await fetch(SB_URL_local+"/rest/v1/bsh_evenements?order=date_evenement.asc&limit=200", {
        headers: { apikey: SB_KEY, Authorization: "Bearer "+token },
      });
      if (rAll.ok) {
        const rows = await rAll.json();
        setEvenements(rows.map(r => ({
          id: r.id, nom: r.nom, ico: r.ico||"✨", date: r.date_evenement||"",
          lieu: r.lieu||"", cap: r.capacite||20, dispo: r.places_restantes??20,
          prix: parseFloat(r.prix)||0, statut: r.statut||"actif",
        })));
      }
      setModal(null);
    } catch (e) {
      setErreurEvt(e.message || "Erreur lors de l'enregistrement.");
    }
    setEnregistrementEvt(false);
  };

  const supprimerEvenementBsh = async (id) => {
    if (!confirm("Supprimer cet événement ?")) return;
    const SB_URL_local = process.env.NEXT_PUBLIC_SUPABASE_URL || SB_URL;
    const token = await getTokenAsync();
    const r = await fetch(SB_URL_local+"/rest/v1/bsh_evenements?id=eq."+id, {
      method: "DELETE",
      headers: { apikey: SB_KEY, Authorization: "Bearer "+token },
    });
    if (!r.ok) { alert("La suppression a échoué."); return; }
    setEvenements(es => es.filter(x => x.id !== id));
  };

  const supprimerProduitBsh = async (id) => {
    if (!confirm("Supprimer ce produit ?")) return;
    const SB_URL_local = process.env.NEXT_PUBLIC_SUPABASE_URL || SB_URL;
    const token = await getTokenAsync();
    const r = await fetch(SB_URL_local+"/rest/v1/stocks?id=eq."+id, {
      method: "DELETE",
      headers: { apikey: SB_KEY, Authorization: "Bearer "+token },
    });
    if (!r.ok) { alert("La suppression a échoué."); return; }
    setProduits(ps => ps.filter(x => x.id !== id));
  };

  // ── Hôtes & hôtesses BSH (candidatures, missions) ────────
  const [hotes, setHotes] = useState([]);
  const [detailHote, setDetailHote] = useState(null);
  const [missionsBsh, setMissionsBsh] = useState([]);
  const [hotesChargees, setHotesChargees] = useState(false);
  // Comptes Bellaïa existants, pour le déroulé "Lier à un compte" — avant,
  // il fallait coller un UUID à la main, impraticable au quotidien.
  const [comptesBellaia, setComptesBellaia] = useState([]);
  const [comptesCharges, setComptesCharges] = useState(false);
  useEffect(() => {
    if (modal !== "hote_bsh" || comptesCharges) return;
    setComptesCharges(true);
    sbGet("profiles", { select: "id,prenom,nom,telephone", order: "nom.asc", limit: 500 }).then(setComptesBellaia).catch(()=>{});
  }, [modal, comptesCharges]);
  useEffect(() => {
    if (sec !== "hotes" || hotesChargees) return;
    setHotesChargees(true);
    sbGet("bsh_hotes", { order: "created_at.desc" }).then(setHotes).catch(()=>{});
    sbGet("bsh_missions", { order: "date_mission.asc" }).then(setMissionsBsh).catch(()=>{});
  }, [sec, hotesChargees]);

  const sauvegarderHote = async () => {
    if (!form.nom?.trim()) return;
    const profileId = form.profile_id?.trim() || null;
    const payload = { nom:form.nom, prenom:form.prenom||"", telephone:form.telephone||"",
      email:form.email||"", statut:form.statut||"candidature",
      disponibilites:form.disponibilites||"", notes_internes:form.notes_internes||"",
      profile_id:profileId };
    if (form._edit) {
      const res = await sbPatch("bsh_hotes", form._edit, payload);
      if (!res.ok) { alert("Erreur : "+(res.error||"inconnue")); return; }
      setHotes(h => h.map(x => x.id===form._edit ? res.data : x));
    } else {
      const res = await sbPost("bsh_hotes", payload);
      if (!res.ok) { alert("Erreur : "+(res.error||"inconnue")); return; }
      const row = Array.isArray(res.data)?res.data[0]:res.data;
      if (row) setHotes(h => [row,...h]);
    }
    // Un compte lié doit pouvoir se connecter comme hôte — profiles.role
    // est la seule colonne pertinente qui existe réellement (vérifié via
    // information_schema : profiles n'a ni "pole" ni "univers" ni
    // "module", contrairement à ce qu'une tentative précédente supposait).
    // Le choix BSH vs Odyssée vs générique au login réel se fait
    // désormais en interrogeant bsh_hotes directement (EcranConnexion),
    // pas via une colonne sur profiles.
    if (profileId) {
      const resProfil = await sbPatch("profiles", profileId, { role:"hote" });
      if (!resProfil.ok) alert("La fiche hôtesse est enregistrée, mais son compte n'a pas pu être relié ("+(resProfil.error||"erreur inconnue")+"). Réessayez de lier le compte.");
    }
    setModal(null);
  };

  const sauvegarderMission = async () => {
    if (!form.titre?.trim() || !form.hote_id) return;
    const payload = { hote_id:form.hote_id, titre:form.titre, description:form.description||"",
      date_mission:form.date_mission||null, lieu:form.lieu||"",
      remuneration:parseFloat(form.remuneration)||null, statut:form.statut||"proposee",
      evenement_id:form.evenement_id||null };
    if (form._edit) {
      const res = await sbPatch("bsh_missions", form._edit, payload);
      if (!res.ok) { alert("Erreur : "+(res.error||"inconnue")); return; }
      setMissionsBsh(m => m.map(x => x.id===form._edit ? res.data : x));
    } else {
      const res = await sbPost("bsh_missions", payload);
      if (!res.ok) { alert("Erreur : "+(res.error||"inconnue")); return; }
      const row = Array.isArray(res.data)?res.data[0]:res.data;
      if (row) setMissionsBsh(m => [row,...m]);
    }
    setModal(null);
  };

  // ── Génère le contrat de mission pré-rempli pour une mission —
  // lit le modèle réel (DOC-2026-BSH005) plutôt que de dupliquer son
  // texte en dur, remplace les [placeholders] par les vraies données
  // de la mission/hôtesse, enregistre le résultat comme un nouveau
  // document rattaché à l'hôtesse (visible dans son espace) et
  // l'ouvre pour impression/PDF.
  const [generationContrat, setGenerationContrat] = useState(null); // id de la mission en cours

  const genererContratMission = async (m) => {
    const h = hotes.find(x => x.id === m.hote_id);
    if (!h) { alert("Hôtesse introuvable pour cette mission."); return; }
    setGenerationContrat(m.id);
    try {
      const SB_URL_local = process.env.NEXT_PUBLIC_SUPABASE_URL || SB_URL;
      const token = await getTokenAsync();
      const headers = { apikey: SB_KEY, Authorization: "Bearer "+token };

      const rTpl = await fetch(SB_URL_local+"/rest/v1/bellaia_documents?reference=eq.DOC-2026-BSH005&limit=1", { headers });
      const tplRows = rTpl.ok ? await rTpl.json() : [];
      const tpl = tplRows[0];
      if (!tpl?.contenu_html) { alert("Modèle de contrat introuvable (DOC-2026-BSH005) — vérifie qu'il existe bien dans Documents."); return; }

      const nomHote = [h.prenom, h.nom].filter(Boolean).join(" ") || "—";
      const dateStr = m.date_mission
        ? new Date(m.date_mission).toLocaleDateString("fr-FR", { day:"2-digit", month:"long", year:"numeric" })
        : "[date]";
      const montantStr = m.remuneration ? Number(m.remuneration).toFixed(2)+" €" : "[montant]";

      const contenu = tpl.contenu_html
        .split("[Nom de l'hôtesse]").join(nomHote)
        .split("[nom de l'événement]").join(m.titre || "[nom de l'événement]")
        .split("le [date], à [lieu]").join("le "+dateStr+", à "+(m.lieu || "[lieu]"))
        .split("[montant] €").join(montantStr)
        .split("[ville]").join(ENV.VILLE || "[ville]")
        .split("[date]").join(dateStr); // reste la date de signature en fin de contrat

      const ref = "DOC-"+new Date().getFullYear()+"-"+Date.now().toString().slice(-6);
      // hote_id doit être l'identifiant du COMPTE (auth.uid()), pas celui
      // de la fiche bsh_hotes — ce sont deux id distincts depuis la
      // migration 0018. Sans compte lié, le contrat reste enregistré et
      // imprimable, simplement pas visible dans un espace hôtesse (elle n'en a pas).
      const payload = {
        reference: ref, titre: "Contrat — "+nomHote+" — "+(m.titre||""),
        module: "BSH", categorie: "contrat_genere", type_fichier: "contrat",
        contenu_html: contenu, hote_id: h.profile_id || null, statut: "brouillon", version: 1,
      };
      const rNew = await fetch(SB_URL_local+"/rest/v1/bellaia_documents", {
        method: "POST",
        headers: { ...headers, "Content-Type":"application/json", Prefer:"return=representation" },
        body: JSON.stringify(payload),
      });
      if (!rNew.ok) { const d = await rNew.json().catch(()=>null); alert("Erreur : "+(d?.message||"échec de l'enregistrement")); return; }

      const w = window.open("", "_blank");
      if (w) { w.document.write(contenu); w.document.close(); setTimeout(()=>w.print(), 400); }
      alert("Contrat généré et enregistré dans les documents de "+nomHote+" (brouillon — à relire avant signature).");
    } catch (e) {
      alert("Erreur lors de la génération : "+(e.message||"inconnue"));
    }
    setGenerationContrat(null);
  };

  // ── BSH Secret Games — Studio d'administration (Phase 0) ──
  // bsh_jeux regroupe les cartes par jeu (migration 0041) ; avant,
  // bsh_jeux_cartes était une liste plate, implicitement un seul jeu
  // "Amour, Gloire ou Audace". jeuOuvert=null → liste des jeux ;
  // sinon → cartes du jeu ouvert (filtrées côté client sur jeu_id).
  const [jeuxListe, setJeuxListe] = useState([]);
  const [jeuxCartes, setJeuxCartes] = useState([]);
  const [jeuxThemes, setJeuxThemes] = useState([]);
  const [jeuxCharges, setJeuxCharges] = useState(false);
  const [jeuOuvert, setJeuOuvert] = useState(null);
  // Vraies parties multijoueurs (migration 0082) — demande explicite :
  // la fondatrice doit savoir s'il y a des parties en cours et avoir
  // les identifiants des participant·e·s, même sans accès au contenu
  // du jeu lui-même. Policy RLS dédiée (bsh_parties/bsh_parties_participants
  // en lecture seule) ; bsh_parties_tirages (le contenu) n'a aucune
  // policy et n'est donc jamais lisible ici.
  const [partiesListe, setPartiesListe] = useState([]);
  const [partiesParticipants, setPartiesParticipants] = useState([]);
  useEffect(() => {
    if (sec !== "jeux" || jeuxCharges) return;
    setJeuxCharges(true);
    sbGet("bsh_jeux", { order: "ordre.asc", limit: 200 }).then(setJeuxListe).catch(()=>{});
    sbGet("bsh_jeux_cartes", { order: "ordre.asc", limit: 500 }).then(setJeuxCartes).catch(()=>{});
    sbGet("bsh_jeux_themes", { order: "created_at.desc", limit: 200 }).then(setJeuxThemes).catch(()=>{});
    sbGet("bsh_parties", { order: "created_at.desc", limit: 100 }).then(setPartiesListe).catch(()=>{});
    sbGet("bsh_parties_participants", { order: "rejoint_le.asc", limit: 500 }).then(setPartiesParticipants).catch(()=>{});
  }, [sec, jeuxCharges]);

  const sauvegarderJeu = async () => {
    if (!form.nom?.trim()) return;
    const payload = { nom:form.nom, description:form.description||null, icone:form.icone||"🎴",
      type_jeu:form.type_jeu||"cartes_defis", intensite:form.intensite||"audace",
      statut:form.statut||"brouillon", ordre:parseInt(form.ordre)||0, mode:form.mode||"communautaire" };
    if (form._edit) {
      const res = await sbPatch("bsh_jeux", form._edit, {...payload, updated_at:new Date().toISOString()});
      if (!res.ok) { alert("Erreur : "+(res.error||"inconnue")); return; }
      setJeuxListe(j => j.map(x => x.id===form._edit ? res.data : x));
    } else {
      const res = await sbPost("bsh_jeux", payload);
      if (!res.ok) { alert("Erreur : "+(res.error||"inconnue")); return; }
      const row = Array.isArray(res.data)?res.data[0]:res.data;
      if (row) setJeuxListe(j => [...j,row]);
    }
    setModal(null);
  };

  // Duplique un jeu ET ses cartes — point de départ pratique pour une
  // "édition spéciale" sans repartir de zéro. Toujours créé en
  // brouillon : jamais publié tant que la fondatrice ne l'a pas validé.
  const dupliquerJeu = async (j) => {
    const resJeu = await sbPost("bsh_jeux", {
      nom: j.nom+" (copie)", description:j.description||null, icone:j.icone,
      type_jeu:j.type_jeu, intensite:j.intensite, statut:"brouillon", ordre:j.ordre||0, mode:j.mode||"communautaire",
    });
    if (!resJeu.ok) { alert("Erreur : "+(resJeu.error||"inconnue")); return; }
    const nouveauJeu = Array.isArray(resJeu.data)?resJeu.data[0]:resJeu.data;
    if (!nouveauJeu) return;
    setJeuxListe(l => [...l, nouveauJeu]);
    const cartesDuJeu = jeuxCartes.filter(c => c.jeu_id === j.id);
    for (const c of cartesDuJeu) {
      const res = await sbPost("bsh_jeux_cartes", {
        emoji:c.emoji, nom:c.nom, question:c.question, ordre:c.ordre, statut:c.statut, jeu_id:nouveauJeu.id,
      });
      if (res.ok) {
        const row = Array.isArray(res.data)?res.data[0]:res.data;
        if (row) setJeuxCartes(cs => [...cs, row]);
      }
    }
  };

  const archiverJeu = async (j) => {
    if (!confirm("Archiver « "+j.nom+" » ? Il ne sera plus visible côté client, mais rien n'est supprimé.")) return;
    const res = await sbPatch("bsh_jeux", j.id, { statut:"archive", updated_at:new Date().toISOString() });
    if (!res.ok) { alert("Erreur : "+(res.error||"inconnue")); return; }
    setJeuxListe(l => l.map(x => x.id===j.id ? {...x,statut:"archive"} : x));
  };

  const sauvegarderCarte = async () => {
    if (!form.nom?.trim() || !form.question?.trim()) return;
    const payload = { emoji:form.emoji||"🎴", nom:form.nom, question:form.question,
      ordre:parseInt(form.ordre)||0, statut:form.statut||"active", jeu_id:form.jeu_id||jeuOuvert,
      intensite:form.intensite||"audace" };
    if (form._edit) {
      const res = await sbPatch("bsh_jeux_cartes", form._edit, payload);
      if (!res.ok) { alert("Erreur : "+(res.error||"inconnue")); return; }
      setJeuxCartes(c => c.map(x => x.id===form._edit ? res.data : x));
    } else {
      const res = await sbPost("bsh_jeux_cartes", payload);
      if (!res.ok) { alert("Erreur : "+(res.error||"inconnue")); return; }
      const row = Array.isArray(res.data)?res.data[0]:res.data;
      if (row) setJeuxCartes(c => [...c,row]);
    }
    setModal(null);
  };

  const dupliquerCarte = async (c) => {
    const res = await sbPost("bsh_jeux_cartes", {
      emoji:c.emoji, nom:c.nom+" (copie)", question:c.question, ordre:c.ordre, statut:"inactive", jeu_id:c.jeu_id,
    });
    if (!res.ok) { alert("Erreur : "+(res.error||"inconnue")); return; }
    const row = Array.isArray(res.data)?res.data[0]:res.data;
    if (row) setJeuxCartes(cs => [...cs, row]);
  };

  const supprimerCarte = async (c) => {
    if (!confirm("Supprimer définitivement la carte « "+c.nom+" » ?")) return;
    const res = await sbDelete("bsh_jeux_cartes", c.id);
    if (!res.ok) { alert("Erreur lors de la suppression."); return; }
    setJeuxCartes(cs => cs.filter(x => x.id!==c.id));
  };

  // ── Phase 4 : génération de cartes par IA (brouillon, jamais publié
  // automatiquement — voir /api/bsh/jeux/generer-cartes) ────────────
  const [genIA, setGenIA] = useState(false);
  const [erreurGenIA, setErreurGenIA] = useState("");
  const genererCartesIA = async () => {
    if (!form.jeu_id_cible) return;
    setGenIA(true);
    setErreurGenIA("");
    try {
      const token = await getTokenAsync();
      const r = await fetch("/api/bsh/jeux/generer-cartes", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer "+token },
        body: JSON.stringify({
          jeuId: form.jeu_id_cible,
          nombre: parseInt(form.nombreGen)||10,
          intensite: form.intensiteGen,
          consigne: form.consigneGen||"",
        }),
      });
      const d = await r.json().catch(()=>null);
      if (!r.ok) { setErreurGenIA(d?.error || "Erreur "+r.status); setGenIA(false); return; }
      if (Array.isArray(d?.cartes)) setJeuxCartes(cs => [...cs, ...d.cartes]);
      alert((d?.generees||0)+" carte(s) générée(s) en brouillon — relis-les et active (✏) celles que tu veux garder.");
      setModal(null);
    } catch (e) {
      setErreurGenIA("Erreur réseau : "+(e.message||"inconnue"));
    }
    setGenIA(false);
  };

  // Phase 6 : modération reliée à une vraie décision — la note interne
  // (notes_fondatrice, colonne déjà présente depuis la 0016 mais jamais
  // utilisée côté UI) explique le refus/l'approbation pour soi-même,
  // jamais visible par qui que ce soit d'autre.
  const [noteTheme, setNoteTheme] = useState<any>({});
  const modererTheme = async (t, statut) => {
    const notes_fondatrice = (noteTheme[t.id] ?? t.notes_fondatrice) || null;
    const res = await sbPatch("bsh_jeux_themes", t.id, { statut, notes_fondatrice, moderee_le: new Date().toISOString() });
    if (!res.ok) { alert("Erreur : "+(res.error||"inconnue")); return; }
    setJeuxThemes(ts => ts.map(x => x.id===t.id ? {...x,statut,notes_fondatrice} : x));
  };

  // Ferme la boucle "une cliente propose → la fondatrice approuve → ça
  // devient un vrai jeu" : pré-remplit le formulaire "Nouveau jeu" à
  // partir de la proposition, plutôt que de la ressaisir à la main.
  const transformerThemeEnJeu = (t) => {
    setForm({ icone:"🎴", nom:t.titre, description:t.description||"", type_jeu:t.type_jeu||"cartes_defis",
      intensite:"audace", statut:"brouillon", mode:"communautaire", ordre:jeuxListe.length+1 });
    setModal("jeu_bsh");
  };

  return(
    <div style={{display:"flex",flexDirection:"column",minHeight:"100%",background:"radial-gradient(ellipse at 10% 0%,"+(BSH.prune)+","+(BSH.fond)+" 60%)"}}>
      <div style={{padding:"10px 14px",borderBottom:"1px solid "+(BSH.line),display:"flex",alignItems:"center",gap:8}}>
        <span style={{fontFamily:FS,fontSize:13,color:BSH.or,letterSpacing:2}}>✦ Bella'Secret Home</span>
        <span style={{fontSize:8,color:BSH.cremeD,letterSpacing:2}}>BACK-OFFICE</span>
      </div>
      <div style={{display:"flex",gap:2,overflowX:"auto",WebkitOverflowScrolling:"touch",padding:"7px",borderBottom:"1px solid "+(BSH.line),background:"rgba(0,0,0,0.2)"}}>
        {SECS.map(s=><button key={s.id} onClick={()=>setSec(s.id)} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:2,background:"none",border:"none",cursor:"pointer",padding:"4px 10px",flexShrink:0,borderBottom:sec===s.id ? "2px solid "+(BSH.or) : "2px solid transparent"}}><span style={{fontSize:17}}>{s.l}</span><span style={{fontSize:8,color:sec===s.id?BSH.or:BSH.cremeD,fontWeight:sec===s.id?700:400,whiteSpace:"nowrap"}}>{s.t}</span></button>)}
      </div>
      <div style={{padding:"12px",color:BSH.creme,fontFamily:SA}}>
        {sec==="dash"&&<div style={{display:"flex",flexDirection:"column",gap:10}}>
          <button type="button" data-testid="bsh-accueil-edit" onClick={()=>setSec("bsh_edit")} style={{all:"unset",boxSizing:"border-box",cursor:"pointer",display:"flex",alignItems:"center",gap:12,padding:"16px 16px",borderRadius:16,border:"1px solid rgba(198,161,91,0.45)",background:"linear-gradient(150deg,#3a0f1c,#0b0709 75%)",minHeight:64}}>
            <span style={{fontSize:26}}>✒</span>
            <span style={{flex:1}}><span style={{display:"block",fontFamily:"Georgia,serif",fontSize:19,color:"#c6a15b"}}>BSH Edit</span><span style={{fontSize:12.5,color:"rgba(246,236,230,0.7)"}}>Bella'Secret Home Edition — création, production, édition, commercialisation</span></span>
            <span style={{color:"#d39aa8",fontWeight:700}}>Ouvrir ›</span>
          </button>
          <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
            {[{ico:"€",v:(ca)+"€",l:"CA",c:BSH.or},{ico:"📦",v:commandes.length,l:"Commandes",c:BSH.rose},{ico:"👥",v:clientes.length,l:"Clientes",c:BSH.vert},{ico:"⚠",v:crit.length,l:"Critique",c:crit.length>0?BSH.rouge:BSH.vert}].map(s=>(
              <div key={s.l} style={{flex:1,minWidth:70,background:BSH.verre,border:"1px solid "+(BSH.line),borderRadius:11,padding:"10px 8px",textAlign:"center",borderTop:"3px solid "+(s.c)}}>
                <div style={{fontSize:16,marginBottom:2}}>{s.ico}</div><div style={{fontSize:18,fontWeight:700,color:BSH.creme,fontFamily:FS}}>{s.v}</div><div style={{fontSize:9,color:BSH.cremeD,marginTop:1}}>{s.l}</div>
              </div>
            ))}
          </div>
          {crit.length>0&&<div style={{background:(BSH.rouge)+"15",border:"1px solid "+(BSH.rouge)+("40"),borderRadius:10,padding:"10px 12px"}}><div style={{fontSize:11,fontWeight:700,color:BSH.rouge,marginBottom:6}}>⚠ Stock critique</div>{crit.map(p=><div key={p.id} style={{fontSize:11,color:BSH.creme,marginBottom:3}}>{p.name} — <span style={{color:BSH.rouge}}>{p.stock} restants</span></div>)}</div>}
          {/* Mini-portail BSH — Accès rapide */}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            {[
              {ico:"🛍",l:"Boutique",   sub:"Produits & commandes", dest:"stock"},
              {ico:"💎",l:"Clientes",   sub:"Fidélité & suivi",     dest:"crm"},
              {ico:"📅",l:"Événements", sub:"Sessions privées",      dest:"evts"},
              {ico:"❓",l:"FAQ",         sub:"Questions fréquentes",  dest:"params"},
            ].map(c=>(
              <div key={c.dest} onClick={()=>setSec(c.dest)} style={{background:BSH.verre,border:"1px solid "+BSH.line,borderRadius:12,padding:"12px 10px",cursor:"pointer",textAlign:"center"}}>
                <div style={{fontSize:24,marginBottom:4}}>{c.ico}</div>
                <div style={{fontSize:12,fontWeight:700,color:BSH.creme,marginBottom:2}}>{c.l}</div>
                <div style={{fontSize:9,color:BSH.cremeD}}>{c.sub}</div>
              </div>
            ))}
          </div>

          {/* Produits mis en avant — cliquables */}
          {produits.filter(p=>p.stock>0).slice(0,3).length > 0 && (
            <div style={{background:BSH.verre,border:"1px solid "+BSH.line,borderRadius:11,padding:"12px"}}>
              <div style={{fontSize:12,fontWeight:700,color:BSH.or,marginBottom:8}}>✦ Nouveautés / Produits</div>
              <div style={{display:"flex",flexDirection:"column",gap:7}}>
                {produits.filter(p=>p.stock>0).slice(0,3).map(p=>(
                  <div key={p.id} onClick={()=>{setForm({...p,_edit:p.id});setModal("prod");}} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"7px 8px",background:"rgba(255,255,255,0.04)",borderRadius:8,cursor:"pointer",border:"1px solid "+BSH.line}}>
                    <div>
                      <div style={{fontSize:12,fontWeight:600,color:BSH.creme}}>{p.ico||"✦"} {p.name}</div>
                      <div style={{fontSize:9,color:BSH.cremeD}}>{p.cat} · {p.stock} en stock</div>
                    </div>
                    <div style={{textAlign:"right"}}>
                      <div style={{fontSize:14,fontWeight:700,color:BSH.or,fontFamily:FS}}>{p.prix}€</div>
                      <div style={{fontSize:8,color:BSH.cremeD}}>Voir →</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{background:BSH.verre,border:"1px solid "+(BSH.line),borderRadius:11,padding:"12px"}}><div style={{fontSize:12,fontWeight:700,color:BSH.or,marginBottom:8}}>Dernières commandes</div>{commandes.slice(0,4).map(c=><div key={c.id} style={{display:"flex",justifyContent:"space-between",padding:"5px 0",borderBottom:"1px solid "+(BSH.line)}}><div><div style={{fontSize:11,color:BSH.creme}}>{c.client}</div><div style={{fontSize:10,color:BSH.cremeD}}>{c.produit}</div></div><div style={{textAlign:"right"}}><div style={{fontSize:12,color:BSH.or,fontWeight:700}}>{c.montant}€</div><BTag c={CMD_C[c.statut]||BSH.bord} sz={8}>{c.statut}</BTag></div></div>)}</div>
        </div>}
        {sec==="cmds"&&<div style={{display:"flex",flexDirection:"column",gap:8}}>
          <div style={{display:"flex",justifyContent:"flex-end",marginBottom:2}}><BBtn v="gold" sz="sm" onClick={()=>{setForm({statut:"Demande reçue",date:today(),montant:0,pmt:"WhatsApp"});setModal("cmd");}}>+ Nouvelle</BBtn></div>
          {commandes.map(c=><div key={c.id} onClick={()=>setDetailCmd(c)} style={{background:BSH.verre,border:"1px solid "+(BSH.line),borderRadius:12,padding:"12px 14px",cursor:"pointer"}}>
            <div style={{display:"flex",justifyContent:"space-between"}}><div><div style={{display:"flex",gap:5,marginBottom:2}}><span style={{fontSize:10,color:BSH.or,fontWeight:700}}>{c.id}</span><BTag c={CMD_C[c.statut]||BSH.bord} sz={8}>{c.statut}</BTag></div><div style={{fontSize:12,fontWeight:600}}>{c.client}</div><div style={{fontSize:10,color:BSH.cremeD}}>{c.produit} · {c.pmt}</div><div style={{fontSize:9,color:BSH.bord,marginTop:3}}>Toucher pour le détail →</div></div><div style={{textAlign:"right"}}><div style={{fontSize:15,fontWeight:700,color:BSH.or,fontFamily:FS}}>{c.montant}€</div><div style={{display:"flex",gap:4,marginTop:5,justifyContent:"flex-end"}}><BBtn v="ghost" sz="sm" onClick={(e)=>{e.stopPropagation();setForm({...c,_edit:c.id});setModal("cmd");}}>✏</BBtn><BBtn v="danger" sz="sm" onClick={async(e)=>{e.stopPropagation();if(!confirm("Annuler cette commande ?"))return;setCommandes(p=>p.map(x=>x.id===c.id?{...x,statut:"Annulée"}:x));if(c._uuid){const res=await sbPatch("stripe_payment_intents",c._uuid,{statut_suivi:"Annulée"});if(!res.ok)alert("Erreur : "+(res.error||"inconnue"));}}}>✕</BBtn></div></div></div>
          </div>)}
        </div>}
        {sec==="crm"&&<div style={{display:"flex",flexDirection:"column",gap:8}}>
          <div style={{display:"flex",justifyContent:"flex-end",marginBottom:2}}><BBtn v="gold" sz="sm" onClick={()=>{setForm({vip:"Bronze",canal:"WhatsApp"});setErreurCli("");setModal("cli");}}>+ Cliente</BBtn></div>
          {clientes.map(c=><div key={c.id} style={{background:BSH.verre,border:"1px solid "+(BSH.line),borderRadius:12,padding:"12px 14px"}}>
            <div style={{display:"flex",justifyContent:"space-between"}}><div><div style={{fontSize:13,fontWeight:600}}>{c.nom}</div><div style={{fontSize:10,color:BSH.cremeD}}>{c.ville} · {c.canal}</div>{c.preferences&&<div style={{fontSize:10,color:BSH.cremeD,marginTop:2}}>💫 {c.preferences}</div>}</div><div style={{textAlign:"right"}}><BTag c={VIP_C[c.vip]||BSH.or} sz={9}>{c.vip}</BTag><div style={{fontSize:13,color:BSH.or,fontWeight:700,marginTop:4}}>{c.total||0}€</div><div style={{display:"flex",gap:4,marginTop:5,justifyContent:"flex-end"}}><BBtn v="ghost" sz="sm" onClick={()=>{setForm({...c,_edit:c.id});setErreurCli("");setModal("cli");}}>✏</BBtn><BBtn v="danger" sz="sm" onClick={()=>supprimerClienteBsh(c.id)}>✕</BBtn></div></div></div>
          </div>)}
        </div>}
        {sec==="stock"&&<div style={{display:"flex",flexDirection:"column",gap:8}}>
          <div style={{display:"flex",justifyContent:"flex-end",marginBottom:2}}><BBtn v="gold" sz="sm" onClick={()=>{setForm({cat:"Lingerie & Tenues",min:3,ico:"✨"});setErreurProd("");setModal("prod");}}>+ Produit</BBtn></div>
          {produits.map(p=><div key={p.id} style={{background:BSH.verre,border:"1px solid "+(BSH.line),borderRadius:12,padding:"12px 14px",borderLeft:"3px solid "+(p.stock<=p.min?BSH.rouge:BSH.vert)}}>
            <div style={{display:"flex",justifyContent:"space-between"}}>
              <div style={{flex:1,display:"flex",gap:8}}>
                {p.image && <img src={p.image} alt="" style={{width:40,height:40,objectFit:"cover",borderRadius:7,flexShrink:0}}/>}
                <div><div style={{fontSize:12,fontWeight:600}}>{p.name}</div><div style={{fontSize:10,color:BSH.cremeD}}>{p.cat}</div><div style={{display:"flex",gap:5,marginTop:5,flexWrap:"wrap"}}><BTag c={BSH.or} sz={8}>Vente {p.prix}€</BTag><BTag c={BSH.vert} sz={8}>Marge {p.prix>0?Math.round((p.prix-p.achat)/p.prix*100):0}%</BTag></div></div>
              </div>
              <div style={{textAlign:"right",flexShrink:0}}><div style={{fontSize:22,fontWeight:700,color:p.stock<=p.min?BSH.rouge:BSH.vert,fontFamily:FS}}>{p.stock}</div><div style={{fontSize:9,color:BSH.cremeD}}>en stock</div><div style={{display:"flex",gap:4,marginTop:5,justifyContent:"flex-end"}}><BBtn v="ghost" sz="sm" onClick={()=>{setForm({...p,_edit:p.id});setErreurProd("");setModal("prod");}}>✏</BBtn><BBtn v="danger" sz="sm" onClick={()=>supprimerProduitBsh(p.id)}>✕</BBtn></div></div>
            </div>
          </div>)}
        </div>}
        {sec==="evts"&&<div style={{display:"flex",flexDirection:"column",gap:8}}>
          <div style={{display:"flex",justifyContent:"flex-end",marginBottom:2}}><BBtn v="gold" sz="sm" onClick={()=>{setForm({ico:"✨",cap:20,dispo:20,prix:25,lieu:ENV.VILLE});setErreurEvt("");setModal("evt");}}>+ Événement</BBtn></div>
          {evenements.map(e=>{const v=e.cap-e.dispo;const pct=e.cap>0?Math.round((v/e.cap)*100):0;return(<div key={e.id} style={{background:BSH.verre,border:"1px solid "+(BSH.line),borderRadius:12,padding:"12px 14px"}}>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:7}}><div><div style={{fontSize:13,fontWeight:700}}>{e.ico} {e.nom}</div><div style={{fontSize:10,color:BSH.cremeD}}>{fmt(e.date)} · {e.lieu}</div></div><BTag c={BSH.or}>{e.prix}€</BTag></div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:5,marginBottom:7}}>{[["Cap.",e.cap],["Vendus",v],["CA",(v*e.prix)+"€"]].map(([l,val])=><div key={l} style={{background:"rgba(255,255,255,.04)",borderRadius:7,padding:"5px 7px",textAlign:"center"}}><div style={{fontSize:13,fontWeight:700,color:BSH.creme,fontFamily:FS}}>{val}</div><div style={{fontSize:9,color:BSH.cremeD}}>{l}</div></div>)}</div>
            <div style={{background:"rgba(255,255,255,.04)",borderRadius:3,height:4,marginBottom:5}}><div style={{background:"linear-gradient(90deg,"+(BSH.bord)+","+(BSH.rose)+")",height:"100%",borderRadius:3,width:(pct)+"%"}}/></div>
            <div style={{display:"flex",justifyContent:"space-between"}}><span style={{fontSize:10,color:BSH.cremeD}}>{pct}% · {e.dispo} restantes</span><div style={{display:"flex",gap:4}}><BBtn v="ghost" sz="sm" onClick={()=>{setForm({...e,_edit:e.id});setErreurEvt("");setModal("evt");}}>✏</BBtn><BBtn v="danger" sz="sm" onClick={()=>supprimerEvenementBsh(e.id)}>✕</BBtn></div></div>
          </div>);})}
        </div>}
        {sec==="hotes"&&<div style={{display:"flex",flexDirection:"column",gap:8}}>
          <div style={{fontSize:10,color:BSH.cremeD,lineHeight:1.6,marginBottom:4}}>
            Candidatures, profils et missions des hôtes/hôtesses BSH — distinct des talents Bella'Odyssée. Une fiche hôtesse nécessite un compte existant (profiles) : créez d'abord son compte, puis sa fiche ici avec le même identifiant.
          </div>
          <div style={{display:"flex",gap:6,justifyContent:"flex-end",marginBottom:2}}>
            <BBtn v="ghost" sz="sm" onClick={()=>{setForm({statut:"proposee"});setModal("mission_bsh");}}>+ Mission</BBtn>
            <BBtn v="gold" sz="sm" onClick={()=>{setForm({statut:"candidature"});setModal("hote_bsh");}}>+ Hôtesse</BBtn>
          </div>
          <div style={{fontSize:11,fontWeight:700,color:BSH.or,marginTop:4}}>Hôtesses ({hotes.length})</div>
          {hotes.length===0 && <div style={{fontSize:11,color:BSH.cremeD,fontStyle:"italic",padding:"8px 0"}}>Aucune hôtesse enregistrée pour l'instant.</div>}
          {hotes.map(h=>(
            <div key={h.id} style={{background:BSH.verre,border:"1px solid "+(BSH.line),borderRadius:12,padding:"11px 13px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <div>
                <div style={{fontSize:12,fontWeight:700,color:BSH.creme}}>{[h.prenom,h.nom].filter(Boolean).join(" ")||"—"}</div>
                <div style={{fontSize:10,color:BSH.cremeD}}>{h.email||"—"} · {h.telephone||"—"}</div>
              </div>
              <div style={{textAlign:"right"}}>
                <BTag c={{candidature:BSH.or,active:BSH.vert,inactive:BSH.cremeD,refusee:BSH.rouge}[h.statut]||BSH.or} sz={9}>{h.statut}</BTag>
                <div style={{display:"flex",gap:4,marginTop:5,justifyContent:"flex-end"}}>
                  <BBtn v="ghost" sz="sm" onClick={()=>setDetailHote(h)}>👁</BBtn>
                  <BBtn v="ghost" sz="sm" onClick={()=>{setForm({...h,_edit:h.id});setModal("hote_bsh");}}>✏</BBtn>
                </div>
              </div>
            </div>
          ))}
          <div style={{fontSize:11,fontWeight:700,color:BSH.or,marginTop:10}}>Missions ({missionsBsh.length})</div>
          {missionsBsh.length===0 && <div style={{fontSize:11,color:BSH.cremeD,fontStyle:"italic",padding:"8px 0"}}>Aucune mission assignée pour l'instant.</div>}
          {missionsBsh.map(m=>{
            const h = hotes.find(x=>x.id===m.hote_id);
            const ev = m.evenement_id ? evenements.find(x=>x.id===m.evenement_id) : null;
            return (
            <div key={m.id} style={{background:BSH.verre,border:"1px solid "+(BSH.line),borderRadius:12,padding:"11px 13px"}}>
              <div style={{display:"flex",justifyContent:"space-between"}}>
                <div>
                  <div style={{fontSize:12,fontWeight:700,color:BSH.creme}}>{m.titre}</div>
                  <div style={{fontSize:10,color:BSH.cremeD}}>{h?[h.prenom,h.nom].filter(Boolean).join(" "):"—"} {m.lieu?"· "+m.lieu:""}</div>
                  {ev && <div style={{fontSize:9,color:BSH.or,marginTop:2}}>🔗 {ev.nom}</div>}
                </div>
                <div style={{textAlign:"right"}}>
                  <BTag c={{proposee:BSH.or,confirmee:BSH.vert,terminee:BSH.cremeD,annulee:BSH.rouge}[m.statut]||BSH.or} sz={9}>{m.statut}</BTag>
                  <div style={{display:"flex",gap:4,marginTop:5,justifyContent:"flex-end"}}>
                    <BBtn v="ghost" sz="sm" disabled={generationContrat===m.id} onClick={()=>genererContratMission(m)}>{generationContrat===m.id?"…":"📝"}</BBtn>
                    <BBtn v="ghost" sz="sm" onClick={()=>{setForm({...m,_edit:m.id});setModal("mission_bsh");}}>✏</BBtn>
                  </div>
                </div>
              </div>
            </div>
          );})}
        </div>}
        {sec==="jeux"&&<div style={{display:"flex",flexDirection:"column",gap:8}}>
          {!jeuOuvert ? (<>
            <div style={{fontSize:10,color:BSH.cremeD,lineHeight:1.6,marginBottom:4}}>
              Studio BSH Secret Games — chaque jeu a son propre statut éditorial. Rien n'est publié automatiquement : un jeu reste invisible côté client tant qu'il n'est pas au statut "publié".
            </div>
            <div style={{display:"flex",justifyContent:"flex-end",marginBottom:2}}>
              <BBtn v="gold" sz="sm" onClick={()=>{setForm({icone:"🎴",type_jeu:"cartes_defis",intensite:"audace",statut:"brouillon",ordre:jeuxListe.length+1});setModal("jeu_bsh");}}>+ Jeu</BBtn>
            </div>
            <div style={{fontSize:11,fontWeight:700,color:BSH.or,marginTop:4}}>
              🎲 Parties en cours ({partiesListe.filter(p=>p.statut==="en_cours").length})
            </div>
            <div style={{fontSize:9,color:BSH.cremeD,fontStyle:"italic",marginBottom:2}}>
              Qui joue, depuis quand, avec quel code — le contenu de la partie (cartes tirées) reste privé aux participant·e·s.
            </div>
            {partiesListe.filter(p=>p.statut==="en_cours").length===0 && (
              <div style={{fontSize:11,color:BSH.cremeD,fontStyle:"italic",padding:"8px 0"}}>Aucune partie en cours.</div>
            )}
            {partiesListe.filter(p=>p.statut==="en_cours").map(p=>{
              const jeu = jeuxListe.find(j=>j.id===p.jeu_id);
              const participants = partiesParticipants.filter(x=>x.partie_id===p.id);
              return (
                <div key={p.id} style={{background:BSH.verre,border:"1px solid "+(BSH.line),borderRadius:12,padding:"11px 13px"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                    <div>
                      <div style={{fontSize:12,fontWeight:700,color:BSH.creme}}>{jeu ? jeu.icone+" "+jeu.nom : "Jeu inconnu"} — code {p.code}</div>
                      <div style={{fontSize:10,color:BSH.cremeD,marginTop:2}}>
                        {participants.length} participant{participants.length>1?"s":""} · depuis le {new Date(p.created_at).toLocaleString("fr-FR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})} · tour {p.tour_actuel||0}
                      </div>
                    </div>
                  </div>
                  {participants.length>0 && (
                    <div style={{display:"flex",flexWrap:"wrap",gap:5,marginTop:7}}>
                      {participants.map(x=>(
                        <span key={x.id} style={{fontSize:9,color:BSH.cremeD,background:"rgba(255,255,255,0.05)",borderRadius:20,padding:"3px 9px"}}>
                          {x.pseudo || "Compte connecté"} · {new Date(x.rejoint_le).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            <div style={{fontSize:11,fontWeight:700,color:BSH.or,marginTop:10}}>Jeux ({jeuxListe.length})</div>
            {jeuxListe.length===0 && <div style={{fontSize:11,color:BSH.cremeD,fontStyle:"italic",padding:"8px 0"}}>Aucun jeu pour l'instant.</div>}
            {jeuxListe.map(j=>{
              const nbCartes = jeuxCartes.filter(c=>c.jeu_id===j.id).length;
              const STATUT_JEU_C = {brouillon:BSH.cremeD,en_attente:BSH.or,programme:BSH.bord,publie:BSH.vert,suspendu:BSH.rouge,archive:BSH.cremeD};
              return (
                <div key={j.id} style={{background:BSH.verre,border:"1px solid "+(BSH.line),borderRadius:12,padding:"11px 13px"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                    <div onClick={()=>setJeuOuvert(j.id)} style={{cursor:"pointer",flex:1}}>
                      <div style={{fontSize:13,fontWeight:700,color:BSH.creme}}>{j.icone} {j.nom}</div>
                      <div style={{fontSize:10,color:BSH.cremeD,marginTop:2}}>{nbCartes} carte{nbCartes>1?"s":""} · {j.type_jeu} · intensité {j.intensite} · {j.mode==="duo"?"💞 Secret Duo":"🎴 Communautaire"}</div>
                      {j.description && <div style={{fontSize:10,color:BSH.cremeD,marginTop:3}}>{j.description}</div>}
                    </div>
                    <BTag c={STATUT_JEU_C[j.statut]||BSH.or} sz={9}>{j.statut}</BTag>
                  </div>
                  <div style={{display:"flex",gap:6,marginTop:8,justifyContent:"flex-end"}}>
                    <BBtn v="ghost" sz="sm" onClick={()=>setJeuOuvert(j.id)}>👁 Cartes</BBtn>
                    <BBtn v="ghost" sz="sm" onClick={()=>{setForm({...j,_edit:j.id});setModal("jeu_bsh");}}>✏</BBtn>
                    <BBtn v="ghost" sz="sm" onClick={()=>dupliquerJeu(j)}>⎘</BBtn>
                    {j.statut!=="archive" && <BBtn v="danger" sz="sm" onClick={()=>archiverJeu(j)}>Archiver</BBtn>}
                  </div>
                </div>
              );
            })}
            <div style={{fontSize:11,fontWeight:700,color:BSH.or,marginTop:10}}>Thèmes proposés ({jeuxThemes.filter(t=>t.statut==="en_attente").length} en attente)</div>
            {jeuxThemes.length===0 && <div style={{fontSize:11,color:BSH.cremeD,fontStyle:"italic",padding:"8px 0"}}>Aucune proposition pour l'instant.</div>}
            {jeuxThemes.map(t=>(
              <div key={t.id} style={{background:BSH.verre,border:"1px solid "+(BSH.line),borderRadius:12,padding:"11px 13px"}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
                  <div>
                    <div style={{fontSize:12,fontWeight:700,color:BSH.creme}}>{t.titre}</div>
                    <div style={{fontSize:10,color:BSH.cremeD}}>{t.pseudo||"Anonyme"} · {t.espace||"—"} · {t.type_jeu||"—"}</div>
                  </div>
                  <BTag c={{en_attente:BSH.or,approuve:BSH.vert,refuse:BSH.rouge}[t.statut]} sz={9}>{t.statut}</BTag>
                </div>
                {t.description && <div style={{fontSize:11,color:BSH.cremeD,marginBottom:6}}>{t.description}</div>}
                {t.statut==="en_attente" && (<>
                  <textarea placeholder="Note interne (jamais visible par qui que ce soit d'autre) — pourquoi cette décision ?"
                    value={noteTheme[t.id] ?? t.notes_fondatrice ?? ""} rows={2}
                    onChange={e=>setNoteTheme(n=>({...n,[t.id]:e.target.value}))}
                    style={{width:"100%",background:"rgba(255,255,255,0.04)",border:"1px solid "+(BSH.line),borderRadius:8,padding:"6px 9px",color:BSH.creme,fontSize:10,fontFamily:SA,marginBottom:6,resize:"vertical",boxSizing:"border-box"}}/>
                  <div style={{display:"flex",gap:6}}>
                    <BBtn v="gold" sz="sm" onClick={()=>modererTheme(t,"approuve")}>✓ Approuver</BBtn>
                    <BBtn v="danger" sz="sm" onClick={()=>modererTheme(t,"refuse")}>✕ Refuser</BBtn>
                  </div>
                </>)}
                {t.statut==="approuve" && (
                  <div style={{display:"flex",gap:6,alignItems:"center",flexWrap:"wrap"}}>
                    <BBtn v="gold" sz="sm" onClick={()=>transformerThemeEnJeu(t)}>✨ Transformer en jeu</BBtn>
                    {t.notes_fondatrice && <span style={{fontSize:9,color:BSH.cremeD,fontStyle:"italic"}}>📝 {t.notes_fondatrice}</span>}
                  </div>
                )}
                {t.statut==="refuse" && t.notes_fondatrice && (
                  <div style={{fontSize:9,color:BSH.cremeD,fontStyle:"italic"}}>📝 {t.notes_fondatrice}</div>
                )}
              </div>
            ))}
          </>) : (()=>{
            const jeu = jeuxListe.find(j=>j.id===jeuOuvert);
            const cartesDuJeu = jeuxCartes.filter(c=>c.jeu_id===jeuOuvert).sort((a,b)=>(a.ordre||0)-(b.ordre||0));
            return (<>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:2,gap:6}}>
                <BBtn v="ghost" sz="sm" onClick={()=>setJeuOuvert(null)}>‹ Tous les jeux</BBtn>
                <div style={{display:"flex",gap:6}}>
                  <BBtn v="ghost" sz="sm" onClick={()=>{setForm({jeu_id_cible:jeuOuvert,nombreGen:10,intensiteGen:jeu?.intensite||"audace",consigneGen:""});setErreurGenIA("");setModal("generer_ia_bsh");}}>✨ IA</BBtn>
                  <BBtn v="gold" sz="sm" onClick={()=>{setForm({emoji:"🎴",statut:"active",ordre:cartesDuJeu.length+1,jeu_id:jeuOuvert,intensite:jeu?.intensite||"audace"});setModal("carte_bsh");}}>+ Carte</BBtn>
                </div>
              </div>
              <div style={{fontSize:13,fontWeight:700,color:BSH.or,marginTop:4}}>{jeu?.icone} {jeu?.nom} — {cartesDuJeu.length} carte{cartesDuJeu.length>1?"s":""}</div>
              {cartesDuJeu.length===0 && <div style={{fontSize:11,color:BSH.cremeD,fontStyle:"italic",padding:"8px 0"}}>Aucune carte dans ce jeu pour l'instant.</div>}
              {cartesDuJeu.map(c=>(
                <div key={c.id} style={{background:BSH.verre,border:"1px solid "+(BSH.line),borderRadius:12,padding:"11px 13px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <div>
                    <div style={{fontSize:12,fontWeight:700,color:BSH.creme}}>{c.emoji} {c.nom}</div>
                    <div style={{fontSize:10,color:BSH.cremeD}}>{c.question}</div>
                  </div>
                  <div style={{textAlign:"right"}}>
                    <BTag c={c.statut==="active"?BSH.vert:BSH.cremeD} sz={9}>{c.statut}</BTag>
                    <div style={{display:"flex",gap:4,marginTop:5,justifyContent:"flex-end"}}>
                      <BBtn v="ghost" sz="sm" onClick={()=>{setForm({...c,_edit:c.id});setModal("carte_bsh");}}>✏</BBtn>
                      <BBtn v="ghost" sz="sm" onClick={()=>dupliquerCarte(c)}>⎘</BBtn>
                      <BBtn v="danger" sz="sm" onClick={()=>supprimerCarte(c)}>✕</BBtn>
                    </div>
                  </div>
                </div>
              ))}
            </>);
          })()}
        </div>}
        {sec==="agenda"&&<BshAgendaWrapper/>}
        {sec==="bsh_edit"&&<BshEditWrapper onOuvrirAgenda={(r:string)=>{ try { localStorage.setItem("bsh-agenda-rubrique", r); } catch {} setSec("agenda"); }}/>}
        {sec==="centre_hotes"&&<CentreHotesWrapper/>}
        {sec==="secret_stories"&&<SecretStoriesWrapper/>}
        {sec==="experiences"&&<div style={{display:"flex",flexDirection:"column",gap:8}}>
          <ExperiencesBSHWrapper/>
        </div>}
        {sec==="docs"&&<div style={{display:"flex",flexDirection:"column",gap:8}}>
          <DocumentsBSHWrapper/>
        </div>}
        {sec==="com"&&<div style={{display:"flex",flexDirection:"column",gap:8}}>
          <div style={{fontSize:10,color:BSH.cremeD,lineHeight:1.6,marginBottom:4}}>
            Chaîne BSH, Cercle BSH, BSH Lounge — un brouillon n'est visible que par toi. Le texte est préparé ici, le partage reste manuel (copier ou ouvrir WhatsApp) tant qu'aucune API officielle n'est connectée.
          </div>
          {parametresCom && (
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",background:parametresCom.automatisations_suspendues?"rgba(248,113,113,0.12)":BSH.verre,border:"1px solid "+(parametresCom.automatisations_suspendues?"rgba(248,113,113,0.4)":BSH.line),borderRadius:10,padding:"9px 12px"}}>
              <span style={{fontSize:10,color:parametresCom.automatisations_suspendues?"#f87171":BSH.cremeD,fontWeight:700}}>
                {parametresCom.automatisations_suspendues ? "⛔ Automatisations suspendues" : "✅ Automatisations actives"}
              </span>
              <BBtn v={parametresCom.automatisations_suspendues?"gold":"danger"} sz="sm" onClick={toggleAutomatisationsSuspendues}>
                {parametresCom.automatisations_suspendues ? "Réactiver" : "Suspendre tout"}
              </BBtn>
            </div>
          )}
          <div style={{display:"flex",gap:5,overflowX:"auto",paddingBottom:2}}>
            {[["tous","Tous"],["chaine","Chaîne"],["cercle","Cercle"],["lounge","Lounge"]].map(([v,l])=>(
              <button key={v} onClick={()=>setComFiltreEspace(v)}
                style={{padding:"4px 10px",borderRadius:99,border:"none",cursor:"pointer",fontSize:10,fontWeight:700,flexShrink:0,fontFamily:SA,
                  background:comFiltreEspace===v?BSH.or:"rgba(255,255,255,0.06)",color:comFiltreEspace===v?BSH.fond:BSH.cremeD}}>
                {l}
              </button>
            ))}
          </div>
          <div style={{display:"flex",justifyContent:"flex-end",marginBottom:2}}>
            <BBtn v="gold" sz="sm" onClick={()=>{setForm({type:"annonce",cible:"tous"});setModal("com_bsh");}}>+ Communication</BBtn>
          </div>
          {coms.filter(c=>comFiltreEspace==="tous"||c.espace===comFiltreEspace).length===0 && <div style={{fontSize:11,color:BSH.cremeD,fontStyle:"italic",padding:"8px 0"}}>Aucune communication pour l'instant.</div>}
          {coms.filter(c=>comFiltreEspace==="tous"||c.espace===comFiltreEspace).map(c=>(
            <div key={c.id} style={{background:BSH.verre,border:"1px solid "+(BSH.line),borderRadius:12,padding:"11px 13px"}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
                <div>
                  <div style={{fontSize:12,fontWeight:700,color:BSH.creme}}>{c.titre}</div>
                  <div style={{fontSize:10,color:BSH.cremeD}}>
                    {c.type} · cible : {c.cible}{c.espace?" · "+({chaine:"Chaîne",cercle:"Cercle",lounge:"Lounge"}[c.espace]):""}
                    {c.date_programmee && " · programmé le "+new Date(c.date_programmee).toLocaleString("fr-FR",{dateStyle:"short",timeStyle:"short"})}
                  </div>
                </div>
                <BTag c={{brouillon:BSH.cremeD,en_attente:BSH.or,valide:BSH.or,programme:BSH.bord,pret:BSH.rose,publie:BSH.vert,archive:BSH.cremeD}[c.statut]} sz={9}>{COM_STATUT_LABEL[c.statut]||c.statut}</BTag>
              </div>
              <div style={{fontSize:11,color:BSH.cremeD,marginBottom:7,whiteSpace:"pre-wrap"}}>{c.contenu}</div>
              {c.lien_externe && <div style={{fontSize:10,color:BSH.or,marginBottom:7,wordBreak:"break-all"}}>🔗 {c.lien_externe}</div>}
              <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                <BBtn v="ghost" sz="sm" onClick={()=>{setForm({...c,_edit:c.id});setModal("com_bsh");}}>✏ Modifier</BBtn>
                {COM_STATUT_SUIVANT[c.statut] && (
                  <BBtn v="gold" sz="sm" onClick={()=>avancerStatutCom(c)}>→ {COM_STATUT_LABEL[COM_STATUT_SUIVANT[c.statut]]}</BBtn>
                )}
                {(c.statut==="pret"||c.statut==="publie") && (
                  <>
                    <BBtn v="ghost" sz="sm" onClick={()=>copierTexteCom(c)}>📋 Copier</BBtn>
                    <BBtn v="ghost" sz="sm" onClick={()=>partagerWaCom(c)}>💬 Partager</BBtn>
                  </>
                )}
                {c.statut!=="archive" && <BBtn v="danger" sz="sm" onClick={()=>archiverCom(c)}>Archiver</BBtn>}
              </div>
            </div>
          ))}
        </div>}
        {sec==="fin"&&<div style={{display:"flex",flexDirection:"column",gap:10}}>
          <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
            {[{v:(ca)+"€",l:"CA encaissé",c:BSH.or},{v:commandes.length>0 ? (Math.round(ca/Math.max(commandes.filter(c=>c.statut==="Paiement complet reçu"||c.statut==="Terminée").length,1)))+"€" : "—",l:"Panier moyen",c:BSH.rose}].map(s=><div key={s.l} style={{flex:1,background:BSH.verre,border:"1px solid "+(BSH.line),borderRadius:11,padding:"12px",borderTop:"3px solid "+(s.c)}}><div style={{fontSize:22,fontWeight:700,color:BSH.creme,fontFamily:FS}}>{s.v}</div><div style={{fontSize:10,color:BSH.cremeD,marginTop:2}}>{s.l}</div></div>)}
          </div>
          <div style={{background:BSH.verre,border:"1px solid "+(BSH.line),borderRadius:11,padding:"12px"}}><div style={{fontSize:12,fontWeight:700,color:BSH.or,marginBottom:8}}>Toutes les commandes</div>{commandes.map(c=><div key={c.id} style={{display:"flex",justifyContent:"space-between",padding:"5px 0",borderBottom:"1px solid "+(BSH.line)}}><div><div style={{fontSize:11}}>{c.client}</div><div style={{fontSize:9,color:BSH.cremeD}}>{c.produit}</div></div><div style={{textAlign:"right"}}><div style={{fontSize:12,color:BSH.or,fontWeight:700}}>{c.montant}€</div><BTag c={CMD_C[c.statut]||BSH.bord} sz={7}>{c.statut}</BTag></div></div>)}</div>
        </div>}
        {sec==="params"&&<div style={{display:"flex",flexDirection:"column",gap:9}}>
          {[{t:"Coordonnées",items:[["Nom","Bella'Secret Home"],["Adresse",ENV.ADRESSE],["Ville",(ENV.VILLE)+" — "+(ENV.PAYS)],["E-mail",ENV.EMAIL],["WhatsApp",ENV.TEL]]},{t:"Paiements",items:[["Stripe","Principal — paiement en ligne"],["SumUp","Phase 2"]]},{t:"Données",items:[["Stockage","Artifact persistant"],["Supabase","Phase 2"],["Sécurité","Fondatrice uniquement"]]}].map(s=>(
            <div key={s.t} style={{background:BSH.verre,border:"1px solid "+(BSH.line),borderRadius:12,padding:"12px 14px"}}><div style={{fontSize:12,fontWeight:700,color:BSH.or,marginBottom:8,fontFamily:FS}}>{s.t}</div>{s.items.map(([l,v])=><div key={l} style={{display:"flex",justifyContent:"space-between",padding:"4px 0",borderBottom:"1px solid "+(BSH.line)+"22",gap:8}}><span style={{fontSize:10,color:BSH.cremeD,flexShrink:0}}>{l}</span><span style={{fontSize:10,color:BSH.creme,textAlign:"right",wordBreak:"break-all"}}>{v}</span></div>)}</div>
          ))}
          <div style={{background:BSH.verre,border:"1px solid "+(BSH.line),borderRadius:12,padding:"12px 14px"}}>
            <div style={{fontSize:12,fontWeight:700,color:BSH.or,marginBottom:8,fontFamily:FS}}>Intégrations fournisseurs</div>
            <div style={{display:"flex",justifyContent:"space-between",padding:"4px 0",borderBottom:"1px solid "+(BSH.line)+"22",gap:8}}>
              <span style={{fontSize:10,color:BSH.cremeD}}>Concorde Pro (dropshipping)</span>
              <span style={{fontSize:10,color:BSH.or,textAlign:"right"}}>En discussion — contact à envoyer</span>
            </div>
            <div style={{fontSize:9,color:BSH.cremeD,marginTop:8,lineHeight:1.6}}>
              Catalogue Concorde Pro consultable manuellement. Une vraie synchronisation automatique (stock/prix/commandes) dépend de ce que leur service commercial propose réellement — rien n'est branché tant que ce n'est pas confirmé.
            </div>
            <DiagnosticConcordeLazy/>
          </div>
        </div>}
      </div>

      {/* Modals BSH */}
      {detailCmd&&(()=>{
        const c=detailCmd;
        const montant=parseFloat(c.montant)||0;
        const paye=c.statut==="Paiement complet reçu"||c.statut==="Terminée";
        return(
        <Mdl title={"Commande "+(c.id)} onClose={()=>setDetailCmd(null)}>
          <div style={{marginBottom:14}}>
            <div style={{fontSize:11,fontWeight:700,color:BSH.cremeD,textTransform:"uppercase",letterSpacing:"0.06em",marginBottom:6}}>Statut</div>
            <select value={c.statut} onChange={e=>majStatut(c,e.target.value)}
              style={{width:"100%",background:"rgba(255,255,255,0.06)",border:"1px solid "+(BSH.line),borderRadius:10,padding:"10px 12px",color:BSH.creme,fontSize:13,outline:"none",fontFamily:SA,boxSizing:"border-box"}}>
              {STATUTS_CMD.map(s=><option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div style={{background:BSH.verre,border:"1px solid "+(BSH.line),borderRadius:10,padding:"11px 13px",marginBottom:10}}>
            <div style={{fontSize:10,color:BSH.cremeD,marginBottom:3}}>👤 CLIENTE</div>
            <div style={{fontSize:14,fontWeight:700,color:BSH.creme}}>{c.client}</div>
          </div>
          <div style={{background:BSH.verre,border:"1px solid "+(BSH.line),borderRadius:10,padding:"11px 13px",marginBottom:10}}>
            <div style={{fontSize:10,color:BSH.cremeD,marginBottom:3}}>🛍 PRODUITS</div>
            <div style={{fontSize:13,color:BSH.creme}}>{c.produit}</div>
          </div>
          <div style={{background:BSH.verre,border:"1px solid "+(BSH.line),borderRadius:10,padding:"11px 13px",marginBottom:10}}>
            <div style={{fontSize:10,color:BSH.cremeD,marginBottom:7}}>💳 PAIEMENT · {c.pmt||"—"}</div>
            <div style={{display:"flex",justifyContent:"space-between",fontSize:13,padding:"3px 0"}}><span style={{color:BSH.cremeD}}>Montant total</span><span style={{color:BSH.creme,fontWeight:700}}>{montant.toFixed(2)}€</span></div>
          </div>
          <div style={{background:BSH.verre,border:"1px solid "+(BSH.line),borderRadius:10,padding:"11px 13px",marginBottom:10}}>
            <div style={{fontSize:10,color:BSH.cremeD,marginBottom:3}}>🧾 FACTURE</div>
            <div style={{fontSize:12,color:BSH.creme}}>Réf. {c.id} · {c.date||"—"}</div>
            <div style={{fontSize:10,color:BSH.cremeD,marginTop:2}}>{paye?"Facture acquittée":"En attente de règlement"}</div>
          </div>
          <div style={{background:(BSH.bord)+"12",border:"1px solid "+(BSH.line),borderRadius:10,padding:"11px 13px",marginBottom:14}}>
            <div style={{fontSize:10,color:BSH.or,marginBottom:6,fontWeight:700}}>📒 TRACE PRÉ-COMPTABLE</div>
            <div style={{display:"flex",justifyContent:"space-between",fontSize:11,padding:"2px 0"}}><span style={{color:BSH.cremeD}}>Journal</span><span style={{color:BSH.creme}}>Ventes BSH</span></div>
            <div style={{display:"flex",justifyContent:"space-between",fontSize:11,padding:"2px 0"}}><span style={{color:BSH.cremeD}}>Écriture</span><span style={{color:BSH.creme}}>{paye?"CA encaissé":"À encaisser"}</span></div>
            <div style={{display:"flex",justifyContent:"space-between",fontSize:11,padding:"2px 0"}}><span style={{color:BSH.cremeD}}>Statut compta</span><span style={{color:paye?BSH.vert:BSH.or}}>{paye?"auto_validé":"brouillon"}</span></div>
            <div style={{fontSize:9,color:BSH.cremeD,marginTop:6,lineHeight:1.5}}>Cette commande alimentera le journal des ventes de la pré-comptabilité Bellaïa.</div>
          </div>
          <div style={{display:"flex",gap:8}}>
            <BBtn v="ghost" sz="md" onClick={()=>{setForm({...c,_edit:c.id});setDetailCmd(null);setModal("cmd");}}>✏ Modifier</BBtn>
            <BBtn v="gold" sz="md" onClick={()=>setDetailCmd(null)}>Fermer</BBtn>
          </div>
        </Mdl>
      );})()}
      {modal==="cmd"&&<Mdl title={form._edit?"Modifier":"Nouvelle commande"} onClose={()=>setModal(null)}>
        <Fld label="Cliente"><Inp value={form.client||""} onChange={e=>setForm({...form,client:e.target.value})} placeholder="Nom"/></Fld>
        <Fld label="Produit"><Inp value={form.produit||""} onChange={e=>setForm({...form,produit:e.target.value})} placeholder="Produit"/></Fld>
        <Fld label="Montant €"><Inp type="number" value={form.montant||0} onChange={e=>setForm({...form,montant:parseFloat(e.target.value)||0})}/></Fld>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          <Fld label="Statut"><Sel value={form.statut||"Demande reçue"} onChange={e=>setForm({...form,statut:e.target.value})} options={STATUTS_CMD}/></Fld>
          <Fld label="Paiement"><Sel value={form.pmt||"WhatsApp"} onChange={e=>setForm({...form,pmt:e.target.value})} options={["WhatsApp","SumUp","Stripe","Revolut","Espèces"]}/></Fld>
        </div>
        <Fld label="Notes"><Inp value={form.notes||""} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Notes" rows={2}/></Fld>
        <div style={{display:"flex",gap:8}}><Btn onClick={async()=>{
          if(!form.client?.trim())return;
          const payload={
            module:"BSH",
            client_nom:form.client,
            description:form.produit||"",
            montant_total_cts:Math.round((parseFloat(form.montant)||0)*100),
            statut:(form.statut==="Paiement complet reçu"||form.statut==="Terminée")?"succeeded":"created",
            statut_suivi:form.statut||"Demande reçue",
            type_paiement:form.pmt||"WhatsApp",
          };
          if(form._edit){
            const res=await sbPatch("stripe_payment_intents",form._uuid,payload);
            if(!res.ok){alert("Erreur d'enregistrement : "+(res.error||"inconnue"));return;}
            setCommandes(p=>p.map(x=>x.id===form._edit?{...form,id:form._edit}:x));
          } else {
            let ref;
            try{ref=await genererReference("BSH");}catch(e){alert(e.message);return;}
            const res=await sbPost("stripe_payment_intents",{...payload,commande_id:ref});
            const row=Array.isArray(res.data)?res.data[0]:res.data;
            if(!res.ok||!row){alert("Erreur d'enregistrement : "+(res.error||"inconnue"));return;}
            setCommandes(p=>[mapCommandeBsh(row),...p]);
          }
          setModal(null);
        }} full v="gold">Enregistrer</Btn><Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn></div>
      </Mdl>}
      {modal==="cli"&&<Mdl title={form._edit?"Modifier":"Nouvelle cliente"} onClose={()=>setModal(null)}>
        <Fld label="Nom"><Inp value={form.nom||""} onChange={e=>setForm({...form,nom:e.target.value})} placeholder="Nom complet"/></Fld>
        <Fld label="Ville"><Inp value={form.ville||""} onChange={e=>setForm({...form,ville:e.target.value})} placeholder="Ville"/></Fld>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          <Fld label="Canal"><Sel value={form.canal||"WhatsApp"} onChange={e=>setForm({...form,canal:e.target.value})} options={["WhatsApp","Instagram","TikTok","Événement","Recommandation"]}/></Fld>
          <Fld label="VIP"><Sel value={form.vip||"Bronze"} onChange={e=>setForm({...form,vip:e.target.value})} options={["Bronze","Argent","Or","Diamant"]}/></Fld>
        </div>
        <Fld label="Préférences"><Inp value={form.preferences||""} onChange={e=>setForm({...form,preferences:e.target.value})} placeholder="Style, taille..." rows={2}/></Fld>
        <Fld label="Notes"><Inp value={form.notes||""} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Notes internes" rows={2}/></Fld>
        {erreurCli && (
          <div style={{background:"rgba(239,68,68,0.1)",border:"1px solid rgba(239,68,68,0.3)",borderRadius:8,padding:"8px 12px",marginBottom:10,fontSize:11,color:"#ef4444"}}>
            ⚠ {erreurCli}
          </div>
        )}
        <div style={{display:"flex",gap:8}}><Btn onClick={sauvegarderClienteBsh} full v="gold" disabled={enregistrementCli}>{enregistrementCli?"Enregistrement…":"Enregistrer"}</Btn><Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn></div>
      </Mdl>}
      {modal==="prod"&&<Mdl title={form._edit?"Modifier produit":"Nouveau produit"} onClose={()=>setModal(null)}>
        <Fld label="Nom"><Inp value={form.name||""} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Nom"/></Fld>
        <Fld label="Catégorie"><Sel value={form.cat||"Lingerie & Tenues"} onChange={e=>setForm({...form,cat:e.target.value})} options={["Lingerie & Tenues","Sextoys & Accessoires","BDSM & Contraintes","Coffrets & Expériences","Aphrodisiaques & Bien-être"]}/></Fld>
        <Fld label="Photo produit">
          <div style={{display:"flex",gap:10,alignItems:"center"}}>
            {form.image && (<img src={form.image} alt="" style={{width:56,height:56,objectFit:"cover",borderRadius:8,border:"1px solid "+(BSH.line)}}/>)}
            <label style={{background:"rgba(255,255,255,0.06)",border:"1px solid "+(BSH.line),borderRadius:8,padding:"8px 12px",color:BSH.cremeD,cursor:uploadEnCoursProd?"default":"pointer",fontSize:11,fontFamily:SA}}>
              {uploadEnCoursProd ? "Envoi…" : form.image ? "Changer la photo" : "Ajouter une photo"}
              <input type="file" accept="image/*" style={{display:"none"}} disabled={uploadEnCoursProd}
                onChange={e=>{ const f=e.target.files && e.target.files[0]; if(f) uploaderImageProd(f); }}/>
            </label>
          </div>
        </Fld>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8}}>
          <Fld label="Prix vente €"><Inp type="number" value={form.prix??""} onChange={e=>setForm({...form,prix:e.target.value})}/></Fld>
          <Fld label="Prix achat €"><Inp type="number" value={form.achat??""} onChange={e=>setForm({...form,achat:e.target.value})}/></Fld>
          <Fld label="Stock"><Inp type="number" value={form.stock??""} onChange={e=>setForm({...form,stock:e.target.value})}/></Fld>
        </div>
        {erreurProd && (
          <div style={{background:"rgba(239,68,68,0.1)",border:"1px solid rgba(239,68,68,0.3)",borderRadius:8,padding:"8px 12px",marginBottom:10,fontSize:11,color:"#ef4444"}}>
            ⚠ {erreurProd}
          </div>
        )}
        <div style={{display:"flex",gap:8}}><Btn onClick={sauvegarderProduitBsh} full v="gold" disabled={enregistrementProd}>{enregistrementProd?"Enregistrement…":"Enregistrer"}</Btn><Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn></div>
      </Mdl>}
      {modal==="evt"&&<Mdl title={form._edit?"Modifier":"Nouvel événement"} onClose={()=>setModal(null)}>
        <Fld label="Nom"><Inp value={form.nom||""} onChange={e=>setForm({...form,nom:e.target.value})} placeholder="Nom"/></Fld>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          <Fld label="Date"><Inp type="date" value={form.date||""} onChange={e=>setForm({...form,date:e.target.value})}/></Fld>
          <Fld label="Lieu"><Inp value={form.lieu||ENV.VILLE} onChange={e=>setForm({...form,lieu:e.target.value})} placeholder="Lieu"/></Fld>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8}}>
          <Fld label="Places"><Inp type="number" value={form.cap||20} onChange={e=>setForm({...form,cap:parseInt(e.target.value)||20})}/></Fld>
          <Fld label="Restantes"><Inp type="number" value={form.dispo||20} onChange={e=>setForm({...form,dispo:parseInt(e.target.value)||20})}/></Fld>
          <Fld label="Prix €"><Inp type="number" value={form.prix||25} onChange={e=>setForm({...form,prix:parseInt(e.target.value)||25})}/></Fld>
        </div>
        {erreurEvt && (
          <div style={{background:"rgba(239,68,68,0.1)",border:"1px solid rgba(239,68,68,0.3)",borderRadius:8,padding:"8px 12px",marginBottom:10,fontSize:11,color:"#ef4444"}}>
            ⚠ {erreurEvt}
          </div>
        )}
        <div style={{display:"flex",gap:8}}><Btn onClick={sauvegarderEvenementBsh} full v="gold" disabled={enregistrementEvt}>{enregistrementEvt?"Enregistrement…":"Enregistrer"}</Btn><Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn></div>
      </Mdl>}
      {modal==="hote_bsh"&&<Mdl title={form._edit?"Modifier hôtesse":"Nouvelle hôtesse"} onClose={()=>setModal(null)}>
        <div style={{fontSize:11,color:B.muted,lineHeight:1.6,marginBottom:10}}>
          Ajoute n'importe quelle candidate, même si elle n'a pas (encore) de compte Bellaïa. Tu pourras relier sa fiche à un compte plus tard, seulement si elle a besoin de se connecter à son espace hôtesse.
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          <Fld label="Prénom"><Inp value={form.prenom||""} onChange={e=>setForm({...form,prenom:e.target.value})}/></Fld>
          <Fld label="Nom"><Inp value={form.nom||""} onChange={e=>setForm({...form,nom:e.target.value})}/></Fld>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          <Fld label="Email"><Inp value={form.email||""} onChange={e=>setForm({...form,email:e.target.value})}/></Fld>
          <Fld label="Téléphone"><Inp value={form.telephone||""} onChange={e=>setForm({...form,telephone:e.target.value})}/></Fld>
        </div>
        <Fld label="Statut"><Sel value={form.statut||"candidature"} onChange={e=>setForm({...form,statut:e.target.value})} options={["candidature","active","inactive","refusee"]}/></Fld>
        <Fld label="Disponibilités"><Inp value={form.disponibilites||""} onChange={e=>setForm({...form,disponibilites:e.target.value})} placeholder="Ex : Soirs et week-ends"/></Fld>
        <Fld label="Notes internes (jamais visibles par l'hôtesse)"><Inp value={form.notes_internes||""} onChange={e=>setForm({...form,notes_internes:e.target.value})} rows={2}/></Fld>
        <Fld label="Lier à un compte Bellaïa existant (optionnel)">
          <select value={form.profile_id||""} onChange={e=>setForm({...form,profile_id:e.target.value})}
            style={{width:"100%",background:"rgba(255,255,255,0.06)",border:"1px solid "+(BSH.line),borderRadius:8,padding:"10px 12px",color:BSH.creme,fontSize:13,fontFamily:SA}}>
            <option value="">— Aucun compte lié —</option>
            {comptesBellaia.map(c=>(
              <option key={c.id} value={c.id}>{[c.prenom,c.nom].filter(Boolean).join(" ")||"(sans nom)"}{c.telephone?" — "+c.telephone:""}</option>
            ))}
          </select>
          <div style={{fontSize:9,color:"rgba(255,255,255,0.35)",marginTop:4}}>
            Seulement si elle doit se connecter à son espace hôtesse — ne cherche que parmi les comptes déjà créés.
          </div>
        </Fld>
        <div style={{display:"flex",gap:8}}><Btn onClick={sauvegarderHote} full v="gold">Enregistrer</Btn><Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn></div>
      </Mdl>}
      {modal==="mission_bsh"&&<Mdl title={form._edit?"Modifier mission":"Nouvelle mission"} onClose={()=>setModal(null)}>
        <Fld label="Hôtesse">
          <select value={form.hote_id||""} onChange={e=>setForm({...form,hote_id:e.target.value})}
            style={{width:"100%",background:B.surface,border:"1px solid "+B.border,borderRadius:R.md,padding:"9px 12px",color:B.cream,fontSize:T.base,outline:"none",fontFamily:SA,boxSizing:"border-box"}}>
            <option value="">— choisir —</option>
            {hotes.map(h=><option key={h.id} value={h.id}>{[h.prenom,h.nom].filter(Boolean).join(" ")||h.email||h.id}</option>)}
          </select>
        </Fld>
        <Fld label="Titre"><Inp value={form.titre||""} onChange={e=>setForm({...form,titre:e.target.value})} placeholder="Ex : Soirée privée du 14/11"/></Fld>
        <Fld label="Événement lié (optionnel — remplit lieu/date automatiquement)">
          <select value={form.evenement_id||""} onChange={e=>{
              const ev = evenements.find(x=>x.id===e.target.value);
              setForm({...form, evenement_id:e.target.value||null,
                lieu: ev ? ev.lieu : form.lieu, date_mission: ev && ev.date ? ev.date+"T19:00" : form.date_mission});
            }}
            style={{width:"100%",background:B.surface,border:"1px solid "+B.border,borderRadius:R.md,padding:"9px 12px",color:B.cream,fontSize:T.base,outline:"none",fontFamily:SA,boxSizing:"border-box"}}>
            <option value="">— aucun —</option>
            {evenements.map(ev=><option key={ev.id} value={ev.id}>{ev.nom} · {fmt(ev.date)}</option>)}
          </select>
        </Fld>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          <Fld label="Date"><Inp type="datetime-local" value={form.date_mission||""} onChange={e=>setForm({...form,date_mission:e.target.value})}/></Fld>
          <Fld label="Lieu"><Inp value={form.lieu||""} onChange={e=>setForm({...form,lieu:e.target.value})}/></Fld>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          <Fld label="Rémunération €"><Inp type="number" value={form.remuneration||0} onChange={e=>setForm({...form,remuneration:parseFloat(e.target.value)||0})}/></Fld>
          <Fld label="Statut"><Sel value={form.statut||"proposee"} onChange={e=>setForm({...form,statut:e.target.value})} options={["proposee","confirmee","terminee","annulee"]}/></Fld>
        </div>
        <Fld label="Description"><Inp value={form.description||""} onChange={e=>setForm({...form,description:e.target.value})} rows={2}/></Fld>
        <div style={{display:"flex",gap:8}}><Btn onClick={sauvegarderMission} full v="gold">Enregistrer</Btn><Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn></div>
      </Mdl>}
      {modal==="jeu_bsh"&&<Mdl title={form._edit?"Modifier le jeu":"Nouveau jeu"} onClose={()=>setModal(null)}>
        <div style={{display:"grid",gridTemplateColumns:"1fr 2fr",gap:10}}>
          <Fld label="Icône"><Inp value={form.icone||""} onChange={e=>setForm({...form,icone:e.target.value})} placeholder="🎴"/></Fld>
          <Fld label="Nom"><Inp value={form.nom||""} onChange={e=>setForm({...form,nom:e.target.value})} placeholder="Ex : Les Trois Portes"/></Fld>
        </div>
        <Fld label="Description"><Inp value={form.description||""} onChange={e=>setForm({...form,description:e.target.value})} rows={2} placeholder="Présentation courte, visible par les clientes"/></Fld>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          <Fld label="Type"><Sel value={form.type_jeu||"cartes_defis"} onChange={e=>setForm({...form,type_jeu:e.target.value})} options={["cartes_defis","jeu_de_role","quiz_sondage","enigme_mystere","autre"]}/></Fld>
          <Fld label="Intensité"><Sel value={form.intensite||"audace"} onChange={e=>setForm({...form,intensite:e.target.value})} options={["douceur","mystere","audace","piment","surprise"]}/></Fld>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          <Fld label="Statut"><Sel value={form.statut||"brouillon"} onChange={e=>setForm({...form,statut:e.target.value})} options={["brouillon","en_attente","programme","publie","suspendu","archive"]}/></Fld>
          <Fld label="Ordre"><Inp type="number" value={form.ordre||0} onChange={e=>setForm({...form,ordre:parseInt(e.target.value)||0})}/></Fld>
        </div>
        <Fld label="Espace"><Sel value={form.mode||"communautaire"} onChange={e=>setForm({...form,mode:e.target.value})} options={["communautaire","duo"]}/></Fld>
        <div style={{fontSize:10,color:B.muted,marginBottom:10,lineHeight:1.6}}>
          "Communautaire" apparaît sur /bsh/secret-games (sélecteur public). "Duo" apparaît uniquement sur /bsh/secret-duo (espace couple) — les deux ne se mélangent jamais. Seul le statut "publié" rend le jeu visible côté client.
        </div>
        <div style={{display:"flex",gap:8}}><Btn onClick={sauvegarderJeu} full v="gold">Enregistrer</Btn><Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn></div>
      </Mdl>}
      {modal==="generer_ia_bsh"&&<Mdl title="✨ Générer des cartes par IA" onClose={()=>setModal(null)}>
        <div style={{fontSize:11,color:B.muted,lineHeight:1.6,marginBottom:10}}>
          Les cartes générées sont toujours créées en brouillon (inactives) — relis-les et active toi-même (✏) celles que tu veux garder. Rien n'est publié automatiquement.
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          <Fld label="Nombre de cartes"><Inp type="number" value={form.nombreGen||10} onChange={e=>setForm({...form,nombreGen:parseInt(e.target.value)||10})}/></Fld>
          <Fld label="Intensité"><Sel value={form.intensiteGen||"audace"} onChange={e=>setForm({...form,intensiteGen:e.target.value})} options={["douceur","mystere","audace","piment","surprise"]}/></Fld>
        </div>
        <Fld label="Consigne (optionnel)"><Inp value={form.consigneGen||""} onChange={e=>setForm({...form,consigneGen:e.target.value})} rows={3} placeholder="Ex : pour un salon de 8 personnes, ambiance Saint-Valentin…"/></Fld>
        {erreurGenIA && (
          <div style={{background:"rgba(239,68,68,0.1)",border:"1px solid rgba(239,68,68,0.3)",borderRadius:8,padding:"8px 12px",marginBottom:10,fontSize:11,color:"#ef4444"}}>
            ⚠ {erreurGenIA}
          </div>
        )}
        <div style={{display:"flex",gap:8}}>
          <Btn onClick={genererCartesIA} full v="gold" disabled={genIA}>{genIA?"Génération…":"✨ Générer"}</Btn>
          <Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn>
        </div>
      </Mdl>}
      {modal==="carte_bsh"&&<Mdl title={form._edit?"Modifier carte":"Nouvelle carte"} onClose={()=>setModal(null)}>
        <div style={{display:"grid",gridTemplateColumns:"1fr 2fr",gap:10}}>
          <Fld label="Emoji"><Inp value={form.emoji||""} onChange={e=>setForm({...form,emoji:e.target.value})} placeholder="❤️"/></Fld>
          <Fld label="Nom"><Inp value={form.nom||""} onChange={e=>setForm({...form,nom:e.target.value})} placeholder="Ex : AMOUR"/></Fld>
        </div>
        <Fld label="Question"><Inp value={form.question||""} onChange={e=>setForm({...form,question:e.target.value})} rows={2}/></Fld>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          <Fld label="Ordre"><Inp type="number" value={form.ordre||0} onChange={e=>setForm({...form,ordre:parseInt(e.target.value)||0})}/></Fld>
          <Fld label="Statut"><Sel value={form.statut||"active"} onChange={e=>setForm({...form,statut:e.target.value})} options={["active","inactive"]}/></Fld>
        </div>
        <Fld label="Intensité"><Sel value={form.intensite||"audace"} onChange={e=>setForm({...form,intensite:e.target.value})} options={["douceur","mystere","audace","piment","surprise"]}/></Fld>
        <div style={{fontSize:10,color:B.muted,marginBottom:10,lineHeight:1.6}}>
          Par défaut, une carte reprend l'intensité de son jeu — change-la ici seulement si cette carte précise doit être plus douce ou plus osée que le reste du jeu.
        </div>
        <div style={{display:"flex",gap:8}}><Btn onClick={sauvegarderCarte} full v="gold">Enregistrer</Btn><Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn></div>
      </Mdl>}
      {modal==="com_bsh"&&<Mdl title={form._edit?"Modifier":"Nouvelle communication"} onClose={()=>setModal(null)}>
        <Fld label="Titre"><Inp value={form.titre||""} onChange={e=>setForm({...form,titre:e.target.value})} placeholder="Ex : Nouvelle collection disponible"/></Fld>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          <Fld label="Type"><Sel value={form.type||"annonce"} onChange={e=>setForm({...form,type:e.target.value})} options={["annonce","notification","publication"]}/></Fld>
          <Fld label="Cible"><Sel value={form.cible||"tous"} onChange={e=>setForm({...form,cible:e.target.value})} options={["tous","clientes","hotesses","fondatrice"]}/></Fld>
        </div>
        <Fld label="Espace WhatsApp (optionnel)">
          <select value={form.espace||""} onChange={e=>setForm({...form,espace:e.target.value||null})}
            style={{width:"100%",background:"rgba(255,255,255,0.06)",border:"1px solid "+(BSH.line),borderRadius:10,padding:"9px 12px",color:BSH.creme,fontSize:13,outline:"none",fontFamily:SA,boxSizing:"border-box"}}>
            <option value="">— Aucun (communication générale) —</option>
            <option value="chaine">Chaîne BSH</option>
            <option value="cercle">Cercle BSH</option>
            <option value="lounge">BSH Lounge</option>
          </select>
        </Fld>
        <Fld label="Contenu"><Inp value={form.contenu||""} onChange={e=>setForm({...form,contenu:e.target.value})} rows={4}/></Fld>
        <Fld label="Lien à joindre (jeu, salon, événement — optionnel)">
          <Inp value={form.lien_externe||""} onChange={e=>setForm({...form,lien_externe:e.target.value})} placeholder="https://..."/>
        </Fld>
        {jeuxListe.length>0 && (
          <Fld label="Lier à un jeu Secret Games (optionnel)">
            <select value={form.jeu_id||""} onChange={e=>setForm({...form,jeu_id:e.target.value||null})}
              style={{width:"100%",background:"rgba(255,255,255,0.06)",border:"1px solid "+(BSH.line),borderRadius:10,padding:"9px 12px",color:BSH.creme,fontSize:13,outline:"none",fontFamily:SA,boxSizing:"border-box"}}>
              <option value="">— Aucun —</option>
              {jeuxListe.map(j=><option key={j.id} value={j.id}>{j.nom}</option>)}
            </select>
          </Fld>
        )}
        <Fld label="Programmer pour (optionnel — fuseau Cayenne)">
          <Inp type="datetime-local" value={form.date_programmee?form.date_programmee.slice(0,16):""} onChange={e=>setForm({...form,date_programmee:e.target.value})}/>
        </Fld>
        <div style={{fontSize:10,color:B.muted,marginBottom:10,lineHeight:1.6}}>
          Enregistrée en brouillon. Fais-la avancer depuis la liste (Validé → Programmé → Prêt à partager → Publié) — le partage WhatsApp reste toujours une action manuelle de ta part.
        </div>
        <div style={{display:"flex",gap:8}}><Btn onClick={sauvegarderCom} full v="gold">Enregistrer</Btn><Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn></div>
      </Mdl>}
      {detailHote && (()=>{
        const h = detailHote;
        const missionsH = missionsBsh.filter(m=>m.hote_id===h.id);
        return (
        <Mdl title="Fiche hôtesse" onClose={()=>setDetailHote(null)}>
          <div style={{background:BSH.verre,border:"1px solid "+(BSH.line),borderRadius:10,padding:"12px 14px",marginBottom:12}}>
            <div style={{fontSize:15,fontWeight:700,color:BSH.creme,marginBottom:6}}>{[h.prenom,h.nom].filter(Boolean).join(" ")||"—"}</div>
            {[["Email",h.email],["Téléphone",h.telephone],["Statut",h.statut],["Disponibilités",h.disponibilites],["Compte lié",h.profile_id||"Aucun — candidate sans compte"]].filter(([,v])=>v).map(([l,v])=>(
              <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"4px 0",borderBottom:"1px solid "+(BSH.line)+"22"}}>
                <span style={{fontSize:10,color:BSH.cremeD}}>{l}</span>
                <span style={{fontSize:10,color:BSH.creme,textAlign:"right",wordBreak:"break-all"}}>{v}</span>
              </div>
            ))}
            {h.notes_internes && (
              <div style={{fontSize:10,color:BSH.cremeD,marginTop:8,fontStyle:"italic"}}>📝 {h.notes_internes}</div>
            )}
          </div>
          <div style={{fontSize:11,fontWeight:700,color:BSH.or,marginBottom:6}}>Missions ({missionsH.length})</div>
          {missionsH.length===0 && <div style={{fontSize:11,color:BSH.cremeD,fontStyle:"italic",marginBottom:10}}>Aucune mission pour l'instant.</div>}
          {missionsH.map(m=>(
            <div key={m.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"6px 0",borderBottom:"1px solid "+(BSH.line)+"22"}}>
              <span style={{fontSize:11,color:BSH.creme}}>{m.titre}</span>
              <div style={{display:"flex",gap:6,alignItems:"center"}}>
                <BTag c={{proposee:BSH.or,confirmee:BSH.vert,terminee:BSH.cremeD,annulee:BSH.rouge}[m.statut]} sz={8}>{m.statut}</BTag>
                <BBtn v="ghost" sz="sm" disabled={generationContrat===m.id} onClick={()=>genererContratMission(m)}>{generationContrat===m.id?"…":"📝"}</BBtn>
              </div>
            </div>
          ))}
          <div style={{display:"flex",gap:8,marginTop:14}}>
            <Btn onClick={()=>{setForm({...h,_edit:h.id});setDetailHote(null);setModal("hote_bsh");}} full v="gold">✏ Modifier</Btn>
            <Btn onClick={()=>setDetailHote(null)} v="ghost">Fermer</Btn>
          </div>
        </Mdl>
      );})()}
    </div>
  );
}

// Wrapper Documents GED pré-filtré module BSH, dans l'espace fondatrice BSH
function DocumentsBSHWrapper() {
  const [Comp, setComp] = React.useState(null);
  React.useEffect(() => {
    import("../modules/docs/DocumentCenter").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "DocumentCenter"));
  }, []);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement documents…</div>;
  return <Comp moduleInitial="BSH"/>;
}

// ── Wrapper BSH Secret Circle & Experiences
// Après une mise en ligne, une page restée ouverte réclame d'anciens fichiers JavaScript qui
// n'existent plus (« Loading chunk … failed »). AVANT le 24/11 : rechargement silencieux → retour à
// l'accueil (anomalie P0 « Secret Agenda inaccessible »). DÉSORMAIS : aucune recharge automatique ;
// une alerte explicite propose « Mettre à jour et rouvrir cet écran » (l'écran est mémorisé en continu),
// et l'incident est noté dans le journal de diagnostic (src/lib/versionApp.ts).
function rechargerSiVersionObsolete(e: any, module?: string, alerteGlobale = true) {
  return signalerEchecModule(e, module, alerteGlobale);
}

// Garde-fou : une erreur dans un module affiche un message et « Réessayer », jamais un retour silencieux.
class GardeModule extends React.Component<{ nom: string; children: React.ReactNode }, { erreur: string | null }> {
  state = { erreur: null as string | null };
  static getDerivedStateFromError(e: any) { return { erreur: String(e?.message || e || "erreur inconnue") }; }
  componentDidCatch(e: any) { journaliser("ecran_erreur", { module: this.props.nom, detail: String(e?.message || e || "") }); }
  render() {
    if (!this.state.erreur) return this.props.children;
    return <div role="alert" style={{margin:16,padding:16,borderRadius:12,border:"1px solid rgba(248,113,113,0.5)",background:"rgba(248,113,113,0.08)",color:"#f4f0e8",fontSize:13,lineHeight:1.5}}>
      <div style={{fontWeight:800,color:"#fca5a5",marginBottom:6}}>« {this.props.nom} » a rencontré une erreur</div>
      <div>L'écran reste ouvert : rien n'a été modifié. Détail technique : {this.state.erreur}</div>
      <div style={{fontSize:11,opacity:0.6,marginTop:4}}>Version {VERSION_APP}</div>
      <button onClick={()=>this.setState({erreur:null})} style={{marginTop:10,minHeight:44,padding:"8px 14px",borderRadius:10,border:"1px solid #c9a84c",background:"rgba(201,168,76,0.15)",color:"#f5c76a",fontWeight:700}}>Réessayer</button>
    </div>;
  }
}

// ── BSH Secret Agenda & Rewards (cahier des charges du 17/11) — chargé à la demande
function BshAgendaWrapper() {
  const [Comp, setComp] = React.useState<any>(null);
  const [err, setErr] = React.useState<{ texte: string; version: boolean } | null>(null);
  const [essai, setEssai] = React.useState(0);
  React.useEffect(() => {
    let vivant = true; setErr(null);
    import("../modules/bshAgenda/BshAgendaHub").then(m => { if (vivant) setComp(()=>m.default); }).catch(e => { if (vivant) setErr({ texte: String(e?.message||e), version: rechargerSiVersionObsolete(e, "bshAgenda", false) }); });
    return () => { vivant = false; };
  }, [essai]);
  if (err) return <div role="alert" data-testid="agenda-erreur" style={{margin:16,padding:16,borderRadius:12,border:"1px solid rgba(201,168,76,0.5)",background:"rgba(201,168,76,0.08)",color:"#f4f0e8",fontSize:13,lineHeight:1.5}}>
    <div style={{fontWeight:800,color:"#f5c76a",marginBottom:6}}>BSH Secret Agenda n'a pas pu s'ouvrir</div>
    {err.version
      ? <div>Cet écran appartient à une version plus ancienne que celle aujourd'hui en ligne. Appuyez sur « Mettre à jour » : Bellaïa rouvrira directement Secret Agenda.</div>
      : <div>Le chargement a échoué (réseau ou erreur). Détail : {err.texte}</div>}
    <div style={{fontSize:11,opacity:0.6,marginTop:4}}>Version {VERSION_APP}</div>
    <div style={{display:"flex",gap:8,marginTop:10,flexWrap:"wrap"}}>
      {err.version && <button onClick={()=>{ journaliser("mise_a_jour_acceptee",{module:"bshAgenda"}); window.location.reload(); }} style={{minHeight:44,padding:"8px 14px",borderRadius:10,border:"1px solid #c9a84c",background:"rgba(201,168,76,0.2)",color:"#f5c76a",fontWeight:700}}>Mettre à jour et rouvrir Secret Agenda</button>}
      <button onClick={()=>setEssai(n=>n+1)} style={{minHeight:44,padding:"8px 14px",borderRadius:10,border:"1px solid rgba(255,255,255,0.25)",background:"transparent",color:"#f4f0e8",fontWeight:700}}>Réessayer</button>
    </div>
  </div>;
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement du Secret Agenda…</div>;
  return <GardeModule nom="BSH Secret Agenda"><Comp experiences={<ExperiencesBSHWrapper/>}/></GardeModule>;
}

// ── Centre des hôtes BSH (prévisualisation ; simulation tant que 0128 n'est pas appliquée)
function CentreHotesWrapper() {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => { import("../modules/bshHotes/CentreHotesBSH").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "CentreHotesBSH")); }, []);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement du centre des hôtes…</div>;
  return <div style={{margin:"0 -16px"}}><Comp/></div>;
}

// ═══ Visuels premium (prévisualisation ; voir src/design/premium.ts) ═══
// Centre de direction fondatrice : remplace le tableau de bord quand PREMIUM_ACTIF.
// Chaque raccourci ouvre l'écran existant correspondant (aucune fonction retirée).
const PORTAIL_F_VERS_PAGE: Record<string,string> = {
  commandes:"finances", finances:"finances", clientes:"crm", stocks:"stocks", administratif:"administratif", food:"food", bsh:"bsh", events:"events", actions:"actions", equipe:"equipe", agenda:"calendrier",
  "univers:STUDIO":"studio", "univers:BSH":"bsh", "univers:ODYSSEE":"odyssee", "univers:EVENTS":"events", "univers:FOOD":"food", "univers:VILO":"vilo",
  "univers:STRUCTURE":"struct", "univers:EDITIONS":"editions", "univers:MOTIPY":"motipy", "univers:VILDOR":"partenaires", "univers:GENERAL":"dashboard",
  documents:"documents_bib", library:"library", core:"core_rapports", vildor:"partenaires",
};
function PortailFondatriceWrapper({ user, goto }: any) {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => { import("../modules/portails/PortailFondatrice").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "PortailFondatrice")); }, []);
  if (!Comp) return <div style={{textAlign:"center",color:COQUE_PREMIUM.doux,padding:40}}>Préparation de votre centre de direction…</div>;
  return <Comp prenom={user?.prenom || undefined} ouvrables={Object.keys(PORTAIL_F_VERS_PAGE).filter(k => PORTAIL_F_VERS_PAGE[k] !== "dashboard")} onOuvrir={(k: string) => { const page = PORTAIL_F_VERS_PAGE[k]; if (page && page !== "dashboard") goto(page); }}/>;
}

// Accueil cliente premium « Ma maison Bellaïa » : chaque univers ouvre l'espace client EXISTANT
// (mêmes boutiques, commandes, paiements et contrôles d'accès qu'aujourd'hui).
const UNIVERS_PREMIUM_VERS_CLIENT: Record<string,string> = { BSH:"bsh", ODYSSEE:"bo", EVENTS:"bev", FOOD:"bfd", VILO:"vilo", EDITIONS:"bse", MOTIPY:"mtp" };
function EspaceClientPremium({ user, produits, evenements, onLogout, onNewCommande }: any) {
  const [Comp, setComp] = React.useState<any>(null);
  const [ouvert, setOuvert] = React.useState<{ univers: string | null } | null>(null);
  // « Mon compte » : vraies pages internes (plus de renvoi vers l'ancien accueil)
  const [compte, setCompte] = React.useState<string | null>(null);
  const [CompteComp, setCompteComp] = React.useState<any>(null);
  useRetourNavigateur(!!compte, () => setCompte(null), "compte-client");
  React.useEffect(() => { if (compte && !CompteComp) import("../modules/portails/CompteClient").then(m => setCompteComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "CompteClient")); }, [compte, CompteComp]);
  React.useEffect(() => { import("../modules/portails/PortailClient").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "PortailClient")); }, []);
  React.useEffect(() => { window.scrollTo(0, 0); }, [ouvert]);
  if (compte) return <BandeSecurite>{CompteComp ? <CompteComp page={compte} user={user} whatsapp={ENV.WA} onRetour={()=>setCompte(null)} onDeconnexion={onLogout}/> : <div style={{padding:30,color:"rgba(28,34,70,0.6)"}}>Ouverture…</div>}</BandeSecurite>;
  if (ouvert) return <>
    {!ouvert.univers && <button onClick={()=>setOuvert(null)} style={{position:"sticky",top:0,zIndex:50,width:"100%",textAlign:"left",padding:"calc(env(safe-area-inset-top,0px) + 10px) 16px 10px",background:"#faf6ef",border:"none",borderBottom:"1px solid rgba(28,34,70,0.1)",color:"#1c2246",fontSize:14,fontWeight:700,fontFamily:"-apple-system,system-ui,sans-serif"}}>‹ Ma maison Bellaïa</button>}
    <PortailClient user={user} produits={produits} evenements={evenements} onLogout={onLogout} onNewCommande={onNewCommande} initialUnivers={ouvert.univers} onRetourAccueil={()=>setOuvert(null)}/>
  </>;
  if (!Comp) return <div style={{minHeight:"100vh",background:"#faf6ef",color:"rgba(28,34,70,0.6)",padding:30,fontFamily:"-apple-system,system-ui,sans-serif"}}>Ouverture de votre espace…</div>;
  return <BandeSecurite><Comp ouverts={Object.keys(UNIVERS_PREMIUM_VERS_CLIENT)} onDeconnexion={onLogout} onOuvrir={(k: string) => {
    if (k.startsWith("univers:")) { const u = UNIVERS_PREMIUM_VERS_CLIENT[k.slice(8)]; if (u) setOuvert({ univers: u }); return; }
    if (k === "events") { setOuvert({ univers: "bev" }); return; }
    if (k === "univers") return;
    if (["profil","notifications","confidentialite","aide","agenda","securite","diagnostic"].includes(k)) { setCompte(k); return; }
    setOuvert({ univers: null });   // commandes, profil, notifications, confidentialité, aide : espace détaillé existant
  }}/></BandeSecurite>;
}

// Espace assistante : portail dédié + LISTE BLANCHE stricte des écrans ouvrables.
// Aucune page de l'espace fondatrice n'est atteignable (ni par défaut, ni par navigation).
const OUTILS_ASSISTANTE_VERS_VUE: Record<string,string> = {
  missions:"equipe", equipe_gerer:"equipe", messagerie:"messagerie", notifications:"notifications", agenda:"agenda",
  food_catalogue:"food_equipe", food_commande:"food_equipe", food_recette:"food_equipe", bibliotheque:"food_equipe", revente:"food_equipe", voice_studio:"voice_studio", atelier_pedago:"atelier_pedago",
};
// ═══ Une identité, plusieurs espaces ═══
// L'accueil client « Ma maison Bellaïa » reste l'accueil de chacun. Le sélecteur « Mes espaces » n'affiche que les
// espaces réellement attribués en base (rôle principal, rôles supplémentaires et leur statut, fiche hôte BSH).
// Une candidature est affichée pour information et n'ouvre rien. Un espace suspendu ou révoqué ne s'ouvre pas.
// Le dernier espace utilisé est mémorisé sur l'appareil ; cela ne change aucune permission (règles en base).
const ESPACE_PAR_ROLE: Record<string, string> = { assistante: "assistante", collaborateur: "assistante", qualite: "assistante", hote: "hote", prestataire: "hote", partenaire: "partenaire" };
const LIB_ESPACE: Record<string, string> = { client: "Ma maison Bellaïa (cliente)", assistante: "Assistante / collaboratrice", hote: "Hôte / prestataire", partenaire: "Partenaire" };
const LIB_STATUT: Record<string, string> = { actif: "actif", invite: "invitation en attente", suspendu: "suspendu", candidature: "candidature en cours" };
type EspaceDispo = { cle: string; statut: "actif" | "invite" | "suspendu" | "candidature"; libelle?: string };
type RoleEspace = { role: string; statut: string; organisation_id?: string | null; bellaia_organisations?: { nom_commercial?: string } | null };
const LIB_FONCTION: Record<string, string> = { assistante: "assistante", collaborateur: "collaboratrice", hote: "hôtesse", prestataire: "prestataire", fournisseur: "fournisseur", qualite: "qualité", autre: "autre" };
/** Espaces réellement attribués. Une fonction rattachée à une organisation partenaire (ex. Vil'Dor Pâtisse) ouvre
 *  l'espace de CETTE organisation (« org:<id> ») et non les espaces assistante ou hôte de Bella'Studio : un
 *  rattachement à un pôle n'ouvre pas les autres. */
export function calculerEspaces(roleProfil: string | undefined, roles: RoleEspace[], hotes: { statut: string }[], candidatures: { type: string; statut: string }[] = []): EspaceDispo[] {
  const rang = { actif: 3, invite: 2, suspendu: 1, candidature: 0 } as const;
  const m = new Map<string, EspaceDispo["statut"]>([["client", "actif"]]);
  const libelles = new Map<string, string>();
  const fonctionsOrg = new Map<string, string[]>();
  const poser = (cle: string | undefined, st: EspaceDispo["statut"]) => { if (!cle) return; const a = m.get(cle); if (!a || rang[st] > rang[a]) m.set(cle, st); };
  const aOrg = roles.some(r => r.organisation_id && r.statut !== "revoque");
  if (!(roleProfil === "partenaire" && aOrg)) poser(ESPACE_PAR_ROLE[roleProfil || ""], "actif");
  for (const r of roles) {
    const st = r.statut === "actif" ? "actif" : r.statut === "invite" ? "invite" : r.statut === "suspendu" ? "suspendu" : null;
    if (!st) continue;
    if (r.organisation_id) {
      const cle = "org:" + r.organisation_id; poser(cle, st);
      libelles.set(cle, r.bellaia_organisations?.nom_commercial || "Organisation partenaire");
      if (st === "actif") fonctionsOrg.set(cle, [...(fonctionsOrg.get(cle) || []), LIB_FONCTION[r.role] || r.role]);
    } else poser(ESPACE_PAR_ROLE[r.role], st);
  }
  for (const h of hotes) poser("hote", h.statut === "active" ? "actif" : "suspendu");
  for (const c of candidatures) if (!["accepte", "refuse", "archive"].includes(c.statut)) { const cle = c.type === "assistant" ? "assistante" : c.type === "hote" ? "hote" : null; if (cle && !m.has(cle)) m.set(cle, "candidature"); }
  return [...m.entries()].map(([cle, statut]) => {
    const f = fonctionsOrg.get(cle);
    return libelles.has(cle) ? { cle, statut, libelle: `${libelles.get(cle)}${f?.length ? " — " + [...new Set(f)].join(" · ") : ""}` } : { cle, statut };
  });
}
function MaisonMultiEspaces({ user, rendreClient, rendreEspace }: { user: any; rendreClient: () => React.ReactNode; rendreEspace: (cle: string, retour: () => void) => React.ReactNode }) {
  const [espaces, setEspaces] = React.useState<EspaceDispo[]>(() => calculerEspaces(user?.role, [], []));
  const [actif, setActif] = React.useState<string>(() => { try { return localStorage.getItem("bellaia_espace_" + user?.id) || "client"; } catch { return "client"; } });
  const [ouvert, setOuvert] = React.useState(false);
  React.useEffect(() => { (async () => {
    const g = (t: string, q: string) => sbSelect<any>(t, q).catch(() => []);
    const [roles, hotes, cands] = await Promise.all([g("bellaia_roles", `user_id=eq.${user?.id}&select=role,statut,organisation_id,bellaia_organisations(nom_commercial)`), g("bsh_hotes", `profile_id=eq.${user?.id}&select=statut`), g("bellaia_candidatures", `profile_id=eq.${user?.id}&select=type,statut`)]);
    setEspaces(calculerEspaces(user?.role, roles, hotes, cands));
  })(); }, [user?.id, user?.role]);
  const choisir = (cle: string) => { setActif(cle); setOuvert(false); try { localStorage.setItem("bellaia_espace_" + user?.id, cle); } catch {} window.scrollTo(0, 0); };
  const courant = espaces.find(e => e.cle === actif && e.statut === "actif") ? actif : "client";
  useRetourNavigateur(courant !== "client", () => choisir("client"), "espace-pro");
  const autres = espaces.filter(e => e.cle !== "client");
  const selecteur = autres.length > 0 && <>
    <button onClick={() => setOuvert(v => !v)} aria-expanded={ouvert} aria-label="Mes espaces" style={{position:"fixed",top:"calc(env(safe-area-inset-top, 0px) + 10px)",right:12,zIndex:900,minHeight:40,padding:"8px 14px",borderRadius:20,border:"1px solid rgba(184,153,90,0.6)",background:"rgba(28,34,70,0.92)",color:"#f4e7c8",fontSize:13,fontWeight:700,fontFamily:"-apple-system,system-ui,sans-serif"}}>Mes espaces ▾</button>
    {ouvert && <div role="menu" style={{position:"fixed",top:"calc(env(safe-area-inset-top, 0px) + 56px)",right:12,left:12,maxWidth:360,marginLeft:"auto",zIndex:901,background:"#fff",borderRadius:16,boxShadow:"0 12px 40px rgba(0,0,0,0.25)",padding:8,fontFamily:"-apple-system,system-ui,sans-serif",color:"#1c2246"}}>
      {espaces.map(e => { const ok = e.statut === "actif"; return <button key={e.cle} role="menuitem" disabled={!ok} onClick={() => ok && choisir(e.cle)} style={{display:"flex",justifyContent:"space-between",alignItems:"center",width:"100%",minHeight:48,padding:"10px 12px",border:"none",borderRadius:12,background:courant===e.cle?"#f4ecdc":"transparent",color:ok?"#1c2246":"rgba(28,34,70,0.45)",fontSize:15,textAlign:"left"}}>
        <span>{e.libelle || LIB_ESPACE[e.cle] || e.cle}</span><span style={{fontSize:12,color:e.statut==="suspendu"?"#b4523f":"rgba(28,34,70,0.55)"}}>{courant===e.cle?"✓ ":""}{LIB_STATUT[e.statut]}</span></button>; })}
    </div>}
  </>;
  if (courant !== "client") return <>
    <div style={{position:"sticky",top:0,zIndex:800,background:"#1c2246",padding:"calc(env(safe-area-inset-top, 0px) + 8px) 12px 8px",display:"flex",alignItems:"center",gap:8}}>
      <button onClick={() => choisir("client")} style={{minHeight:40,padding:"6px 12px",borderRadius:20,border:"1px solid rgba(244,231,200,0.4)",background:"transparent",color:"#f4e7c8",fontSize:13.5,fontWeight:700}}>‹ Ma maison Bellaïa</button>
      <span style={{color:"rgba(244,231,200,0.75)",fontSize:12.5}}>{espaces.find(e => e.cle === courant)?.libelle || LIB_ESPACE[courant]}</span>
    </div>
    <div style={{...({"--bellaia-haut":"0px"} as React.CSSProperties)}}>{rendreEspace(courant, () => choisir("client"))}</div>
    {selecteur}
  </>;
  return <>{rendreClient()}{selecteur}</>;
}

// Zone de sécurité haute des accueils premium : l'heure et l'encoche de l'iPhone restent lisibles (barre d'état
// translucide à texte blanc) et le contenu commence sous elles.
function BandeSecurite({ children, fond = "#1c2246" }: { children: React.ReactNode; fond?: string }) {
  return <>
    <div aria-hidden style={{position:"fixed",top:0,left:0,right:0,height:"env(safe-area-inset-top, 0px)",background:fond,zIndex:1000}}/>
    <div style={{paddingTop:"env(safe-area-inset-top, 0px)",paddingBottom:"env(safe-area-inset-bottom, 0px)"}}>{children}</div>
  </>;
}

function EspaceAssistanteApp({ user, onLogout }: any) {
  const [Comp, setComp] = React.useState<any>(null);
  const [vue, setVue] = React.useState<string | null>(null);
  const [info, setInfo] = React.useState("");
  React.useEffect(() => { import("../modules/portails/PortailAssistante").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "PortailAssistante")); }, []);
  React.useEffect(() => { window.scrollTo(0, 0); }, [vue]);
  if (vue) {
    const contenu = vue === "equipe" ? <EquipeWrapper user={user} role="assistante"/>
      : vue === "food_equipe" ? <FoodEquipeWrapper user={user}/>
      : vue === "messagerie" ? <MessagerieWrapper user={user}/>
      : vue === "notifications" ? <NotificationsF user={user}/>
      : vue === "agenda" ? <AgendaAssistante user={user}/>
      : vue === "voice_studio" ? <ModuleEquipe nom="VoiceStudio" props={{ utilisateur: user }} libelle="de Bellaïa Voice Studio"/>
      : vue === "atelier_pedago" ? <ModuleEquipe nom="AtelierPedagogique" props={{ user, onVoiceStudio: () => setVue("voice_studio") }} libelle="de l'atelier pédagogique"/> : null;
    return <div style={{minHeight:"100vh",background:COQUE_PREMIUM.fond,color:COQUE_PREMIUM.texte,fontFamily:SA}}>
      <div style={{position:"sticky",top:0,zIndex:50,display:"flex",alignItems:"center",gap:10,padding:"calc(env(safe-area-inset-top,0px) + 10px) 14px 10px",background:COQUE_PREMIUM.barre,borderBottom:"1px solid "+COQUE_PREMIUM.ligne}}>
        <button onClick={()=>setVue(null)} style={{background:"none",border:"none",color:COQUE_PREMIUM.or,fontSize:14,fontWeight:700,minHeight:40,fontFamily:SA}}>‹ Mon espace</button>
      </div>
      <div style={{padding:"14px 12px 40px"}}>{contenu}</div>
    </div>;
  }
  if (!Comp) return <div style={{minHeight:"100vh",background:"#faf6ef",color:"rgba(28,34,70,0.6)",padding:30,fontFamily:SA}}>Préparation de votre espace…</div>;
  return <BandeSecurite>
    <Comp prenom={user?.prenom || undefined} onDeconnexion={onLogout} onOuvrir={(k: string) => { const v = OUTILS_ASSISTANTE_VERS_VUE[k]; if (v) setVue(v); else { setInfo("Cet outil sera bientôt disponible dans votre portail."); setTimeout(()=>setInfo(""), 3000); } }}/>
    {info && <div style={{position:"fixed",left:16,right:16,bottom:22,background:"#1c2246",color:"#fff",borderRadius:14,padding:12,fontSize:13.5,zIndex:60,fontFamily:SA}}>{info}</div>}
  </BandeSecurite>;
}

// Calendrier permanent fondatrice (grille jour/semaine/mois même vide) ; la liste à compte à rebours reste accessible.
function CalendrierFondatriceWrapper({ user }: any) {
  const [Comp, setComp] = React.useState<any>(null);
  const [liste, setListe] = React.useState(false);
  React.useEffect(() => { import("../modules/calendrier/CalendrierPremium").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "CalendrierPremium")); }, []);
  return <div style={{display:"flex",flexDirection:"column",gap:12}}>
    <div style={{display:"flex",gap:6}}>{[["grille","📅 Calendrier"],["liste","⏳ Liste et comptes à rebours"]].map(([k,l])=><button key={k} onClick={()=>setListe(k==="liste")} style={{minHeight:36,padding:"6px 12px",borderRadius:99,border:"1px solid "+((liste?k==="liste":k==="grille")?COQUE_PREMIUM.or:COQUE_PREMIUM.ligne),background:(liste?k==="liste":k==="grille")?"rgba(215,192,143,0.15)":"transparent",color:COQUE_PREMIUM.texte,fontSize:12.5,fontWeight:700,fontFamily:SA}}>{l}</button>)}</div>
    {liste ? <CalendrierP1 user={user}/> : Comp ? <Comp role="fondatrice" userId={user?.id} titre="Calendrier" creation disponibilites sombre/> : <div style={{color:COQUE_PREMIUM.doux,padding:20}}>Chargement du calendrier…</div>}
  </div>;
}

function AgendaAssistante({ user }: any) {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => { import("../modules/calendrier/CalendrierPremium").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "CalendrierPremium")); }, []);
  return Comp ? <Comp role="assistante" userId={user?.id} titre="Mon agenda" disponibilites sombre/> : <div style={{color:COQUE_PREMIUM.doux,padding:20}}>Chargement…</div>;
}

// Rôle non prévu : aucun accès par défaut.
function EspaceRoleInconnu({ onLogout }: any) {
  return <div style={{minHeight:"100vh",background:COQUE_PREMIUM.fond,color:COQUE_PREMIUM.texte,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:28,textAlign:"center",fontFamily:SA}}>
    <BellaiaLogo size={56}/>
    <div style={{fontFamily:COQUE_PREMIUM.serif,fontSize:26,margin:"16px 0 8px"}}>Votre espace est en préparation</div>
    <div style={{fontSize:14,color:COQUE_PREMIUM.doux,lineHeight:1.5,maxWidth:340}}>Votre compte n'a pas encore d'espace attribué. La fondatrice vous l'ouvrira dès que vos accès seront définis.</div>
    <button onClick={onLogout} style={{marginTop:22,minHeight:44,padding:"10px 20px",borderRadius:99,border:"1px solid "+COQUE_PREMIUM.ligne,background:"transparent",color:COQUE_PREMIUM.or,fontWeight:700,fontFamily:SA}}>Se déconnecter</button>
  </div>;
}

// BSH Secret Stories — studio éditorial privé (aperçu ; simulation tant que 0129 n'est pas appliquée).
function DiagnosticConcordeLazy() {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => { import("../modules/concorde/DiagnosticConcorde").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "DiagnosticConcorde")); }, []);
  return Comp ? <Comp/> : null;
}

// BSH Edit — Bella'Secret Home Edition : espace éditorial professionnel (≠ Secret Stories, plateforme de lecture).
function BshEditWrapper({ onOuvrirAgenda }: { onOuvrirAgenda: (r: string) => void }) {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => { import("../modules/bshEdit/BshEdit").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "BshEdit")); }, []);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement de BSH Edit…</div>;
  return <div style={{margin:"0 -16px"}}><Comp onOuvrirAgenda={onOuvrirAgenda}/></div>;
}

function SecretStoriesWrapper() {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => { import("../modules/secretStories/StudioSecretStories").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "StudioSecretStories")); }, []);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement du studio Secret Stories…</div>;
  return <div style={{margin:"0 -16px"}}><Comp/></div>;
}

function ExperiencesBSHWrapper() {
  const [Comp, setComp] = React.useState(null);
  React.useEffect(() => {
    import("../modules/bshExperiences/BshExperiencesF").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "BshExperiencesF"));
  }, []);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement BSH Experiences…</div>;
  return <Comp/>;
}

// ── Wrapper Identité visuelle (logo Bellaïa, réservé fondatrice)
function IdentiteVisuelleWrapper() {
  const [Comp, setComp] = React.useState(null);
  React.useEffect(() => {
    import("../modules/identite/IdentiteVisuelleF").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "IdentiteVisuelleF"));
  }, []);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement…</div>;
  return <Comp/>;
}



function IAF({ user, bshCmds, bshProduits, aller, pagesConnues }: any) {
  const [msgs, setMsgs] = useState([{
    role: "assistant",
    content: "Bonjour Renée-Lise ✦ Je suis Bellaïa, votre assistante. Je peux analyser vos données, résumer votre activité, rédiger des messages, préparer des devis et détecter les urgences. Comment puis-je vous aider ?"
  }]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [kpis, setKpis] = useState(null);
  const [projets, setProjets] = useState([]);
  const [taches, setTaches] = useState([]);
  const [tab, setTab] = useState("chat");

  // Charger données Supabase pour contexte IA
  useEffect(() => {
    const load = async () => {
      try {
        const [fin, proj, tach] = await Promise.all([
          sbGet("v_dashboard_finances", { select:"*", order:null, limit:1 }),
          sbGet("erp_projets", { select:"id,titre,statut,priorite,avancement,univers", order:"updated_at.desc", limit:10 }),
          sbGet("erp_taches", { select:"id,titre,statut,priorite,echeance,univers", order:"echeance.asc", limit:10 }),
        ]);
        if (fin?.[0]) setKpis(fin[0]);
        if (proj) setProjets(proj);
        if (tach) setTaches(tach);
      } catch {}
    };
    load();
  }, []);

  const ACTIONS_RAPIDES = [
    { label: "📊 Brief du jour", prompt: "Génère un brief de ma journée avec les priorités et urgences en cours." },
    { label: "💰 Résumé finances", prompt: "Résume ma situation financière actuelle et les paiements en attente." },
    { label: "🎯 Projets urgents", prompt: "Quels projets et tâches sont urgents ou en retard ? Propose un plan d'action." },
    { label: "📝 Rédiger un message", prompt: "Aide-moi à rédiger un message professionnel pour un client." },
    { label: "📋 Résumé commandes", prompt: "Résume les dernières commandes BSH et leur statut." },
    { label: "⚡ Actions prioritaires", prompt: "Liste les 5 actions prioritaires que je dois faire aujourd'hui pour Bella'Studio." },
  ];

  const envoyer = async (texte?: string) => {
    const msg = texte || input.trim();
    if (!msg) return;
    setInput("");
    setLoading(true);

    const contexte = [
      "Tu es Bellaia, assistante IA de Renee-Lise Vilosa, fondatrice de Bella Studio (Sinnamary, Guyane francaise).",
      "Tu connais son ecosysteme : Bella Secret Home, Bella Odyssee, Bella Events, Bella Food, Vilo Assistance, Mo Ti-Peyi.",
      "Principe : Bellaia prepare. Renee-Lise decide. Tu proposes, resumes, rediges, analyses.",
      "Donnees actuelles :",
      (kpis ? "CA mois : "+(kpis.ca_mois||0)+"€ | Encaisse : "+(kpis.encaisse_mois||0)+"€ | En attente : "+(kpis.en_attente_pmt||0)+"€" : "Finances en chargement"),
      "Projets en cours : "+(projets.filter(p=>p.statut==="en_cours").length)+"/"+(projets.length),
      "Taches urgentes : "+(taches.filter(t=>t.priorite==="urgente"&&t.statut!=="terminé").length),
      "Commandes BSH : "+(bshCmds?.length||0)+" | Produits BSH : "+(bshProduits?.length||0),
      "Projets actifs : "+(projets.filter(p=>p.statut==="en_cours").map(p=>p.titre+" ("+(p.avancement||0)+"%)").join(", ")||"aucun"),
      "Taches urgentes : "+(taches.filter(t=>t.priorite==="urgente"&&t.statut!=="terminé").map(t=>t.titre).join(", ")||"aucune")
    ].join(" | ");

    const nouvellesMsgs = [...msgs, { role: "user", content: msg }];
    setMsgs(nouvellesMsgs);

    // L'API Anthropic exige que la conversation commence par "user" —
    // le message d'accueil ("Bonjour Renée-Lise...") est "assistant"
    // et n'a jamais vraiment été échangé : on l'enlève seulement pour
    // l'appel API (l'historique affiché à l'écran, lui, le garde).
    const premierUser = nouvellesMsgs.findIndex(m => m.role === "user");
    const msgsPourApi = premierUser >= 0 ? nouvellesMsgs.slice(premierUser) : nouvellesMsgs;

    // Niveau 1 : consultations internes sans IA payante (agenda, rendez-vous, retards, actions, commandes,
    // paiements, stocks, manuscrits, documents, échéances), avec les droits de la personne connectée.
    try {
      const interne = await consulterInterne(msg, lecteurSupabase(), new Date(), pagesConnues);
      if (interne) { setMsgs(m => [...m, { role: "assistant", content: interne.texte, actions: (interne.actions || []).filter((a: any) => !pagesConnues || pagesConnues.includes(a.page)) } as any]); setLoading(false); return; }
    } catch { /* question non interne : on tente l'IA générative ci-dessous */ }

    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: msgsPourApi,
          system: contexte,
          max_tokens: 1000,
        }),
      });
      const d = await r.json().catch(() => ({}));
      const texte = d.content?.[0]?.text || "";
      // Niveau 3 indisponible (crédit, clé, service) : explication claire + consultations internes proposées.
      const rep = !r.ok && iaIndisponible(r.status, texte) ? messageIaIndisponible(texte) : (texte || "Désolée, je n'ai pas pu répondre.");
      setMsgs(m => [...m, { role: "assistant", content: rep }]);
    } catch {
      setMsgs(m => [...m, { role: "assistant", content: "Réseau indisponible : l'assistant génératif n'a pas pu être joint.\n\n" + messageIaIndisponible() }]);
    }
    setLoading(false);
  };

  return (
    <div style={{display:"flex",flexDirection:"column",height:"calc(100vh - 120px)",fontFamily:SA}}>
      {/* Header IA */}
      <div style={{padding:"12px 14px 8px",borderBottom:"1px solid "+(B.border)}}>
        <div style={{fontSize:16,fontWeight:800,color:B.cream,fontFamily:FS}}>◎ IA Bellaïa</div>
        <div style={{fontSize:10,color:B.muted}}>Votre assistante intelligente · Données temps réel</div>
        {/* KPIs rapides */}
        {kpis && (
          <div style={{display:"flex",gap:8,marginTop:10,flexWrap:"wrap"}}>
            {[
              {l:"CA mois",v:(kpis.ca_mois||0)+"€",c:B.gold},
              {l:"En attente",v:(kpis.en_attente_pmt||0)+"€",c:"#f59e0b"},
              {l:"Projets actifs",v:projets.filter(p=>p.statut==="en_cours").length,c:B.violetL},
              {l:"Tâches urgentes",v:taches.filter(t=>t.priorite==="urgente"&&t.statut!=="terminé").length,c:"#ef4444"},
            ].map(k=>(
              <div key={k.l} style={{background:(k.c)+"15",border:"1px solid "+(k.c)+("40"),borderRadius:8,padding:"5px 10px",textAlign:"center",minWidth:70}}>
                <div style={{fontSize:14,fontWeight:700,color:k.c,fontFamily:FS}}>{k.v}</div>
                <div style={{fontSize:8,color:B.muted,marginTop:1}}>{k.l}</div>
              </div>
            ))}
          </div>
        )}
        {/* Tabs */}
        <div style={{display:"flex",gap:6,marginTop:10}}>
          {[{id:"chat",l:"💬 Chat"},
            {id:"urgences",l:"⚡ Urgences ("+(taches.filter(t=>t.priorite==="urgente"&&t.statut!=="terminé").length)+")"},
            {id:"projets",l:"🎯 Projets ("+(projets.filter(p=>p.statut==="en_cours").length)+")"},
          ].map(t=>(
            <button key={t.id} onClick={()=>setTab(t.id)}
              style={{padding:"5px 10px",borderRadius:8,border:"1px solid "+(tab===t.id?B.gold:B.border),background:tab===t.id?(B.gold+"18"):"transparent",color:tab===t.id?B.gold:B.muted,cursor:"pointer",fontSize:10,fontWeight:tab===t.id?700:400,fontFamily:SA}}>
              {t.l}
            </button>
          ))}
        </div>
      </div>

      {/* Tab : Chat */}
      {tab === "chat" && (<>
        {/* Actions rapides */}
        <div style={{padding:"10px 12px",borderBottom:"1px solid "+(B.border),display:"flex",gap:7,overflowX:"auto",flexShrink:0,WebkitOverflowScrolling:"touch"}}>
          {ACTIONS_RAPIDES.map(a=>(
            <button key={a.label} onClick={()=>envoyer(a.prompt)} disabled={loading}
              style={{padding:"6px 11px",borderRadius:20,border:"1px solid "+(B.border),background:"rgba(157,37,57,0.1)",color:B.violetL,cursor:"pointer",fontSize:10,fontWeight:600,fontFamily:SA,whiteSpace:"nowrap",flexShrink:0}}>
              {a.label}
            </button>
          ))}
        </div>

        {/* Messages */}
        <div style={{flex:1,overflowY:"auto",padding:"12px",display:"flex",flexDirection:"column",gap:10}}>
          {msgs.map((m,i)=>(
            <div key={i} style={{display:"flex",justifyContent:m.role==="user"?"flex-end":"flex-start"}}>
              <div style={{maxWidth:"82%",padding:"10px 13px",borderRadius:m.role==="user"?"14px 14px 4px 14px":"14px 14px 14px 4px",background:m.role==="user"?"linear-gradient(135deg,"+(B.violet)+",#9333ea)":"rgba(255,255,255,0.06)",border:m.role==="assistant"?"1px solid "+(B.border):"none",fontSize:12,lineHeight:1.65,color:B.cream,whiteSpace:"pre-wrap"}}>
                {m.content}
                {/* Orientation : bouton qui ouvre directement la rubrique (registre des fonctionnalités) */}
                {Array.isArray((m as any).actions) && (m as any).actions.length > 0 && aller && <div style={{display:"flex",flexDirection:"column",gap:6,marginTop:10}}>
                  {(m as any).actions.map((a: any) => <button key={a.page} data-testid={"ouvrir-"+a.page} onClick={()=>aller(a.page)} style={{minHeight:44,textAlign:"left",padding:"8px 12px",borderRadius:12,border:"1px solid rgba(201,168,76,0.5)",background:"rgba(201,168,76,0.12)",color:"#e9d6a8",fontWeight:700,fontSize:13.5,fontFamily:"inherit",cursor:"pointer"}}>{a.libelle} ›</button>)}
                </div>}
              </div>
            </div>
          ))}
          {loading && (
            <div style={{display:"flex",justifyContent:"flex-start"}}>
              <div style={{padding:"10px 14px",borderRadius:14,background:"rgba(255,255,255,0.06)",border:"1px solid "+(B.border),fontSize:12,color:B.muted}}>
                ◎ Bellaïa réfléchit…
              </div>
            </div>
          )}
        </div>

        {/* Input */}
        <div style={{padding:"10px 12px",borderTop:"1px solid "+(B.border),display:"flex",gap:8,flexShrink:0}}>
          <input value={input} onChange={e=>setInput(e.target.value)}
            onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();envoyer();}}}
            placeholder="Message à Bellaïa…"
            style={{flex:1,background:"rgba(255,255,255,0.05)",border:"1px solid "+(B.border),borderRadius:12,padding:"9px 13px",color:B.cream,fontSize:13,outline:"none",fontFamily:SA}}/>
          <button onClick={()=>envoyer()} disabled={loading||!input.trim()}
            style={{background:"linear-gradient(135deg,"+(B.violet)+",#9333ea)",border:"none",borderRadius:12,padding:"9px 14px",color:"#fff",cursor:loading||!input.trim()?"not-allowed":"pointer",fontSize:14,opacity:loading||!input.trim()?0.5:1}}>
            ➤
          </button>
        </div>
      </>)}

      {/* Tab : Urgences */}
      {tab === "urgences" && (
        <div style={{flex:1,overflowY:"auto",padding:"12px",display:"flex",flexDirection:"column",gap:8}}>
          {taches.filter(t=>t.statut!=="terminé").sort((a,b)=>{
            const p={urgente:0,haute:1,normale:2,basse:3};
            return (p[a.priorite]||2)-(p[b.priorite]||2);
          }).map(t=>(
            <div key={t.id} style={{background:"rgba(255,255,255,0.04)",border:"1px solid "+(t.priorite==="urgente"?"#ef4444":t.priorite==="haute"?"#f59e0b":B.border),borderRadius:12,padding:"10px 13px",borderLeft:"3px solid "+(t.priorite==="urgente"?"#ef4444":t.priorite==="haute"?"#f59e0b":B.violetL)}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div style={{fontSize:12,fontWeight:600,color:B.cream}}>{t.titre}</div>
                <span style={{fontSize:9,padding:"2px 7px",borderRadius:20,background:t.priorite==="urgente"?"rgba(239,68,68,0.2)":t.priorite==="haute"?"rgba(245,158,11,0.2)":"rgba(157,37,57,0.2)",color:t.priorite==="urgente"?"#ef4444":t.priorite==="haute"?"#f59e0b":B.violetL,fontWeight:700}}>
                  {t.priorite}
                </span>
              </div>
              <div style={{fontSize:10,color:B.muted,marginTop:3}}>{t.univers} · {t.echeance||"sans échéance"}</div>
            </div>
          ))}
          {taches.filter(t=>t.statut!=="terminé").length===0 && (
            <div style={{textAlign:"center",color:B.muted,fontSize:13,marginTop:40}}>✅ Aucune tâche urgente en cours</div>
          )}
        </div>
      )}

      {/* Tab : Projets */}
      {tab === "projets" && (
        <div style={{flex:1,overflowY:"auto",padding:"12px",display:"flex",flexDirection:"column",gap:8}}>
          {projets.filter(p=>p.statut==="en_cours").map(p=>(
            <div key={p.id} style={{background:"rgba(255,255,255,0.04)",border:"1px solid "+(B.border),borderRadius:12,padding:"10px 13px"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
                <div style={{fontSize:12,fontWeight:600,color:B.cream}}>{p.titre}</div>
                <span style={{fontSize:10,color:B.gold,fontWeight:700}}>{p.avancement||0}%</span>
              </div>
              <div style={{height:4,background:"rgba(255,255,255,0.07)",borderRadius:99,overflow:"hidden"}}>
                <div style={{height:"100%",width:(p.avancement||0)+"%",background:"linear-gradient(90deg,"+(B.violet)+","+(B.gold)+")",borderRadius:99}}/>
              </div>
              <div style={{fontSize:10,color:B.muted,marginTop:5}}>{p.univers} · {p.priorite}</div>
            </div>
          ))}
          {projets.filter(p=>p.statut==="en_cours").length===0 && (
            <div style={{textAlign:"center",color:B.muted,fontSize:13,marginTop:40}}>Aucun projet en cours</div>
          )}
        </div>
      )}
    </div>
  );
}


function EcranConnexion({ onConnecte }: any) {
  const [mode, setMode] = useState("login"); // "login" | "signup"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [prenom, setPrenom] = useState("");
  const [nom, setNom] = useState("");
  const [telephone, setTelephone] = useState("");
  const [dateNaissance, setDateNaissance] = useState("");
  const [loading, setLoading] = useState(false);
  const [erreur, setErreur] = useState("");
  const [succes, setSucces] = useState("");
  // Anti-robot Turnstile (affiché seulement si la clé de site publique est configurée) ; jeton à usage unique.
  const [captcha, setCaptcha] = useState<string | null>(null); const [cleCaptcha, setCleCaptcha] = useState(0);
  const verifierCaptcha = () => { const c = controleCaptcha(captchaActif(), captcha); if (c.ok === false) { setErreur(c.message); return false; } return true; };

  const connexion = async () => {
    if (!email.trim() || !password.trim()) { setErreur("Renseignez votre email et mot de passe."); return; }
    if (!verifierCaptcha()) return;
    setLoading(true); setErreur("");
    try {
      const r = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password, ...(captcha ? { captchaToken: captcha } : {}) }),
      });
      setCleCaptcha(k => k + 1);
      const d = await r.json();
      if (!r.ok) { setErreur(d.error || "Connexion échouée."); setLoading(false); return; }
      // profiles n'a pas de colonne univers/pole/module (vérifié via
      // information_schema après l'échec de la migration 0028) : pour
      // qu'une vraie hôtesse BSH connectée tombe sur HoteBSH plutôt que
      // sur l'espace générique EspaceHote, on interroge bsh_hotes
      // directement avec son propre token et on marque le user
      // côté client (univers:"bsh") — lu par le routage existant.
      if (d.user?.role === "hote" && d.session?.access_token) {
        try {
          const rH = await fetch(SB_URL+"/rest/v1/bsh_hotes?profile_id=eq."+d.user.id+"&statut=eq.active&select=id&limit=1", {
            headers: { apikey: SB_KEY, Authorization: "Bearer "+d.session.access_token },
          });
          const dH = rH.ok ? await rH.json() : [];
          if (Array.isArray(dH) && dH.length > 0) d.user.univers = "bsh";
        } catch {}
      }
      if (typeof window !== "undefined") {
        localStorage.setItem("bellaia_user", JSON.stringify(d.user));
        saveSession(d.session);
      }
      onConnecte(d.user);
    } catch { setErreur("Erreur réseau. Réessayez."); }
    setLoading(false);
  };

  const inscription = async () => {
    if (!email.trim() || !password.trim()) { setErreur("Email et mot de passe requis."); return; }
    if (!dateNaissance) { setErreur("La date de naissance est obligatoire."); return; }
    { const { evaluerMotDePasse } = await import("../lib/securiteCompte"); const v = evaluerMotDePasse(password, { email }); if (!v.ok) { setErreur("Mot de passe : " + v.erreurs.join(" ")); return; } }
    if (!verifierCaptcha()) return;
    setLoading(true); setErreur(""); setSucces("");
    try {
      const r = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(), password,
          prenom: prenom.trim(), nom: nom.trim(),
          telephone: telephone.trim(), date_naissance: dateNaissance,
          ...(captcha ? { captchaToken: captcha } : {}),
        }),
      });
      setCleCaptcha(k => k + 1);
      const d = await r.json();
      if (!r.ok) { setErreur(d.error || "Inscription échouée."); setLoading(false); return; }
      if (d.besoinConfirmation) {
        setSucces("Compte créé ! Vérifiez votre boîte mail et cliquez sur le lien de confirmation, puis connectez-vous.");
        setMode("login");
      } else {
        if (typeof window !== "undefined") {
          localStorage.setItem("bellaia_user", JSON.stringify(d.user));
          saveSession(d.session);
        }
        onConnecte(d.user);
      }
    } catch { setErreur("Erreur réseau. Réessayez."); }
    setLoading(false);
  };

  // ── Styles réutilisables locaux ────────────────────────────
  const inputStyle = {
    width:"100%", background:"rgba(250,248,245,0.96)",
    border:"1px solid rgba(200,190,220,0.35)", borderRadius:R.md,
    padding:"11px 12px 11px 38px", color:"#1a1428",
    fontSize:T.base, outline:"none", fontFamily:SA,
    boxSizing:"border-box" as const, transition:TR.fast,
  };
  const labelStyle = {
    fontSize:T.xs, fontWeight:T.w.bold, color:B.mutedL,
    letterSpacing:"0.07em", textTransform:"uppercase" as const,
    display:"block", marginBottom:5,
  };
  const iconWrap = {position:"relative" as const, width:"100%"};
  const iconPos  = {position:"absolute" as const, left:11, top:"50%", transform:"translateY(-50%)", color:"#8b7fa8", fontSize:15, pointerEvents:"none" as const};

  const [showPwd, setShowPwd] = React.useState(false);
  const [oubli, setOubli] = React.useState(false);
  const [OubliComp, setOubliComp] = React.useState<any>(null);
  React.useEffect(() => { if (oubli && !OubliComp) import("../modules/portails/SecuriteCompte").then(m => setOubliComp(() => m.MotDePasseOublie)).catch(e => rechargerSiVersionObsolete(e, "SecuriteCompte")); }, [oubli, OubliComp]);

  return (
    <div style={{
      display:"flex", flexDirection:"column", minHeight:"100vh",
      // Fond : triple halo + dégradé nuit
      background:`
        radial-gradient(ellipse 70% 50% at 15% 10%, rgba(157,37,57,0.28) 0%, transparent 60%),
        radial-gradient(ellipse 60% 40% at 85% 90%, rgba(90,20,55,0.22) 0%, transparent 55%),
        radial-gradient(ellipse 40% 30% at 60% 40%, rgba(201,168,76,0.07) 0%, transparent 50%),
        ${B.night}
      `,
      fontFamily:SA, alignItems:"center", justifyContent:"center",
      padding:"24px 20px", overflowY:"auto",
    }}>

      {/* ── Particules dorées décoratives ── */}
      <div style={{position:"fixed",inset:0,pointerEvents:"none",zIndex:0,overflow:"hidden"}}>
        {[
          {top:"8%", left:"12%", s:3, op:0.35},  {top:"18%", right:"8%",  s:2, op:0.25},
          {top:"35%", left:"5%",  s:2, op:0.2},   {top:"60%", right:"12%", s:3, op:0.3},
          {top:"75%", left:"20%", s:2, op:0.2},   {top:"88%", right:"25%", s:2, op:0.25},
          {top:"45%", left:"88%", s:3, op:0.2},   {top:"25%", left:"75%",  s:2, op:0.15},
        ].map((p, i) => (
          <div key={i} style={{
            position:"absolute", width:p.s, height:p.s, borderRadius:"50%",
            background:B.gold, opacity:p.op,
            top:p.top, left:(p as any).left, right:(p as any).right,
            animation:`ds-pulse ${2.5 + i * 0.4}s ease-in-out infinite`,
            animationDelay:`${i * 0.3}s`,
          }}/>
        ))}
      </div>

      <div style={{position:"relative",zIndex:1,width:"100%",maxWidth:360,animation:"ds-fadein 0.5s ease both"}}>

        {/* ── Logo + identité ── */}
        <div style={{textAlign:"center",marginBottom:32}}>
          {/* Halo derrière le logo */}
          <div style={{position:"relative",display:"inline-block",marginBottom:16}}>
            <div style={{
              position:"absolute",inset:"-12px",borderRadius:"50%",
              background:"radial-gradient(circle, rgba(157,37,57,0.35) 0%, transparent 70%)",
              animation:"ds-pulse 3s ease-in-out infinite",
            }}/>
            <div style={{position:"relative",zIndex:1,boxShadow:`0 8px 32px rgba(157,37,57,0.45), 0 2px 8px rgba(0,0,0,0.4)`,borderRadius:"50%"}}>
              <BellaiaLogo size={92}/>
            </div>
          </div>

          <div style={{fontFamily:FS,fontSize:30,fontWeight:900,color:B.cream,letterSpacing:"-0.03em",marginBottom:3}}>Bellaïa</div>
          <div style={{fontSize:11,color:B.muted,letterSpacing:"0.2em",textTransform:"uppercase",marginBottom:8}}>Bella'Studio Hub</div>
          <div style={{fontSize:T.sm,color:B.mutedL,fontStyle:"italic",lineHeight:1.5}}>
            Bonjour, je suis Bellaïa.<br/>
            <span style={{color:B.violetL}}>Votre assistante intelligente.</span>
          </div>
        </div>

        {/* ── Carte principale — formulaire ── */}
        <div style={{
          background:"rgba(43,20,33,0.75)",
          backdropFilter:"blur(20px)", WebkitBackdropFilter:"blur(20px)",
          border:"1px solid rgba(157,37,57,0.25)",
          borderRadius:R["2xl"], padding:"28px 24px",
          boxShadow:"0 24px 64px rgba(0,0,0,0.5), 0 1px 0 rgba(255,255,255,0.06) inset",
        }}>
          {/* Onglets login / signup */}
          <div style={{display:"flex",background:B.night,borderRadius:R.md,padding:3,marginBottom:24,border:"1px solid "+B.border}}>
            {(["login","signup"] as const).map(m => (
              <button key={m} onClick={()=>{setMode(m);setErreur("");setSucces("");}}
                style={{flex:1,padding:"8px 0",borderRadius:7,border:"none",cursor:"pointer",fontFamily:SA,fontSize:T.sm,fontWeight:T.w.bold,transition:TR.base,
                  background:mode===m?"linear-gradient(135deg,"+B.violet+","+B.violetD+")":"transparent",
                  color:mode===m?"#fff":B.muted,
                  boxShadow:mode===m?"0 2px 8px rgba(157,37,57,0.3)":"none",
                }}>
                {m==="login" ? "Connexion" : "Créer un compte"}
              </button>
            ))}
          </div>

          {/* Messages ── */}
          {erreur && (
            <div style={{display:"flex",gap:8,alignItems:"flex-start",background:"rgba(248,113,113,0.1)",border:"1px solid rgba(248,113,113,0.25)",borderRadius:R.md,padding:"10px 13px",marginBottom:16}}>
              <span style={{flexShrink:0,fontSize:14}}>⚠️</span>
              <span style={{fontSize:T.sm,color:B.danger,lineHeight:1.5}}>{erreur}</span>
            </div>
          )}
          {succes && (
            <div style={{display:"flex",gap:8,alignItems:"flex-start",background:"rgba(110,231,160,0.1)",border:"1px solid rgba(110,231,160,0.25)",borderRadius:R.md,padding:"10px 13px",marginBottom:16}}>
              <span style={{flexShrink:0,fontSize:14}}>✅</span>
              <span style={{fontSize:T.sm,color:B.success,lineHeight:1.5}}>{succes}</span>
            </div>
          )}

          {/* Champs inscription */}
          {mode==="signup" && (
            <>
              <div style={{display:"flex",gap:10,marginBottom:14}}>
                {([["prenom","Prénom",prenom,setPrenom],["nom","Nom",nom,setNom]] as any[]).map(([k,lbl,val,set])=>(
                  <div key={k} style={{flex:1}}>
                    <label style={labelStyle}>{lbl}</label>
                    <input value={val} onChange={(e:any)=>set(e.target.value)} placeholder={lbl}
                      style={{...inputStyle,paddingLeft:12}}/>
                  </div>
                ))}
              </div>
              <div style={{marginBottom:14}}>
                <label style={labelStyle}>📱 Téléphone</label>
                <div style={iconWrap}>
                  <span style={iconPos}>📱</span>
                  <input type="tel" value={telephone} onChange={e=>setTelephone(e.target.value)}
                    placeholder="+594 694 ..." style={inputStyle}/>
                </div>
              </div>
              <div style={{marginBottom:14}}>
                <label style={labelStyle}>🎂 Date de naissance *</label>
                <input type="date" value={dateNaissance} onChange={e=>setDateNaissance(e.target.value)}
                  style={{...inputStyle,paddingLeft:12,colorScheme:"dark"}}/>
                <p style={{fontSize:T.xs,color:B.muted,marginTop:4,lineHeight:1.5}}>Obligatoire — certains espaces sont réservés aux majeurs.</p>
              </div>
            </>
          )}

          {/* Email */}
          <div style={{marginBottom:14}}>
            <label style={labelStyle}>📧 Email</label>
            <div style={iconWrap}>
              <span style={iconPos}>📧</span>
              <input type="email" value={email} onChange={e=>setEmail(e.target.value)}
                onKeyDown={e=>e.key==="Enter"&&(mode==="login"?connexion():inscription())}
                placeholder="votre@email.com" style={inputStyle}/>
            </div>
          </div>

          {/* Mot de passe */}
          <div style={{marginBottom:24}}>
            <label style={labelStyle}>🔒 Mot de passe</label>
            <div style={{...iconWrap,display:"flex",alignItems:"center"}}>
              <span style={iconPos}>🔒</span>
              <input type={showPwd?"text":"password"} value={password}
                onChange={e=>setPassword(e.target.value)}
                onKeyDown={e=>e.key==="Enter"&&(mode==="login"?connexion():inscription())}
                placeholder="••••••••" style={{...inputStyle,paddingRight:40}}/>
              <button onClick={()=>setShowPwd(v=>!v)}
                style={{position:"absolute",right:10,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",color:"#8b7fa8",fontSize:15,padding:4}}>
                {showPwd?"👁":"👁‍🗨"}
              </button>
            </div>
          </div>

          {/* Bouton principal */}
          <CaptchaTurnstile key={mode} cle={cleCaptcha} onJeton={setCaptcha}/>
          <button data-test="auth-valider" onClick={mode==="login"?connexion:inscription} disabled={loading}
            style={{
              width:"100%",border:"none",borderRadius:R.md,padding:"13px",
              background:loading?"rgba(157,37,57,0.4)":`linear-gradient(135deg, ${B.violet} 0%, ${B.violetD} 100%)`,
              color:"#fff",fontWeight:T.w.bold,fontSize:T.md,
              cursor:loading?"not-allowed":"pointer",fontFamily:SA,
              boxShadow:loading?"none":"0 4px 20px rgba(157,37,57,0.45), inset 0 1px 0 rgba(255,255,255,0.15)",
              transition:TR.base,position:"relative",overflow:"hidden",
            }}>
            {loading ? (
              <span style={{display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
                <span style={{width:14,height:14,border:"2px solid rgba(255,255,255,0.3)",borderTopColor:"#fff",borderRadius:"50%",display:"inline-block",animation:"ds-spin 0.7s linear infinite"}}/>
                {mode==="login"?"Connexion en cours…":"Création du compte…"}
              </span>
            ) : (
              <span style={{display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
                {mode==="login"?"Se connecter ➡":"Créer mon compte ➡"}
              </span>
            )}
          </button>

          {mode==="login" && <div style={{textAlign:"center",marginTop:12}}>
            <button type="button" onClick={()=>setOubli(true)} style={{background:"none",border:"none",color:B.gold,fontSize:T.sm,fontFamily:SA,textDecoration:"underline",textUnderlineOffset:2,cursor:"pointer",minHeight:44}}>Mot de passe oublié ?</button>
            {" · "}
            {/* Diagnostic accessible AVANT connexion : version, environnement, base, mises à jour, cache */}
            <button type="button" data-testid="connexion-diagnostic" onClick={()=>window.dispatchEvent(new Event("bellaia-ouvrir-diagnostic"))} style={{background:"none",border:"none",color:B.muted,fontSize:T.sm,fontFamily:SA,textDecoration:"underline",textUnderlineOffset:2,cursor:"pointer",minHeight:44}}>Diagnostic</button>
          </div>}
          {mode==="login" && ENVIRONNEMENT !== "production" && <div role="note" data-testid="connexion-avertissement-test" style={{marginTop:10,padding:"10px 12px",borderRadius:12,background:"rgba(29,74,122,0.35)",border:"1px solid #3b7bc4",color:"#f4f0e8",fontSize:T.sm,lineHeight:1.5,fontFamily:SA}}>
            Version de <b>test</b> : vos identifiants habituels n'y fonctionnent pas. Application officielle : <a href={URL_PRODUCTION} style={{color:"#9cc8ff",fontWeight:700}}>{URL_PRODUCTION.replace(/^https:\/\//,"")}</a>
          </div>}
          {oubli && OubliComp && <div style={{marginTop:12}}><OubliComp onFermer={()=>setOubli(false)}/></div>}
          {/* Switch mode */}
          <p style={{textAlign:"center",marginTop:18,fontSize:T.sm,color:B.muted,lineHeight:1.5}}>
            {mode==="login" ? (
              <>Pas encore de compte ?{" "}
                <span onClick={()=>{setMode("signup");setErreur("");setSucces("");}}
                  style={{color:B.gold,fontWeight:T.w.bold,cursor:"pointer",textDecoration:"underline",textUnderlineOffset:2}}>
                  Créer un compte
                </span>
              </>
            ) : (
              <>Déjà inscrite ?{" "}
                <span onClick={()=>{setMode("login");setErreur("");setSucces("");}}
                  style={{color:B.gold,fontWeight:T.w.bold,cursor:"pointer",textDecoration:"underline",textUnderlineOffset:2}}>
                  Se connecter
                </span>
              </>
            )}
          </p>
        </div>

        {/* ── Carte accès WhatsApp ── */}
        <div style={{
          marginTop:14,
          background:"rgba(201,168,76,0.06)",
          backdropFilter:"blur(12px)", WebkitBackdropFilter:"blur(12px)",
          border:"1px solid rgba(201,168,76,0.2)",
          borderRadius:R.xl, padding:"16px 20px",
        }}>
          <p style={{fontSize:T.sm,color:B.muted,marginBottom:12,lineHeight:1.6,textAlign:"center"}}>
            Pas encore de compte ? Contactez la fondatrice pour un accès.
          </p>
          <button onClick={()=>window.open(WA("Bonjour, je souhaite accéder à la plateforme Bellaïa / Bella'Studio."),"_blank")}
            style={{
              width:"100%",background:"transparent",
              border:"1px solid rgba(201,168,76,0.35)",borderRadius:R.md,
              padding:"11px",color:B.gold,fontWeight:T.w.bold,fontSize:T.sm,
              cursor:"pointer",fontFamily:SA,transition:TR.base,
              display:"flex",alignItems:"center",justifyContent:"center",gap:8,
            }}>
            💬 Demander un accès via WhatsApp
          </button>
        </div>

        {/* ── Footer ── */}
        <p style={{textAlign:"center",marginTop:20,fontSize:T.xs,color:"rgba(139,127,168,0.5)"}}>
          Bella'Studio · {ENV.VILLE}, {ENV.PAYS}
        </p>
        {/* BUILD_VERSION masqué en production — visible uniquement en dev */}
        {process.env.NODE_ENV !== "production" && (
          <p style={{textAlign:"center",fontSize:"9px",color:"rgba(201,168,76,0.3)",letterSpacing:"0.08em",marginTop:4}}>{BUILD_VERSION}</p>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// PORTAIL CLIENT CONNECTÉ — données isolées par user_id
// ═══════════════════════════════════════════════════════════
function PortailClient({ user, produits, evenements, onLogout, onNewCommande, initialUnivers = null, onRetourAccueil = null }: any) {
  const [activeUnivers, setActiveUnivers] = useState<string|null>(initialUnivers);
  // Ouvert depuis l'accueil client premium : le retour y ramène ; sinon retour à la liste des univers
  const fermerUnivers = () => { if (initialUnivers && onRetourAccueil) onRetourAccueil(); else setActiveUnivers(null); };
  useRetourNavigateur(!!activeUnivers, fermerUnivers, "univers-client");
  // Ouvert depuis l'accueil premium sur un univers : le retour de l'univers ramène à l'accueil premium.
  useEffect(() => { if (onRetourAccueil && initialUnivers && activeUnivers === null) onRetourAccueil(); }, [activeUnivers]);
  const [autresUniversOuvert, setAutresUniversOuvert] = useState(false);
  const [mesCommandes, setMesCommandes]     = useState<any[]>([]);
  const [mesNotifs, setMesNotifs]           = useState<any[]>([]);
  const [mesDocs, setMesDocs]               = useState<any[]>([]);
  const [loadingData, setLoadingData]       = useState(true);
  const [notifsOuvert, setNotifsOuvert]     = useState(false);

  // Univers disponibles — déclaré ICI pour éviter le bug "used before declare"
  const UNIVERS_CLIENT = [
    {id:"bsh",  nom:"Bella'Secret Home",    tag:"Lingerie & Boutique",     ico:"✦",  acc:"#6B1A2B"},
    {id:"bo",   nom:"Bella'Odyssée",        tag:"Beauté & Rendez-vous",    ico:"💅", acc:"#3730a3"},
    {id:"bev",  nom:"Bella'Events",         tag:"Événements & Soirées",    ico:"✨", acc:"#065f46"},
    {id:"bfd",  nom:"Bella'Food",           tag:"Traiteur & Menus",        ico:"🍃", acc:"#15803d"},
    {id:"vilo", nom:"Vilo'Assistance",      tag:"Assistance Administrative",ico:"📋", acc:"#1d4ed8"},
    {id:"bse",  nom:"Bella'Studio Éditions",tag:"Ebooks & Formations",    ico:"📚", acc:"#92400e"},
    {id:"mtp",  nom:"Mo Ti-Péyi",           tag:"Livres jeunesse Guyane",  ico:"🌺", acc:"#7e22ce"},
  ];

  // Charger les données réelles du client depuis Supabase
  useEffect(() => {
    const charger = async () => {
      setLoadingData(true);
      try {
        const token  = typeof window !== "undefined" ? localStorage.getItem("bellaia_token") : null;
        const apiKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
        const sbUrl  = process.env.NEXT_PUBLIC_SUPABASE_URL!;
        if (!token || !user?.id) return;
        const h = { "Authorization": `Bearer ${token}`, "apikey": apiKey, "Content-Type": "application/json" };

        // Paiements du client (vraie table)
        const r1 = await fetch(`${sbUrl}/rest/v1/bellaia_paiements?client_id=eq.${user.id}&order=created_at.desc&limit=10`, { headers: h });
        if (r1.ok) setMesCommandes(await r1.json());

        // Notifications non lues
        const r2 = await fetch(`${sbUrl}/rest/v1/bellaia_notifications?user_id=eq.${user.id}&lu=eq.false&order=created_at.desc&limit=5`, { headers: h });
        if (r2.ok) setMesNotifs(await r2.json());

        // Demandes de documents
        const r3 = await fetch(`${sbUrl}/rest/v1/doc_requests?destinataire_id=eq.${user.id}&order=created_at.desc&limit=5`, { headers: h });
        if (r3.ok) setMesDocs(await r3.json());
      } catch(e) { console.error("[PortailClient] chargement:", e); }
      finally { setLoadingData(false); }
    };
    charger();
  }, [user?.id]);

  // Demande explicite de Renée-Lise : les notifications ne doivent pas
  // juste s'afficher et rester là indéfiniment — une fois traitée, elle
  // disparaît du bandeau (lu=true côté serveur, retirée de la liste
  // locale immédiatement pour un retour visuel instantané).
  const marquerNotifTraitee = async (n: any) => {
    setMesNotifs(ls => ls.filter(x => x.id !== n.id));
    try {
      const token  = typeof window !== "undefined" ? localStorage.getItem("bellaia_token") : null;
      const apiKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
      const sbUrl  = process.env.NEXT_PUBLIC_SUPABASE_URL!;
      if (!token) return;
      await fetch(`${sbUrl}/rest/v1/bellaia_notifications?id=eq.${n.id}`, {
        method: "PATCH",
        headers: { "Authorization": `Bearer ${token}`, "apikey": apiKey, "Content-Type": "application/json", "Prefer": "return=minimal" },
        body: JSON.stringify({ lu: true }),
      });
    } catch(e) { console.error("[PortailClient] marquerNotifTraitee:", e); }
  };

  // ── Garde RBAC : bloque TOUT module non autorisé (mineur, accès direct URL inclus)
  if (activeUnivers && !moduleAutorise(activeUnivers, user)) {
    const uObj = UNIVERS_CLIENT.find(u => u.id === activeUnivers);
    return (
      <div style={{minHeight:"100vh",background:"#0d0b12",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:24,textAlign:"center"}}>
        <div style={{fontSize:48,marginBottom:16}}>🔒</div>
        <div style={{fontSize:18,fontWeight:700,color:"#e8dcc8",marginBottom:8,fontFamily:"Georgia,serif"}}>Accès restreint</div>
        <div style={{fontSize:13,color:"#9a8fa5",marginBottom:8,maxWidth:320,lineHeight:1.6}}>{MSG_MODULE_MINEUR}</div>
        {uObj && <div style={{fontSize:12,color:"#7a7088",marginBottom:24}}>{uObj.ico} {uObj.nom}</div>}
        <button onClick={() => setActiveUnivers(null)} style={{background:"rgba(255,255,255,0.08)",border:"1px solid rgba(255,255,255,0.15)",borderRadius:10,padding:"10px 20px",color:"#e8dcc8",fontSize:13,cursor:"pointer"}}>← Retour au portail</button>
      </div>
    );
  }
  if (activeUnivers === "bsh") return <ClientBSH produits={produits} evenements={evenements} onBack={fermerUnivers} onNewCommande={onNewCommande} user={user}/>;
  if (activeUnivers === "bo")  return <ClientOdyssee user={user} rdvs={[]} onBack={fermerUnivers}/>;
  if (activeUnivers === "bev") return <ClientEvents onBack={fermerUnivers} onNewCommande={onNewCommande}/>;
  if (activeUnivers === "bfd")   return <ClientFood user={user} onBack={fermerUnivers}/>;
  if (activeUnivers === "vilo")  return <ClientVilo user={user} onBack={fermerUnivers}/>;
  if (activeUnivers === "bse")   return <ClientEditions user={user} onBack={fermerUnivers}/>;
  if (activeUnivers === "mtp")   return <ClientMoTiPeyi user={user} onBack={fermerUnivers}/>;
  if (activeUnivers)           return <PlaceholderUnivers univers={activeUnivers} onBack={fermerUnivers}/>;

  return (
    <div style={{display:"flex",flexDirection:"column",height:"100dvh",paddingTop:"var(--bellaia-haut, env(safe-area-inset-top, 0px))",paddingBottom:"var(--bellaia-bas, env(safe-area-inset-bottom, 0px))",boxSizing:"border-box",background:B.night,fontFamily:SA,color:B.cream}}>
      {/* Header client */}
      <div style={{padding:"12px 16px",borderBottom:"1px solid "+(B.border),display:"flex",justifyContent:"space-between",alignItems:"center",background:B.deep,flexShrink:0}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <BellaiaLogo size={34}/>
          <div>
            <div style={{fontSize:13,fontWeight:800,color:B.cream,fontFamily:FS}}>Bella'Studio</div>
            <div style={{fontSize:9,color:B.muted,letterSpacing:"0.08em"}}>{[user.prenom,user.nom].filter(Boolean).join(" ")||user.email}</div>
          </div>
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center"}}>
          {mesNotifs.length > 0 && (
            <span style={{background:B.violet,color:"#fff",borderRadius:R.full,minWidth:18,height:18,
              fontSize:9,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center",padding:"0 5px"}}>
              {mesNotifs.length}
            </span>
          )}
          <button onClick={onLogout} style={{background:"none",border:"1px solid "+(B.border),borderRadius:8,padding:"4px 10px",color:B.muted,cursor:"pointer",fontSize:10,fontFamily:SA}}>Déconnexion</button>
        </div>
      </div>

      <div style={{flex:1,overflowY:"auto",padding:"16px 14px 24px"}}>
        {/* Logo + Bonjour */}
        <div style={{marginBottom:18,textAlign:"center"}}>
          <div style={{marginBottom:14}}><BellaiaLogo size={128} style={{margin:"0 auto"}}/></div>
          <div style={{fontFamily:FS,fontSize:20,fontWeight:800,color:B.cream,marginBottom:4}}>
            Bonjour{user.prenom ? ", "+(user.prenom) : user.nom ? ", "+(user.nom.split(" ")[0]) : ""} ✦
          </div>
          <div style={{fontSize:12,color:B.muted}}>Bienvenue dans votre espace Bella'Studio</div>
        </div>

        {/* Notifications — centralisées sous un seul bandeau repliable
            (demande explicite : regroupées, pas éparpillées à chaque
            visite) et traitables une par une plutôt que figées là. */}
        {mesNotifs.length > 0 && (
          <div style={{marginBottom:16,background:"rgba(157,37,57,0.08)",border:"1px solid rgba(157,37,57,0.25)",borderRadius:R.md,overflow:"hidden"}}>
            <button onClick={()=>setNotifsOuvert(o=>!o)}
              style={{width:"100%",background:"none",border:"none",padding:"10px 13px",display:"flex",alignItems:"center",gap:8,cursor:"pointer",textAlign:"left"}}>
              <span style={{fontSize:14,flexShrink:0}}>🔔</span>
              <span style={{fontSize:12,fontWeight:700,color:B.cream,flex:1}}>
                {mesNotifs.length} notification{mesNotifs.length>1?"s":""} à traiter
              </span>
              <span style={{fontSize:11,color:B.muted}}>{notifsOuvert ? "▲ Réduire" : "▼ Voir"}</span>
            </button>
            {notifsOuvert && (
              <div style={{padding:"0 13px 11px"}}>
                {mesNotifs.map((n:any) => (
                  <div key={n.id} style={{background:"rgba(0,0,0,0.15)",borderRadius:10,padding:"9px 11px",marginBottom:6,display:"flex",gap:8,alignItems:"flex-start",justifyContent:"space-between"}}>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontSize:12,fontWeight:700,color:B.cream}}>{n.titre}</div>
                      {n.contenu && <div style={{fontSize:11,color:B.muted,marginTop:2}}>{n.contenu}</div>}
                    </div>
                    <button onClick={()=>marquerNotifTraitee(n)}
                      style={{flexShrink:0,background:"rgba(255,255,255,0.07)",border:"1px solid "+B.border,borderRadius:8,padding:"5px 9px",color:B.muted,cursor:"pointer",fontSize:10,fontFamily:SA}}>
                      ✓ Traité
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Mes paiements / commandes récents */}
        {mesCommandes.length > 0 && (
          <div style={{marginBottom:18}}>
            <div style={{fontSize:12,fontWeight:800,color:B.cream,marginBottom:10,textTransform:"uppercase",letterSpacing:"0.06em"}}>Mes paiements</div>
            {mesCommandes.slice(0,3).map((c:any) => (
              <div key={c.id} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:R.lg,padding:"10px 13px",marginBottom:6}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <div>
                    <div style={{fontSize:11,color:B.gold,fontWeight:700,marginBottom:2}}>{c.reference}</div>
                    <div style={{fontSize:12,color:B.cream}}>{c.motif || c.module || "Paiement"}</div>
                  </div>
                  <div style={{textAlign:"right"}}>
                    <div style={{fontSize:13,fontWeight:700,color:B.gold}}>{c.montant_total ? c.montant_total+"€" : "—"}</div>
                    <Bdg s={c.statut}/>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Documents en attente */}
        {mesDocs.filter((d:any) => d.statut === "demande" || d.statut === "en_attente").length > 0 && (
          <div style={{marginBottom:18}}>
            <div style={{fontSize:12,fontWeight:800,color:B.cream,marginBottom:10,textTransform:"uppercase",letterSpacing:"0.06em"}}>Documents à fournir</div>
            {mesDocs.filter((d:any) => d.statut === "demande" || d.statut === "en_attente").map((d:any) => (
              <div key={d.id} style={{background:"rgba(251,191,36,0.06)",border:"1px solid rgba(251,191,36,0.2)",
                borderRadius:R.md,padding:"9px 13px",marginBottom:6,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div>
                  <div style={{fontSize:12,color:B.cream,fontWeight:600}}>📄 {d.titre}</div>
                  {d.date_echeance && <div style={{fontSize:10,color:B.warning}}>⏳ Avant le {new Date(d.date_echeance).toLocaleDateString("fr-FR")}</div>}
                </div>
                <Bdg s={d.statut}/>
              </div>
            ))}
          </div>
        )}

        {/* Univers — BSH mis en avant, le reste replié sous "Autres univers"
            (demande explicite : priorité à BSH côté client, les autres
            univers présentés comme une extension optionnelle plutôt que
            des options à égalité). */}
        {(() => {
          const bsh = UNIVERS_CLIENT.find(u => u.id === "bsh")!;
          const autres = UNIVERS_CLIENT.filter(u => u.id !== "bsh");
          const verrouBsh = !moduleAutorise(bsh.id, user);
          return (
            <>
              <button onClick={() => verrouBsh ? alert(MSG_MODULE_MINEUR) : setActiveUnivers(bsh.id)}
                style={{
                  background: B.card,
                  borderTop: "1px solid "+B.border, borderRight: "1px solid "+B.border, borderBottom: "1px solid "+B.border,
                  borderLeft: verrouBsh ? "1px solid "+B.border : `3px solid ${bsh.acc}`,
                  borderRadius: 16, padding: "20px 18px", cursor: "pointer", textAlign: "left",
                  fontFamily: SA, width: "100%", opacity: verrouBsh ? 0.5 : 1, marginBottom: 14,
                  display: "block",
                }}>
                <div style={{ fontSize: 9, letterSpacing: "0.12em", color: B.muted, textTransform: "uppercase", marginBottom: 8 }}>
                  Votre univers
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <div style={{ fontSize: 30 }}>{verrouBsh ? "🔒" : bsh.ico}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 17, fontWeight: 800, color: B.cream, fontFamily: FS, marginBottom: 3 }}>{bsh.nom}</div>
                    <div style={{ fontSize: 12, color: B.muted }}>{verrouBsh ? "Réservé aux majeurs" : bsh.tag}</div>
                  </div>
                  <span style={{ color: verrouBsh ? B.muted : bsh.acc, fontSize: 20 }}>{verrouBsh ? "🔒" : "›"}</span>
                </div>
              </button>

              <button onClick={() => setAutresUniversOuvert(o => !o)}
                style={{ background: "none", border: "none", cursor: "pointer", padding: "6px 2px",
                  display: "flex", alignItems: "center", gap: 6, marginBottom: 10, fontFamily: SA }}>
                <span style={{ fontSize: 11, color: B.muted, fontWeight: 700 }}>
                  {autresUniversOuvert ? "▾" : "▸"} Autres univers Bella'Studio
                </span>
                <span style={{ fontSize: 9, color: "rgba(255,255,255,0.3)" }}>({autres.length})</span>
              </button>

              {autresUniversOuvert && (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {autres.map(u => {
                    const verrou = !moduleAutorise(u.id, user);
                    return (
                    <button key={u.id} onClick={() => verrou ? alert(MSG_MODULE_MINEUR) : setActiveUnivers(u.id)} style={{background:B.card,borderTop:"1px solid "+B.border,borderRight:"1px solid "+B.border,borderBottom:"1px solid "+B.border,borderLeft:verrou?"1px solid "+B.border:"3px solid "+(u.acc),borderRadius:14,padding:"14px 16px",cursor:"pointer",textAlign:"left",fontFamily:SA,width:"100%",opacity:verrou?0.5:1}}>
                      <div style={{display:"flex",alignItems:"center",gap:12}}>
                        <div style={{width:40,height:40,borderRadius:11,background:verrou?"rgba(255,255,255,0.06)":(u.acc)+"20",border:verrou?"1px solid rgba(255,255,255,0.1)":"1px solid "+(u.acc)+"40",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0,filter:verrou?"grayscale(1)":"none"}}>{verrou?"🔒":u.ico}</div>
                        <div style={{flex:1}}>
                          <div style={{fontSize:13,fontWeight:800,color:verrou?B.muted:B.cream,fontFamily:FS,marginBottom:2}}>{u.nom}</div>
                          <div style={{fontSize:11,color:B.muted}}>{verrou?"Réservé aux majeurs":u.tag}</div>
                        </div>
                        <span style={{color:verrou?B.muted:(u.acc),fontSize:18}}>{verrou?"🔒":"›"}</span>
                      </div>
                    </button>
                  );})}
                </div>
              )}
            </>
          );
        })()}

        {/* Contact */}
        <div style={{marginTop:16,background:B.surface,border:"1px solid "+(B.border),borderRadius:12,padding:"12px 14px",textAlign:"center"}}>
          <div style={{fontSize:11,color:B.muted,marginBottom:8}}>Une question ? Contactez-nous</div>
          <div style={{display:"flex",flexDirection:"column",gap:7}}>
            <button
              onClick={()=>{
                // Ouvre la messagerie interne via l'événement global
                window.dispatchEvent(new CustomEvent('bellaiaOpenMessaging', { detail:{ userId: user?.id } }));
              }}
              style={{background:"transparent",border:"1px solid rgba(157,37,57,0.4)",
                borderRadius:9,padding:"8px 16px",color:"#d03952",fontWeight:700,
                fontSize:11,cursor:"pointer",fontFamily:SA}}>
              💬 Envoyer un message
            </button>
            <button onClick={()=>window.open(WA(),"_blank")}
              style={{background:"none",border:"none",color:"rgba(201,168,76,0.4)",
                fontSize:10,cursor:"pointer",fontFamily:SA,textDecoration:"underline"}}>
              Ou via WhatsApp ↗
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// ESPACE HÔTE — données isolées par user_id
// ═══════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════
// HoteOdyssee — Espace Talent / Technicienne beauté
// Planning · Missions · Contrats · Paiements · Documents
// ═══════════════════════════════════════════════════════════
function HoteOdyssee({ user, onBack }: any) {
  const [onglet, setOnglet] = React.useState("planning");
  const [missions, setMissions] = React.useState([]);
  const [loading,  setLoading]  = React.useState(false);
  const [source,   setSource]   = React.useState("local");

  const BO_ACC = "#9b59b6";

  React.useEffect(() => {
    let actif = true;
    const charger = async () => {
      if (!SB_URL || !user) return;
      setLoading(true);
      try {
        const token = await getTokenAsync();
        const nom   = [user?.prenom, user?.nom].filter(Boolean).join(" ");
        const r = await fetch(
          SB_URL+"/rest/v1/bellaia_commandes?bu=eq.ODYSSEE&order=date_livraison.asc&limit=50",
          { headers:{ apikey:SB_KEY, Authorization:"Bearer "+token } }
        );
        const d = r.ok ? await r.json() : [];
        if (actif) {
          setMissions(Array.isArray(d) ? d : []);
          if (d.length > 0) setSource("supabase");
        }
      } catch(e) { console.warn("[HoteOdyssee]", e.message); }
      finally { if (actif) setLoading(false); }
    };
    charger();
    return () => { actif = false; };
  }, [user]);

  const fmtDt  = (s) => { try { return new Date(s).toLocaleDateString("fr-FR",{day:"2-digit",month:"short",year:"numeric"}); } catch { return s||""; } };
  const colSt  = (s) => ({BROUILLON:"#60a5fa",COMMANDE:"#22c55e",PRODUCTION:"#fb923c",PRET:"#a855f7",LIVRE:"#16a34a",ANNULE:"#f87171"})[s]||"rgba(255,255,255,0.4)";

  const ONGLETS = [
    {id:"planning",  ico:"📅", l:"Planning"},
    {id:"missions",  ico:"🎯", l:"Missions"},
    {id:"contrats",  ico:"📝", l:"Contrats"},
    {id:"paiements", ico:"💰", l:"Paiements"},
    {id:"documents", ico:"📁", l:"Documents"},
  ];

  const imprimerFicheMission = (m) => {
    const lignes = m.lignes ? (typeof m.lignes==="string"?JSON.parse(m.lignes):m.lignes) : [];
    const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><title>Fiche Mission ${m.reference||""}</title>
<style>body{font-family:Arial,sans-serif;padding:28px;max-width:640px;margin:0 auto;color:#111;font-size:13px}
h1{color:#9b59b6;font-size:18px;border-bottom:2px solid #9b59b6;padding-bottom:6px}
@media print{button{display:none}}</style></head><body>
<h1>💅 Bella'Odyssée — Fiche Mission</h1>
<p><strong>Référence :</strong> ${m.reference||"—"}</p>
<p><strong>Client :</strong> ${m.client_nom||"—"}</p>
<p><strong>Date :</strong> ${fmtDt(m.date_livraison||m.date_commande||"")}</p>
${lignes.length>0?"<p><strong>Prestation :</strong> "+lignes.map(l=>l.libelle).join(", ")+"</p>":""}
<p><strong>Total :</strong> <strong style="color:#9b59b6">${m.total?Number(m.total).toFixed(2)+"€":"Sur devis"}</strong></p>
<p style="margin-top:20px;color:#6b7280;font-size:11px">Bella'Odyssée · Bella'Studio · Sinnamary, Guyane</p>
</body></html>`;
    const w = window.open("","_blank");
    if(w){w.document.write(html);w.document.close();setTimeout(()=>w.print(),400);}
    // GED auto-save
    gedAutoSave({titre:"Fiche mission "+(m.reference||""), module:"ODYSSEE", categorie:"fiche_mission",
      reference:m.reference, clientNom:m.client_nom, entiteId:m.id, entiteTable:"bellaia_commandes"
    }).catch(e=>console.warn("[GED]",e.message));
  };

  const missionsPlanning = missions.filter(m => ["COMMANDE","PRODUCTION","PRET"].includes(m.statut))
    .sort((a,b) => (a.date_livraison||"") < (b.date_livraison||"") ? -1 : 1);
  const missionsTerminees = missions.filter(m => ["LIVRE","CLOTURE"].includes(m.statut));

  return (
    <div style={{display:"flex",flexDirection:"column",height:"100dvh",paddingTop:"var(--bellaia-haut, env(safe-area-inset-top, 0px))",paddingBottom:"var(--bellaia-bas, env(safe-area-inset-bottom, 0px))",boxSizing:"border-box",background:"radial-gradient(ellipse at 20% 0%,#1a0a1e,#07050a 65%)",fontFamily:SA,color:"rgba(245,240,232,0.95)"}}>
      <div style={{padding:"10px 14px",borderBottom:"1px solid rgba(155,89,182,0.2)",display:"flex",justifyContent:"space-between",alignItems:"center",background:"rgba(0,0,0,0.3)",flexShrink:0}}>
        <div>
          <div style={{fontFamily:FS,fontSize:14,color:"#c9a96e"}}>💅 Espace Talent Odyssée</div>
          <div style={{fontSize:9,color:"rgba(155,89,182,0.8)"}}>
            {source==="supabase"?"✅ Synchronisé":"📦 Local"} · {missions.length} mission{missions.length>1?"s":""}
          </div>
        </div>
        <button onClick={onBack} style={{background:"none",border:"1px solid rgba(255,255,255,0.15)",borderRadius:8,padding:"4px 10px",color:"rgba(245,240,232,0.6)",cursor:"pointer",fontSize:10,fontFamily:SA}}>‹ Retour</button>
      </div>

      <div style={{display:"flex",overflowX:"auto",padding:"6px 12px",borderBottom:"1px solid rgba(155,89,182,0.15)",background:"rgba(0,0,0,0.15)",flexShrink:0,gap:2}}>
        {ONGLETS.map(o=>(
          <button key={o.id} onClick={()=>setOnglet(o.id)} style={{padding:"5px 10px",borderRadius:99,border:"none",cursor:"pointer",fontSize:9,fontWeight:700,whiteSpace:"nowrap",fontFamily:SA,background:onglet===o.id?BO_ACC:"transparent",color:onglet===o.id?"#fff":"rgba(255,255,255,0.45)"}}>
            {o.ico} {o.l}
          </button>
        ))}
      </div>

      <div style={{flex:1,overflowY:"auto",padding:"14px 14px 28px"}}>

        {/* ── PLANNING ── */}
        {onglet==="planning" && (
          <div style={{display:"flex",flexDirection:"column",gap:9}}>
            <div style={{fontFamily:FS,fontSize:16,color:"#c9a96e",marginBottom:6}}>Planning à venir</div>
            {loading && <div style={{textAlign:"center",padding:20,color:"rgba(245,240,232,0.6)"}}>Chargement…</div>}
            {!loading && missionsPlanning.length===0 && (
              <div style={{textAlign:"center",padding:"24px",color:"rgba(245,240,232,0.5)",fontStyle:"italic"}}>Aucune mission planifiée.</div>
            )}
            {missionsPlanning.map(m=>(
              <div key={m.id} style={{background:"rgba(155,89,182,0.08)",border:"1px solid rgba(155,89,182,0.2)",borderRadius:12,padding:"12px 13px"}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                  <div>
                    <div style={{fontSize:12,fontWeight:700,color:"#fff"}}>{m.reference}</div>
                    <div style={{fontSize:11,color:"rgba(245,240,232,0.6)"}}>{m.client_nom}</div>
                  </div>
                  <span style={{fontSize:9,color:colSt(m.statut),fontWeight:700}}>{m.statut}</span>
                </div>
                <div style={{fontSize:10,color:"rgba(155,89,182,0.9)",fontWeight:700}}>
                  📅 {fmtDt(m.date_livraison||m.date_commande||"")}
                  {m.total?" · "+(Number(m.total).toFixed(2).replace(".",","))+" €":""}
                </div>
                <div style={{display:"flex",gap:6,marginTop:6}}>
                  <button onClick={()=>imprimerFicheMission(m)} style={{fontSize:9,padding:"3px 8px",borderRadius:6,cursor:"pointer",border:"1px solid rgba(201,168,76,0.4)",background:"transparent",color:"#c9a96e",fontFamily:SA}}>📄 Fiche</button>
                  <button onClick={()=>window.open(WA(`Planning Bella'Odyssée — Mission ${m.reference}\nClient : ${m.client_nom}\nDate : ${fmtDt(m.date_livraison||"")}`),"_blank")} style={{fontSize:9,padding:"3px 8px",borderRadius:6,cursor:"pointer",border:"1px solid rgba(37,211,102,0.3)",background:"transparent",color:"#25d366",fontFamily:SA}}>💬 WA</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── MISSIONS ── */}
        {onglet==="missions" && (
          <div style={{display:"flex",flexDirection:"column",gap:9}}>
            <div style={{fontFamily:FS,fontSize:16,color:"#c9a96e",marginBottom:6}}>Toutes mes missions</div>
            {missions.length===0 && !loading && (
              <div style={{textAlign:"center",padding:"24px",color:"rgba(245,240,232,0.5)",fontStyle:"italic"}}>Aucune mission assignée.</div>
            )}
            {missions.map(m=>(
              <div key={m.id} style={{background:"rgba(255,255,255,0.04)",border:"1px solid rgba(155,89,182,0.15)",borderRadius:11,padding:"11px 13px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div>
                  <div style={{fontSize:12,fontWeight:700,color:"#fff"}}>{m.reference}</div>
                  <div style={{fontSize:10,color:"rgba(245,240,232,0.6)"}}>{m.client_nom} · {fmtDt(m.date_livraison||m.date_commande||"")}</div>
                </div>
                <div style={{textAlign:"right"}}>
                  <div style={{fontSize:11,fontWeight:700,color:"#c9a96e"}}>{m.total?Number(m.total).toFixed(2).replace(".",",")+" €":"—"}</div>
                  <span style={{fontSize:8,color:colSt(m.statut),fontWeight:700}}>{m.statut}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── CONTRATS ── */}
        {onglet==="contrats" && (
          <div style={{display:"flex",flexDirection:"column",gap:9}}>
            <div style={{fontFamily:FS,fontSize:16,color:"#c9a96e",marginBottom:6}}>Contrats & fiches</div>
            <div style={{fontSize:11,color:"rgba(245,240,232,0.5)",fontStyle:"italic",marginBottom:8}}>
              Imprimez une fiche mission depuis l'onglet Planning.
            </div>
            {missions.map(m=>(
              <div key={m.id} style={{background:"rgba(155,89,182,0.06)",border:"1px solid rgba(155,89,182,0.15)",borderRadius:11,padding:"10px 13px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div>
                  <div style={{fontSize:12,fontWeight:700,color:"#fff"}}>{m.reference}</div>
                  <div style={{fontSize:10,color:"rgba(245,240,232,0.5)"}}>{fmtDt(m.date_livraison||"")}</div>
                </div>
                <button onClick={()=>imprimerFicheMission(m)} style={{fontSize:10,padding:"5px 10px",borderRadius:7,cursor:"pointer",border:"1px solid rgba(201,168,76,0.4)",background:"transparent",color:"#c9a96e",fontFamily:SA}}>📄 Imprimer</button>
              </div>
            ))}
          </div>
        )}

        {/* ── PAIEMENTS ── */}
        {onglet==="paiements" && (
          <div style={{display:"flex",flexDirection:"column",gap:9}}>
            <div style={{fontFamily:FS,fontSize:16,color:"#c9a96e",marginBottom:6}}>Mes paiements</div>
            <div style={{background:"rgba(155,89,182,0.1)",border:"1px solid rgba(155,89,182,0.2)",borderRadius:10,padding:"10px 13px",marginBottom:4}}>
              <div style={{fontSize:12,fontWeight:700,color:"#9b59b6"}}>
                Total missions terminées : {missionsTerminees.reduce((s,m)=>s+(m.total||0),0).toFixed(2).replace(".",",")} €
              </div>
            </div>
            {missionsTerminees.length===0 && (
              <div style={{textAlign:"center",padding:"16px",color:"rgba(245,240,232,0.5)",fontStyle:"italic"}}>Aucun paiement enregistré.</div>
            )}
            {missionsTerminees.map(m=>(
              <div key={m.id} style={{background:"rgba(255,255,255,0.04)",border:"1px solid rgba(155,89,182,0.15)",borderRadius:11,padding:"11px 13px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div>
                  <div style={{fontSize:12,fontWeight:700,color:"#fff"}}>{m.reference}</div>
                  <div style={{fontSize:10,color:"rgba(245,240,232,0.6)"}}>{m.client_nom} · {fmtDt(m.date_livraison||"")}</div>
                </div>
                <div style={{fontSize:14,fontWeight:700,color:"#22c55e"}}>{m.total?Number(m.total).toFixed(2).replace(".",",")+" €":"—"}</div>
              </div>
            ))}
          </div>
        )}

        {/* ── DOCUMENTS ── */}
        {onglet==="documents" && (
          <div style={{display:"flex",flexDirection:"column",gap:9}}>
            <div style={{fontFamily:FS,fontSize:16,color:"#c9a96e",marginBottom:6}}>Mes documents</div>
            <div style={{fontSize:11,color:"rgba(245,240,232,0.5)",lineHeight:1.7}}>
              Les documents générés (fiches mission, contrats) apparaissent automatiquement ici après impression depuis l'onglet Planning ou Contrats.
            </div>
            {missions.filter(m=>m.statut!=="BROUILLON").map(m=>(
              <div key={m.id} style={{background:"rgba(255,255,255,0.04)",border:"1px solid rgba(155,89,182,0.15)",borderRadius:11,padding:"10px 13px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div>
                  <div style={{fontSize:11,fontWeight:700,color:"#fff"}}>📄 Fiche {m.reference}</div>
                  <div style={{fontSize:9,color:"rgba(245,240,232,0.5)"}}>{m.client_nom}</div>
                </div>
                <button onClick={()=>imprimerFicheMission(m)} style={{fontSize:9,padding:"4px 9px",borderRadius:6,cursor:"pointer",border:"1px solid rgba(201,168,76,0.35)",background:"transparent",color:"#c9a96e",fontFamily:SA}}>📄 Ouvrir</button>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// HoteBSH — Espace Hôtes & Hôtesses Bella'Secret Home
// Distinct de EspaceHote (générique Bella'Studio) et de HoteOdyssee :
// BSH a ses propres candidatures, missions et documents, jamais
// mélangés avec un autre univers (même règle que Cercle/Lounge/
// Members, jamais fusionnés).
// Profil · Missions · Documents
// ═══════════════════════════════════════════════════════════
function HoteBSH({ user, onBack }: any) {
  const [onglet,   setOnglet]   = React.useState("missions");
  const [fiche,    setFiche]    = React.useState(null);
  const [missions, setMissions] = React.useState([]);
  const [docs,     setDocs]     = React.useState([]);
  const [loading,  setLoading]  = React.useState(false);
  const [source,   setSource]   = React.useState("local");
  const [annonces, setAnnonces] = React.useState([]);
  const [invitations, setInvitations] = React.useState([]);
  const [tachesPerso, setTachesPerso] = React.useState([]);
  const [codeRecherche, setCodeRecherche] = React.useState("");

  const rechargerAccueil = React.useCallback(async (ficheId, missionsList) => {
    if (!SB_URL || !ficheId) return;
    const token = await getTokenAsync();
    const headers = { apikey:SB_KEY, Authorization:"Bearer "+token };
    const evtIds = Array.from(new Set((missionsList||[]).map(m=>m.evenement_id).filter(Boolean)));
    const [rInvit, rTaches] = await Promise.all([
      evtIds.length ? fetch(SB_URL+"/rest/v1/bsh_invitations?evenement_id=in.("+evtIds.join(",")+")&order=nom_destinataire.asc", { headers }) : null,
      fetch(SB_URL+"/rest/v1/bsh_checklist_items?cible_type=eq.hote&cible_id=eq."+ficheId+"&order=echeance.asc.nullslast", { headers }),
    ]);
    const dInvit = rInvit && rInvit.ok ? await rInvit.json() : [];
    const dTaches = rTaches.ok ? await rTaches.json() : [];
    setInvitations(Array.isArray(dInvit) ? dInvit : []);
    setTachesPerso(Array.isArray(dTaches) ? dTaches : []);
  }, []);

  React.useEffect(() => {
    let actif = true;
    const charger = async () => {
      if (!SB_URL || !user?.id) return;
      setLoading(true);
      try {
        const token = await getTokenAsync();
        const headers = { apikey:SB_KEY, Authorization:"Bearer "+token };
        // bsh_hotes.id n'est plus le compte lui-même (migration 0018) —
        // on retrouve d'abord sa fiche via profile_id, puis ses missions
        // via l'id propre de cette fiche.
        const rFiche = await fetch(SB_URL+"/rest/v1/bsh_hotes?profile_id=eq."+user.id+"&limit=1", { headers });
        const dFiche = rFiche.ok ? await rFiche.json() : [];
        const fiche0 = Array.isArray(dFiche) ? (dFiche[0]||null) : null;
        const [rMissions, rDocs, rAnnonces] = await Promise.all([
          fiche0 ? fetch(SB_URL+"/rest/v1/bsh_missions?hote_id=eq."+fiche0.id+"&order=date_mission.asc", { headers }) : null,
          fetch(SB_URL+"/rest/v1/bellaia_documents?module=eq.BSH&order=created_at.desc&limit=50", { headers }),
          // Annonces lues par une fonction dédiée ; repli sur la table si elle n'existe pas encore
          fetch(SB_URL+"/rest/v1/rpc/bsh_annonces", { method:"POST", headers:{ ...headers, "Content-Type":"application/json" }, body: JSON.stringify({ p_cible:"hotesses", p_limite:20 }) })
            .then(r => r.ok ? r : fetch(SB_URL+"/rest/v1/bsh_communications?statut=eq.publie&cible=in.(tous,hotesses)&select=id,titre,contenu,type,cible,espace,visuel_url,lien_externe,publiee_le&order=publiee_le.desc&limit=20", { headers })),
        ]);
        const dMissions = rMissions && rMissions.ok ? await rMissions.json() : [];
        const dDocs = rDocs.ok ? await rDocs.json() : [];
        const dAnnonces = rAnnonces.ok ? await rAnnonces.json() : [];
        if (actif) {
          setFiche(fiche0);
          setMissions(Array.isArray(dMissions) ? dMissions : []);
          setDocs(Array.isArray(dDocs) ? dDocs : []);
          setAnnonces(Array.isArray(dAnnonces) ? dAnnonces : []);
          if (rFiche.ok) setSource("supabase");
          if (fiche0) await rechargerAccueil(fiche0.id, dMissions);
        }
      } catch(e) { console.warn("[HoteBSH]", e.message); }
      finally { if (actif) setLoading(false); }
    };
    charger();
    return () => { actif = false; };
  }, [user?.id, rechargerAccueil]);

  const pointerInvit = async (inv) => {
    const token = await getTokenAsync();
    const r = await fetch(SB_URL+"/rest/v1/bsh_invitations?id=eq."+inv.id, {
      method:"PATCH",
      headers:{ apikey:SB_KEY, Authorization:"Bearer "+token, "Content-Type":"application/json", Prefer:"return=minimal" },
      body: JSON.stringify({ utilisee:true, date_utilisation:new Date().toISOString() }),
    });
    if (!r.ok) { alert("Échec du pointage."); return; }
    setInvitations(is => is.map(i => i.id===inv.id ? {...i, utilisee:true} : i));
  };

  const togglerTache = async (t) => {
    const token = await getTokenAsync();
    const r = await fetch(SB_URL+"/rest/v1/bsh_checklist_items?id=eq."+t.id, {
      method:"PATCH",
      headers:{ apikey:SB_KEY, Authorization:"Bearer "+token, "Content-Type":"application/json", Prefer:"return=minimal" },
      body: JSON.stringify({ fait: !t.fait }),
    });
    if (!r.ok) { alert("Échec de l'enregistrement."); return; }
    setTachesPerso(ts => ts.map(x => x.id===t.id ? {...x, fait:!x.fait} : x));
  };

  const fmtDt = (s) => { try { return new Date(s).toLocaleDateString("fr-FR",{day:"2-digit",month:"short",year:"numeric"}); } catch { return s||""; } };
  const colSt = (s) => ({proposee:"#60a5fa",confirmee:"#22c55e",terminee:"#16a34a",annulee:"#f87171"})[s]||"rgba(255,255,255,0.4)";
  const BSH_ACC = "#c6a15b";

  const ONGLETS = [
    {id:"missions",  ico:"🎯", l:"Missions"},
    {id:"invitations", ico:"🎟", l:"Invitations"},
    {id:"taches",    ico:"✅", l:"Tâches"},
    {id:"annonces",  ico:"📢", l:"Annonces"},
    {id:"documents", ico:"📁", l:"Documents"},
    {id:"profil",    ico:"👤", l:"Profil"},
  ];

  const missionsAVenir   = missions.filter(m => ["proposee","confirmee"].includes(m.statut));
  const missionsPassees  = missions.filter(m => ["terminee","annulee"].includes(m.statut));

  return (
    <div style={{display:"flex",flexDirection:"column",height:"100dvh",paddingTop:"var(--bellaia-haut, env(safe-area-inset-top, 0px))",paddingBottom:"var(--bellaia-bas, env(safe-area-inset-bottom, 0px))",boxSizing:"border-box",background:"radial-gradient(ellipse at 20% 0%,#2e1a2e,#0b0709 65%)",fontFamily:SA,color:"rgba(245,240,232,0.95)"}}>
      <div style={{padding:"10px 14px",borderBottom:"1px solid rgba(198,161,91,0.2)",display:"flex",justifyContent:"space-between",alignItems:"center",background:"rgba(0,0,0,0.3)",flexShrink:0}}>
        <div>
          <div style={{fontFamily:FS,fontSize:14,color:BSH_ACC}}>✦ Espace Hôtes BSH</div>
          <div style={{fontSize:9,color:"rgba(198,161,91,0.8)"}}>
            {source==="supabase"?"✅ Synchronisé":"📦 Local"} · {missions.length} mission{missions.length>1?"s":""}
          </div>
        </div>
        <button onClick={onBack} style={{background:"none",border:"1px solid rgba(255,255,255,0.15)",borderRadius:8,padding:"4px 10px",color:"rgba(245,240,232,0.6)",cursor:"pointer",fontSize:10,fontFamily:SA}}>‹ Retour</button>
      </div>

      <div style={{display:"flex",overflowX:"auto",padding:"6px 12px",borderBottom:"1px solid rgba(198,161,91,0.15)",background:"rgba(0,0,0,0.15)",flexShrink:0,gap:2}}>
        {ONGLETS.map(o=>(
          <button key={o.id} onClick={()=>setOnglet(o.id)} style={{padding:"5px 10px",borderRadius:99,border:"none",cursor:"pointer",fontSize:9,fontWeight:700,whiteSpace:"nowrap",fontFamily:SA,background:onglet===o.id?BSH_ACC:"transparent",color:onglet===o.id?"#0b0709":"rgba(255,255,255,0.45)"}}>
            {o.ico} {o.l}
          </button>
        ))}
      </div>

      <div style={{flex:1,overflowY:"auto",padding:"14px 14px 28px"}}>

        {/* ── MISSIONS ── */}
        {onglet==="missions" && (
          <div style={{display:"flex",flexDirection:"column",gap:9}}>
            <div style={{fontFamily:FS,fontSize:16,color:BSH_ACC,marginBottom:6}}>Missions à venir</div>
            {loading && <div style={{textAlign:"center",padding:20,color:"rgba(245,240,232,0.6)"}}>Chargement…</div>}
            {!loading && missionsAVenir.length===0 && (
              <div style={{textAlign:"center",padding:"24px",color:"rgba(245,240,232,0.5)",fontStyle:"italic"}}>Aucune mission assignée pour l'instant.</div>
            )}
            {missionsAVenir.map(m=>(
              <div key={m.id} style={{background:"rgba(198,161,91,0.08)",border:"1px solid rgba(198,161,91,0.2)",borderRadius:12,padding:"12px 13px"}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                  <div style={{fontSize:12,fontWeight:700,color:"#fff"}}>{m.titre}</div>
                  <span style={{fontSize:9,color:colSt(m.statut),fontWeight:700}}>{m.statut}</span>
                </div>
                {m.lieu && <div style={{fontSize:11,color:"rgba(245,240,232,0.6)"}}>📍 {m.lieu}</div>}
                <div style={{fontSize:10,color:BSH_ACC,fontWeight:700,marginTop:4}}>
                  {m.date_mission ? "📅 "+fmtDt(m.date_mission) : ""}
                  {m.remuneration ? " · "+Number(m.remuneration).toFixed(2).replace(".",",")+" €" : ""}
                </div>
                {m.description && <div style={{fontSize:11,color:"rgba(245,240,232,0.5)",marginTop:6}}>{m.description}</div>}
              </div>
            ))}
            {missionsPassees.length>0 && (
              <>
                <div style={{fontFamily:FS,fontSize:14,color:"rgba(198,161,91,0.6)",marginTop:14,marginBottom:4}}>Missions passées</div>
                {missionsPassees.map(m=>(
                  <div key={m.id} style={{background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:11,padding:"10px 13px",display:"flex",justifyContent:"space-between"}}>
                    <div style={{fontSize:11,color:"rgba(245,240,232,0.6)"}}>{m.titre}</div>
                    <span style={{fontSize:9,color:colSt(m.statut)}}>{m.statut}</span>
                  </div>
                ))}
              </>
            )}
          </div>
        )}

        {/* ── INVITATIONS (contrôle d'accès à l'entrée) ── */}
        {onglet==="invitations" && (
          <div style={{display:"flex",flexDirection:"column",gap:9}}>
            <div style={{fontFamily:FS,fontSize:16,color:BSH_ACC,marginBottom:2}}>Invitations</div>
            <div style={{fontSize:10,color:"rgba(245,240,232,0.5)",marginBottom:4}}>
              Liste des invitées pour les événements où vous êtes affectée. Vérifiez le nom (ou le début du code) annoncé à l'entrée, puis pointez.
            </div>
            <input value={codeRecherche} onChange={e=>setCodeRecherche(e.target.value)} placeholder="Rechercher un nom ou un code…"
              style={{background:"rgba(255,255,255,0.06)",border:"1px solid rgba(198,161,91,0.2)",borderRadius:8,padding:"8px 10px",color:"#fff",fontSize:12,fontFamily:SA,outline:"none"}}/>
            {invitations.length===0 && (
              <div style={{textAlign:"center",padding:"24px",color:"rgba(245,240,232,0.5)",fontStyle:"italic"}}>Aucune invitation pour vos événements assignés.</div>
            )}
            {invitations
              .filter(i => !codeRecherche.trim() || i.nom_destinataire.toLowerCase().includes(codeRecherche.toLowerCase()) || i.code.startsWith(codeRecherche.toLowerCase()))
              .map(i => (
                <div key={i.id} style={{background: i.annulee ? "rgba(248,113,113,0.08)" : i.utilisee ? "rgba(34,197,94,0.08)" : "rgba(198,161,91,0.08)", border:"1px solid rgba(198,161,91,0.2)",borderRadius:12,padding:"11px 13px",display:"flex",justifyContent:"space-between",alignItems:"center",gap:8}}>
                  <div>
                    <div style={{fontSize:12,fontWeight:700,color:"#fff"}}>{i.nom_destinataire}</div>
                    <div style={{fontSize:9,color:"rgba(245,240,232,0.5)"}}>{i.categorie} · code {i.code.slice(0,8)}</div>
                  </div>
                  {i.annulee ? (
                    <span style={{fontSize:9,fontWeight:700,color:"#f87171"}}>ANNULÉE</span>
                  ) : i.utilisee ? (
                    <span style={{fontSize:9,fontWeight:700,color:"#22c55e"}}>✓ ENTRÉE</span>
                  ) : (
                    <button onClick={()=>pointerInvit(i)} style={{fontSize:10,fontWeight:700,padding:"6px 11px",borderRadius:8,border:"none",cursor:"pointer",background:BSH_ACC,color:"#0b0709",fontFamily:SA}}>Pointer</button>
                  )}
                </div>
              ))}
          </div>
        )}

        {/* ── TÂCHES (check-list personnelle) ── */}
        {onglet==="taches" && (
          <div style={{display:"flex",flexDirection:"column",gap:9}}>
            <div style={{fontFamily:FS,fontSize:16,color:BSH_ACC,marginBottom:6}}>Mes tâches</div>
            {tachesPerso.length===0 && (
              <div style={{textAlign:"center",padding:"24px",color:"rgba(245,240,232,0.5)",fontStyle:"italic"}}>Aucune tâche assignée pour l'instant.</div>
            )}
            {tachesPerso.map(t=>(
              <div key={t.id} style={{background:"rgba(255,255,255,0.04)",border:"1px solid rgba(198,161,91,0.15)",borderRadius:11,padding:"10px 13px",display:"flex",alignItems:"center",gap:10}}>
                <input type="checkbox" checked={!!t.fait} onChange={()=>togglerTache(t)} style={{width:16,height:16}}/>
                <div style={{flex:1}}>
                  <div style={{fontSize:12,textDecoration:t.fait?"line-through":"none",color:t.fait?"rgba(245,240,232,0.4)":"#fff"}}>{t.titre}</div>
                  {t.echeance && <div style={{fontSize:9,color:"rgba(245,240,232,0.5)"}}>Échéance : {fmtDt(t.echeance)}</div>}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── ANNONCES ── */}
        {onglet==="annonces" && (
          <div style={{display:"flex",flexDirection:"column",gap:9}}>
            <div style={{fontFamily:FS,fontSize:16,color:BSH_ACC,marginBottom:6}}>Annonces</div>
            {annonces.length===0 && (
              <div style={{textAlign:"center",padding:"24px",color:"rgba(245,240,232,0.5)",fontStyle:"italic"}}>Aucune annonce pour l'instant.</div>
            )}
            {annonces.map(a=>(
              <div key={a.id} style={{background:"rgba(198,161,91,0.08)",border:"1px solid rgba(198,161,91,0.2)",borderRadius:12,padding:"12px 13px"}}>
                <div style={{fontSize:12,fontWeight:700,color:"#fff",marginBottom:4}}>{a.titre}</div>
                <div style={{fontSize:11,color:"rgba(245,240,232,0.6)",whiteSpace:"pre-wrap"}}>{a.contenu}</div>
              </div>
            ))}
          </div>
        )}

        {/* ── DOCUMENTS ── */}
        {onglet==="documents" && (
          <div style={{display:"flex",flexDirection:"column",gap:9}}>
            <div style={{fontFamily:FS,fontSize:16,color:BSH_ACC,marginBottom:6}}>Mes documents</div>
            <div style={{fontSize:11,color:"rgba(245,240,232,0.5)",lineHeight:1.7}}>
              Contrats et fiches transmis par la fondatrice.
            </div>
            {docs.length===0 && !loading && (
              <div style={{textAlign:"center",padding:"24px",color:"rgba(245,240,232,0.5)",fontStyle:"italic"}}>Aucun document pour l'instant.</div>
            )}
            {docs.map(d=>(
              <div key={d.id} style={{background:"rgba(255,255,255,0.04)",border:"1px solid rgba(198,161,91,0.15)",borderRadius:11,padding:"10px 13px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div>
                  <div style={{fontSize:11,fontWeight:700,color:"#fff"}}>📄 {d.titre}</div>
                  <div style={{fontSize:9,color:"rgba(245,240,232,0.5)"}}>{fmtDt(d.created_at)}</div>
                </div>
                {(d.url || d.contenu_html) && (
                  <button onClick={()=>{
                    if (d.url) { window.open(d.url,"_blank"); return; }
                    const w = window.open("","_blank");
                    if (w) { w.document.write(d.contenu_html); w.document.close(); }
                  }} style={{fontSize:9,padding:"4px 9px",borderRadius:6,cursor:"pointer",border:"1px solid rgba(198,161,91,0.35)",background:"transparent",color:BSH_ACC,fontFamily:SA}}>⬇ Ouvrir</button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* ── PROFIL ── */}
        {onglet==="profil" && (
          <div style={{display:"flex",flexDirection:"column",gap:9}}>
            <div style={{fontFamily:FS,fontSize:16,color:BSH_ACC,marginBottom:6}}>Mon profil</div>
            {!fiche && !loading && (
              <div style={{textAlign:"center",padding:"24px",color:"rgba(245,240,232,0.5)",fontStyle:"italic"}}>
                Profil en cours de création par la fondatrice.
              </div>
            )}
            {fiche && (
              <div style={{background:"rgba(255,255,255,0.04)",border:"1px solid rgba(198,161,91,0.15)",borderRadius:12,padding:"14px"}}>
                {[["Nom",[fiche.prenom,fiche.nom].filter(Boolean).join(" ")],["Email",fiche.email],["Téléphone",fiche.telephone],["Statut",fiche.statut],["Disponibilités",fiche.disponibilites]].filter(([,v])=>v).map(([l,v])=>(
                  <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:"1px solid rgba(255,255,255,0.06)"}}>
                    <span style={{fontSize:11,color:"rgba(245,240,232,0.5)"}}>{l}</span>
                    <span style={{fontSize:11,fontWeight:600,color:"#fff"}}>{v}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}

function EspaceHote({ user, onLogout }: any) {
  const [ong, setOng] = useOngletMemorise<string>("hote", "planning");
  const [missions, setMissions] = useState([]);
  const [contrats, setContrats] = useState([]);
  const ONGS = [{id:"planning",l:"📅 Planning"},{id:"missions",l:"🎯 Missions"},{id:"contrats",l:"📝 Contrats"},{id:"docs",l:"📄 Documents"},{id:"messages",l:"💬 Contact"},{id:"profil",l:"👤 Profil"}];

  useEffect(() => {
    const charger = async () => {
      try {
        const token = typeof window !== "undefined" ? localStorage.getItem("bellaia_token") : null;
        if (!token) return;
        const h = { "Authorization": "Bearer "+(token), "apikey": process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, "Content-Type": "application/json" };
        const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
        const r1 = await fetch((base)+"/rest/v1/missions_hote?user_id=eq."+(user.id)+"&order=date.asc", { headers: h });
        if (r1.ok) setMissions(await r1.json());
        const r2 = await fetch((base)+"/rest/v1/contrats?user_id=eq."+(user.id)+"&order=created_at.desc", { headers: h });
        if (r2.ok) setContrats(await r2.json());
      } catch {}
    };
    charger();
  }, [user.id]);

  return (
    <div style={{display:"flex",flexDirection:"column",height:"100dvh",paddingTop:"var(--bellaia-haut, env(safe-area-inset-top, 0px))",paddingBottom:"var(--bellaia-bas, env(safe-area-inset-bottom, 0px))",boxSizing:"border-box",background:"radial-gradient(ellipse at 20% 0%,#0d2420,"+(B.night)+" 65%)",fontFamily:SA,color:B.cream}}>
      <div style={{padding:"12px 16px",borderBottom:"1px solid rgba(13,148,136,0.3)",display:"flex",justifyContent:"space-between",alignItems:"center",background:"rgba(0,0,0,0.3)",flexShrink:0}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <span style={{fontSize:22}}>🎭</span>
          <div>
            <div style={{fontSize:13,fontWeight:800,color:B.cream,fontFamily:FS}}>Espace Hôte / Talent</div>
            <div style={{fontSize:9,color:"rgba(13,148,136,0.8)"}}>{[user.prenom,user.nom].filter(Boolean).join(" ")||user.email}</div>
          </div>
        </div>
        <button onClick={onLogout} style={{background:"none",border:"1px solid rgba(255,255,255,0.15)",borderRadius:8,padding:"4px 10px",color:B.muted,cursor:"pointer",fontSize:10,fontFamily:SA}}>Déconnexion</button>
      </div>
      <div style={{display:"flex",gap:0,overflowX:"auto",padding:"7px 12px",borderBottom:"1px solid rgba(13,148,136,0.2)",background:"rgba(0,0,0,0.15)",flexShrink:0}}>
        {ONGS.map(o=><button key={o.id} onClick={()=>setOng(o.id)} style={{padding:"5px 11px",borderRadius:99,border:"none",cursor:"pointer",fontSize:11,fontWeight:700,background:ong===o.id?"#0d9488":"transparent",color:ong===o.id?"#fff":"rgba(255,255,255,0.4)",whiteSpace:"nowrap",fontFamily:SA,marginRight:4}}>{o.l}</button>)}
      </div>
      <div style={{flex:1,overflowY:"auto",padding:"16px 14px 24px"}}>

        {ong==="planning"&&(
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <SH t="Mon Planning" s="Missions confirmées"/>
            {missions.filter(m=>m.statut==="Confirmée"||m.statut==="Acceptée").length===0&&<div style={{textAlign:"center",padding:"28px",color:B.muted,fontSize:13}}>Aucune mission planifiée pour l'instant.</div>}
            {missions.filter(m=>m.statut==="Confirmée"||m.statut==="Acceptée").map(m=>(
              <div key={m.id} style={{background:"rgba(13,148,136,0.1)",border:"1px solid rgba(13,148,136,0.3)",borderRadius:13,padding:"13px 15px"}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}><div style={{fontSize:13,fontWeight:700,color:B.cream}}>{m.titre}</div><Bdg s={m.statut}/></div>
                <div style={{fontSize:11,color:B.muted}}>{m.date&&"📅 "+(fmt(m.date))}{m.lieu&&" · 📍 "+(m.lieu)}</div>
                {m.cachet>0&&<div style={{fontSize:13,fontWeight:700,color:"#0d9488",marginTop:5}}>💰 {m.cachet}€</div>}
              </div>
            ))}
          </div>
        )}

        {ong==="missions"&&(
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <SH t="Mes Missions" s="Toutes les propositions"/>
            {missions.length===0&&<div style={{textAlign:"center",padding:"28px",color:B.muted,fontSize:13}}>Aucune mission reçue pour l'instant.</div>}
            {missions.map(m=>(
              <div key={m.id} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:13,padding:"13px 15px"}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}><div style={{fontSize:13,fontWeight:700,color:B.cream}}>{m.titre}</div><Bdg s={m.statut}/></div>
                {m.description&&<div style={{fontSize:11,color:B.muted,marginBottom:6,lineHeight:1.5}}>{m.description}</div>}
                <div style={{fontSize:11,color:B.muted,marginBottom:6}}>{m.date&&"📅 "+(fmt(m.date))}{m.lieu&&" · 📍 "+(m.lieu)}</div>
                <div style={{display:"flex",gap:8,alignItems:"center"}}>
                  {m.cachet>0&&<span style={{fontSize:13,fontWeight:700,color:B.gold}}>💰 {m.cachet}€</span>}
                  {m.statut==="Proposée"&&<Btn sm v="success" onClick={async()=>{
                    try{const tok=localStorage.getItem("bellaia_token"),sbUrl=process.env.NEXT_PUBLIC_SUPABASE_URL,sbKey=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
                    if(tok&&sbUrl&&sbKey)await fetch(`${sbUrl}/rest/v1/bellaia_notifications`,{method:"POST",headers:{"apikey":sbKey,"Authorization":`Bearer ${tok}`,"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify({user_id:user?.id,type:"mission",titre:"Mission acceptée",contenu:`Acceptation : ${m.titre}`,lu:false})});
                    alert("✅ Réponse enregistrée");}catch(e){alert("Erreur : "+e.message);}
                  }}>Accepter</Btn>}
                </div>
              </div>
            ))}
          </div>
        )}

        {ong==="contrats"&&(
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <SH t="Mes Contrats"/>
            {contrats.length===0&&<div style={{textAlign:"center",padding:"28px",color:B.muted,fontSize:13}}>Aucun contrat pour l'instant.</div>}
            {contrats.map(c=>(
              <div key={c.id} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:12,padding:"12px 14px"}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}><span style={{fontSize:13,color:B.cream,fontWeight:600}}>{c.titre}</span><span style={{background:c.statut==="Signé"?"rgba(80,180,120,0.2)":"rgba(201,168,76,0.2)",color:c.statut==="Signé"?B.success:B.warning,borderRadius:99,padding:"3px 9px",fontSize:10,fontWeight:700}}>{c.statut}</span></div>
                {c.date_creation&&<div style={{fontSize:11,color:B.muted,marginBottom:6}}>📅 {fmt(c.date_creation)}</div>}
                {c.statut==="À signer"&&<Btn sm v="gold" onClick={async()=>{
                    try {
                      const tok=localStorage.getItem("bellaia_token");
                      const sbUrl=process.env.NEXT_PUBLIC_SUPABASE_URL;
                      const sbKey=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
                      if(tok&&sbUrl&&sbKey){
                        await fetch(`${sbUrl}/rest/v1/bellaia_notifications`,{method:"POST",headers:{"apikey":sbKey,"Authorization":`Bearer ${tok}`,"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify({user_id:user?.id,type:"contrat",titre:"Signature de contrat demandée",contenu:`Demande de signature : ${c.titre||c.reference}`,lu:false})});
                      }
                      alert("✅ Demande envoyée — la fondatrice vous contactera pour la signature");
                    } catch(e){alert("Erreur : "+e.message);}
                  }}>Signer</Btn>}
              </div>
            ))}
          </div>
        )}

        {ong==="docs"&&(
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            <SH t="Documents"/>
            {["Manuel Hôtesse BSH","Charte Éthique","Guide Tenues & Style","Politique Confidentialité"].map(d=>(
              <div key={d} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:11,padding:"11px 14px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <span style={{fontSize:12,color:B.cream}}>📄 {d}</span>
                <Btn sm v="ghost" onClick={async()=>{
                  try {
                    const tok = localStorage.getItem("bellaia_token");
                    if (!tok) { alert("Reconnectez-vous"); return; }
                    await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL+"/rest/v1/doc_requests", {
                      method:"POST",
                      headers:{"apikey":process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,"Authorization":"Bearer "+tok,"Content-Type":"application/json","Prefer":"return=minimal"},
                      body:JSON.stringify({reference:"DOC-"+Date.now().toString(36).toUpperCase(),titre:d,statut:"demande",cree_par:user?.id})
                    });
                    alert("✅ Demande envoyée — la fondatrice en sera notifiée");
                  } catch(e){alert("Erreur : "+e.message);}
                }}>Demander</Btn>
              </div>
            ))}
          </div>
        )}

        {ong==="messages"&&(
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <SH t="Contact"/>
            <div style={{background:B.card,border:"1px solid "+(B.border),borderRadius:13,padding:"14px"}}>
              <div style={{fontSize:12,color:B.muted,marginBottom:12,lineHeight:1.7}}>Pour toute communication avec Bella'Studio, contactez directement la fondatrice via WhatsApp.</div>
              <Btn v="gold" full onClick={()=>{window.dispatchEvent(new CustomEvent("bellaiaOpenMessaging",{detail:{userId:user?.id}}));}}>💬 Messagerie interne</Btn>
            </div>
          </div>
        )}

        {ong==="profil"&&(
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <SH t="Mon Profil"/>
            <div style={{background:B.card,border:"1px solid "+(B.border),borderRadius:13,padding:"16px",textAlign:"center"}}>
              <div style={{fontSize:44,marginBottom:10}}>🎭</div>
              <div style={{fontSize:15,fontWeight:700,color:B.cream,marginBottom:3}}>{[user.prenom,user.nom].filter(Boolean).join(" ")||"Hôte / Talent"}</div>
              <div style={{fontSize:12,color:B.muted,marginBottom:14}}>{user.email}</div>
              <Btn v="ghost" full onClick={()=>alert("Pour modifier votre profil, contactez la fondatrice via la messagerie interne.")}>Modifier mon profil</Btn>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// ESPACE PARTENAIRE — données isolées par user_id
// ═══════════════════════════════════════════════════════════
function EspacePartenaire({ user, onLogout }: any) {
  const [ong, setOng] = useOngletMemorise<string>("partenaire", "collaborations");
  const [collabs, setCollabs] = useState([]);
  const [factures, setFactures] = useState([]);
  const [contrats, setContrats] = useState([]);
  const ONGS = [{id:"collaborations",l:"🤝 Collaborations"},{id:"factures",l:"💰 Factures"},{id:"contrats",l:"📝 Contrats"},{id:"docs",l:"📄 Documents"},{id:"messages",l:"💬 Contact"},{id:"profil",l:"👤 Profil"}];

  useEffect(() => {
    const charger = async () => {
      try {
        const token = typeof window !== "undefined" ? localStorage.getItem("bellaia_token") : null;
        if (!token) return;
        const h = { "Authorization": "Bearer "+(token), "apikey": process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, "Content-Type": "application/json" };
        const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
        const r1 = await fetch((base)+"/rest/v1/collaborations_partenaire?user_id=eq."+(user.id)+"&order=created_at.desc", { headers: h });
        if (r1.ok) setCollabs(await r1.json());
        const r2 = await fetch((base)+"/rest/v1/factures_partenaire?user_id=eq."+(user.id)+"&order=created_at.desc", { headers: h });
        if (r2.ok) setFactures(await r2.json());
        const r3 = await fetch((base)+"/rest/v1/contrats?user_id=eq."+(user.id)+"&order=created_at.desc", { headers: h });
        if (r3.ok) setContrats(await r3.json());
      } catch {}
    };
    charger();
  }, [user.id]);

  return (
    <div style={{display:"flex",flexDirection:"column",height:"100dvh",paddingTop:"var(--bellaia-haut, env(safe-area-inset-top, 0px))",paddingBottom:"var(--bellaia-bas, env(safe-area-inset-bottom, 0px))",boxSizing:"border-box",background:"radial-gradient(ellipse at 20% 0%,#2d1a04,"+(B.night)+" 65%)",fontFamily:SA,color:B.cream}}>
      <div style={{padding:"12px 16px",borderBottom:"1px solid rgba(180,83,9,0.3)",display:"flex",justifyContent:"space-between",alignItems:"center",background:"rgba(0,0,0,0.3)",flexShrink:0}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <span style={{fontSize:22}}>🤝</span>
          <div>
            <div style={{fontSize:13,fontWeight:800,color:B.cream,fontFamily:FS}}>Espace Partenaire</div>
            <div style={{fontSize:9,color:"rgba(180,83,9,0.8)"}}>{[user.prenom,user.nom].filter(Boolean).join(" ")||user.email}</div>
          </div>
        </div>
        <button onClick={onLogout} style={{background:"none",border:"1px solid rgba(255,255,255,0.15)",borderRadius:8,padding:"4px 10px",color:B.muted,cursor:"pointer",fontSize:10,fontFamily:SA}}>Déconnexion</button>
      </div>
      <div style={{display:"flex",gap:0,overflowX:"auto",padding:"7px 12px",borderBottom:"1px solid rgba(180,83,9,0.2)",background:"rgba(0,0,0,0.15)",flexShrink:0}}>
        {ONGS.map(o=><button key={o.id} onClick={()=>setOng(o.id)} style={{padding:"5px 11px",borderRadius:99,border:"none",cursor:"pointer",fontSize:11,fontWeight:700,background:ong===o.id?"#b45309":"transparent",color:ong===o.id?"#fff":"rgba(255,255,255,0.4)",whiteSpace:"nowrap",fontFamily:SA,marginRight:4}}>{o.l}</button>)}
      </div>
      <div style={{flex:1,overflowY:"auto",padding:"16px 14px 24px"}}>

        {ong==="collaborations"&&(
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <SH t="Mes Collaborations"/>
            {collabs.length===0&&<div style={{textAlign:"center",padding:"28px",color:B.muted,fontSize:13}}>Aucune collaboration active pour l'instant.</div>}
            {collabs.map(c=>(
              <div key={c.id} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:13,padding:"13px 15px"}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}><div style={{fontSize:13,fontWeight:700,color:B.cream}}>{c.titre}</div><Bdg s={c.statut}/></div>
                {c.type&&<div style={{fontSize:11,color:B.muted,marginBottom:5}}>🏷 {c.type}</div>}
                {c.montant>0&&<div style={{fontSize:14,fontWeight:700,color:B.gold}}>{c.montant}€</div>}
              </div>
            ))}
            <button onClick={()=>window.open(WA("Bonjour, je souhaite proposer une nouvelle collaboration"),"_blank")} style={{background:"transparent",border:"1px solid rgba(180,83,9,0.4)",borderRadius:10,padding:"10px",color:"#b45309",fontWeight:700,fontSize:12,cursor:"pointer",fontFamily:SA,marginTop:6}}>+ Proposer une collaboration</button>
          </div>
        )}

        {ong==="factures"&&(
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <SH t="Mes Factures"/>
            {factures.length===0&&<div style={{textAlign:"center",padding:"28px",color:B.muted,fontSize:13}}>Aucune facture pour l'instant.</div>}
            {factures.map(f=>(
              <div key={f.id} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:12,padding:"12px 14px"}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}><span style={{fontSize:12,color:B.cream,fontWeight:600}}>{f.titre}</span><span style={{background:f.statut==="Payée"?"rgba(80,180,120,0.2)":"rgba(201,168,76,0.2)",color:f.statut==="Payée"?B.success:B.warning,borderRadius:99,padding:"3px 8px",fontSize:10,fontWeight:700}}>{f.statut}</span></div>
                <div style={{display:"flex",justifyContent:"space-between",marginTop:4}}><span style={{fontSize:14,fontWeight:700,color:B.gold}}>{f.montant}€</span>{f.date_emission&&<span style={{fontSize:11,color:B.muted}}>📅 {fmt(f.date_emission)}</span>}</div>
              </div>
            ))}
          </div>
        )}

        {ong==="contrats"&&(
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <SH t="Mes Contrats"/>
            {contrats.length===0&&<div style={{textAlign:"center",padding:"28px",color:B.muted,fontSize:13}}>Aucun contrat pour l'instant.</div>}
            {contrats.map(c=>(
              <div key={c.id} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:12,padding:"12px 14px"}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}><span style={{fontSize:12,color:B.cream,fontWeight:600}}>{c.titre}</span><span style={{background:c.statut==="Signé"?"rgba(80,180,120,0.2)":"rgba(201,168,76,0.2)",color:c.statut==="Signé"?B.success:B.warning,borderRadius:99,padding:"3px 8px",fontSize:10,fontWeight:700}}>{c.statut}</span></div>
                {c.date_creation&&<div style={{fontSize:11,color:B.muted,marginBottom:6}}>📅 {fmt(c.date_creation)}</div>}
                {c.statut==="À signer"&&<Btn sm v="gold" onClick={()=>window.open(WA("Bonjour, je souhaite signer : "+(c.titre)),"_blank")}>Signer →</Btn>}
              </div>
            ))}
          </div>
        )}

        {ong==="docs"&&(
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            <SH t="Documents Partenaires"/>
            {["Charte Partenariat BSH","Guide Événements","Politique Image & Communication","Tarifs Collaboration 2026"].map(d=>(
              <div key={d} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:11,padding:"11px 14px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <span style={{fontSize:12,color:B.cream}}>📄 {d}</span>
                <Btn sm v="ghost" onClick={async()=>{
                  try {
                    const tok = localStorage.getItem("bellaia_token");
                    if (!tok) { alert("Reconnectez-vous"); return; }
                    await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL+"/rest/v1/doc_requests", {
                      method:"POST",
                      headers:{"apikey":process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,"Authorization":"Bearer "+tok,"Content-Type":"application/json","Prefer":"return=minimal"},
                      body:JSON.stringify({reference:"DOC-"+Date.now().toString(36).toUpperCase(),titre:d,statut:"demande",cree_par:user?.id})
                    });
                    alert("✅ Demande envoyée — la fondatrice en sera notifiée");
                  } catch(e){alert("Erreur : "+e.message);}
                }}>Demander</Btn>
              </div>
            ))}
          </div>
        )}

        {ong==="messages"&&(
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <SH t="Contact"/>
            <div style={{background:B.card,border:"1px solid "+(B.border),borderRadius:13,padding:"14px"}}>
              <div style={{fontSize:12,color:B.muted,marginBottom:12,lineHeight:1.7}}>Contactez directement la fondatrice pour toute question relative à votre partenariat.</div>
              <Btn v="gold" full onClick={()=>window.open(WA("Bonjour, je suis partenaire Bella'Studio"),"_blank")}>💬 Contacter la fondatrice</Btn>
            </div>
          </div>
        )}

        {ong==="profil"&&(
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <SH t="Mon Profil"/>
            <div style={{background:B.card,border:"1px solid "+(B.border),borderRadius:13,padding:"16px",textAlign:"center"}}>
              <div style={{fontSize:44,marginBottom:10}}>🤝</div>
              <div style={{fontSize:15,fontWeight:700,color:B.cream,marginBottom:3}}>{[user.prenom,user.nom].filter(Boolean).join(" ")||"Partenaire"}</div>
              <div style={{fontSize:12,color:B.muted,marginBottom:14}}>{user.email}</div>
              <Btn v="ghost" full onClick={()=>window.open(WA("Bonjour, je souhaite mettre à jour mon profil partenaire."),"_blank")}>Modifier mon profil →</Btn>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


// ═══════════════════════════════════════════════════════════
// BIBLIOTHÈQUE ÉDITORIALE — Module complet Phase éditoriale
// ═══════════════════════════════════════════════════════════
function BibliothequeF({ user }: any) {
  const [ong, setOng] = useOngletMemorise<string>("bibliotheque", "dashboard");
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState<any>({});
  const [projetActif, setProjetActif] = useState(null);
  const [tomeActif, setTomeActif] = useState(null);
  const [iaAction, setIaAction] = useState("");
  const [iaResult, setIaResult] = useState("");
  const [iaLoading, setIaLoading] = useState(false);

  const { data: collections, reload: rCol } = useP1Data("collections", { select: "*", order: "ordre.asc" }, []);
  const { data: projets, reload: rPro }     = useP1Data("projets_editoriaux", { select: "*", order: "updated_at.desc" }, []);
  const { data: tomes, reload: rTom }       = useP1Data("tomes", { select: "*", order: "numero.asc" }, []);
  const { data: chapitres, reload: rChap }  = useP1Data("chapitres", { select: "*", order: "numero.asc" }, []);
  const { data: kpis }                      = useP1Data("v_bibliotheque_dashboard", { select: "*", order: null, limit: 1 }, []);

  const getFondId = () => user?.id || "";

  // Filtres contextuels
  const tomesProjet  = tomes.filter(t => t.projet_id === projetActif?.id);
  const chapTome     = chapitres.filter(c => c.tome_id === tomeActif?.id);

  // Couleurs statut
  const sCol = s => ({
    en_cours:"rgba(124,58,237,0.2)", validé:"rgba(80,180,120,0.2)",
    publié:"rgba(201,168,76,0.2)", idée:"rgba(139,127,168,0.18)",
    en_revision:"rgba(200,120,40,0.2)", archivé:"rgba(80,80,80,0.2)",
    brouillon:"rgba(139,127,168,0.15)"
  }[s]||"rgba(139,127,168,0.18)");
  const sTxt = s => ({
    en_cours:B.violetL, validé:B.success, publié:B.gold,
    idée:B.mutedL, en_revision:B.warning, archivé:B.muted, brouillon:B.muted
  }[s]||B.muted);

  const STATUTS_PROJ = ["idée","en_cours","en_revision","validé","publié","archivé"];
  const TYPES_PROJ   = ["livre","album","cahier","ebook","formation","fiche_pedagogique","affiche","kit","autre"];
  const STATUTS_CHAP = ["brouillon","en_cours","en_revision","validé"];
  const TYPES_CHAP   = ["texte","exercice","activite","coloriage","imagier","puzzle","evaluation","fiche_pedagogique"];
  const PLATEFORMES  = ["Ko-fi","Amazon KDP","Gumroad","Direct","Multiple"];
  const NIVEAUX      = ["Maternelle","CP","CE1","CE2","CM1","CM2","Collège","Tous niveaux"];
  const PUBLICS      = ["Enfants 2-4 ans","Enfants 3-6 ans","Enfants 5-8 ans","Enfants 6-12 ans","Ados","Adultes","Familles","Enseignants","Parents"];

  // ── ACTIONS IA
  const IA_ACTIONS = [
    { id:"terminer_chapitre",    label:"✍ Terminer ce chapitre",         need:"chapitre" },
    { id:"reecrire_chapitre",    label:"🔄 Réécrire ce chapitre",         need:"chapitre" },
    { id:"exercices",            label:"📝 Créer les exercices",           need:"chapitre" },
    { id:"fiche_pedagogique",    label:"🎓 Créer la fiche pédagogique",   need:"chapitre" },
    { id:"evaluation",           label:"📊 Créer l'évaluation",           need:"chapitre" },
    { id:"activites_manuelles",  label:"🎨 Créer les activités manuelles",need:"chapitre" },
    { id:"coloriage",            label:"🖍 Décrire le coloriage associé", need:"chapitre" },
    { id:"quatrieme",            label:"📖 4ème de couverture",           need:"projet"   },
    { id:"fiche_kofi",           label:"🛍 Fiche produit Ko-fi",          need:"projet"   },
    { id:"description_kdp",      label:"📦 Description Amazon KDP",       need:"projet"   },
    { id:"resume_commercial",    label:"💼 Résumé commercial",            need:"projet"   },
    { id:"terminer_tome",        label:"📚 Plan de fin de tome",           need:"tome"     },
  ];

  const lancerIA = async (action, contexte) => {
    setIaLoading(true); setIaResult("");
    const projInfo = projetActif ? "Projet : \""+(projetActif.titre)+"\" | Public : "+(projetActif.public_cible||"—")+" | Type : "+(projetActif.type_projet) : "";
    const tomeInfo = tomeActif ? "Tome "+(tomeActif.numero)+" : \""+(tomeActif.titre)+"\" | Résumé : "+(tomeActif.resume||"—") : "";
    const chapInfo = contexte?.contenu ? "Chapitre "+(contexte.numero)+" : \""+(contexte.titre)+"\"\nContenu actuel :\n"+(contexte.contenu.slice(0,1500)) : "";

    const PROMPTS = {
      terminer_chapitre: "Tu es Bellaïa, assistante éditoriale de Renée-Lise Vilosa. "+(projInfo)+". "+(tomeInfo)+". "+(chapInfo)+". Termine ce chapitre de manière cohérente avec le ton et le public cible. Réponds directement avec le texte à ajouter, sans explication.",
      reecrire_chapitre: "Tu es Bellaïa, assistante éditoriale. "+(projInfo)+". "+(tomeInfo)+". "+(chapInfo)+". Réécris ce chapitre en améliorant la clarté, le rythme et l'adaptation au public cible. Réponds avec le texte réécrit complet.",
      exercices: "Tu es Bellaïa, assistante pédagogique. "+(projInfo)+". "+(chapInfo)+". Crée 5 exercices variés adaptés au public cible (QCM, vrai/faux, compléter, relier, créer). Format clair et structuré.",
      fiche_pedagogique: "Tu es Bellaïa. "+(projInfo)+". "+(chapInfo)+". Crée une fiche pédagogique complète : objectifs, compétences, matériel, déroulement, prolongements. Format Markdown.",
      evaluation: "Tu es Bellaïa. "+(projInfo)+". "+(chapInfo)+". Crée une évaluation formative : 10 questions progressives avec corrigé. Adaptée au public cible.",
      activites_manuelles: "Tu es Bellaïa. "+(projInfo)+". "+(chapInfo)+". Propose 3 activités manuelles créatives liées à ce chapitre. Matériel simple, réalisable à la maison. Format étapes claires.",
      coloriage: "Tu es Bellaïa. "+(projInfo)+". "+(chapInfo)+". Décris précisément une scène de coloriage à illustrer pour ce chapitre. Description détaillée pour un illustrateur : personnages, décor, ambiance, style.",
      quatrieme: "Tu es Bellaïa, éditrice. "+(projInfo)+". Rédige une 4ème de couverture accrocheuse et commerciale (150 mots max). Ton adapté au public cible.",
      fiche_kofi: "Tu es Bellaïa. "+(projInfo)+". Rédige une fiche produit Ko-fi complète : titre accrocheur, description, contenu inclus, public cible, bénéfices, appel à l'action. Prête à copier-coller.",
      description_kdp: "Tu es Bellaïa. "+(projInfo)+". Rédige une description Amazon KDP optimisée SEO (500 mots) : hook, présentation, contenu, bénéfices, public cible, mots-clés. Format HTML basique.",
      resume_commercial: "Tu es Bellaïa. "+(projInfo)+". Rédige un résumé commercial court (100 mots) pour réseaux sociaux et catalogue. Percutant et adapté au public.",
      terminer_tome: "Tu es Bellaïa, éditrice. "+(projInfo)+". "+(tomeInfo)+". Propose un plan détaillé pour terminer ce tome : chapitres restants, arcs narratifs, progression logique, conclusion. Format structuré.",
    };

    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system: "Tu es Bellaïa, assistante éditoriale de Renée-Lise Vilosa. Tu connais l'ensemble des projets éditoriaux de Bella'Studio. Tu rédiges en français, avec élégance et précision, toujours adapté au public cible spécifié.",
          messages: [{ role: "user", content: PROMPTS[action] || action }]
        })
      });
      const d = await r.json();
      setIaResult(d.content?.[0]?.text || "Impossible de générer.");
    } catch { setIaResult("Erreur de connexion."); }
    setIaLoading(false);
  };

  // CRUD helpers
  const saveCollection = async () => {
    if (!form.nom?.trim()) return;
    const d = { ...form, fondatrice_id: getFondId() };
    delete d._edit;
    if (form._edit) await sbPatch("collections", form._edit, d);
    else (await sbPost("collections", d)).ok || console.error("[collections] post échec");
    rCol(); setModal(null);
  };

  const saveProjet = async () => {
    if (!form.titre?.trim()) return;
    const d = { ...form, fondatrice_id: getFondId(), updated_at: new Date().toISOString() };
    delete d._edit;
    if (form._edit) await sbPatch("projets_editoriaux", form._edit, d);
    else (await sbPost("projets_editoriaux", d)).ok || console.error("[projets_edit] post échec");
    rPro(); setModal(null);
  };

  const saveTome = async () => {
    if (!form.titre?.trim() || !form.projet_id) return;
    const d = { ...form, fondatrice_id: getFondId(), updated_at: new Date().toISOString() };
    delete d._edit;
    if (form._edit) await sbPatch("tomes", form._edit, d);
    else (await sbPost("tomes", d)).ok || console.error("[tomes] post échec");
    rTom(); setModal(null);
  };

  const saveChapitre = async () => {
    if (!form.titre?.trim() || !form.tome_id) return;
    const d = { ...form, fondatrice_id: getFondId(), updated_at: new Date().toISOString() };
    delete d._edit;
    if (form._edit) await sbPatch("chapitres", form._edit, d);
    else (await sbPost("chapitres", d)).ok || console.error("[chapitres] post échec");
    rChap(); setModal(null);
  };

  const ONGS = [
    {id:"dashboard",l:"◈ Vue"},
    {id:"collections",l:"📚 Collections"},
    {id:"projets",l:"📖 Projets"},
    {id:"redaction",l:"✍ Rédaction"},
    {id:"ia",l:"◎ IA"},
  ];

  return (
    <div style={{display:"flex",flexDirection:"column",gap:16}}>
      <SH t="Bibliothèque Éditoriale" s="Projets · Tomes · Chapitres · IA"/>

      {/* Onglets */}
      <div style={{display:"flex",gap:5,overflowX:"auto",paddingBottom:2}}>
        {ONGS.map(o=>(
          <button key={o.id} onClick={()=>setOng(o.id)} style={{padding:"5px 11px",borderRadius:99,border:"none",cursor:"pointer",fontSize:11,fontWeight:700,background:ong===o.id?B.violet:B.card,color:ong===o.id?"#fff":B.muted,fontFamily:SA,flexShrink:0}}>{o.l}</button>
        ))}
      </div>

      {/* ── DASHBOARD ── */}
      {ong==="dashboard"&&(
        <div style={{display:"flex",flexDirection:"column",gap:12}}>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:9}}>
            {[
              {l:"Projets",v:kpis[0]?.nb_projets_total||projets.length,acc:true},
              {l:"En cours",v:kpis[0]?.nb_en_cours||projets.filter(p=>p.statut==="en_cours").length},
              {l:"Chapitres",v:kpis[0]?.nb_chapitres_total||chapitres.length},
              {l:"Mots écrits",v:(kpis[0]?.nb_mots_total||0).toLocaleString("fr"),acc:true},
            ].map(s=>(
              <div key={s.l} style={{background:B.card,border:"1px solid "+(s.acc?B.borderG:B.border),borderRadius:12,padding:"12px 11px"}}>
                <div style={{fontSize:20,fontWeight:900,color:s.acc?B.gold:B.violetL,fontFamily:FS}}>{s.v}</div>
                <div style={{fontSize:10,color:B.muted,marginTop:2}}>{s.l}</div>
              </div>
            ))}
          </div>

          {/* Projets récents */}
          <div style={{fontSize:12,fontWeight:800,color:B.cream,marginBottom:4}}>Projets récents</div>
          {projets.slice(0,5).map(p=>(
            <div key={p.id} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:12,padding:"11px 13px",cursor:"pointer"}} onClick={()=>{setProjetActif(p);setOng("redaction");}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                <span style={{fontSize:13,fontWeight:700,color:B.cream,fontFamily:FS}}>{p.titre}</span>
                <span style={{background:sCol(p.statut),color:sTxt(p.statut),borderRadius:99,padding:"2px 8px",fontSize:9,fontWeight:700}}>{p.statut}</span>
              </div>
              <PBar v={p.avancement||0}/>
              <div style={{fontSize:10,color:B.muted,marginTop:3}}>{p.avancement||0}% · {p.type_projet} · {p.public_cible||"—"}</div>
            </div>
          ))}
        </div>
      )}

      {/* ── COLLECTIONS ── */}
      {ong==="collections"&&(
        <div style={{display:"flex",flexDirection:"column",gap:9}}>
          <div style={{display:"flex",justifyContent:"flex-end"}}>
            <Btn sm onClick={()=>{setForm({actif:true,ordre:collections.length,couleur:B.violet,icone:"📚",pole:"STRUCTURE"});setModal("col");}}>+ Collection</Btn>
          </div>
          {collections.map(c=>{
            const pp = projets.filter(p=>p.collection_id===c.id);
            return (
              <div key={c.id} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:13,padding:"13px 14px",borderLeft:"3px solid "+(c.couleur||B.violet)}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
                  <div style={{display:"flex",gap:8,alignItems:"center"}}>
                    <span style={{fontSize:22}}>{c.icone||"📚"}</span>
                    <div>
                      <div style={{fontSize:13,fontWeight:800,color:B.cream,fontFamily:FS}}>{c.nom}</div>
                      {c.public_cible&&<div style={{fontSize:10,color:B.muted}}>{c.public_cible}</div>}
                    </div>
                  </div>
                  <div style={{textAlign:"right"}}>
                    <div style={{display:"flex",gap:4}}>
                      <Btn sm v="ghost" onClick={()=>{setForm({...c,_edit:c.id});setModal("col");}}>✏</Btn>
                      <Btn sm v="danger" onClick={()=>{if(confirm("Supprimer ?"))sbDelete("collections",c.id).then(rCol);}}>✕</Btn>
                    </div>
                  </div>
                </div>
                {c.description&&<div style={{fontSize:11,color:B.muted,lineHeight:1.5}}>{c.description}</div>}
              </div>
            );
          })}
        </div>
      )}

      {/* ── PROJETS ── */}
      {ong==="projets"&&(
        <div style={{display:"flex",flexDirection:"column",gap:9}}>
          <div style={{display:"flex",justifyContent:"flex-end"}}>
            <Btn sm onClick={()=>{setForm({statut:"idée",avancement:0,type_projet:"livre",langue:"Français"});setModal("pro");}}>+ Projet</Btn>
          </div>
          {projets.map(p=>{
            const col = collections.find(c=>c.id===p.collection_id);
            return (
              <div key={p.id} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:13,padding:"13px 14px"}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
                  <div style={{flex:1}}>
                    <div style={{fontSize:13,fontWeight:800,color:B.cream,fontFamily:FS,marginBottom:2}}>{p.titre}</div>
                    {col&&<div style={{fontSize:10,color:B.violetL}}>{col.icone} {col.nom}</div>}
                    <div style={{fontSize:10,color:B.muted}}>{p.type_projet} · {p.public_cible||"—"}</div>
                  </div>
                  <div style={{textAlign:"right",flexShrink:0}}>
                    <span style={{background:sCol(p.statut),color:sTxt(p.statut),borderRadius:99,padding:"2px 8px",fontSize:9,fontWeight:700,display:"block",marginBottom:4}}>{p.statut}</span>
                    {p.prix_vente&&<span style={{fontSize:11,color:B.gold,fontWeight:700}}>{p.prix_vente}€</span>}
                  </div>
                </div>
                <PBar v={p.avancement||0}/>
                <div style={{display:"flex",justifyContent:"space-between",marginTop:4,marginBottom:8}}>
                  <span style={{fontSize:10,color:B.violetL,fontWeight:700}}>{p.avancement||0}%</span>
                  {p.plateforme&&<span style={{fontSize:9,color:B.muted}}>{p.plateforme}</span>}
                </div>
                <div style={{display:"flex",gap:5}}>
                  <Btn sm v="primary" onClick={()=>{setProjetActif(p);setOng("redaction");}}>✍ Ouvrir</Btn>
                  <Btn sm v="ghost" onClick={()=>{setForm({...p,_edit:p.id});setModal("pro");}}>✏</Btn>
                  <Btn sm v="ghost" onClick={()=>{setIaAction("");setProjetActif(p);setOng("ia");}}>◎ IA</Btn>
                  <Btn sm v="danger" onClick={()=>{if(confirm("Supprimer ?"))sbDelete("projets_editoriaux",p.id).then(rPro);}}>✕</Btn>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── RÉDACTION ── */}
      {ong==="redaction"&&(
        <div style={{display:"flex",flexDirection:"column",gap:12}}>
          {/* Sélecteur projet */}
          <div>
            <label style={{fontSize:11,fontWeight:700,color:B.mutedL,letterSpacing:"0.06em",textTransform:"uppercase",display:"block",marginBottom:5}}>Projet actif</label>
            <select value={projetActif?.id||""} onChange={e=>{const p=projets.find(x=>x.id===e.target.value);setProjetActif(p||null);setTomeActif(null);}} style={{width:"100%",background:B.surface,border:"1px solid "+(B.border),borderRadius:10,padding:"9px 12px",color:B.cream,fontSize:13,outline:"none",fontFamily:SA}}>
              <option value="">— Sélectionner un projet —</option>
              {projets.map(p=><option key={p.id} value={p.id}>{p.titre}</option>)}
            </select>
          </div>

          {projetActif&&(
            <>
              {/* Header projet */}
              <div style={{background:B.surface,border:"1px solid "+(B.border),borderRadius:12,padding:"12px 14px"}}>
                <div style={{fontSize:14,fontWeight:800,color:B.cream,fontFamily:FS,marginBottom:3}}>{projetActif.titre}</div>
                <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                  <span style={{background:sCol(projetActif.statut),color:sTxt(projetActif.statut),borderRadius:99,padding:"2px 8px",fontSize:9,fontWeight:700}}>{projetActif.statut}</span>
                  <span style={{fontSize:10,color:B.muted}}>{projetActif.avancement||0}% · {projetActif.type_projet}</span>
                </div>
              </div>

              {/* Tomes */}
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <span style={{fontSize:12,fontWeight:800,color:B.cream}}>Tomes ({tomesProjet.length})</span>
                <Btn sm onClick={()=>{setForm({projet_id:projetActif.id,statut:"en_cours",avancement:0,numero:(tomesProjet.length||0)+1,titre:"Tome "+((tomesProjet.length||0)+1)});setModal("tome");}}>+ Tome</Btn>
              </div>

              {tomesProjet.map(t=>(
                <div key={t.id} style={{background:B.card,border:"1px solid "+(tomeActif?.id===t.id?"rgba(157,37,57,0.5)":B.border),borderRadius:12,padding:"11px 13px"}}>
                  <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                    <div style={{cursor:"pointer"}} onClick={()=>setTomeActif(tomeActif?.id===t.id?null:t)}>
                      <div style={{fontSize:12,fontWeight:700,color:B.cream}}>Tome {t.numero} — {t.titre}</div>
                      {t.resume&&<div style={{fontSize:10,color:B.muted,lineHeight:1.4}}>{t.resume.slice(0,80)}…</div>}
                    </div>
                    <div style={{display:"flex",gap:4,flexShrink:0}}>
                      <Btn sm v="ghost" onClick={()=>{setForm({...t,_edit:t.id});setModal("tome");}}>✏</Btn>
                      <Btn sm v="ghost" onClick={()=>{setTomeActif(t);setIaAction("terminer_tome");setOng("ia");}}>◎</Btn>
                    </div>
                  </div>
                  <PBar v={t.avancement||0}/>

                  {/* Chapitres du tome actif */}
                  {tomeActif?.id===t.id&&(
                    <div style={{marginTop:10}}>
                      <div style={{display:"flex",justifyContent:"space-between",marginBottom:7}}>
                        <span style={{fontSize:11,fontWeight:700,color:B.violetL}}>Chapitres ({chapTome.length})</span>
                        <Btn sm onClick={()=>{setForm({tome_id:t.id,statut:"brouillon",type_contenu:"texte",numero:(chapTome.length||0)+1,titre:"Chapitre "+((chapTome.length||0)+1)});setModal("chap");}}>+ Chapitre</Btn>
                      </div>
                      {chapTome.map(ch=>(
                        <div key={ch.id} style={{background:B.surface,border:"1px solid "+(B.border),borderRadius:10,padding:"9px 11px",marginBottom:6}}>
                          <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                            <div style={{flex:1}}>
                              <div style={{fontSize:11,fontWeight:700,color:B.cream}}>Ch.{ch.numero} — {ch.titre}</div>
                              <div style={{display:"flex",gap:5,marginTop:3,flexWrap:"wrap"}}>
                                <span style={{background:sCol(ch.statut),color:sTxt(ch.statut),borderRadius:99,padding:"1px 6px",fontSize:8,fontWeight:700}}>{ch.statut}</span>
                                {ch.nb_mots&&<span style={{fontSize:9,color:B.muted}}>{ch.nb_mots} mots</span>}
                                <span style={{fontSize:9,color:B.muted}}>{ch.type_contenu}</span>
                              </div>
                            </div>
                            <div style={{display:"flex",gap:4,flexShrink:0}}>
                              <Btn sm v="ghost" onClick={()=>{setForm({...ch,_edit:ch.id});setModal("chap");}}>✏</Btn>
                              <Btn sm v="ghost" onClick={()=>{setTomeActif(t);setIaAction(ch.statut==="validé"?"reecrire_chapitre":"terminer_chapitre");setModal({type:"ia_chap",ch});setOng("ia");}}>◎</Btn>
                              <Btn sm v="danger" onClick={()=>{if(confirm("Supprimer ?"))sbDelete("chapitres",ch.id).then(rChap);}}>✕</Btn>
                            </div>
                          </div>
                          {ch.contenu&&<div style={{fontSize:10,color:B.muted,lineHeight:1.5,marginTop:4,borderTop:"1px solid "+(B.border),paddingTop:5}}>{ch.contenu.slice(0,150)}{ch.contenu.length>150?"…":""}</div>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {/* ── IA BELLAÏA ÉDITORIALE ── */}
      {ong==="ia"&&(
        <div style={{display:"flex",flexDirection:"column",gap:14}}>
          <SH t="Bellaïa Éditoriale" s="Génération de contenu assistée par IA"/>

          {/* Contexte actif */}
          <div style={{background:B.surface,border:"1px solid "+(B.border),borderRadius:12,padding:"11px 14px"}}>
            <div style={{fontSize:11,fontWeight:700,color:B.mutedL,marginBottom:6,letterSpacing:"0.06em",textTransform:"uppercase"}}>Contexte actif</div>
            {projetActif ? (
              <div style={{fontSize:12,color:B.cream}}>📖 {projetActif.titre}{tomeActif ? " · Tome "+(tomeActif.numero)+" : "+(tomeActif.titre) : ""}</div>
            ) : (
              <div style={{fontSize:12,color:B.muted}}>Aucun projet sélectionné — va dans Rédaction pour sélectionner un projet</div>
            )}
          </div>

          {/* Actions IA */}
          <div style={{fontSize:11,fontWeight:700,color:B.mutedL,letterSpacing:"0.06em",textTransform:"uppercase",marginBottom:2}}>Actions disponibles</div>
          {["projet","tome","chapitre"].map(cat=>{
            const actions = IA_ACTIONS.filter(a=>a.need===cat);
            const catLabel = {projet:"📖 Projet",tome:"📚 Tome",chapitre:"✍ Chapitre"}[cat];
            return (
              <div key={cat} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:12,padding:"11px 13px"}}>
                <div style={{fontSize:10,fontWeight:700,color:B.mutedL,marginBottom:8,letterSpacing:"0.06em",textTransform:"uppercase"}}>{catLabel}</div>
                <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                  {actions.map(a=>(
                    <button key={a.id} onClick={()=>lancerIA(a.id, null)} disabled={iaLoading||!projetActif}
                      style={{padding:"6px 11px",borderRadius:8,border:"1px solid "+(B.border),background:B.surface,color:projetActif?B.cream:B.muted,cursor:projetActif?"pointer":"not-allowed",fontSize:11,fontFamily:SA,fontWeight:600}}>
                      {a.label}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}

          {/* Résultat IA */}
          {iaLoading&&(
            <div style={{background:B.card,border:"1px solid "+(B.border),borderRadius:12,padding:"14px",textAlign:"center"}}>
              <div style={{fontSize:13,color:B.gold}}>✦ Bellaïa rédige…</div>
            </div>
          )}
          {iaResult&&(
            <div style={{background:B.card,border:"1px solid "+(B.border),borderRadius:12,padding:"14px"}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:10}}>
                <span style={{fontSize:12,fontWeight:700,color:B.gold}}>✦ Résultat Bellaïa</span>
                <div style={{display:"flex",gap:6}}>
                  <Btn sm v="ghost" onClick={()=>{navigator.clipboard?.writeText(iaResult);}}>📋 Copier</Btn>
                  <Btn sm v="danger" onClick={()=>setIaResult("")}>✕</Btn>
                </div>
              </div>
              <div style={{fontSize:12,color:B.cream,lineHeight:1.8,whiteSpace:"pre-wrap",maxHeight:400,overflowY:"auto"}}>{iaResult}</div>
            </div>
          )}

          {/* Requête libre */}
          <div style={{background:B.surface,border:"1px solid "+(B.border),borderRadius:12,padding:"12px 14px"}}>
            <div style={{fontSize:11,fontWeight:700,color:B.mutedL,marginBottom:8,letterSpacing:"0.06em",textTransform:"uppercase"}}>Requête libre</div>
            <textarea value={iaAction} onChange={e=>setIaAction(e.target.value)} placeholder="Ex : Crée le plan du chapitre 3 sur les animaux de Guyane..." rows={3} style={{width:"100%",background:B.card,border:"1px solid "+(B.border),borderRadius:10,padding:"9px 12px",color:B.cream,fontSize:13,outline:"none",fontFamily:SA,resize:"vertical",boxSizing:"border-box",marginBottom:8}}/>
            <Btn v="primary" full disabled={!iaAction.trim()||iaLoading||!projetActif} onClick={()=>lancerIA(iaAction, null)}>◎ Demander à Bellaïa</Btn>
          </div>
        </div>
      )}

      {/* MODALS */}
      {modal==="col"&&(
        <Mdl title={form._edit?"Modifier collection":"Nouvelle collection"} onClose={()=>setModal(null)}>
          <Fld label="Nom *"><Inp value={form.nom||""} onChange={e=>setForm({...form,nom:e.target.value})} placeholder="Nom de la collection"/></Fld>
          <Fld label="Description"><Inp value={form.description||""} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Description" rows={2}/></Fld>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Icône emoji"><Inp value={form.icone||"📚"} onChange={e=>setForm({...form,icone:e.target.value})}/></Fld>
            <Fld label="Couleur hex"><Inp value={form.couleur||B.violet} onChange={e=>setForm({...form,couleur:e.target.value})}/></Fld>
          </div>
          <Fld label="Public cible"><Inp value={form.public_cible||""} onChange={e=>setForm({...form,public_cible:e.target.value})} placeholder="Ex: Enfants 3-6 ans"/></Fld>
          <Fld label="Pôle"><Sel value={form.pole||"STRUCTURE"} onChange={e=>setForm({...form,pole:e.target.value})} options={["STRUCTURE","EVENTS","GENERAL"]}/></Fld>
          <div style={{display:"flex",gap:8}}><Btn onClick={saveCollection} full>Enregistrer</Btn><Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn></div>
        </Mdl>
      )}
      {modal==="pro"&&(
        <Mdl title={form._edit?"Modifier projet":"Nouveau projet éditorial"} onClose={()=>setModal(null)}>
          <Fld label="Titre *"><Inp value={form.titre||""} onChange={e=>setForm({...form,titre:e.target.value})} placeholder="Titre du projet"/></Fld>
          <Fld label="Sous-titre"><Inp value={form.sous_titre||""} onChange={e=>setForm({...form,sous_titre:e.target.value})} placeholder="Sous-titre (optionnel)"/></Fld>
          <Fld label="Collection"><select value={form.collection_id||""} onChange={e=>setForm({...form,collection_id:e.target.value})} style={{width:"100%",background:B.surface,border:"1px solid "+(B.border),borderRadius:10,padding:"9px 12px",color:B.cream,fontSize:13,outline:"none",fontFamily:SA}}><option value="">— Aucune —</option>{collections.map(c=><option key={c.id} value={c.id}>{c.icone} {c.nom}</option>)}</select></Fld>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Type"><Sel value={form.type_projet||"livre"} onChange={e=>setForm({...form,type_projet:e.target.value})} options={TYPES_PROJ}/></Fld>
            <Fld label="Statut"><Sel value={form.statut||"idée"} onChange={e=>setForm({...form,statut:e.target.value})} options={STATUTS_PROJ}/></Fld>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Niveau"><Sel value={form.niveau||""} onChange={e=>setForm({...form,niveau:e.target.value})} options={["", ...NIVEAUX]}/></Fld>
            <Fld label="Public cible"><Sel value={form.public_cible||""} onChange={e=>setForm({...form,public_cible:e.target.value})} options={["", ...PUBLICS]}/></Fld>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Plateforme"><Sel value={form.plateforme||""} onChange={e=>setForm({...form,plateforme:e.target.value})} options={["", ...PLATEFORMES]}/></Fld>
            <Fld label="Prix vente €"><Inp type="number" value={form.prix_vente||""} onChange={e=>setForm({...form,prix_vente:parseFloat(e.target.value)||null})}/></Fld>
          </div>
          <Fld label={"Avancement : "+(form.avancement||0)+"%"}><input type="range" min={0} max={100} value={form.avancement||0} onChange={e=>setForm({...form,avancement:parseInt(e.target.value)})} style={{width:"100%",accentColor:B.violet}}/></Fld>
          <Fld label="Description / Notes"><Inp value={form.description||""} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Description du projet" rows={3}/></Fld>
          <div style={{display:"flex",gap:8}}><Btn onClick={saveProjet} full>Enregistrer</Btn><Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn></div>
        </Mdl>
      )}
      {modal==="tome"&&(
        <Mdl title={form._edit?"Modifier tome":"Nouveau tome"} onClose={()=>setModal(null)}>
          <Fld label="Numéro"><Inp type="number" value={form.numero||1} onChange={e=>setForm({...form,numero:parseInt(e.target.value)||1})}/></Fld>
          <Fld label="Titre *"><Inp value={form.titre||""} onChange={e=>setForm({...form,titre:e.target.value})} placeholder="Titre du tome"/></Fld>
          <Fld label="Résumé"><Inp value={form.resume||""} onChange={e=>setForm({...form,resume:e.target.value})} placeholder="Résumé du tome" rows={3}/></Fld>
          <Fld label="Statut"><Sel value={form.statut||"en_cours"} onChange={e=>setForm({...form,statut:e.target.value})} options={["en_cours","en_revision","validé","publié"]}/></Fld>
          <Fld label={"Avancement : "+(form.avancement||0)+"%"}><input type="range" min={0} max={100} value={form.avancement||0} onChange={e=>setForm({...form,avancement:parseInt(e.target.value)})} style={{width:"100%",accentColor:B.violet}}/></Fld>
          <div style={{display:"flex",gap:8}}><Btn onClick={saveTome} full>Enregistrer</Btn><Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn></div>
        </Mdl>
      )}
      {modal==="chap"&&(
        <Mdl title={form._edit?"Modifier chapitre":"Nouveau chapitre"} onClose={()=>setModal(null)}>
          <div style={{display:"grid",gridTemplateColumns:"1fr 3fr",gap:10}}>
            <Fld label="N°"><Inp type="number" value={form.numero||1} onChange={e=>setForm({...form,numero:parseInt(e.target.value)||1})}/></Fld>
            <Fld label="Titre *"><Inp value={form.titre||""} onChange={e=>setForm({...form,titre:e.target.value})} placeholder="Titre du chapitre"/></Fld>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Type"><Sel value={form.type_contenu||"texte"} onChange={e=>setForm({...form,type_contenu:e.target.value})} options={TYPES_CHAP}/></Fld>
            <Fld label="Statut"><Sel value={form.statut||"brouillon"} onChange={e=>setForm({...form,statut:e.target.value})} options={STATUTS_CHAP}/></Fld>
          </div>
          <Fld label="Contenu (Markdown)"><Inp value={form.contenu||""} onChange={e=>setForm({...form,contenu:e.target.value})} placeholder="Contenu du chapitre..." rows={8}/></Fld>
          <Fld label="Notes auteur (internes)"><Inp value={form.notes_auteur||""} onChange={e=>setForm({...form,notes_auteur:e.target.value})} placeholder="Notes non publiées" rows={2}/></Fld>
          <div style={{display:"flex",gap:8}}><Btn onClick={saveChapitre} full>Enregistrer</Btn><Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn></div>
        </Mdl>
      )}
    </div>
  );
}

// ── Placeholder pôle fondatrice (modules Phase 2+)

// ═══════════════════════════════════════════════════════════
// BELLA'STRUCTURE — Bibliothèque de modèles numériques
// ═══════════════════════════════════════════════════════════
function BellaStructureF({ user }: any) {
  const [ong, setOng] = useOngletMemorise<string>("structure", "bibliotheque");
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState<any>({});
  const [search, setSearch] = useState("");
  const [filtCat, setFiltCat] = useState("tous");

  const { data: modeles, reload: rMod } = useP1Data("structure_modeles", { select:"*", order:"categorie.asc,ordre.asc", limit:200 }, []);
  const { data: backlog, reload: rBack } = useP1Data("structure_backlog", { select:"*", order:"created_at.desc", limit:100 }, []);

  const CATS = ["tous","Flyers","Catalogues","Tarifs","Devis","Contrats","Checklists","Organisation","Fiches client","Planning","Cahiers des charges","Packs numériques","Autres"];
  const STATUTS = ["brouillon","actif","publié"];

  const getFondId = () => user?.id || "";

  const modelesFiltres = modeles.filter(m => {
    const matchCat = filtCat === "tous" || m.categorie === filtCat;
    const matchSearch = !search || m.nom.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const save = async () => {
    if (!form.nom?.trim()) return;
    const d = { ...form, fondatrice_id: getFondId(), updated_at: new Date().toISOString() };
    delete d._edit;
    if (form._edit) await sbPatch("structure_modeles", form._edit, d);
    else (await sbPost("structure_modeles", d)).ok || console.error("[structure_mo] post échec");
    rMod(); setModal(null);
  };

  const saveBacklog = async () => {
    if (!form.titre?.trim()) return;
    const _rsb = await sbPost("structure_backlog", { ...form, fondatrice_id: getFondId(), statut: "backlog" });
    rBack(); setModal(null);
  };

  const STATUT_COL = {brouillon:"rgba(139,127,168,0.25)",actif:(B.violet)+"25",publié:"rgba(80,180,120,0.2)"};
  const STATUT_TXT = {brouillon:B.mutedL,actif:B.violetL,publié:B.success};

  return (
    <div style={{display:"flex",flexDirection:"column",gap:16}}>
      {/* Header animé */}
      <div style={{background:"linear-gradient(135deg,#0f766e22,#0d948822)",border:"1px solid rgba(13,148,136,0.3)",borderRadius:16,padding:"16px",textAlign:"center"}}>
        <div style={{fontSize:36,marginBottom:6}}>🏗</div>
        <div style={{fontFamily:FS,fontSize:18,fontWeight:900,color:B.cream,marginBottom:3}}>Bella'Structure</div>
        <div style={{fontSize:12,color:B.muted}}>Modèles professionnels · Templates · Documents</div>
        <div style={{display:"flex",justifyContent:"center",gap:10,marginTop:10}}>
          <div style={{background:B.card,border:"1px solid "+(B.border),borderRadius:9,padding:"6px 14px",textAlign:"center"}}>
            <div style={{fontSize:16,fontWeight:700,color:"#0d9488"}}>{modeles.length}</div>
            <div style={{fontSize:9,color:B.muted}}>modèles</div>
          </div>
          <div style={{background:B.card,border:"1px solid "+(B.border),borderRadius:9,padding:"6px 14px",textAlign:"center"}}>
            <div style={{fontSize:16,fontWeight:700,color:B.gold}}>{modeles.filter(m=>m.statut==="publié").length}</div>
            <div style={{fontSize:9,color:B.muted}}>publiés</div>
          </div>
          <div style={{background:B.card,border:"1px solid "+(B.border),borderRadius:9,padding:"6px 14px",textAlign:"center"}}>
            <div style={{fontSize:16,fontWeight:700,color:B.violetL}}>{backlog.length}</div>
            <div style={{fontSize:9,color:B.muted}}>backlog</div>
          </div>
        </div>
      </div>

      {/* Onglets */}
      <div style={{display:"flex",gap:5}}>
        {[["bibliotheque","📚 Bibliothèque"],["backlog","📋 Backlog"],["ajouter","+ Nouveau"]].map(([id,l])=>(
          <button key={id} onClick={()=>setOng(id)} style={{padding:"6px 12px",borderRadius:99,border:"none",cursor:"pointer",fontSize:11,fontWeight:700,background:ong===id?B.violet:B.card,color:ong===id?"#fff":B.muted,fontFamily:SA,flex:1}}>{l}</button>
        ))}
      </div>

      {/* ── BIBLIOTHÈQUE ── */}
      {ong==="bibliotheque"&&(
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Rechercher un modèle..." style={{width:"100%",background:B.surface,border:"1px solid "+(B.border),borderRadius:10,padding:"8px 12px",color:B.cream,fontSize:13,outline:"none",fontFamily:SA,boxSizing:"border-box"}}/>
          <div style={{display:"flex",gap:4,overflowX:"auto",paddingBottom:2}}>
            {CATS.slice(0,8).map(c=>(
              <button key={c} onClick={()=>setFiltCat(c)} style={{padding:"4px 9px",borderRadius:99,border:"1px solid "+(B.border),cursor:"pointer",fontSize:9,fontWeight:700,background:filtCat===c?B.surface:"transparent",color:filtCat===c?B.cream:B.muted,flexShrink:0,fontFamily:SA}}>{c}</button>
            ))}
          </div>
          {modelesFiltres.length===0&&(
            <div style={{textAlign:"center",padding:"28px",color:B.muted}}>
              <div style={{fontSize:36,marginBottom:8}}>📄</div>
              <div style={{fontSize:13}}>Aucun modèle — exécute d'abord le SQL Bella'Structure</div>
            </div>
          )}
          {modelesFiltres.map(m=>(
            <div key={m.id} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:13,padding:"13px 14px"}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
                <div style={{flex:1}}>
                  <div style={{display:"flex",gap:6,alignItems:"center",marginBottom:3}}>
                    <span style={{fontSize:13,fontWeight:700,color:B.cream}}>{m.nom}</span>
                    {m.prix_vente&&<span style={{fontSize:11,fontWeight:700,color:B.gold}}>{m.prix_vente}€</span>}
                  </div>
                  <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
                    <span style={{background:STATUT_COL[m.statut]||B.surface,color:STATUT_TXT[m.statut]||B.muted,borderRadius:99,padding:"2px 8px",fontSize:9,fontWeight:700}}>{m.statut}</span>
                    {m.categorie&&<span style={{fontSize:9,background:(B.violet)+"15",color:B.violetL,borderRadius:4,padding:"2px 6px",fontWeight:700}}>{m.categorie}</span>}
                    {m.visible_client&&<span style={{fontSize:9,background:"rgba(80,180,120,0.15)",color:B.success,borderRadius:4,padding:"2px 6px",fontWeight:700}}>👁 Client</span>}
                  </div>
                </div>
                <div style={{display:"flex",gap:4,flexShrink:0}}>
                  <Btn sm v="ghost" onClick={()=>{setForm({...m,_edit:m.id});setModal("mod");}}>✏</Btn>
                  <Btn sm v="danger" onClick={()=>{if(confirm("Supprimer ?"))sbDelete("structure_modeles",m.id).then(rMod);}}>✕</Btn>
                </div>
              </div>
              {m.description&&<div style={{fontSize:11,color:B.muted,lineHeight:1.5}}>{m.description}</div>}
            </div>
          ))}
        </div>
      )}

      {/* ── BACKLOG ── */}
      {ong==="backlog"&&(
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          <div style={{background:(B.violet)+"10",border:"1px solid "+(B.border),borderRadius:12,padding:"11px 14px",marginBottom:4}}>
            <div style={{fontSize:11,color:B.muted,lineHeight:1.7}}>💡 Le backlog contient les projets ChatGPT et idées à intégrer dans Bellaïa. Chaque entrée peut être convertie en modèle actif.</div>
          </div>
          <Btn sm onClick={()=>{setForm({priorite:"normale"});setModal("back");}}>+ Ajouter au backlog</Btn>
          {backlog.length===0&&<div style={{textAlign:"center",padding:"28px",color:B.muted,fontSize:13}}>Backlog vide</div>}
          {backlog.map(b=>(
            <div key={b.id} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:12,padding:"12px 14px"}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                <span style={{fontSize:13,fontWeight:700,color:B.cream}}>{b.titre}</span>
                <span style={{fontSize:9,background:b.priorite==="haute"?"rgba(180,80,80,0.2)":b.priorite==="normale"?(B.violet+"20"):"rgba(80,80,80,0.2)",color:b.priorite==="haute"?B.danger:b.priorite==="normale"?B.violetL:B.muted,borderRadius:4,padding:"2px 6px",fontWeight:700}}>{b.priorite}</span>
              </div>
              {b.description&&<div style={{fontSize:11,color:B.muted,marginBottom:6,lineHeight:1.5}}>{b.description}</div>}
              {b.source&&<div style={{fontSize:10,color:B.muted}}>📎 Source : {b.source}</div>}
              <div style={{display:"flex",gap:5,marginTop:7}}>
                <Btn sm v="primary" onClick={()=>{setForm({nom:b.titre,description:b.description,categorie:"Autres",statut:"brouillon",visible_client:false});setModal("mod");setOng("bibliotheque");}}>→ Créer modèle</Btn>
                <Btn sm v="danger" onClick={()=>{if(confirm("Supprimer ?"))sbDelete("structure_backlog",b.id).then(rBack);}}>✕</Btn>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── AJOUTER ── */}
      {ong==="ajouter"&&(
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          <div style={{background:B.card,border:"1px solid "+(B.border),borderRadius:14,padding:"14px"}}>
            <div style={{fontSize:13,fontWeight:700,color:B.cream,marginBottom:12}}>Nouveau modèle</div>
            <Fld label="Nom *"><Inp value={form.nom||""} onChange={e=>setForm({...form,nom:e.target.value})} placeholder="Nom du modèle"/></Fld>
            <Fld label="Catégorie"><Sel value={form.categorie||"Autres"} onChange={e=>setForm({...form,categorie:e.target.value})} options={CATS.slice(1)}/></Fld>
            <Fld label="Description"><Inp value={form.description||""} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Description du modèle" rows={2}/></Fld>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
              <Fld label="Prix vente €"><Inp type="number" value={form.prix_vente||""} onChange={e=>setForm({...form,prix_vente:parseFloat(e.target.value)||null})}/></Fld>
              <Fld label="Statut"><Sel value={form.statut||"brouillon"} onChange={e=>setForm({...form,statut:e.target.value})} options={STATUTS}/></Fld>
            </div>
            <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
              <input type="checkbox" checked={!!form.visible_client} onChange={e=>setForm({...form,visible_client:e.target.checked})} id="vc_s" style={{accentColor:B.violet,width:16,height:16}}/>
              <label htmlFor="vc_s" style={{fontSize:12,color:B.cream,cursor:"pointer"}}>Visible par les clients</label>
            </div>
            <div style={{display:"flex",gap:8}}><Btn onClick={save} full>Créer le modèle</Btn><Btn v="ghost" onClick={()=>setForm({})}>Effacer</Btn></div>
          </div>
        </div>
      )}

      {/* MODALS */}
      {modal==="mod"&&(
        <Mdl title={form._edit?"Modifier modèle":"Nouveau modèle"} onClose={()=>setModal(null)}>
          <Fld label="Nom *"><Inp value={form.nom||""} onChange={e=>setForm({...form,nom:e.target.value})} placeholder="Nom du modèle"/></Fld>
          <Fld label="Catégorie"><Sel value={form.categorie||"Autres"} onChange={e=>setForm({...form,categorie:e.target.value})} options={CATS.slice(1)}/></Fld>
          <Fld label="Description"><Inp value={form.description||""} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Description" rows={3}/></Fld>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Prix €"><Inp type="number" value={form.prix_vente||""} onChange={e=>setForm({...form,prix_vente:parseFloat(e.target.value)||null})}/></Fld>
            <Fld label="Statut"><Sel value={form.statut||"brouillon"} onChange={e=>setForm({...form,statut:e.target.value})} options={STATUTS}/></Fld>
          </div>
          <Fld label="Note prix"><Inp value={form.prix_note||""} onChange={e=>setForm({...form,prix_note:e.target.value})} placeholder="ex: À partir de 5€"/></Fld>
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
            <input type="checkbox" checked={!!form.visible_client} onChange={e=>setForm({...form,visible_client:e.target.checked})} id="vc_m" style={{accentColor:B.violet,width:16,height:16}}/>
            <label htmlFor="vc_m" style={{fontSize:12,color:B.cream,cursor:"pointer"}}>Visible par les clients</label>
          </div>
          <div style={{display:"flex",gap:8}}><Btn onClick={save} full>Enregistrer</Btn><Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn></div>
        </Mdl>
      )}
      {modal==="back"&&(
        <Mdl title="Ajouter au backlog" onClose={()=>setModal(null)}>
          <Fld label="Titre *"><Inp value={form.titre||""} onChange={e=>setForm({...form,titre:e.target.value})} placeholder="Titre du projet ou idée"/></Fld>
          <Fld label="Description"><Inp value={form.description||""} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Description, contexte, source ChatGPT..." rows={3}/></Fld>
          <Fld label="Source"><Inp value={form.source||""} onChange={e=>setForm({...form,source:e.target.value})} placeholder="ex: ChatGPT, idée, client..."/></Fld>
          <Fld label="Priorité"><Sel value={form.priorite||"normale"} onChange={e=>setForm({...form,priorite:e.target.value})} options={["basse","normale","haute"]}/></Fld>
          <div style={{display:"flex",gap:8}}><Btn onClick={saveBacklog} full>Ajouter</Btn><Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn></div>
        </Mdl>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// BELLA'EVENTS — Module complet (Catalogue + Commandes + Documents)
// ═══════════════════════════════════════════════════════════
const BE_FILTRES = ["Tous","Anniversaire","Baptême","Baby Shower","Communion","Retraite","Réception privée","Gender Reveal","Événement pro"];
const BE_STATUTS_CMD = ["Demande reçue","Devis envoyé","Acompte reçu","En préparation","Livraison / Installation","Réalisé","Archivé","Annulé"];

// ─── Composant éditeur de devis fondatrice ───────────────────
function ModalGenerationDevis({ demande, user, onClose, onValide }: any) {
  // Lignes initiales : depuis lignes_devis sauvegardées, ou estimation automatique
  const lignesInit = React.useMemo(() => {
    if (demande.lignes_devis && Array.isArray(demande.lignes_devis) && demande.lignes_devis.length > 0) {
      return demande.lignes_devis;
    }
    return analyserDemandeClient({
      prestation: demande.prestation, message: demande.message,
      theme: demande.theme, couleurs: demande.couleurs,
      nbInvites: demande.nb_invites, typeEvt: demande.type_evenement,
      budget: demande.budget,
    });
  }, [demande]);

  const [lignes, setLignes] = React.useState(lignesInit);
  const [envoi,  setEnvoi]  = React.useState(false);
  const [succes, setSucces] = React.useState("");
  const [nouvelleLigne, setNouvelleLigne] = React.useState<{ libelle: string; pole: string; categorie: string; qte: number | string; prixUnitaire: string; note: string }>({libelle:"",pole:"EVENTS",categorie:"",qte:1,prixUnitaire:"",note:""});

  const totalFinal = lignes
    .filter(l => l.statut !== "suggestion" && l.total && l.total > 0)
    .reduce((s, l) => s + Number(l.total), 0);

  const acompte30 = Math.round(totalFinal * 0.3);

  const majLigne = (i, champ, val) => {
    setLignes(ls => ls.map((l, idx) => {
      if (idx !== i) return l;
      const updated = {...l, [champ]: val};
      if (champ === "prixUnitaire" || champ === "qte") {
        const pu = parseFloat(champ==="prixUnitaire"?val:l.prixUnitaire) || 0;
        const q  = parseInt(champ==="qte"?val:l.qte) || 1;
        updated.prixUnitaire = champ==="prixUnitaire" ? val : l.prixUnitaire;
        updated.total = pu * q;
        updated.statut = pu > 0 ? "automatique" : "a_completer";
      }
      return updated;
    }));
  };

  const supprimerLigne = (i) => setLignes(ls => ls.filter((_,idx) => idx !== i));

  const ajouterLigne = () => {
    if (!nouvelleLigne.libelle.trim()) return;
    const pu = parseFloat(nouvelleLigne.prixUnitaire) || 0;
    const q  = parseInt(String(nouvelleLigne.qte)) || 1;
    setLignes(ls => [...ls, {
      ...nouvelleLigne, prixUnitaire: pu, total: pu*q,
      statut: pu > 0 ? "automatique" : "a_completer",
      source: "Ajout manuel fondatrice",
    }]);
    setNouvelleLigne({libelle:"",pole:"EVENTS",categorie:"",qte:1,prixUnitaire:"",note:""});
  };

  const validerEtEnvoyer = async () => {
    setEnvoi(true);
    const numDevis = demande.numero_devis || await genererReference("DEV");
    const montantFinal = totalFinal;
    const acompteFinal = Math.round(montantFinal * 0.3);
    const updates = {
      lignes_devis: JSON.stringify(lignes),
      statut: "devis_envoye",
      numero_devis: numDevis,
      montant_estime: montantFinal,
      montant_acompte: acompteFinal,
      montant_solde: montantFinal - acompteFinal,
      devis_genere_at: new Date().toISOString(),
      devis_envoye_at: new Date().toISOString(),
    };
    const res = await sbPatch("events_demandes", demande.id, updates);
    if (!res.ok) { alert("Erreur sauvegarde devis."); setEnvoi(false); return; }
    // Notification interne
    await creerNotification({
      pole:"EVENTS", type:"validation_devis",
      titre: "Devis "+numDevis+" généré",
      message: "Client : "+(demande.client_prenom||"")+" "+( demande.client_nom||"")+"\nMontant : "+montantFinal+"€\nRéférence : "+demande.reference,
      canal:"interne", pushFondatrice:true,
      sourceTable:"events_demandes", sourceId: demande.id,
    });
    // Message WhatsApp prérempli
    const lienSuivi = "https://bellaia-11-azure.vercel.app";
    const msgWA = [
      "Bonjour "+(demande.client_prenom||"")+",",
      "",
      "Votre devis Bella'Events est disponible.",
      "Référence : "+demande.reference,
      "Devis N° : "+numDevis,
      "Montant : "+montantFinal+"€",
      "Acompte (30%) : "+acompteFinal+"€",
      "",
      "Retrouvez votre dossier ici : "+lienSuivi,
      "",
      "Belle journée, Bella'Events ✨",
    ].join("\n");
    setSucces(numDevis+"|||"+encodeURIComponent(msgWA));
    setEnvoi(false);
  };

  if (succes) {
    const [numDevis, msgEnc] = succes.split("|||");
    const msgDecode = decodeURIComponent(msgEnc);
    return (
      <Mdl title={"Devis "+numDevis+" — Envoi"} onClose={onValide}>
        <div style={{background:"rgba(16,185,129,0.1)",border:"1px solid rgba(16,185,129,0.3)",borderRadius:12,padding:14,marginBottom:14}}>
          <div style={{fontSize:13,fontWeight:700,color:"#10b981",marginBottom:4}}>✅ Devis généré — {numDevis}</div>
          <div style={{fontSize:11,color:B.muted}}>Statut mis à jour → devis_envoyé · Notification interne créée</div>
        </div>
        <div style={{marginBottom:12}}>
          <div style={{fontSize:11,fontWeight:700,color:B.cream,marginBottom:6}}>Envoyer par WhatsApp</div>
          <div style={{fontSize:10,color:B.muted,background:B.surface,borderRadius:8,padding:"8px 10px",lineHeight:1.6,whiteSpace:"pre-wrap",marginBottom:8}}>{msgDecode}</div>
          <a href={WA(msgDecode)} target="_blank" rel="noreferrer"
            style={{display:"block",background:"rgba(37,211,102,0.12)",border:"1px solid rgba(37,211,102,0.3)",borderRadius:10,padding:"11px",textAlign:"center",color:"#25d366",fontWeight:700,fontSize:13,textDecoration:"none",fontFamily:SA}}>
            💬 Ouvrir WhatsApp
          </a>
        </div>
        <div style={{background:"rgba(255,255,255,0.04)",border:"1px dashed rgba(255,255,255,0.15)",borderRadius:10,padding:12,marginBottom:14}}>
          <div style={{fontSize:11,color:B.muted}}>📧 E-mail automatique — service non configuré</div>
          <div style={{fontSize:10,color:B.muted,marginTop:4}}>Configurez SMTP dans les variables Vercel pour activer l'envoi automatique.</div>
        </div>
        <Btn v="gold" full onClick={onValide}>Fermer</Btn>
      </Mdl>
    );
  }

  const COL_STATUT_L = {automatique:"rgba(16,185,129,0.12)", a_completer:"rgba(201,168,76,0.12)", suggestion:"rgba(124,58,237,0.12)"};
  const TXT_STATUT_L = {automatique:"#10b981", a_completer:B.warning, suggestion:B.violetL};

  return (
    <Mdl title={"Devis — "+(demande.reference||demande.id)} onClose={onClose}>
      {/* Résumé client */}
      <div style={{background:B.surface,border:"1px solid "+B.border,borderRadius:10,padding:"10px 12px",marginBottom:12}}>
        <div style={{fontSize:12,fontWeight:700,color:B.cream}}>{demande.client_prenom} {demande.client_nom}</div>
        <div style={{fontSize:11,color:B.muted}}>{demande.prestation} · {demande.type_evenement}</div>
        {demande.date_souhaitee && <div style={{fontSize:10,color:B.muted}}>📅 {new Date(demande.date_souhaitee).toLocaleDateString("fr-FR",{day:"2-digit",month:"long",year:"numeric"})}</div>}
      </div>

      {/* Lignes éditables */}
      <div style={{fontSize:11,fontWeight:700,color:B.cream,marginBottom:6}}>Lignes du devis</div>
      <div style={{display:"flex",flexDirection:"column",gap:6,marginBottom:10,maxHeight:260,overflowY:"auto"}}>
        {lignes.map((l, i) => (
          <div key={i} style={{background:COL_STATUT_L[l.statut]||"rgba(255,255,255,0.04)",borderRadius:8,padding:"8px 10px",border:"1px solid rgba(255,255,255,0.07)"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}>
              <input value={l.libelle} onChange={e=>majLigne(i,"libelle",e.target.value)}
                style={{flex:1,background:"rgba(255,255,255,0.07)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:6,padding:"4px 8px",color:B.cream,fontSize:11,fontFamily:SA,marginRight:6}}/>
              <button onClick={()=>supprimerLigne(i)} style={{background:"none",border:"none",color:B.danger,cursor:"pointer",fontSize:14,padding:"0 4px"}}>✕</button>
            </div>
            <div style={{display:"flex",gap:6}}>
              <div style={{display:"flex",flexDirection:"column",flex:1}}>
                <label style={{fontSize:9,color:B.muted,marginBottom:2}}>Qté</label>
                <input type="number" value={l.qte||1} onChange={e=>majLigne(i,"qte",e.target.value)}
                  style={{background:"rgba(255,255,255,0.07)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:6,padding:"4px 6px",color:B.cream,fontSize:11,fontFamily:SA,width:"100%"}}/>
              </div>
              <div style={{display:"flex",flexDirection:"column",flex:2}}>
                <label style={{fontSize:9,color:B.muted,marginBottom:2}}>Prix unitaire (€)</label>
                <input type="number" value={l.prixUnitaire||""} onChange={e=>majLigne(i,"prixUnitaire",e.target.value)}
                  placeholder="À compléter"
                  style={{background:"rgba(255,255,255,0.07)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:6,padding:"4px 6px",color:B.cream,fontSize:11,fontFamily:SA,width:"100%"}}/>
              </div>
              <div style={{display:"flex",flexDirection:"column",flex:2,justifyContent:"flex-end"}}>
                <label style={{fontSize:9,color:B.muted,marginBottom:2}}>Total</label>
                <div style={{fontSize:13,fontWeight:700,color:l.total?TXT_STATUT_L[l.statut]:B.muted,padding:"4px 6px"}}>
                  {l.total ? l.total+"€" : "—"}
                </div>
              </div>
            </div>
            {l.note && <div style={{fontSize:9,color:B.muted,marginTop:3,fontStyle:"italic"}}>{l.note}</div>}
          </div>
        ))}
      </div>

      {/* Ajouter une ligne */}
      <div style={{background:"rgba(255,255,255,0.04)",borderRadius:8,padding:"8px 10px",marginBottom:12}}>
        <div style={{fontSize:10,color:B.muted,marginBottom:6}}>+ Ajouter une ligne</div>
        <input value={nouvelleLigne.libelle} onChange={e=>setNouvelleLigne({...nouvelleLigne,libelle:e.target.value})}
          placeholder="Libellé de la prestation"
          style={{width:"100%",background:"rgba(255,255,255,0.07)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:6,padding:"6px 8px",color:B.cream,fontSize:11,fontFamily:SA,marginBottom:6,boxSizing:"border-box"}}/>
        <div style={{display:"flex",gap:6}}>
          <input type="number" value={nouvelleLigne.qte||1} onChange={e=>setNouvelleLigne({...nouvelleLigne,qte:e.target.value})}
            placeholder="Qté"
            style={{flex:1,background:"rgba(255,255,255,0.07)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:6,padding:"5px 6px",color:B.cream,fontSize:11,fontFamily:SA}}/>
          <input type="number" value={nouvelleLigne.prixUnitaire||""} onChange={e=>setNouvelleLigne({...nouvelleLigne,prixUnitaire:e.target.value})}
            placeholder="Prix €"
            style={{flex:2,background:"rgba(255,255,255,0.07)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:6,padding:"5px 6px",color:B.cream,fontSize:11,fontFamily:SA}}/>
          <button onClick={ajouterLigne} style={{background:B.violet,border:"none",borderRadius:6,padding:"5px 12px",color:"#fff",fontSize:11,cursor:"pointer",fontFamily:SA}}>+</button>
        </div>
      </div>

      {/* Total */}
      <div style={{background:"rgba(16,185,129,0.08)",border:"1px solid rgba(16,185,129,0.2)",borderRadius:10,padding:"10px 12px",marginBottom:14}}>
        <div style={{display:"flex",justifyContent:"space-between"}}>
          <span style={{fontSize:12,color:B.muted}}>Total</span>
          <span style={{fontSize:16,fontWeight:700,color:"#10b981"}}>{totalFinal}€</span>
        </div>
        <div style={{display:"flex",justifyContent:"space-between",marginTop:4}}>
          <span style={{fontSize:11,color:B.muted}}>Acompte 30%</span>
          <span style={{fontSize:12,color:B.warning}}>{acompte30}€</span>
        </div>
        <div style={{display:"flex",justifyContent:"space-between",marginTop:2}}>
          <span style={{fontSize:11,color:B.muted}}>Solde</span>
          <span style={{fontSize:12,color:B.muted}}>{totalFinal - acompte30}€</span>
        </div>
      </div>

      <div style={{display:"flex",gap:8}}>
        <Btn onClick={validerEtEnvoyer} full v="gold" disabled={envoi}>
          {envoi?"Génération…":"✅ Valider et envoyer le devis"}
        </Btn>
        <Btn onClick={onClose} v="ghost">Annuler</Btn>
      </div>
    </Mdl>
  );
}

// ═══════════════════════════════════════════════════════════
// PROGRAMME À THÈME — Bella'Events × Bella'Food
// src/components/BellaiaApp.tsx — EventsProgrammeF
//
// Demande explicite de Renée-Lise : composer un programme complet
// (thème/décoration + menu par service) pour un événement à thème,
// en piochant dans le catalogue Bella'Food réel (jamais inventé —
// seules les recettes taguées "service_evenement", migration 0081,
// apparaissent en suggestion). Chaque service accepte aussi une ligne
// libre (prix et libellé saisis à la main) : une cliente peut proposer
// ce qu'elle veut, pas seulement les recettes déjà classées.
//
// Traçabilité demandée : chaque programme enregistré reste consultable
// (table events_programmes) — rien n'est envoyé/imprimé sans être
// d'abord sauvegardé.
// ═══════════════════════════════════════════════════════════
const SERVICES_PROGRAMME = ["Thème & décoration", ...SERVICES_EVENEMENT];

// Unités de prix standardisées — demande explicite de Renée-Lise,
// plutôt qu'un champ libre : pièce, assortiment (tailles usuelles
// 10 à 50, au-delà sur devis — affiché en aide sous le champ), L,
// cl, part.
const UNITES_PRIX = [
  { v:"", l:"—" },
  { v:"pièce", l:"pièce" },
  { v:"assortiment", l:"assortiment" },
  { v:"L", l:"L" },
  { v:"cl", l:"cl" },
  { v:"part", l:"part" },
];

// Geste "glisser depuis le bord gauche vers la droite" pour revenir en
// arrière — demande explicite de Renée-Lise, en plus des flèches de
// retour existantes. Ne se déclenche que pour un doigt posé près du
// bord gauche de l'écran (comme le swipe natif iOS), jamais pour un
// geste commencé au milieu du contenu — pour ne jamais interférer
// avec le défilement ou la sélection de texte.
function useSwipeBack(onBack) {
  useEffect(() => {
    if (!onBack) return;
    let startX = null, startY = null, actif = false;
    const debut = (e) => {
      const t = e.touches[0];
      if (!t || t.clientX > 24) { actif = false; return; }
      startX = t.clientX; startY = t.clientY; actif = true;
    };
    // Supprime le geste de retour natif du navigateur/PWA dans la
    // même zone de bord — les deux gestes se déclenchant ensemble
    // produisaient un affichage cassé (chevron natif + notre propre
    // retour qui se chevauchent). touchmove non-passif, uniquement
    // dans la zone de bord concernée, pour ne jamais gêner le
    // défilement normal ailleurs sur l'écran.
    const deplacement = (e) => {
      if (!actif) return;
      const t = e.touches[0];
      if (t && Math.abs(t.clientX - startX) > Math.abs(t.clientY - startY)) e.preventDefault();
    };
    const fin = (e) => {
      if (!actif || startX == null) return;
      const t = e.changedTouches[0];
      if (t) {
        const dx = t.clientX - startX, dy = t.clientY - startY;
        if (dx > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) onBack();
      }
      actif = false; startX = null; startY = null;
    };
    window.addEventListener("touchstart", debut, { passive: true });
    window.addEventListener("touchmove", deplacement, { passive: false });
    window.addEventListener("touchend", fin, { passive: true });
    return () => {
      window.removeEventListener("touchstart", debut);
      window.removeEventListener("touchmove", deplacement);
      window.removeEventListener("touchend", fin);
    };
  }, [onBack]);
}

function EventsProgrammeF({ user }: any) {
  const [vue, setVue] = useState("liste"); // "liste" | "compositeur"
  const [programmes, setProgrammes] = useState([]);
  const [lProg, setLProg] = useState(true);
  const [recettes, setRecettes] = useState([]);
  const [detailProg, setDetailProg] = useState(null);
  const FORM_INIT_PROG = { client_nom:"", client_tel:"", occasion:"", theme_nom:"", theme_description:"", decoration_notes:"", date_evenement:"", nb_personnes:"" };
  const [form, setForm] = useState(FORM_INIT_PROG);
  const [lignes, setLignes] = useState([]); // {service, libelle, prix, qte, origine:"catalogue"|"libre"}
  // Images réellement attachées au programme — demande explicite :
  // "+ Utiliser" doit illustrer la proposition, pas juste citer un
  // titre en texte ; le devis imprimé doit pouvoir montrer les photos.
  const [images, setImages] = useState([]); // [{titre, image_url}]
  const [enregistrement, setEnregistrement] = useState("idle");
  // Id du programme en cours de modification — null quand on crée un
  // nouveau programme (y compris via "Dupliquer", qui part d'une copie
  // mais n'a pas encore d'id propre). Demande explicite de Renée-Lise :
  // modifier, remanier, dupliquer un programme existant.
  const [editingId, setEditingId] = useState(null);

  const [visuelsDecoration, setVisuelsDecoration] = useState([]);
  const [erreurProg, setErreurProg] = useState(null);

  const charger = useCallback(async () => {
    setLProg(true); setErreurProg(null);
    const token = await getTokenAsync();
    try {
      const [rProg, rRec, rVis] = await Promise.all([
        fetch(SB_URL+"/rest/v1/events_programmes?select=*&order=created_at.desc&limit=100", { headers:{ apikey:SB_KEY, Authorization:"Bearer "+token } }),
        fetch(SB_URL+"/rest/v1/food_recettes?select=id,nom,prix_conseille,service_evenement&service_evenement=not.is.null&order=nom.asc&limit=300", { headers:{ apikey:SB_KEY, Authorization:"Bearer "+token } }),
        fetch(SB_URL+"/rest/v1/events_visuels_decoration?select=*&order=created_at.desc&limit=200", { headers:{ apikey:SB_KEY, Authorization:"Bearer "+token } }),
      ]);
      // Un 401 (ou le jeton anonyme faute de session) ne doit jamais se
      // traduire par une liste silencieusement vide — demande explicite
      // de Renée-Lise après plusieurs incidents du même genre.
      if (!rProg.ok || token === SB_KEY) {
        setErreurProg(
          rProg.status === 401 || token === SB_KEY
            ? "Votre session a expiré. Déconnectez-vous puis reconnectez-vous, et réessayez."
            : "Impossible de charger les programmes (erreur "+rProg.status+")."
        );
      }
      setProgrammes(rProg.ok ? await rProg.json() : []);
      setRecettes(rRec.ok ? await rRec.json() : []);
      setVisuelsDecoration(rVis.ok ? await rVis.json() : []);
    } catch (e) {
      setErreurProg(e?.message || "Connexion impossible au serveur.");
      setProgrammes([]); setRecettes([]); setVisuelsDecoration([]);
    }
    setLProg(false);
  }, []);
  useEffect(() => { charger(); }, [charger]);

  // Accepte la virgule décimale française ("4,50") aussi bien que le
  // point — demande explicite de Renée-Lise, les claviers numériques
  // affichent souvent une virgule et parseFloat seul la rejette.
  const nombreFr = (v) => { const n = parseFloat(String(v).replace(",", ".")); return isNaN(n) ? 0 : n; };

  const ajouterLigneCatalogue = (service, recetteId) => {
    if (!recetteId) return;
    const r = recettes.find(x => x.id === recetteId);
    if (!r) return;
    setLignes(ls => [...ls, { service, libelle: r.nom, prix: r.prix_conseille != null ? parseFloat(r.prix_conseille) : 0, qte: 1, unite: "", origine: "catalogue" }]);
  };
  const ajouterLigneLibre = (service) => setLignes(ls => [...ls, { service, libelle: "", prix: 0, qte: 1, unite: "", origine: "libre" }]);
  const majLigne = (i, champ, val) => setLignes(ls => ls.map((l, idx) => idx === i ? { ...l, [champ]: val } : l));
  const supprimerLigne = (i) => setLignes(ls => ls.filter((_, idx) => idx !== i));
  const totalLigne = (l) => (parseFloat(l.prix) || 0) * (parseFloat(l.qte) || 1);
  const totalProgramme = lignes.reduce((s, l) => s + totalLigne(l), 0);

  const nouveauProgramme = () => { setForm(FORM_INIT_PROG); setLignes([]); setImages([]); setIaIdees([]); setIaErreur(null); setEditingId(null); setVue("compositeur"); };

  // Charge un programme existant dans le compositeur — pour le
  // modifier (editingId = son id, enregistrer fera un PATCH) ou le
  // dupliquer (editingId = null, enregistrer créera un nouveau
  // programme avec sa propre référence).
  const chargerProgrammeDansForm = (p, { dupliquer = false } = {}) => {
    const lignesP = typeof p.lignes === "string" ? JSON.parse(p.lignes) : (p.lignes || []);
    setForm({
      client_nom: p.client_nom || "", client_tel: p.client_tel || "",
      occasion: p.occasion || "", theme_nom: p.theme_nom || "",
      theme_description: p.theme_description || "", decoration_notes: p.decoration_notes || "",
      date_evenement: p.date_evenement || "", nb_personnes: p.nb_personnes != null ? String(p.nb_personnes) : "",
    });
    setLignes(lignesP.map(l => ({ ...l, qte: l.qte || 1, unite: l.unite || "" })));
    const imagesP = typeof p.images === "string" ? JSON.parse(p.images) : (p.images || []);
    setImages(imagesP);
    setEditingId(dupliquer ? null : p.id);
    setIaIdees([]); setIaErreur(null);
    setDetailProg(null);
    setVue("compositeur");
  };

  useSwipeBack(vue === "compositeur" ? () => setVue("liste") : detailProg ? () => setDetailProg(null) : null);

  // ── Idées depuis une photo (décoration ou menu) — demande de
  // Renée-Lise. Les prix renvoyés sont des estimations IA, jamais des
  // prix réels de catalogue — affichés comme tels, jamais insérés
  // comme un prix validé.
  const [iaCharge, setIaCharge] = useState(false);
  const [iaIdees, setIaIdees] = useState([]);
  const [iaErreur, setIaErreur] = useState(null);

  const analyserPhoto = async (file, type) => {
    setIaErreur(null); setIaCharge(true); setIaIdees([]);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const [meta, b64] = String(dataUrl).split(",");
      const mediaType = (meta.match(/data:([^;]+);/) || [])[1] || file.type || "image/jpeg";
      const token = await getTokenAsync();
      const r = await fetch("/api/ia/decoration-menu", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer "+token },
        body: JSON.stringify({ imageBase64: b64, mediaType, type, occasion: form.occasion || form.theme_nom || "" }),
      });
      const d = await r.json();
      if (!r.ok) { setIaErreur(d.error || "Échec de l'analyse."); setIaCharge(false); return; }
      setIaIdees((d.idees || []).map(i => ({ ...i, _type: type })));
      if ((d.idees || []).length === 0 && d.texteBrut) setIaErreur("Réponse inattendue de l'IA — réessayez avec une autre photo.");

      // Toute photo utilisée doit rester enregistrée, pas seulement
      // analysée puis perdue — demande explicite de Renée-Lise.
      // Échec d'enregistrement : jamais bloquant pour l'analyse elle-même.
      try {
        const chemin = `decoration/analyse-${Date.now()}.${(mediaType.split("/")[1]||"jpg")}`;
        const upload = await fetch(`${SB_URL}/storage/v1/object/stocks-images/${chemin}`, {
          method: "POST",
          headers: { apikey: SB_KEY, Authorization: "Bearer "+token, "Content-Type": mediaType },
          body: Uint8Array.from(atob(b64), c => c.charCodeAt(0)),
        });
        if (upload.ok) {
          const imageUrl = `${SB_URL}/storage/v1/object/public/stocks-images/${chemin}`;
          const res = await sbPost("events_visuels_decoration", {
            titre: (type === "decoration" ? "Photo décoration analysée" : "Photo menu analysée") + " — " + new Date().toLocaleDateString("fr-FR"),
            occasion: form.occasion || null, theme: form.theme_nom || null, image_url: imageUrl,
            notes: "Photo source d'une analyse IA (idées "+(type==="decoration"?"décoration":"menu")+").",
          });
          const row = Array.isArray(res?.data) ? res.data[0] : res?.data;
          if (res?.ok && row) setVisuelsDecoration(vs => [row, ...vs]);
        }
      } catch {}
    } catch (e) {
      setIaErreur(e?.message || "Erreur réseau.");
    }
    setIaCharge(false);
  };

  const ajouterIdeeDecoration = (idee) => {
    setForm(f => ({ ...f, decoration_notes: (f.decoration_notes ? f.decoration_notes + "\n" : "") + "• " + idee.nom + (idee.description ? " — "+idee.description : "") + (idee.estimation_prix != null ? " (≈"+idee.estimation_prix+"€, estimation IA)" : "") }));
    setIaIdees(ls => ls.filter(i => i !== idee));
  };
  const ajouterIdeeMenu = (idee) => {
    const service = SERVICES_EVENEMENT.includes(idee.service) ? idee.service : SERVICES_EVENEMENT[0];
    setLignes(ls => [...ls, { service, libelle: idee.plat + (idee.description ? " — "+idee.description : "") + " (estimation IA)", prix: idee.estimation_prix != null ? parseFloat(idee.estimation_prix) : 0, origine: "ia" }]);
    setIaIdees(ls => ls.filter(i => i !== idee));
  };

  // ── Bibliothèque de ses propres photos de décoration (migration
  // 0083) — demande explicite "les deux" (ses photos + IA en
  // complément) pour l'item "visuels de décoration". Réutilise le
  // bucket stocks-images déjà en place (StocksF) plutôt que d'en créer
  // un nouveau — pas d'action Supabase supplémentaire à lui demander.
  const [visuelForm, setVisuelForm] = useState({ titre:"", occasion:"", theme:"" });
  const [visuelUpload, setVisuelUpload] = useState(false);
  const uploaderVisuel = async (file) => {
    if (!visuelForm.titre.trim()) { alert("Donnez un titre à ce visuel avant de l'envoyer."); return; }
    setVisuelUpload(true);
    try {
      const token = await getTokenAsync();
      const chemin = `decoration/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.\-_]/g,"_")}`;
      const r = await fetch(`${SB_URL}/storage/v1/object/stocks-images/${chemin}`, {
        method: "POST",
        headers: { apikey: SB_KEY, Authorization: "Bearer "+token, "Content-Type": file.type || "application/octet-stream" },
        body: file,
      });
      if (!r.ok) { alert("Échec de l'envoi de la photo."); setVisuelUpload(false); return; }
      const imageUrl = `${SB_URL}/storage/v1/object/public/stocks-images/${chemin}`;
      const res = await sbPost("events_visuels_decoration", {
        titre: visuelForm.titre.trim(), occasion: visuelForm.occasion || null, theme: visuelForm.theme || null, image_url: imageUrl,
      });
      if (!res.ok) { alert("Erreur enregistrement : "+(res.error||"inconnue")); setVisuelUpload(false); return; }
      const row = Array.isArray(res.data) ? res.data[0] : res.data;
      if (row) setVisuelsDecoration(vs => [row, ...vs]);
      setVisuelForm({ titre:"", occasion:"", theme:"" });
    } catch { alert("Erreur lors de l'envoi."); }
    setVisuelUpload(false);
  };
  // Attache réellement l'image au programme (pas juste son titre en
  // texte) — demande explicite : "+ Utiliser" doit illustrer la
  // proposition, et le devis imprimé doit pouvoir montrer les photos.
  // Note texte courte en plus (jamais l'URL brute : une longue URL
  // dans un champ texte cassait l'affichage).
  const ajouterVisuelAuxNotes = (v) => {
    setForm(f => ({ ...f, decoration_notes: (f.decoration_notes ? f.decoration_notes + "\n" : "") + "📸 "+v.titre+" (visuel joint)" }));
    setImages(ims => ims.some(im => im.image_url === v.image_url) ? ims : [...ims, { titre: v.titre, image_url: v.image_url }]);
  };
  const retirerImage = (image_url) => setImages(ims => ims.filter(im => im.image_url !== image_url));

  // Génération d'un visuel par IA (OpenAI gpt-image-1, choix confirmé
  // par Renée-Lise) — distincte des photos qu'elle fournit elle-même ;
  // le résultat porte toujours la mention "Généré par IA" dans ses notes.
  const [iaVisuelCharge, setIaVisuelCharge] = useState(false);
  const [iaVisuelErreur, setIaVisuelErreur] = useState(null);
  // Photo de référence optionnelle pour la génération — demande
  // explicite de Renée-Lise : pouvoir partir d'une de ses photos déjà
  // importées, tout en gardant la génération texte-seul possible sans
  // en sélectionner aucune.
  const [visuelReference, setVisuelReference] = useState(null);
  const genererVisuelIA = async () => {
    if (!visuelForm.titre.trim()) { alert("Donnez un titre à ce visuel avant de le générer."); return; }
    setIaVisuelErreur(null); setIaVisuelCharge(true);
    try {
      const token = await getTokenAsync();
      let imageReferenceBase64 = null, imageReferenceMediaType = null;
      if (visuelReference) {
        const rImg = await fetch(visuelReference.image_url);
        if (!rImg.ok) { setIaVisuelErreur("Impossible de récupérer la photo de référence."); setIaVisuelCharge(false); return; }
        const buf = await rImg.arrayBuffer();
        imageReferenceMediaType = rImg.headers.get("content-type") || "image/png";
        let binaire = ""; const octets = new Uint8Array(buf);
        for (let i = 0; i < octets.length; i += 0x8000) binaire += String.fromCharCode.apply(null, octets.subarray(i, i+0x8000));
        imageReferenceBase64 = btoa(binaire);
      }
      const r = await fetch("/api/ia/generer-visuel-decoration", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer "+token },
        body: JSON.stringify({ titre: visuelForm.titre.trim(), occasion: visuelForm.occasion || form.occasion, theme: visuelForm.theme || form.theme_nom, description: form.theme_description, imageReferenceBase64, imageReferenceMediaType }),
      });
      const d = await r.json();
      if (!r.ok) { setIaVisuelErreur(d.error || "Échec de la génération."); setIaVisuelCharge(false); return; }
      if (d.visuel) setVisuelsDecoration(vs => [d.visuel, ...vs]);
      setVisuelForm({ titre:"", occasion:"", theme:"" });
      setVisuelReference(null);
    } catch (e) { setIaVisuelErreur(e?.message || "Erreur réseau."); }
    setIaVisuelCharge(false);
  };
  const visuelsPertinents = visuelsDecoration.filter(v =>
    (!form.occasion || !v.occasion || v.occasion === form.occasion) && (!form.theme_nom || !v.theme || v.theme === form.theme_nom)
  );

  // Les lignes "libres" (hors catalogue Food) demandées explicitement
  // par Renée-Lise doivent alimenter le catalogue plutôt que rester
  // invisibles : nouveau plat → créé en brouillon avec son prix ;
  // plat déjà connu mais sans prix → prix comblé. Un prix déjà présent
  // dans le catalogue n'est JAMAIS écrasé (même garde "is.null" que la
  // validation des prix pâtisserie) — une ligne de programme reste
  // toujours modifiable pour elle sans toucher au catalogue si elle le
  // souhaite simplement ponctuellement.
  const synchroniserCatalogue = async (lignesAEnregistrer) => {
    const token = await getTokenAsync();
    for (const l of lignesAEnregistrer) {
      if (l.origine !== "libre" || !l.libelle?.trim()) continue;
      try {
        const rExist = await fetch(`${SB_URL}/rest/v1/food_recettes?nom=ilike.${encodeURIComponent(l.libelle.trim())}&select=id,prix_conseille&limit=1`, { headers:{ apikey:SB_KEY, Authorization:"Bearer "+token } });
        const existants = rExist.ok ? await rExist.json() : [];
        if (existants.length === 0) {
          await fetch(`${SB_URL}/rest/v1/food_recettes`, {
            method: "POST",
            headers:{ apikey:SB_KEY, Authorization:"Bearer "+token, "Content-Type":"application/json", Prefer:"return=minimal" },
            body: JSON.stringify({ nom: l.libelle.trim(), prix_conseille: l.prix ? parseFloat(l.prix) : null, service_evenement: l.service, statut: "brouillon" }),
          });
        } else if (existants[0].prix_conseille == null && l.prix) {
          await fetch(`${SB_URL}/rest/v1/food_recettes?id=eq.${existants[0].id}&prix_conseille=is.null`, {
            method: "PATCH",
            headers:{ apikey:SB_KEY, Authorization:"Bearer "+token, "Content-Type":"application/json", Prefer:"return=minimal" },
            body: JSON.stringify({ prix_conseille: parseFloat(l.prix) }),
          });
        }
      } catch (e) { console.error("[EventsProgrammeF] synchroniserCatalogue:", e); }
    }
  };

  const enregistrerProgramme = async () => {
    if (!form.client_nom?.trim()) { alert("Nom de la cliente requis."); return; }
    setEnregistrement("en_cours");
    const payloadCommun = {
      client_nom: form.client_nom.trim(), client_tel: form.client_tel || null,
      occasion: form.occasion || null, theme_nom: form.theme_nom || null,
      theme_description: form.theme_description || null, decoration_notes: form.decoration_notes || null,
      date_evenement: form.date_evenement || null,
      nb_personnes: form.nb_personnes ? parseInt(form.nb_personnes, 10) || null : null,
      lignes: JSON.stringify(lignes), images: JSON.stringify(images), total: totalProgramme,
    };
    if (editingId) {
      const res = await sbPatch("events_programmes", editingId, payloadCommun);
      setEnregistrement(res.ok ? "ok" : "erreur");
      if (res.ok) { await synchroniserCatalogue(lignes); setVue("liste"); setEditingId(null); charger(); }
      else alert("Échec de l'enregistrement.\n"+(res.error||""));
      return;
    }
    let reference = "PROG-"+Date.now();
    try { reference = await genererReference("PROG"); } catch {}
    const res = await sbPost("events_programmes", { ...payloadCommun, reference, statut: "brouillon" });
    setEnregistrement(res.ok ? "ok" : "erreur");
    if (res.ok) { await synchroniserCatalogue(lignes); setVue("liste"); charger(); }
    else alert("Échec de l'enregistrement.\n"+(res.error||""));
  };

  const imprimerProgramme = (p) => {
    const lignesP = typeof p.lignes === "string" ? JSON.parse(p.lignes) : (p.lignes || []);
    const imagesP = typeof p.images === "string" ? JSON.parse(p.images) : (p.images || []);
    const parService: Record<string, typeof lignesP> = {};
    lignesP.forEach(l => { (parService[l.service] = parService[l.service] || []).push(l); });
    const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><title>Programme ${p.reference||""}</title><style>
      body{font-family:Georgia,serif;margin:0;padding:24px;color:#1a1a1a}
      h1{color:#6b1a2b;font-size:22px;margin:0 0 4px}
      .sub{color:#6b7280;font-size:12px;margin-bottom:20px}
      .bloc{background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:12px;margin-bottom:14px}
      h2{font-size:14px;color:#6b1a2b;margin:0 0 6px}
      table{width:100%;border-collapse:collapse}
      td{padding:5px 8px;border-bottom:1px solid #f3f4f6;font-size:13px}
      .total{font-weight:700;font-size:16px;color:#6b1a2b;text-align:right;margin-top:14px}
      .galerie{display:flex;flex-wrap:wrap;gap:8px}
      .galerie figure{margin:0;width:130px}
      .galerie img{width:130px;height:130px;object-fit:cover;border-radius:8px;border:1px solid #e5e7eb}
      .galerie figcaption{font-size:10px;color:#6b7280;text-align:center;margin-top:3px}
      @media print{body{padding:10px}}
      </style></head><body>
      <h1>Programme — ${p.occasion||p.theme_nom||"Événement"}</h1>
      <div class="sub">${p.client_nom||""}${p.date_evenement?" · "+p.date_evenement:""}${p.nb_personnes?" · "+p.nb_personnes+" personnes":""} · Réf. ${p.reference||""}</div>
      ${p.theme_nom ? `<div class="bloc"><h2>Thème</h2><div>${p.theme_nom}</div>${p.theme_description?`<div style="margin-top:4px;font-size:12px;color:#555">${p.theme_description}</div>`:""}</div>` : ""}
      ${p.decoration_notes ? `<div class="bloc"><h2>Décoration</h2><div style="font-size:12px">${p.decoration_notes}</div></div>` : ""}
      ${imagesP.length > 0 ? `<div class="bloc"><h2>Visuels</h2><div class="galerie">${imagesP.map(im=>`<figure><img src="${im.image_url}" alt="${im.titre||""}"/><figcaption>${im.titre||""}</figcaption></figure>`).join("")}</div></div>` : ""}
      ${Object.entries(parService).map(([service,ls])=>`<div class="bloc"><h2>${service}</h2><table>${ls.map(l=>{const qte=parseFloat(l.qte)||1;const total=(parseFloat(l.prix)||0)*qte;const prefixe=(qte>1||l.unite)?qte+(l.unite?" "+l.unite:"")+" × ":"";return `<tr><td>${prefixe}${l.libelle}</td><td style="text-align:right">${l.prix?total.toFixed(2)+"€":"—"}</td></tr>`;}).join("")}</table></div>`).join("")}
      <div class="total">Total : ${parseFloat(p.total||0).toFixed(2)}€</div>
      </body></html>`;
    const w = window.open("", "_blank");
    if (w) { w.document.write(html); w.document.close(); w.focus(); setTimeout(() => w.print(), 300); }
  };

  if (lProg && vue === "liste") return <div style={{textAlign:"center",padding:20,color:B.muted,fontSize:12}}>Chargement…</div>;

  if (vue === "compositeur") return (
    <div style={{display:"flex",flexDirection:"column",gap:12}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",position:"sticky",top:"var(--bellaia-haut, env(safe-area-inset-top, 0px))",zIndex:5,background:B.night,padding:"6px 0"}}>
        <div style={{fontSize:13,fontWeight:800,color:B.cream}}>{editingId?"Modifier le programme":"Nouveau programme"}</div>
        <Btn sm v="ghost" onClick={()=>{setVue("liste");setEditingId(null);}}>‹ Retour</Btn>
      </div>
      <div style={{background:B.card,border:"1px solid "+B.border,borderRadius:12,padding:12,display:"flex",flexDirection:"column",gap:8}}>
        <Fld label="Cliente *"><Inp value={form.client_nom} onChange={e=>setForm({...form,client_nom:e.target.value})} placeholder="Nom de la cliente"/></Fld>
        <Fld label="Téléphone"><Inp value={form.client_tel} onChange={e=>setForm({...form,client_tel:e.target.value})} placeholder="+594..."/></Fld>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
          <Fld label="Occasion"><Inp value={form.occasion} onChange={e=>setForm({...form,occasion:e.target.value})} placeholder="Noël, anniversaire..."/></Fld>
          <Fld label="Date"><Inp type="date" value={form.date_evenement} onChange={e=>setForm({...form,date_evenement:e.target.value})}/></Fld>
        </div>
        <Fld label="Nombre de personnes"><Inp type="number" value={form.nb_personnes} onChange={e=>setForm({...form,nb_personnes:e.target.value})} placeholder="Ex. 20"/></Fld>
        <Fld label="Thème"><Inp value={form.theme_nom} onChange={e=>setForm({...form,theme_nom:e.target.value})} placeholder="Nom du thème"/></Fld>
        <Fld label="Description du thème"><Inp value={form.theme_description} onChange={e=>setForm({...form,theme_description:e.target.value})} rows={2}/></Fld>
        <Fld label="Décoration"><Inp value={form.decoration_notes} onChange={e=>setForm({...form,decoration_notes:e.target.value})} rows={2} placeholder="Éléments de décoration prévus"/></Fld>
      </div>

      {/* Idées depuis une photo — décoration ou menu, estimations IA
          jamais confondues avec un prix réel de catalogue. */}
      <div style={{background:B.card,border:"1px solid "+B.border,borderRadius:12,padding:12,display:"flex",flexDirection:"column",gap:8}}>
        <div style={{fontSize:11,fontWeight:700,color:"#065f46",letterSpacing:0.5,textTransform:"uppercase"}}>📷 Idées depuis une photo</div>
        <div style={{fontSize:10,color:B.muted}}>Photographiez un article de décoration ou une fiche menu — l'IA propose des idées avec une estimation de prix (indicative, jamais un prix réel du catalogue).</div>
        <div style={{display:"flex",gap:8}}>
          <label style={{flex:1,textAlign:"center",background:"rgba(201,168,76,0.15)",border:"1px solid rgba(201,168,76,0.4)",borderRadius:8,padding:"8px",color:B.gold,fontSize:11,fontWeight:700,cursor:iaCharge?"wait":"pointer",fontFamily:SA}}>
            {iaCharge?"Analyse…":"🎨 Photo décoration"}
            <input type="file" accept="image/*" disabled={iaCharge} style={{display:"none"}} onChange={e=>{const f=e.target.files?.[0]; if(f) analyserPhoto(f,"decoration"); e.target.value="";}}/>
          </label>
          <label style={{flex:1,textAlign:"center",background:"rgba(21,128,61,0.15)",border:"1px solid rgba(21,128,61,0.4)",borderRadius:8,padding:"8px",color:"#4ade80",fontSize:11,fontWeight:700,cursor:iaCharge?"wait":"pointer",fontFamily:SA}}>
            {iaCharge?"Analyse…":"🍽 Photo menu"}
            <input type="file" accept="image/*" disabled={iaCharge} style={{display:"none"}} onChange={e=>{const f=e.target.files?.[0]; if(f) analyserPhoto(f,"menu"); e.target.value="";}}/>
          </label>
        </div>
        {iaErreur && <div style={{fontSize:10,color:"#f87171",background:"rgba(248,113,113,0.08)",borderRadius:8,padding:"8px 10px"}}>{iaErreur}</div>}
        {iaIdees.map((idee,i)=>(
          <div key={i} style={{background:"rgba(255,255,255,0.05)",borderRadius:8,padding:"8px 10px",display:"flex",justifyContent:"space-between",alignItems:"center",gap:8}}>
            <div style={{fontSize:11,color:"#fff"}}>
              <strong>{idee._type==="decoration"?idee.nom:(idee.service+" — "+idee.plat)}</strong>
              {idee.description && <div style={{color:B.muted,fontSize:10,marginTop:2}}>{idee.description}</div>}
              {idee.estimation_prix!=null && <div style={{color:B.gold,fontSize:10,marginTop:2}}>≈ {idee.estimation_prix}€ (estimation IA)</div>}
            </div>
            <Btn sm v="gold" onClick={()=>idee._type==="decoration"?ajouterIdeeDecoration(idee):ajouterIdeeMenu(idee)}>+ Ajouter</Btn>
          </div>
        ))}
      </div>

      {/* Vos propres photos de décoration — bibliothèque taguée par
          occasion/thème, proposée au bon moment dans le compositeur. */}
      <div style={{background:B.card,border:"1px solid "+B.border,borderRadius:12,padding:12,display:"flex",flexDirection:"column",gap:8}}>
        <div style={{fontSize:11,fontWeight:700,color:"#065f46",letterSpacing:0.5,textTransform:"uppercase"}}>📸 Vos visuels de décoration</div>
        <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          <div style={{flex:"1 1 140px"}}><Inp value={visuelForm.titre} onChange={e=>setVisuelForm(f=>({...f,titre:e.target.value}))} placeholder="Titre du visuel"/></div>
          <div style={{flex:"1 1 120px"}}><Inp value={visuelForm.occasion} onChange={e=>setVisuelForm(f=>({...f,occasion:e.target.value}))} placeholder="Occasion (optionnel)"/></div>
          <div style={{flex:"1 1 120px"}}><Inp value={visuelForm.theme} onChange={e=>setVisuelForm(f=>({...f,theme:e.target.value}))} placeholder="Thème (optionnel)"/></div>
        </div>
        <div style={{display:"flex",gap:8}}>
          <label style={{flex:1,textAlign:"center",background:"rgba(201,168,76,0.15)",border:"1px solid rgba(201,168,76,0.4)",borderRadius:8,padding:"8px",color:B.gold,fontSize:11,fontWeight:700,cursor:visuelUpload?"wait":"pointer",fontFamily:SA}}>
            {visuelUpload?"Envoi…":"+ Ajouter une photo"}
            <input type="file" accept="image/*" disabled={visuelUpload} style={{display:"none"}} onChange={e=>{const f=e.target.files?.[0]; if(f) uploaderVisuel(f); e.target.value="";}}/>
          </label>
          <button onClick={genererVisuelIA} disabled={iaVisuelCharge} style={{flex:1,background:"rgba(124,58,237,0.15)",border:"1px solid rgba(124,58,237,0.4)",borderRadius:8,padding:"8px",color:"#a78bfa",fontSize:11,fontWeight:700,fontFamily:SA,cursor:iaVisuelCharge?"wait":"pointer"}}>
            {iaVisuelCharge?"Génération…":"✨ Générer avec l'IA"}
          </button>
        </div>
        {visuelReference ? (
          <div style={{display:"flex",alignItems:"center",gap:8,background:"rgba(124,58,237,0.08)",border:"1px solid rgba(124,58,237,0.3)",borderRadius:8,padding:"5px 9px"}}>
            <img src={visuelReference.image_url} alt="" style={{width:28,height:28,objectFit:"cover",borderRadius:5}}/>
            <span style={{fontSize:10,color:"#a78bfa",flex:1}}>Référence : {visuelReference.titre}</span>
            <button onClick={()=>setVisuelReference(null)} style={{background:"none",border:"none",color:B.muted,cursor:"pointer",fontSize:13}}>✕</button>
          </div>
        ) : visuelsDecoration.length>0 && (
          <div style={{fontSize:9,color:B.muted,fontStyle:"italic"}}>Astuce : touchez une photo ci-dessous pour vous en servir de référence pour la génération.</div>
        )}
        {iaVisuelErreur && <div style={{fontSize:10,color:"#f87171"}}>{iaVisuelErreur}</div>}
        {visuelsPertinents.length>0 && (
          <div style={{display:"flex",gap:8,overflowX:"auto",paddingBottom:4}}>
            {visuelsPertinents.map(v=>(
              <div key={v.id} style={{flexShrink:0,width:100,display:"flex",flexDirection:"column",gap:4}}>
                <div onClick={()=>setVisuelReference(r=>r?.id===v.id?null:v)} style={{position:"relative",cursor:"pointer"}} title="Toucher pour utiliser comme référence">
                  <img src={v.image_url} alt={v.titre} style={{width:100,height:100,objectFit:"cover",borderRadius:8,border:"2px solid "+(visuelReference?.id===v.id?"#a78bfa":B.border)}}/>
                  {v.notes?.includes("Généré par IA") && (
                    <span style={{position:"absolute",top:3,left:3,background:"rgba(124,58,237,0.85)",color:"#fff",fontSize:8,fontWeight:700,borderRadius:4,padding:"1px 4px"}}>IA</span>
                  )}
                  {visuelReference?.id===v.id && (
                    <span style={{position:"absolute",bottom:3,right:3,background:"#a78bfa",color:"#fff",fontSize:8,fontWeight:700,borderRadius:4,padding:"1px 4px"}}>📎 Réf.</span>
                  )}
                </div>
                <div style={{fontSize:9,color:B.cream,textAlign:"center"}}>{v.titre}</div>
                <Btn sm v="ghost" onClick={()=>ajouterVisuelAuxNotes(v)}>+ Utiliser</Btn>
              </div>
            ))}
          </div>
        )}
        {visuelsDecoration.length===0 && <div style={{fontSize:10,color:B.muted,fontStyle:"italic"}}>Aucun visuel ajouté pour l'instant.</div>}
      </div>

      {/* Images réellement jointes à CE programme — s'affichent dans
          le détail et sur l'imprimable/devis. */}
      {images.length > 0 && (
        <div style={{background:B.card,border:"1px solid "+B.border,borderRadius:12,padding:12,display:"flex",flexDirection:"column",gap:8}}>
          <div style={{fontSize:11,fontWeight:700,color:"#065f46",letterSpacing:0.5,textTransform:"uppercase"}}>🖼 Images jointes à ce programme ({images.length})</div>
          <div style={{display:"flex",gap:8,overflowX:"auto",paddingBottom:4}}>
            {images.map(im=>(
              <div key={im.image_url} style={{flexShrink:0,width:90,display:"flex",flexDirection:"column",gap:4}}>
                <img src={im.image_url} alt={im.titre} style={{width:90,height:90,objectFit:"cover",borderRadius:8,border:"1px solid "+B.border}}/>
                <div style={{fontSize:9,color:B.cream,textAlign:"center"}}>{im.titre}</div>
                <Btn sm v="ghost" onClick={()=>retirerImage(im.image_url)}>✕ Retirer</Btn>
              </div>
            ))}
          </div>
        </div>
      )}

      {SERVICES_PROGRAMME.map(service => {
        const recettesService = recettes.filter(r => r.service_evenement === service);
        const lignesService = lignes.map((l,i)=>({...l,_idx:i})).filter(l => l.service === service);
        if (service === "Thème & décoration") return null; // déjà couvert par le bloc ci-dessus
        return (
          <div key={service} style={{background:B.card,border:"1px solid "+B.border,borderRadius:12,padding:12,display:"flex",flexDirection:"column",gap:6}}>
            <div style={{fontSize:11,fontWeight:700,color:"#065f46",letterSpacing:0.5,textTransform:"uppercase"}}>{service}</div>
            {lignesService.map(l => (
              <div key={l._idx} style={{display:"flex",flexDirection:"column",gap:3}}>
                <div style={{display:"flex",gap:6,alignItems:"center"}}>
                  <input value={l.libelle} onChange={e=>majLigne(l._idx,"libelle",e.target.value)} disabled={l.origine==="catalogue"}
                    style={{flex:2,background:"rgba(255,255,255,0.06)",border:"1px solid "+B.border,borderRadius:8,padding:"6px 9px",color:"#fff",fontSize:12,fontFamily:SA}}/>
                  <input type="text" inputMode="decimal" title="Quantité" value={l.qte ?? 1} onChange={e=>majLigne(l._idx,"qte",nombreFr(e.target.value)||1)}
                    style={{width:42,background:"rgba(255,255,255,0.06)",border:"1px solid "+B.border,borderRadius:8,padding:"6px 5px",color:"#fff",fontSize:12,fontFamily:SA,textAlign:"center"}}/>
                  <select value={l.unite||""} onChange={e=>majLigne(l._idx,"unite",e.target.value)}
                    style={{width:88,background:"#1a1a2e",border:"1px solid "+B.border,borderRadius:8,padding:"6px 3px",color:"#fff",fontSize:10,fontFamily:SA}}>
                    {UNITES_PRIX.map(u=><option key={u.v} value={u.v}>{u.l}</option>)}
                  </select>
                  <input type="text" inputMode="decimal" title="Prix pour cette unité" value={l.prix} onChange={e=>majLigne(l._idx,"prix",nombreFr(e.target.value))}
                    style={{width:64,background:"rgba(255,255,255,0.06)",border:"1px solid "+B.border,borderRadius:8,padding:"6px 7px",color:"#fff",fontSize:12,fontFamily:SA}}/>
                  <button onClick={()=>supprimerLigne(l._idx)} style={{background:"rgba(248,113,113,0.12)",border:"none",borderRadius:8,padding:"6px 9px",color:"#f87171",cursor:"pointer"}}>✕</button>
                </div>
                {((parseFloat(l.qte)||1) > 1 || l.unite) && <div style={{fontSize:9,color:B.muted,paddingLeft:2}}>{l.qte||1}{l.unite?" "+l.unite:""} × {(parseFloat(l.prix)||0).toFixed(2)}€ = {totalLigne(l).toFixed(2)}€</div>}
                {l.unite==="assortiment" && <div style={{fontSize:9,color:B.muted,paddingLeft:2,fontStyle:"italic"}}>Tailles courantes : 10, 15, 20, 30, 40, 50 — au-delà, sur devis.</div>}
              </div>
            ))}
            <div style={{display:"flex",gap:6}}>
              <select onChange={e=>{ajouterLigneCatalogue(service,e.target.value);e.target.value="";}} defaultValue=""
                style={{flex:1,background:"#1a1a2e",border:"1px solid "+B.border,borderRadius:8,padding:"6px 9px",color:"#fff",fontSize:11,fontFamily:SA}}>
                <option value="">+ Depuis le catalogue Food…</option>
                {recettesService.map(r=><option key={r.id} value={r.id}>{r.nom}{r.prix_conseille!=null?" — "+parseFloat(r.prix_conseille).toFixed(2)+"€":""}</option>)}
              </select>
              <Btn sm v="ghost" onClick={()=>ajouterLigneLibre(service)}>+ Libre</Btn>
            </div>
          </div>
        );
      })}

      <div style={{display:"flex",justifyContent:"space-between",padding:"10px 4px",fontSize:14,fontWeight:800,color:B.gold}}>
        <span>Total</span><span>{totalProgramme.toFixed(2)}€</span>
      </div>
      <Btn onClick={enregistrerProgramme} full v="gold" disabled={enregistrement==="en_cours"}>
        {enregistrement==="en_cours"?"Enregistrement…":"💾 Enregistrer le programme"}
      </Btn>
    </div>
  );

  if (detailProg) {
    const lignesP = typeof detailProg.lignes === "string" ? JSON.parse(detailProg.lignes) : (detailProg.lignes||[]);
    return (
      <div style={{display:"flex",flexDirection:"column",gap:10}}>
        <div style={{display:"flex",justifyContent:"space-between",position:"sticky",top:"var(--bellaia-haut, env(safe-area-inset-top, 0px))",zIndex:5,background:B.night,padding:"6px 0"}}>
          <div style={{fontSize:13,fontWeight:800,color:B.cream}}>{detailProg.reference}</div>
          <Btn sm v="ghost" onClick={()=>setDetailProg(null)}>‹ Retour</Btn>
        </div>
        <div style={{background:B.card,border:"1px solid "+B.border,borderRadius:12,padding:12,fontSize:12,color:B.cream}}>
          <div><strong>{detailProg.client_nom}</strong>{detailProg.client_tel?" · "+detailProg.client_tel:""}</div>
          {detailProg.occasion && <div style={{color:B.muted,marginTop:3}}>{detailProg.occasion}{detailProg.date_evenement?" · "+detailProg.date_evenement:""}</div>}
          {detailProg.nb_personnes && <div style={{color:B.muted,marginTop:3}}>👥 {detailProg.nb_personnes} personnes</div>}
          {detailProg.theme_nom && <div style={{marginTop:6}}>🎨 {detailProg.theme_nom}</div>}
          {(() => {
            const imagesP = typeof detailProg.images === "string" ? JSON.parse(detailProg.images) : (detailProg.images || []);
            return imagesP.length > 0 && (
              <div style={{display:"flex",gap:8,overflowX:"auto",marginTop:8,paddingBottom:2}}>
                {imagesP.map(im=>(
                  <img key={im.image_url} src={im.image_url} alt={im.titre} title={im.titre} style={{flexShrink:0,width:70,height:70,objectFit:"cover",borderRadius:8,border:"1px solid "+B.border}}/>
                ))}
              </div>
            );
          })()}
          <div style={{marginTop:8,borderTop:"1px solid "+B.border,paddingTop:8}}>
            {lignesP.map((l,i)=>{
              const qte = parseFloat(l.qte)||1;
              const prefixe = (qte>1||l.unite) ? qte+(l.unite?" "+l.unite:"")+" × " : "";
              return (
                <div key={i} style={{display:"flex",justifyContent:"space-between",padding:"3px 0"}}>
                  <span>{l.service} — {prefixe}{l.libelle}</span><span>{l.prix?((parseFloat(l.prix)||0)*qte).toFixed(2)+"€":"—"}</span>
                </div>
              );
            })}
          </div>
          <div style={{display:"flex",justifyContent:"space-between",marginTop:8,fontWeight:800,color:B.gold}}>
            <span>Total</span><span>{parseFloat(detailProg.total||0).toFixed(2)}€</span>
          </div>
        </div>
        <div style={{display:"flex",gap:8}}>
          <Btn v="ghost" onClick={()=>chargerProgrammeDansForm(detailProg)}>✏ Modifier</Btn>
          <Btn v="ghost" onClick={()=>chargerProgrammeDansForm(detailProg,{dupliquer:true})}>⎘ Dupliquer</Btn>
        </div>
        <Btn onClick={()=>imprimerProgramme(detailProg)} full v="gold">🖨 Imprimer / Version cliente</Btn>
      </div>
    );
  }

  return (
    <div style={{display:"flex",flexDirection:"column",gap:9}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div style={{fontSize:13,fontWeight:800,color:B.cream}}>Programmes ({programmes.length})</div>
        <Btn sm v="gold" onClick={nouveauProgramme}>+ Nouveau programme</Btn>
      </div>
      {erreurProg && (
        <div style={{background:"rgba(248,113,113,0.08)",border:"1px solid rgba(248,113,113,0.3)",borderRadius:10,padding:"10px 13px",fontSize:12,color:"#f87171"}}>
          ⚠ {erreurProg}
        </div>
      )}
      {!erreurProg && programmes.length===0 && <div style={{textAlign:"center",padding:24,color:B.muted,fontSize:13}}>Aucun programme enregistré pour l'instant.</div>}
      {programmes.map(p=>(
        <div key={p.id} onClick={()=>setDetailProg(p)} style={{background:B.card,border:"1px solid "+B.border,borderRadius:12,padding:"12px 14px",cursor:"pointer"}}>
          <div style={{display:"flex",justifyContent:"space-between"}}>
            <div>
              <div style={{fontSize:13,fontWeight:700,color:B.cream}}>{p.client_nom}</div>
              <div style={{fontSize:10,color:B.muted}}>{p.occasion||p.theme_nom||"Programme"}{p.date_evenement?" · "+p.date_evenement:""}{p.nb_personnes?" · 👥 "+p.nb_personnes:""}</div>
            </div>
            <div style={{display:"flex",alignItems:"center",gap:8}}>
              <div style={{fontSize:13,fontWeight:700,color:B.gold}}>{parseFloat(p.total||0).toFixed(2)}€</div>
              <button onClick={(e)=>{e.stopPropagation();chargerProgrammeDansForm(p,{dupliquer:true});}} title="Dupliquer"
                style={{background:"rgba(255,255,255,0.07)",border:"1px solid "+B.border,borderRadius:8,padding:"4px 7px",color:B.muted,cursor:"pointer",fontSize:11}}>⎘</button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function BellaEventsF({ user }: any) {
  const [ong, setOng] = useOngletMemorise<string>("events", "demandes");
  const [modalDevis, setModalDevis] = useState(false);
  const [formDevis, setFormDevis] = useState<any>({});
  const [modalConflit, setModalConflit] = useState(null); // {demande, conflits, dateDebut, dateFin}
  const [modalDevisGen, setModalDevisGen] = useState(null); // demande → ouverture éditeur devis
  // Demandes reçues via le formulaire client (table events_demandes)
  const [demandesEvents, setDemandesEvents] = useState([]);
  const [lDem, setLDem] = useState(true);
  const [erreurDem, setErreurDem] = useState(null);
  const rDem = useCallback(async () => {
    setLDem(true); setErreurDem(null);
    try {
      const token = await getTokenAsync();
      const r = await fetch((SB_URL)+"/rest/v1/events_demandes?select=*&order=created_at.desc&limit=100", {
        headers: { apikey: SB_KEY, Authorization: "Bearer "+(token), "Content-Type": "application/json" },
      });
      if (!r.ok) {
        const errBody = await r.text();
        console.error("[Bellaïa][events_demandes] Erreur lecture HTTP "+r.status+":", errBody);
        setErreurDem(
          r.status === 401 || token === SB_KEY
            ? "Votre session a expiré. Déconnectez-vous puis reconnectez-vous, et réessayez."
            : "Impossible de charger les demandes (erreur "+r.status+"). Vérifiez la connexion ou la configuration Supabase."
        );
        setDemandesEvents([]);
      } else {
        const rows = await r.json();
        
        setDemandesEvents(Array.isArray(rows) ? rows : []);
      }
    } catch (e) {
      console.error("[Bellaïa][events_demandes] Erreur réseau:", e);
      setErreurDem("Connexion impossible au serveur. Réessayez dans un instant.");
      setDemandesEvents([]);
    }
    setLDem(false);
  }, []);
  useEffect(() => { rDem(); }, [rDem]);
  const nbNouvelles = demandesEvents.filter(c => c.statut === "Nouvelle demande").length;

  const STATUTS_EV = ["Nouvelle demande","À traiter","Devis envoyé","Accepté","Refusé","Converti en commande"];
  const COL_STATUT = {
    "Nouvelle demande":"rgba(201,168,76,0.2)","À traiter":"rgba(124,58,237,0.2)",
    "Devis envoyé":"rgba(59,130,246,0.2)","Accepté":"rgba(16,185,129,0.2)",
    "Refusé":"rgba(180,80,80,0.2)","Converti en commande":"rgba(80,180,120,0.2)"
  };
  const TXT_STATUT = {
    "Nouvelle demande":B.warning,"À traiter":B.violetL,"Devis envoyé":"#3b82f6",
    "Accepté":B.success,"Refusé":B.danger,"Converti en commande":B.success
  };

  const changerStatut = async (d, statut) => {
    const ancienStatut = d.statut;
    const rPatch6296 = await sbPatch("events_demandes", d.id, { statut, updated_at: new Date().toISOString() });
    if (!rPatch6296.ok) console.error("[changerStatut] Patch events_demandes échoué:", rPatch6296.error);
    await ecrireAudit({
      module: "events_demandes", entiteId: d.id, entiteRef: d.reference,
      action: "changement_statut", ancienStatut, nouveauStatut: statut, user,
    });
    rDem();
  };

  // Création manuelle d'un devis interne par la fondatrice — écrit dans events_demandes
  const creerDevisInterne = async () => {
    if (!formDevis.client?.trim() || !formDevis.tel?.trim()) { alert("Client et téléphone requis."); return; }
    const ref = await genererReference("BE");
    const reference = await genererReference("BE");
    const montantNum = parseFloat(formDevis.montant) || 0;
    const acompteNum = parseFloat(formDevis.acompte) || 0;
    const soldeNum   = montantNum - acompteNum;
    const demande = sanitizeEventsDemandePayload({
      reference,
      statut:          formDevis.statut || "nouvelle_demande",
      client_prenom:   formDevis.client.trim(),
      client_nom:      "",
      client_tel:      formDevis.tel.trim(),
      client_email:    formDevis.email || null,
      date_souhaitee:  formDevis.date  || null,
      heure_souhaitee: formDevis.heure || null,
      nb_invites:      formDevis.invites || null,
      theme:           formDevis.theme   || null,
      couleurs:        formDevis.couleurs|| null,
      budget:          formDevis.budget  || null,
      pole:            "Bella'Events",
      categorie:       formDevis.categorie || null,
      prestation:      formDevis.prestation || "Devis interne",
      type_prestation: "prestation",
      acompte:         acompteNum > 0 ? acompteNum+"€" : null,
      montant_estime:  montantNum || null,
      montant_acompte: acompteNum || null,
      montant_solde:   soldeNum   || null,
    });
    const res = await sbPost("events_demandes", demande);
    if (!res.ok) {
      console.error("[Bellaïa] Échec création devis interne:", res.error);
      const sb = res.error;
      const msg = [
        "Erreur HTTP "+res.status,
        sb?.message ? "Message : "+sb.message : null,
        sb?.details ? "Détails : "+sb.details : null,
        sb?.hint    ? "Hint : "+sb.hint       : null,
      ].filter(Boolean).join("\n");
      alert("Le devis n'a pas pu être enregistré :\n\n"+msg);
      return;
    }
    await ecrireAudit({
      module: "events_demandes", entiteId: ref, entiteRef: reference,
      action: "creation", nouveauStatut: demande.statut,
      commentaire: "Devis créé manuellement côté fondatrice", user,
    });
    setModalDevis(false);
    setFormDevis({});
    rDem();
  };

  // Convertir une demande en commande validée (events_commandes)
  const convertirEnCommande = async (d) => {
    const referenceCmd = await genererReference("BEC");
    const cmd = {
      reference: referenceCmd,
      client_nom: (d.client_prenom+" "+(d.client_nom||"")).trim(),
      client_tel: d.client_tel,
      type_evenement: d.type_evenement || d.presta_nom,
      date_evenement: d.date_souhaitee,
      nb_invites: d.nb_invites ? parseInt(d.nb_invites)||null : null,
      detail_besoin: d.message || d.presta_nom,
      montant_total: d.montant || null,
      acompte: d.acompte || null,
      statut: "Demande reçue",
      notes: "Convertie depuis demande "+(d.reference||d.id),
      fondatrice_id: user?.id,
    };
    const rECmd = await sbPost("events_commandes", cmd);
    if (!rECmd.ok) {
      alert("La commande n'a pas pu être créée.\n"+(rECmd.error||"Réessayez."));
      return;
    }
    await ecrireAudit({
      module: "events_commandes", entiteId: d.id, entiteRef: referenceCmd,
      action: "creation", commentaire: "Convertie depuis demande "+(d.reference||d.id), user,
    });
    await changerStatut(d, "Converti en commande");

    // Création automatique dans le planning si une date est connue
    if (d.date_souhaitee) {
      const heure = d.heure_souhaitee || "10:00";
      const dateDebut = new Date(d.date_souhaitee+"T"+(heure.replace("h",":").padEnd(5,"0")));
      const dureeMin = d.duree_estimee_min || 120;
      const dateFin = new Date(dateDebut.getTime() + dureeMin*60000);
      const res = await creerEvenementPlanning({
        pole: "EVENTS", titre: (d.presta_nom||"Événement")+" — "+(d.client_prenom||""),
        dateDebut, dateFin, typeActivite: "evenement",
        sourceTable: "events_commandes", sourceId: referenceCmd,
      }, { user });
      if (!res.ok) {
        setModalConflit({ demande: d, conflits: res.conflits, dateDebut, dateFin, referenceCmd });
      }
    }
  };

  // Forcer la création planning malgré le conflit (fondatrice uniquement)
  const forcerCreationPlanning = async () => {
    if (!modalConflit) return;
    const { demande, dateDebut, dateFin, referenceCmd } = modalConflit;
    await creerEvenementPlanning({
      pole: "EVENTS", titre: (demande.presta_nom||"Événement")+" — "+(demande.client_prenom||""),
      dateDebut, dateFin, typeActivite: "evenement",
      sourceTable: "events_commandes", sourceId: referenceCmd,
    }, { force: true, user });
    setModalConflit(null);
  };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:14}}>
      <div style={{background:"linear-gradient(135deg,rgba(6,95,70,0.3),rgba(16,185,129,0.1))",border:"1px solid rgba(6,95,70,0.4)",borderRadius:16,padding:"14px 16px",textAlign:"center"}}>
        <div style={{fontSize:32,marginBottom:4}}>✨</div>
        <div style={{fontFamily:FS,fontSize:17,fontWeight:900,color:B.cream,marginBottom:2}}>Bella'Events</div>
        <div style={{fontSize:11,color:B.muted}}>Papeterie · Décoration · Location · Coordination légère</div>
      </div>
      {/* Onglets */}
      <div style={{display:"flex",gap:5,overflowX:"auto"}}>
        {[["demandes","📋 Demandes"+(nbNouvelles>0 ? " ("+(nbNouvelles)+")" : "")],["catalogue","🛍 Catalogue"],["commandes","📦 Commandes"],["documents","📄 Documents"],["programme","🎉 Programme à thème"],["preparation","🛒 Préparation & budget"],["papeterie","✂️ Atelier papeterie"],["mediatheque","🖼️ Médiathèque"]].map(([id,l])=>(
          <button key={id} onClick={()=>setOng(id)} style={{padding:"6px 12px",borderRadius:99,border:"none",cursor:"pointer",fontSize:11,fontWeight:700,background:ong===id?"#065f46":B.card,color:ong===id?"#fff":B.muted,fontFamily:SA,flexShrink:0,position:"relative"}}>{l}</button>
        ))}
      </div>

      {/* Onglet Programme à thème */}
      {ong==="programme" && <EventsProgrammeF user={user}/>}
      {ong==="preparation" && <EventsModuleLazy nom="preparation"/>}
      {ong==="papeterie" && <EventsModuleLazy nom="papeterie"/>}
      {ong==="mediatheque" && <EventsModuleLazy nom="mediatheque"/>}

      {/* Onglet Demandes */}
      {ong==="demandes" && (
        <div style={{display:"flex",flexDirection:"column",gap:9}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}>
            <div style={{fontSize:13,fontWeight:800,color:B.cream}}>Demandes de devis & réservations ({demandesEvents.length})</div>
            <Btn sm v="gold" onClick={()=>{setFormDevis({statut:"À traiter"});setModalDevis(true);}}>+ Créer un devis</Btn>
          </div>
          {lDem && <div style={{textAlign:"center",padding:"20px",color:B.muted,fontSize:12}}>Chargement…</div>}
          {!lDem && erreurDem && (
            <div style={{background:"rgba(180,80,80,0.12)",border:"1px solid rgba(180,80,80,0.35)",borderRadius:12,padding:"14px",textAlign:"center"}}>
              <div style={{fontSize:12,color:B.danger,fontWeight:700,marginBottom:6}}>⚠ {erreurDem}</div>
              <Btn sm v="ghost" onClick={rDem}>Réessayer</Btn>
            </div>
          )}
          {!lDem && !erreurDem && demandesEvents.length===0 && <div style={{textAlign:"center",padding:"24px",color:B.muted,fontSize:13}}>Aucune demande reçue pour le moment</div>}
          {!lDem && !erreurDem && demandesEvents.map(c=>(
            <div key={c.id} style={{background:B.card,border:"1px solid "+B.border,borderRadius:13,padding:"14px"}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                <div>
                  <span style={{fontSize:10,color:B.gold,fontWeight:700,marginRight:6}}>{c.reference || c.id}</span>
                  <span style={{background:COL_STATUT[c.statut]||"rgba(255,255,255,0.05)",color:TXT_STATUT[c.statut]||B.muted,fontSize:9,fontWeight:700,borderRadius:4,padding:"2px 7px"}}>{c.statut}</span>
                </div>
                <span style={{fontSize:11,color:B.muted}}>{c.created_at ? fmt(c.created_at.split("T")[0]) : ""}</span>
              </div>
              <div style={{fontSize:13,fontWeight:700,color:B.cream,marginBottom:2}}>{c.client_prenom} {c.client_nom}</div>
              <div style={{fontSize:11,color:B.muted,marginBottom:4}}>{c.prestation}{c.categorie?" · "+c.categorie:""}{c.prix?" · "+c.prix:""}</div>
              {c.client_tel && <div style={{fontSize:10,color:B.muted}}>📞 {c.client_tel}</div>}
              {c.client_email && <div style={{fontSize:10,color:B.muted}}>✉️ {c.client_email}</div>}
              {(c.date_souhaitee || c.heure_souhaitee) && <div style={{fontSize:10,color:B.muted}}>📅 {c.date_souhaitee?fmt(c.date_souhaitee):"Date à définir"}{c.heure_souhaitee?" à "+c.heure_souhaitee:""}</div>}
              {c.type_evenement && <div style={{fontSize:10,color:B.muted}}>{"🎉 "+c.type_evenement+(c.nb_invites?" · "+c.nb_invites+" invités":"")}</div>}
              {c.theme && <div style={{fontSize:10,color:B.muted}}>🎨 Thème : {c.theme}</div>}
              {c.budget && <div style={{fontSize:10,color:B.muted}}>💰 Budget : {c.budget}</div>}
              {c.message && <div style={{fontSize:10,color:B.muted,marginTop:4,fontStyle:"italic"}}>"{c.message}"</div>}
              <div style={{display:"flex",gap:6,marginTop:8,flexWrap:"wrap"}}>
                {STATUTS_EV.map(s=>(
                  <button key={s} onClick={()=>changerStatut(c, s)} style={{fontSize:9,padding:"3px 7px",borderRadius:4,border:"1px solid "+(s===c.statut?"#10b981":"rgba(255,255,255,0.1)"),background:s===c.statut?"rgba(16,185,129,0.15)":"transparent",color:s===c.statut?"#10b981":B.muted,cursor:"pointer",fontFamily:SA}}>{s}</button>
                ))}
              </div>
              {/* Estimation devis automatique fondatrice */}
              {(()=>{
                const lg = analyserDemandeClient({
                  prestation: c.prestation, message: c.message,
                  theme: c.theme, couleurs: c.couleurs,
                  nbInvites: c.nb_invites, typeEvt: c.type_evenement,
                  budget: c.budget,
                });
                return lg.length > 0 ? <div style={{marginTop:8}}><LignesDevisAuto lignes={lg} nbInvites={parseInt(c.nb_invites)||0}/></div> : null;
              })()}
              {c.statut!=="Converti en commande" && (
                <div style={{display:"flex",gap:6,marginTop:8,flexWrap:"wrap"}}>
                  {c.statut!=="devis_envoye" && c.statut!=="accepte" && (
                    <Btn sm v="gold" onClick={()=>setModalDevisGen(c)}>📄 Générer le devis</Btn>
                  )}
                  {(c.statut==="devis_envoye"||c.statut==="accepte") && (
                    <Btn sm v="ghost" onClick={()=>setModalDevisGen(c)}>✏ Modifier le devis</Btn>
                  )}
                  <Btn sm v="ghost" onClick={()=>convertirEnCommande(c)}>→ Convertir en commande</Btn>
                </div>
              )}
            </div>
          ))}
        </div>

      )}
      {ong==="catalogue" && <BellaEventsCatalogue user={user}/>}
      {ong==="commandes" && <BellaEventsCommandes user={user}/>}
      {ong==="documents" && <BellaEventsDocuments user={user}/>}

      {/* Modale génération / édition devis fondatrice */}
      {modalDevisGen && (
        <ModalGenerationDevis
          demande={modalDevisGen}
          user={user}
          onClose={()=>setModalDevisGen(null)}
          onValide={()=>{setModalDevisGen(null); rDem();}}
        />
      )}

      {/* Modale création devis interne fondatrice */}
      {modalDevis && (
        <Mdl title="Créer un devis" onClose={()=>{setModalDevis(false);setFormDevis({});}}>
          <Fld label="Client *"><Inp value={formDevis.client||""} onChange={e=>setFormDevis({...formDevis,client:e.target.value})} placeholder="Nom du client"/></Fld>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Téléphone *"><Inp value={formDevis.tel||""} onChange={e=>setFormDevis({...formDevis,tel:e.target.value})} placeholder="+594..."/></Fld>
            <Fld label="Email"><Inp type="email" value={formDevis.email||""} onChange={e=>setFormDevis({...formDevis,email:e.target.value})} placeholder="email@..."/></Fld>
          </div>
          <Fld label="Prestation"><Inp value={formDevis.prestation||""} onChange={e=>setFormDevis({...formDevis,prestation:e.target.value})} placeholder="Nom de la prestation"/></Fld>
          <Fld label="Catégorie"><Sel value={formDevis.categorie||""} onChange={e=>setFormDevis({...formDevis,categorie:e.target.value})} options={["", ...EVENTS_CATEGORIES.map(c=>c.id)]}/></Fld>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Date"><Inp type="date" value={formDevis.date||""} onChange={e=>setFormDevis({...formDevis,date:e.target.value})}/></Fld>
            <Fld label="Heure"><Inp value={formDevis.heure||""} onChange={e=>setFormDevis({...formDevis,heure:e.target.value})} placeholder="14h00"/></Fld>
          </div>
          <Fld label="Nombre d'invités"><Inp type="number" value={formDevis.invites||""} onChange={e=>setFormDevis({...formDevis,invites:e.target.value})}/></Fld>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Thème"><Inp value={formDevis.theme||""} onChange={e=>setFormDevis({...formDevis,theme:e.target.value})}/></Fld>
            <Fld label="Couleurs"><Inp value={formDevis.couleurs||""} onChange={e=>setFormDevis({...formDevis,couleurs:e.target.value})}/></Fld>
          </div>
          <Fld label="Budget annoncé (€)"><Inp type="number" value={formDevis.budget||""} onChange={e=>setFormDevis({...formDevis,budget:e.target.value})}/></Fld>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Montant (€)"><Inp type="number" value={formDevis.montant||""} onChange={e=>setFormDevis({...formDevis,montant:e.target.value})}/></Fld>
            <Fld label="Acompte (€)"><Inp type="number" value={formDevis.acompte||""} onChange={e=>setFormDevis({...formDevis,acompte:e.target.value})}/></Fld>
          </div>
          <Fld label="Statut"><Sel value={formDevis.statut||"À traiter"} onChange={e=>setFormDevis({...formDevis,statut:e.target.value})} options={STATUTS_EV}/></Fld>
          <div style={{display:"flex",gap:8}}>
            <Btn onClick={creerDevisInterne} full v="gold">Créer le devis</Btn>
            <Btn onClick={()=>{setModalDevis(false);setFormDevis({});}} v="ghost">Annuler</Btn>
          </div>
        </Mdl>
      )}

      {/* Modale conflit planning */}
      {modalConflit && (
        <Mdl title="⚠ Conflit de planning détecté" onClose={()=>setModalConflit(null)}>
          <div style={{background:"rgba(180,80,80,0.12)",border:"1px solid rgba(180,80,80,0.35)",borderRadius:12,padding:"12px 14px",marginBottom:14}}>
            <div style={{fontSize:12,color:B.danger,fontWeight:700,marginBottom:6}}>Ce créneau chevauche déjà une activité prévue :</div>
            {modalConflit.conflits.map(c=>(
              <div key={c.id} style={{fontSize:12,color:B.cream,marginBottom:4,paddingLeft:6,borderLeft:"2px solid "+B.danger}}>
                <strong>{c.titre}</strong> ({c.pole})<br/>
                <span style={{fontSize:10,color:B.muted}}>{new Date(c.date_debut).toLocaleString("fr-FR")} → {new Date(c.date_fin).toLocaleString("fr-FR")}</span>
              </div>
            ))}
          </div>
          <div style={{fontSize:12,color:B.muted,marginBottom:16,lineHeight:1.6}}>
            La commande a bien été créée, mais elle n'a pas été ajoutée au planning pour éviter un double engagement. Choisissez une autre date depuis la fiche commande, ou forcez l'ajout si vous confirmez pouvoir gérer ce chevauchement.
          </div>
          {user?.role !== "assistante" ? (
            <div style={{display:"flex",gap:8}}>
              <Btn v="danger" full onClick={forcerCreationPlanning}>Forcer malgré le conflit</Btn>
              <Btn v="ghost" onClick={()=>setModalConflit(null)}>Choisir une autre date</Btn>
            </div>
          ) : (
            <div>
              <div style={{fontSize:11,color:B.warning,marginBottom:10}}>Seule la fondatrice peut forcer un créneau en conflit.</div>
              <Btn v="ghost" full onClick={()=>setModalConflit(null)}>Choisir une autre date</Btn>
            </div>
          )}
        </Mdl>
      )}
    </div>
  );
}


function BellaEventsCatalogue({ user }: any) {
  const [filtre, setFiltre] = useState("Tous");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState<any>({});
  const { data: items, reload } = useP1Data("events_catalogue", { select:"*", order:"ordre.asc", limit:200 }, []);

  const itemsFiltres = items.filter(i => {
    const matchF = filtre==="Tous" || i.sous_categorie===filtre || i.categorie===filtre;
    const matchS = !search || i.nom.toLowerCase().includes(search.toLowerCase());
    return matchF && matchS;
  });

  const TYPES = ["prestation","location","creation","pack"];
  const CATS = ["Papeterie personnalisée","Créations personnalisées","Décoration événementielle","Location de matériel","Packs","Coordination légère"];
  const TYPE_ICO = {prestation:"⚡",location:"🔑",creation:"✨",pack:"📦"};
  const TYPE_COL = {prestation:"rgba(124,58,237,0.2)",location:"rgba(13,148,136,0.2)",creation:"rgba(201,168,76,0.2)",pack:"rgba(6,95,70,0.2)"};
  const TYPE_TXT = {prestation:B.violetL,location:"#0d9488",creation:B.gold,pack:"#10b981"};

  const save = async () => {
    if (!form.nom?.trim()) return;
    const d = {...form, fondatrice_id:user?.id, updated_at:new Date().toISOString()};
    delete d._edit;
    if (form._edit) await sbPatch("events_catalogue", form._edit, d);
    else { const _rec = await sbPost("events_catalogue", d); if (!_rec.ok) console.error("[events_catalogue]", _rec.error); }
    reload(); setModal(null);
  };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:10}}>
      <div style={{display:"flex",justifyContent:"flex-end"}}>
        <Btn sm onClick={()=>{setForm({type_item:"creation",statut:"actif",visible_client:true,categorie:"Papeterie personnalisée"});setModal("item");}}>+ Prestation</Btn>
      </div>
      <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Rechercher..." style={{width:"100%",background:B.surface,border:"1px solid "+(B.border),borderRadius:10,padding:"8px 12px",color:B.cream,fontSize:13,outline:"none",fontFamily:SA,boxSizing:"border-box"}}/>
      <div style={{display:"flex",gap:4,overflowX:"auto",paddingBottom:2}}>
        {BE_FILTRES.map(f=>(
          <button key={f} onClick={()=>setFiltre(f)} style={{padding:"4px 9px",borderRadius:99,border:"1px solid "+(B.border),cursor:"pointer",fontSize:9,fontWeight:700,background:filtre===f?B.surface:"transparent",color:filtre===f?B.cream:B.muted,flexShrink:0,fontFamily:SA}}>{f}</button>
        ))}
      </div>

      {itemsFiltres.length===0&&<div style={{textAlign:"center",padding:"24px",color:B.muted,fontSize:13}}>Aucun article — exécute le SQL bellaia-events-catalogue.sql</div>}
      {itemsFiltres.map(i=>(
        <div key={i.id} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:12,padding:"12px 14px"}}>
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
            <div style={{flex:1}}>
              <div style={{display:"flex",gap:5,alignItems:"center",marginBottom:3,flexWrap:"wrap"}}>
                <span style={{fontSize:12,fontWeight:700,color:B.cream}}>{i.nom}</span>
                <span style={{background:TYPE_COL[i.type_item],color:TYPE_TXT[i.type_item],borderRadius:4,padding:"2px 6px",fontSize:9,fontWeight:700}}>{TYPE_ICO[i.type_item]} {i.type_item}</span>
              </div>
              <div style={{fontSize:10,color:B.muted,marginBottom:3}}>{i.sous_categorie||i.categorie}</div>
            </div>
            <div style={{textAlign:"right",flexShrink:0}}>
              <div style={{fontSize:13,fontWeight:700,color:B.gold,marginBottom:3}}>{i.prix_unitaire?(i.prix_unitaire+"€"):(i.prix_note||"Sur devis")}</div>
              <div style={{display:"flex",gap:3}}>
                <Btn sm v="ghost" onClick={()=>{setForm({...i,_edit:i.id});setModal("item");}}>✏</Btn>
                <Btn sm v="danger" onClick={()=>{if(confirm("Supprimer ?"))sbDelete("events_catalogue",i.id).then(reload);}}>✕</Btn>
              </div>
            </div>
          </div>
          {i.description&&<div style={{fontSize:10,color:B.muted,lineHeight:1.5}}>{i.description.slice(0,100)}{i.description.length>100?"…":""}</div>}
        </div>
      ))}

      {modal==="item"&&(
        <Mdl title={form._edit?"Modifier":"Nouvelle prestation"} onClose={()=>setModal(null)}>
          <Fld label="Nom *"><Inp value={form.nom||""} onChange={e=>setForm({...form,nom:e.target.value})} placeholder="Nom"/></Fld>
          <Fld label="Catégorie"><Sel value={form.categorie||"Papeterie personnalisée"} onChange={e=>setForm({...form,categorie:e.target.value})} options={CATS}/></Fld>
          <Fld label="Sous-catégorie"><Inp value={form.sous_categorie||""} onChange={e=>setForm({...form,sous_categorie:e.target.value})} placeholder="Sous-catégorie"/></Fld>
          <Fld label="Type"><Sel value={form.type_item||"creation"} onChange={e=>setForm({...form,type_item:e.target.value})} options={TYPES}/></Fld>
          <Fld label="Description"><Inp value={form.description||""} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Description" rows={2}/></Fld>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Prix €"><Inp type="number" value={form.prix_unitaire||""} onChange={e=>setForm({...form,prix_unitaire:parseFloat(e.target.value)||null})}/></Fld>
            <Fld label="Note prix"><Inp value={form.prix_note||""} onChange={e=>setForm({...form,prix_note:e.target.value})} placeholder="À partir de..."/></Fld>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
            <input type="checkbox" checked={!!form.visible_client} onChange={e=>setForm({...form,visible_client:e.target.checked})} id="vc_ev" style={{accentColor:B.violet,width:16,height:16}}/>
            <label htmlFor="vc_ev" style={{fontSize:12,color:B.cream,cursor:"pointer"}}>Visible par les clients</label>
          </div>
          <div style={{display:"flex",gap:8}}><Btn onClick={save} full>Enregistrer</Btn><Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn></div>
        </Mdl>
      )}
    </div>
  );
}

function BellaEventsCommandes({ user }: any) {
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState<any>({});
  const { data: cmds, reload } = useP1Data("events_commandes", { select:"*", order:"created_at.desc", limit:100 }, []);

  const CMD_COL = {
    "Demande reçue":"rgba(201,168,76,0.2)","Devis envoyé":"rgba(124,58,237,0.2)",
    "Acompte reçu":"rgba(13,148,136,0.2)","En préparation":"rgba(59,130,246,0.2)",
    "Livraison / Installation":"rgba(16,185,129,0.2)","Réalisé":"rgba(80,180,120,0.2)",
    "Archivé":"rgba(80,80,80,0.2)","Annulé":"rgba(180,80,80,0.2)"
  };
  const CMD_TXT = {
    "Demande reçue":B.warning,"Devis envoyé":B.violetL,"Acompte reçu":"#0d9488",
    "En préparation":"#3b82f6","Livraison / Installation":"#10b981","Réalisé":B.success,
    "Archivé":B.muted,"Annulé":B.danger
  };

  const save = async () => {
    if (!form.client_nom?.trim()) return;
    const ancienStatut = form._edit ? cmds.find(x=>x.id===form._edit)?.statut : null;
    const d = {...form, fondatrice_id:user?.id};
    delete d._edit;
    if (form._edit) {
      const rEC7030 = await sbPatch("events_commandes", form._edit, d);
      if (!rEC7030.ok) { alert("Erreur mise à jour commande.\\n"+(rEC7030.error||"")); return; }
      if (ancienStatut && ancienStatut !== d.statut) {
        await ecrireAudit({ module:"events_commandes", entiteId:form._edit, entiteRef:d.reference, action:"changement_statut", ancienStatut, nouveauStatut:d.statut, user });
      }
    } else {
      const reference = await genererReference("BEC");
      d.reference = reference;
      const rEc3 = await sbPost("events_commandes", d);
    if (!rEc3.ok) { alert("Erreur création commande.\n"+(rEc3.error||"")); return; }
      await ecrireAudit({ module:"events_commandes", entiteId:reference, entiteRef:reference, action:"creation", nouveauStatut:d.statut, user });
    }
    reload(); setModal(null);
  };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:9}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <span style={{fontSize:13,fontWeight:800,color:B.cream}}>Commandes Events ({cmds.length})</span>
        <Btn sm onClick={()=>{setForm({statut:"Demande reçue",date_creation:today()});setModal("cmd");}}>+ Commande</Btn>
      </div>
      {cmds.length===0&&<div style={{textAlign:"center",padding:"24px",color:B.muted,fontSize:13}}>Aucune commande</div>}
      {cmds.map(c=>(
        <div key={c.id} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:13,padding:"12px 14px"}}>
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
            <div>
              {c.reference && <div style={{fontSize:10,color:B.gold,fontWeight:700,marginBottom:2}}>{c.reference}</div>}
              <div style={{fontSize:13,fontWeight:700,color:B.cream,marginBottom:2}}>{c.client_nom}</div>
              <div style={{fontSize:10,color:B.muted}}>{c.type_evenement} · {c.date_evenement?fmt(c.date_evenement):"Date à définir"}</div>
              {c.nb_invites&&<div style={{fontSize:10,color:B.muted}}>👥 {c.nb_invites} invités</div>}
            </div>
            <div style={{textAlign:"right"}}>
              <span style={{background:CMD_COL[c.statut],color:CMD_TXT[c.statut],borderRadius:99,padding:"3px 9px",fontSize:9,fontWeight:700,display:"block",marginBottom:4}}>{c.statut}</span>
              {c.montant_total&&<div style={{fontSize:13,fontWeight:700,color:B.gold}}>{c.montant_total}€</div>}
            </div>
          </div>
          {c.detail_besoin&&<div style={{fontSize:11,color:B.muted,marginBottom:6,lineHeight:1.5}}>{c.detail_besoin.slice(0,80)}{c.detail_besoin.length>80?"…":""}</div>}
          <div style={{display:"flex",gap:5}}>
            <Btn sm v="ghost" onClick={()=>{setForm({...c,_edit:c.id});setModal("cmd");}}>✏</Btn>
            <Btn sm v="gold" onClick={()=>window.open(WA("Bonjour "+(c.client_nom)+", suite à votre commande Events..."),"_blank")}>💬</Btn>
            <Btn sm v="danger" onClick={()=>{if(confirm("Supprimer ?"))sbDelete("events_commandes",c.id).then(reload);}}>✕</Btn>
          </div>
        </div>
      ))}

      {modal==="cmd"&&(
        <Mdl title={form._edit?"Modifier commande":"Nouvelle commande Events"} onClose={()=>setModal(null)}>
          <Fld label="Nom client *"><Inp value={form.client_nom||""} onChange={e=>setForm({...form,client_nom:e.target.value})} placeholder="Nom du client"/></Fld>
          <Fld label="Téléphone"><Inp value={form.client_tel||""} onChange={e=>setForm({...form,client_tel:e.target.value})} placeholder="+594..."/></Fld>
          <Fld label="Type d'événement"><Sel value={form.type_evenement||"Anniversaire"} onChange={e=>setForm({...form,type_evenement:e.target.value})} options={BE_FILTRES.slice(1)}/></Fld>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Date événement"><Inp type="date" value={form.date_evenement||""} onChange={e=>setForm({...form,date_evenement:e.target.value})}/></Fld>
            <Fld label="Nb invités"><Inp type="number" value={form.nb_invites||""} onChange={e=>setForm({...form,nb_invites:parseInt(e.target.value)||null})}/></Fld>
          </div>
          <Fld label="Détail du besoin"><Inp value={form.detail_besoin||""} onChange={e=>setForm({...form,detail_besoin:e.target.value})} placeholder="Décrivez les besoins du client" rows={3}/></Fld>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Montant total €"><Inp type="number" value={form.montant_total||""} onChange={e=>setForm({...form,montant_total:parseFloat(e.target.value)||null})}/></Fld>
            <Fld label="Acompte €"><Inp type="number" value={form.acompte||""} onChange={e=>setForm({...form,acompte:parseFloat(e.target.value)||null})}/></Fld>
          </div>
          <Fld label="Statut"><Sel value={form.statut||"Demande reçue"} onChange={e=>setForm({...form,statut:e.target.value})} options={BE_STATUTS_CMD}/></Fld>
          <Fld label="Notes internes"><Inp value={form.notes||""} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Notes" rows={2}/></Fld>
          <div style={{display:"flex",gap:8}}><Btn onClick={save} full>Enregistrer</Btn><Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn></div>
        </Mdl>
      )}
    </div>
  );
}

function BellaEventsDocuments({ user }: any) {
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState<any>({});
  const { data: docs, reload } = useP1Data("documents", { select:"*", filters:{pole:"EVENTS"}, order:"created_at.desc", limit:100 }, []);

  const TYPES_DOC = ["devis","contrat_location","contrat_prestation","facture","checklist","planning","fiche_client","cahier_charges","autre"];
  const TYPE_ICO = {devis:"📋",contrat_location:"🔑",contrat_prestation:"📝",facture:"💰",checklist:"✅",planning:"📅",fiche_client:"👤",cahier_charges:"📑",autre:"📄"};

  const save = async () => {
    if (!form.titre?.trim()) return;
    const d = {...form, fondatrice_id:user?.id, pole:"EVENTS", updated_at:new Date().toISOString()};
    delete d._edit;
    if (form._edit) await sbPatch("documents", form._edit, d);
    else (await sbPost("documents", d)).ok || console.error("[documents] post échec");
    reload(); setModal(null);
  };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:9}}>
      <div style={{display:"flex",justifyContent:"space-between"}}>
        <span style={{fontSize:13,fontWeight:800,color:B.cream}}>Documents Events ({docs.length})</span>
        <Btn sm onClick={()=>{setForm({type_doc:"devis",statut:"brouillon",pole:"EVENTS",partage_client:false});setModal("doc");}}>+ Document</Btn>
      </div>
      {docs.length===0&&<div style={{textAlign:"center",padding:"24px",color:B.muted,fontSize:13}}>Aucun document</div>}
      {docs.map(d=>(
        <div key={d.id} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:12,padding:"11px 13px"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div>
              <div style={{display:"flex",gap:6,alignItems:"center",marginBottom:3}}>
                <span style={{fontSize:16}}>{TYPE_ICO[d.type_doc]||"📄"}</span>
                <span style={{fontSize:12,fontWeight:700,color:B.cream}}>{d.titre}</span>
              </div>
              <div style={{display:"flex",gap:5}}>
                <Bdg s={d.statut}/>
                {d.signe&&<span style={{fontSize:9,background:"rgba(201,168,76,0.2)",color:B.gold,borderRadius:4,padding:"2px 5px",fontWeight:700}}>Signé</span>}
              </div>
            </div>
            <div style={{display:"flex",gap:4}}>
              <Btn sm v="ghost" onClick={()=>{setForm({...d,_edit:d.id});setModal("doc");}}>✏</Btn>
              <Btn sm v="danger" onClick={()=>{if(confirm("Supprimer ?"))sbDelete("documents",d.id).then(reload);}}>✕</Btn>
            </div>
          </div>
        </div>
      ))}

      {modal==="doc"&&(
        <Mdl title={form._edit?"Modifier document":"Nouveau document"} onClose={()=>setModal(null)}>
          <Fld label="Titre *"><Inp value={form.titre||""} onChange={e=>setForm({...form,titre:e.target.value})} placeholder="Titre du document"/></Fld>
          <Fld label="Type"><Sel value={form.type_doc||"devis"} onChange={e=>setForm({...form,type_doc:e.target.value})} options={TYPES_DOC}/></Fld>
          <Fld label="Statut"><Sel value={form.statut||"brouillon"} onChange={e=>setForm({...form,statut:e.target.value})} options={["brouillon","actif","archivé"]}/></Fld>
          <Fld label="Notes"><Inp value={form.notes||""} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Contenu ou notes" rows={3}/></Fld>
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
            <input type="checkbox" checked={!!form.signe} onChange={e=>setForm({...form,signe:e.target.checked})} id="sg_ev" style={{accentColor:B.violet,width:16,height:16}}/>
            <label htmlFor="sg_ev" style={{fontSize:12,color:B.cream,cursor:"pointer"}}>Document signé</label>
          </div>
          <div style={{display:"flex",gap:8}}><Btn onClick={save} full>Enregistrer</Btn><Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn></div>
        </Mdl>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// PORTAIL CLIENT BELLA'EVENTS — Catalogue commercial
// ═══════════════════════════════════════════════════════════
// Couleurs Events (vert émeraude)
// EV défini dans le Design System V2 (L99)

// ═══════════════════════════════════════════════════════════
// MOTEUR DEVIS INTELLIGENT — Analyse du message client
// Utilise uniquement les prix validés dans les catalogues.
// Aucun prix inventé : "À compléter" si non trouvé.
// ═══════════════════════════════════════════════════════════

// Mini-catalogue Bella'Food — prix validés uniquement
// (à enrichir quand le module Food sera intégré)
const FOOD_CATALOGUE_LIGHT = [
  {id:"food_gateau_ps", nom:"Gâteau pâte à sucre", pole:"FOOD", categorie:"pâtisserie", prix:45, unite:"prestation", note:"Prix de base, supplément selon décor et taille."},
  {id:"food_gateau_mou", nom:"Gâteau mousse", pole:"FOOD", categorie:"pâtisserie", prix:35, unite:"prestation"},
  {id:"food_cupcakes_d", nom:"Cupcakes décorés (12 pcs)", pole:"FOOD", categorie:"pâtisserie", prix:28, unite:"douzaine"},
  {id:"food_option_saveur", nom:"Option saveur spéciale (caramel, pralinée...)", pole:"FOOD", categorie:"option", prix:5, unite:"option"},
  {id:"food_buffet_s", nom:"Buffet sucré", pole:"FOOD", categorie:"traiteur", prix:8, unite:"par personne"},
  {id:"food_buffet_c", nom:"Buffet cocktail", pole:"FOOD", categorie:"traiteur", prix:15, unite:"par personne"},
  {id:"food_repas", nom:"Repas servi (plat + dessert)", pole:"FOOD", categorie:"traiteur", prix:22, unite:"par personne"},
];

// Mots-clés de détection → id dans les catalogues Events ou Food
const DETECTION_MAP = [
  // ── Gâteaux ──
  {mots:["pâte à sucre","pate a sucre","fondant"],      id:"food_gateau_ps",    catalogue:"food"},
  {mots:["gâteau","gateau","cake"],                       id:"ga_classique",      catalogue:"events"},
  {mots:["cupcake"],                                      id:"food_cupcakes_d",   catalogue:"food"},
  {mots:["cake design","cake art"],                       id:"ga_cakedesign",     catalogue:"events"},
  {mots:["cake topper","topper"],                         id:"u_cake_topper",     catalogue:"events"},
  // ── Options saveur ──
  {mots:["caramel","beurre salé","praliné","praline","chocolat caramel"],
                                                          id:"food_option_saveur",catalogue:"food"},
  // ── Traiteur / buffet ──
  {mots:["buffet","cocktail","apéritif","aperitif"],      id:"food_buffet_c",     catalogue:"food"},
  {mots:["traiteur","repas","déjeuner","dîner","diner"],  id:"food_repas",        catalogue:"food"},
  // ── Papeterie ──
  {mots:["invitation","invitations"],                     id:"pa_invit_num",      catalogue:"events"},
  {mots:["faire-part","faire part","fairpart"],           id:"pa_fp_digital",     catalogue:"events"},
  {mots:["menu"],                                         id:"pa_menus",          catalogue:"events"},
  {mots:["fanion"],                                       id:"pa_fanions",        catalogue:"events"},
  {mots:["marque-place","marque place"],                  id:"pa_marqueplace",    catalogue:"events"},
  // ── Décoration ──
  {mots:["décoration","decoration","décor"],              id:"ev_deco_std",       catalogue:"events"},
  {mots:["backdrop","toile de fond"],                     id:"de_backdrop",       catalogue:"events"},
  {mots:["arche","ballon","ballons","arche ballon"],       id:"ev_ballons",        catalogue:"events"},
  {mots:["sweet table","table sucrée"],                   id:"de_sweettable",     catalogue:"events"},
  // ── Packs anniversaire ──
  {mots:["pack rempli","pack personnalisé rempli","personnalisé rempli"],
                                                          id:"an_r_1",            catalogue:"events"},
  {mots:["pack non rempli","pack vide","non rempli"],     id:"an_nr_1",           catalogue:"events"},
  {mots:["kit invité","kit anniversaire","kit invites"],  id:"an_kit",            catalogue:"events"},
  // ── Tubes à bulles / options unité ──
  {mots:["tube","bulles","tube à bulles"],                id:"u_tube_bulles",     catalogue:"events"},
  {mots:["assiette personnalisée"],                       id:"u_assiette",        catalogue:"events"},
  {mots:["pop-corn","popcorn","pop corn"],                id:"u_popcorn_unite",   catalogue:"events"},
];

// Trouve une prestation dans EVENTS_PRESTATIONS par id
function trouverPrestaEvents(id) {
  return EVENTS_PRESTATIONS.find(p => p.id === id) || null;
}

// Trouve une prestation dans FOOD_CATALOGUE_LIGHT par id
function trouverPrestaFood(id) {
  return FOOD_CATALOGUE_LIGHT.find(p => p.id === id) || null;
}

// Construit une ligne de devis depuis une prestation et un contexte
function construireLigne(presta, source, qte, notesSup) {
  const prixBase = presta.prix || null;
  const prixUnitaire = prixBase;
  const total = (prixUnitaire && qte) ? prixUnitaire * qte : null;
  return {
    id: presta.id,
    libelle: presta.nom,
    pole: presta.pole || "EVENTS",
    categorie: presta.categorie || presta.sous || "",
    qte: qte || 1,
    prixUnitaire,
    total,
    statut: prixUnitaire ? "automatique" : "a_completer",
    source,
    note: notesSup || presta.note || null,
  };
}

// Moteur principal : analyse le contexte client et retourne des lignes de devis
function analyserDemandeClient({ prestation, message, theme, couleurs, nbInvites, typeEvt, budget }) {
  const lignes = [];
  const dejaAjoutes = new Set();

  const texteComplet = [
    prestation || "", message || "", theme || "", typeEvt || ""
  ].join(" ").toLowerCase();

  const qteInvites = parseInt(nbInvites) || 0;

  // Parcourir la carte de détection
  for (const regle of DETECTION_MAP) {
    const detecte = regle.mots.some(m => texteComplet.includes(m));
    if (!detecte || dejaAjoutes.has(regle.id)) continue;

    let p = null;
    if (regle.catalogue === "food") p = trouverPrestaFood(regle.id);
    else p = trouverPrestaEvents(regle.id);

    if (!p) continue;

    // Calcul de quantité contextuelle
    let qte = 1;
    if (p.unite === "par personne" && qteInvites > 0) qte = qteInvites;
    if (p.unite === "douzaine" && qteInvites > 0) qte = Math.ceil(qteInvites / 12);

    // Cas spécial pack rempli : choisir le palier selon nb_invités
    if (regle.id === "an_r_1" && qteInvites > 0) {
      const paliers = [
        {min:1, max:9,  id:"an_r_1"},  {min:10,max:19, id:"an_r_2"},
        {min:20,max:29, id:"an_r_3"},  {min:30,max:39, id:"an_r_4"},
        {min:40,max:49, id:"an_r_5"},  {min:50,max:59, id:"an_r_6"},
        {min:60,max:69, id:"an_r_7"},  {min:70,max:79, id:"an_r_8"},
        {min:80,max:89, id:"an_r_9"},  {min:90,max:999,id:"an_r_10"},
      ];
      const palier = paliers.find(p => qteInvites >= p.min && qteInvites <= p.max);
      if (palier) {
        const pp = trouverPrestaEvents(palier.id);
        if (pp) { p = pp; dejaAjoutes.add(palier.id); }
      }
    }

    dejaAjoutes.add(regle.id);
    lignes.push(construireLigne(p, "Détecté dans message client", qte, null));
  }

  // Si budget annoncé et aucune ligne → note suggestion
  const budgetNum = parseFloat(budget) || 0;
  if (lignes.length === 0 && budgetNum > 0) {
    lignes.push({
      id:"suggestion_budget", libelle:"Budget client annoncé : "+budgetNum+"€",
      pole:"EVENTS", categorie:"", qte:1, prixUnitaire:null, total:null,
      statut:"suggestion", source:"Budget annoncé", note:"À décomposer par la fondatrice."
    });
  }

  return lignes;
}

// ─── Composant d'affichage de l'estimation automatique ───
function LignesDevisAuto({ lignes, nbInvites }: any) {
  if (!lignes || lignes.length === 0) return null;

  const totalAuto = lignes
    .filter(l => l.statut === "automatique" && l.total)
    .reduce((s, l) => s + l.total, 0);

  const COL_POLE = {EVENTS:"#065f46", FOOD:"#15803d", BSH:"#6B1A2B", ODYSSEE:"#3730a3"};
  const COL_STATUT = {automatique:"rgba(16,185,129,0.12)", a_completer:"rgba(201,168,76,0.12)", suggestion:"rgba(124,58,237,0.12)"};
  const TXT_STATUT = {automatique:EV.or, a_completer:B.warning, suggestion:B.violetL};
  const LBL_STATUT = {automatique:"Auto", a_completer:"À compléter", suggestion:"Suggestion"};

  return (
    <div style={{background:"rgba(16,185,129,0.05)",border:"1px solid "+EV.line,borderRadius:13,padding:"14px",marginBottom:14}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
        <div style={{fontSize:11,fontWeight:700,color:EV.or,letterSpacing:1}}>✦ ESTIMATION AUTOMATIQUE</div>
        <div style={{fontSize:9,color:EV.cremeD}}>Prix de référence catalogue Bellaïa</div>
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:6}}>
        {lignes.map((l, i) => (
          <div key={l.id+"_"+i} style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",background:COL_STATUT[l.statut]||"rgba(255,255,255,0.04)",borderRadius:8,padding:"8px 10px"}}>
            <div style={{flex:1,marginRight:8}}>
              <div style={{display:"flex",gap:6,alignItems:"center",marginBottom:2}}>
                <span style={{fontSize:8,background:(COL_POLE[l.pole]||"rgba(255,255,255,0.1)")+"33",color:COL_POLE[l.pole]||EV.cremeD,borderRadius:3,padding:"1px 5px",fontWeight:700}}>{l.pole}</span>
                <span style={{fontSize:8,background:COL_STATUT[l.statut],color:TXT_STATUT[l.statut],borderRadius:3,padding:"1px 5px",fontWeight:700}}>{LBL_STATUT[l.statut]}</span>
              </div>
              <div style={{fontSize:12,color:EV.creme,fontWeight:500}}>{l.libelle}</div>
              {l.qte > 1 && <div style={{fontSize:10,color:EV.cremeD}}>× {l.qte}{l.pole==="FOOD"&&l.unite?" "+l.unite:""}</div>}
              {l.note && <div style={{fontSize:10,color:EV.cremeD,fontStyle:"italic",marginTop:2}}>{l.note}</div>}
            </div>
            <div style={{textAlign:"right",flexShrink:0}}>
              {l.total ? (
                <div style={{fontSize:13,fontWeight:700,color:EV.or}}>{l.total}€</div>
              ) : l.prixUnitaire ? (
                <div style={{fontSize:13,fontWeight:700,color:EV.or}}>{l.prixUnitaire}€</div>
              ) : (
                <div style={{fontSize:11,color:B.warning}}>À compléter</div>
              )}
            </div>
          </div>
        ))}
      </div>
      {totalAuto > 0 && (
        <div style={{marginTop:10,paddingTop:10,borderTop:"1px solid "+EV.line,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div style={{fontSize:11,color:EV.cremeD}}>Total estimé (prix catalogue)</div>
          <div style={{fontSize:16,fontWeight:700,color:EV.or,fontFamily:FS}}>{totalAuto}€</div>
        </div>
      )}
      <div style={{fontSize:9,color:"rgba(255,255,255,0.3)",marginTop:8,lineHeight:1.5}}>
        Estimation indicative basée sur le catalogue Bellaïa. La fondatrice confirmera le devis final.
      </div>
    </div>
  );
}

// ─── Mapping statuts events_demandes → étapes de la timeline ───
const ETAPES_SUIVI = [
  {statut:"nouvelle_demande",    ico:"✅", label:"Demande reçue"},
  {statut:"a_traiter",           ico:"⏳", label:"Étude de votre demande"},
  {statut:"devis_en_preparation",ico:"📄", label:"Devis en préparation"},
  {statut:"devis_envoye",        ico:"📩", label:"Devis envoyé"},
  {statut:"accepte",             ico:"🎉", label:"Réservation confirmée"},
];

// Normalise un statut brut (espaces, accents, casse) vers une des clés ci-dessus
function normaliserStatut(s) {
  if (!s) return "nouvelle_demande";
  const map = {
    "nouvelle demande":     "nouvelle_demande",
    "nouvelle_demande":     "nouvelle_demande",
    "à traiter":            "a_traiter",
    "a_traiter":            "a_traiter",
    "devis en preparation": "devis_en_preparation",
    "devis en préparation": "devis_en_preparation",
    "devis_en_preparation": "devis_en_preparation",
    "devis envoyé":         "devis_envoye",
    "devis envoye":         "devis_envoye",
    "devis_envoye":         "devis_envoye",
    "accepté":              "accepte",
    "accepte":              "accepte",
    "réservation confirmée":"accepte",
    "converti en commande": "accepte",
  };
  return map[s.toLowerCase().trim()] || "nouvelle_demande";
}

// ─── Timeline de suivi partagée (utilisée dans la confirmation et le portail) ─
function TimelineSuivi({ statutBrut, style }: any) {
  const statutNorm = normaliserStatut(statutBrut || "nouvelle_demande");
  const idxActuel  = ETAPES_SUIVI.findIndex(e => e.statut === statutNorm);
  return (
    <div style={{display:"flex",flexDirection:"column",gap:0,...style}}>
      {ETAPES_SUIVI.map((e, i) => {
        const passe   = i <= idxActuel;
        const actuel  = i === idxActuel;
        const dernier = i === ETAPES_SUIVI.length - 1;
        return (
          <div key={e.statut} style={{display:"flex",alignItems:"stretch",gap:12}}>
            {/* Colonne icône + fil */}
            <div style={{display:"flex",flexDirection:"column",alignItems:"center",width:28,flexShrink:0}}>
              <div style={{width:28,height:28,borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,
                background:passe?"rgba(16,185,129,0.2)":"rgba(255,255,255,0.05)",
                border:"2px solid "+(actuel?"#10b981":passe?"rgba(16,185,129,0.5)":"rgba(255,255,255,0.1)"),
                boxShadow:actuel?"0 0 8px rgba(16,185,129,0.5)":"none",
              }}>{passe?e.ico:"⚪"}</div>
              {!dernier && <div style={{flex:1,width:2,background:passe?"rgba(16,185,129,0.3)":"rgba(255,255,255,0.07)",margin:"3px 0"}}/>}
            </div>
            {/* Texte */}
            <div style={{paddingBottom: dernier?0:16,paddingTop:4}}>
              <div style={{fontSize:12,fontWeight:actuel?700:500,color:passe?"#10b981":actuel?"#34d399":"rgba(255,255,255,0.3)",lineHeight:1.4}}>{e.label}</div>
              {actuel && <div style={{fontSize:9,color:"rgba(16,185,129,0.6)",marginTop:2,letterSpacing:1}}>EN COURS</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Portail "Suivre ma demande" (accessible depuis l'accueil Events) ───
// ─── Vue devis côté client ──────────────────────────────────
function DevisClientView({ dossier, onAccepte, onRefuse }: any) {
  const lignes = React.useMemo(() => {
    if (!dossier.lignes_devis) return [];
    try {
      const parsed = typeof dossier.lignes_devis === "string"
        ? JSON.parse(dossier.lignes_devis) : dossier.lignes_devis;
      return Array.isArray(parsed) ? parsed.filter(l => l.statut !== "suggestion") : [];
    } catch { return []; }
  }, [dossier.lignes_devis]);

  const total     = dossier.montant_estime   || 0;
  const acompte   = dossier.montant_acompte  || Math.round(total * 0.3);
  const solde     = dossier.montant_solde    || (total - acompte);
  const accepte   = dossier.client_reponse === "accepte" || dossier.statut === "accepte";
  const refuse    = dossier.client_reponse === "refuse"  || dossier.statut === "refuse";
  const [confirmer, setConfirmer] = React.useState(null); // "accepte"|"refuse"

  return (
    <div style={{background:"rgba(16,185,129,0.06)",border:"1px solid "+EV.line,borderRadius:14,padding:"16px"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
        <div style={{fontSize:11,color:EV.cremeD,fontWeight:700,letterSpacing:1}}>VOTRE DEVIS</div>
        <div style={{fontSize:10,color:EV.cremeD}}>{dossier.numero_devis || ""}</div>
      </div>

      {/* Lignes */}
      {lignes.length > 0 && (
        <div style={{display:"flex",flexDirection:"column",gap:5,marginBottom:12}}>
          {lignes.map((l, i) => (
            <div key={i} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:"1px solid rgba(16,185,129,0.1)"}}>
              <div>
                <div style={{fontSize:12,color:EV.creme}}>{l.libelle}</div>
                {l.qte > 1 && <div style={{fontSize:10,color:EV.cremeD}}>× {l.qte}</div>}
              </div>
              <div style={{fontSize:12,fontWeight:600,color:l.total?EV.or:B.muted}}>{l.total ? l.total+"€" : "À confirmer"}</div>
            </div>
          ))}
        </div>
      )}

      {/* Totaux */}
      {total > 0 && (
        <div style={{background:"rgba(16,185,129,0.1)",borderRadius:10,padding:"10px 12px",marginBottom:12}}>
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
            <span style={{fontSize:12,color:EV.cremeD}}>Total</span>
            <span style={{fontSize:16,fontWeight:700,color:EV.or}}>{total}€</span>
          </div>
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:2}}>
            <span style={{fontSize:11,color:EV.cremeD}}>Acompte (30%)</span>
            <span style={{fontSize:12,color:B.warning}}>{acompte}€</span>
          </div>
          <div style={{display:"flex",justifyContent:"space-between"}}>
            <span style={{fontSize:11,color:EV.cremeD}}>Solde restant</span>
            <span style={{fontSize:12,color:EV.cremeD}}>{solde}€</span>
          </div>
        </div>
      )}

      {/* Conditions */}
      <div style={{fontSize:10,color:EV.cremeD,lineHeight:1.6,marginBottom:12}}>
        Devis valable 30 jours · Acompte de 30% requis à la confirmation · Prestation garantie après réception de l'acompte.
      </div>

      {/* Bouton PDF devis — génération HTML + impression */}
      <button onClick={() => {
        const lignesHtml = lignes.map(l =>
          `<tr><td>${l.libelle}${l.qte>1?" ×"+l.qte:""}</td><td style="text-align:right;font-weight:600">${l.total?l.total+"€":"À confirmer"}</td></tr>`
        ).join("");
        const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><title>Devis ${dossier.numero_devis||""}</title>
<style>body{font-family:Arial,sans-serif;padding:30px;max-width:680px;margin:0 auto;color:#111;font-size:13px}
h1{color:#0d6e3f;font-size:20px;border-bottom:2px solid #0d6e3f;padding-bottom:6px}
table{width:100%;border-collapse:collapse;margin:16px 0}
td{padding:7px 4px;border-bottom:1px solid #e5e7eb}
.total{font-size:16px;font-weight:700;color:#0d6e3f}.muted{color:#6b7280;font-size:11px}
.acompte{background:#fef9ec;border:1px solid #fbbf24;border-radius:6px;padding:8px 12px;margin:12px 0}
@media print{button{display:none}}</style></head><body>
<h1>🌿 Bella'Events — Devis</h1>
<p><strong>Référence :</strong> ${dossier.numero_devis||"—"}</p>
<p><strong>Client :</strong> ${[dossier.client_prenom,dossier.client_nom].filter(Boolean).join(" ")||"—"}</p>
<p><strong>Prestation :</strong> ${dossier.prestation||dossier.type_evenement||"—"}</p>
<p><strong>Date événement :</strong> ${dossier.date_evenement||"—"}</p>
<table><thead><tr><th style="text-align:left">Prestation</th><th style="text-align:right">Montant</th></tr></thead>
<tbody>${lignesHtml||"<tr><td>Prestation événementielle</td><td style='text-align:right'>${total}€</td></tr>"}</tbody></table>
<div style="text-align:right"><span class="total">Total : ${total}€</span></div>
<div class="acompte"><strong>Acompte (30%) :</strong> ${acompte}€ — <strong>Solde :</strong> ${solde}€</div>
<p class="muted">Devis valable 30 jours · Bella'Studio · Sinnamary, Guyane</p>
</body></html>`;
        const w = window.open("","_blank");
        if(w){w.document.write(html);w.document.close();setTimeout(()=>w.print(),400);}
      }} style={{width:"100%",background:"rgba(16,185,129,0.12)",border:"1px solid rgba(16,185,129,0.35)",borderRadius:10,padding:"10px",color:"#10b981",fontWeight:700,fontSize:12,fontFamily:SA,cursor:"pointer",marginBottom:8,textAlign:"center"}}>
        📄 Télécharger / Imprimer le devis
      </button>

      {/* Réponse client */}
      {!accepte && !refuse && !confirmer && (
        <div style={{display:"flex",gap:8}}>
          <button onClick={()=>setConfirmer("accepte")} style={{flex:1,background:"rgba(16,185,129,0.15)",border:"1px solid #10b981",borderRadius:10,padding:"11px",color:"#10b981",fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:SA}}>
            ✅ Accepter le devis
          </button>
          <button onClick={()=>setConfirmer("refuse")} style={{flex:1,background:"rgba(180,80,80,0.1)",border:"1px solid rgba(180,80,80,0.4)",borderRadius:10,padding:"11px",color:B.danger,fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:SA}}>
            ✕ Refuser
          </button>
        </div>
      )}

      {confirmer === "accepte" && (
        <div style={{background:"rgba(16,185,129,0.1)",border:"1px solid #10b981",borderRadius:10,padding:12}}>
          <div style={{fontSize:12,color:EV.creme,marginBottom:8}}>Confirmez-vous l'acceptation de ce devis ?</div>
          <div style={{display:"flex",gap:8}}>
            <button onClick={onAccepte} style={{flex:1,background:"#10b981",border:"none",borderRadius:8,padding:"9px",color:"#062b1d",fontWeight:700,fontSize:12,cursor:"pointer",fontFamily:SA}}>✅ Oui, j'accepte</button>
            <button onClick={()=>setConfirmer(null)} style={{flex:1,background:"transparent",border:"1px solid rgba(255,255,255,0.2)",borderRadius:8,padding:"9px",color:B.muted,fontSize:12,cursor:"pointer",fontFamily:SA}}>Annuler</button>
          </div>
        </div>
      )}

      {confirmer === "refuse" && (
        <div style={{background:"rgba(180,80,80,0.1)",border:"1px solid rgba(180,80,80,0.4)",borderRadius:10,padding:12}}>
          <div style={{fontSize:12,color:EV.creme,marginBottom:8}}>Êtes-vous sûr(e) de refuser ce devis ?</div>
          <div style={{display:"flex",gap:8}}>
            <button onClick={onRefuse} style={{flex:1,background:B.danger,border:"none",borderRadius:8,padding:"9px",color:"#fff",fontWeight:700,fontSize:12,cursor:"pointer",fontFamily:SA}}>✕ Oui, refuser</button>
            <button onClick={()=>setConfirmer(null)} style={{flex:1,background:"transparent",border:"1px solid rgba(255,255,255,0.2)",borderRadius:8,padding:"9px",color:B.muted,fontSize:12,cursor:"pointer",fontFamily:SA}}>Annuler</button>
          </div>
        </div>
      )}

      {accepte && <div style={{textAlign:"center",padding:10,fontSize:13,color:"#10b981",fontWeight:700}}>✅ Devis accepté — merci !</div>}
      {refuse  && <div style={{textAlign:"center",padding:10,fontSize:13,color:B.danger}}>Devis refusé. N'hésitez pas à nous contacter pour ajuster votre projet.</div>}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// Composants sous-portail client — Paiements + Documents
// ═══════════════════════════════════════════════════════════

function PaiementsClient({ dossiersIds, fmtPx, fmtDos }: any) {
  const [paiements, setPaiements] = React.useState([]);
  const [loading,   setLoading]   = React.useState(false);

  React.useEffect(() => {
    let actif = true;
    const charger = async () => {
      if (!dossiersIds?.length || !SB_URL) return;
      setLoading(true);
      try {
        const token = await getTokenAsync();
        const ids   = dossiersIds.slice(0,20).map(id => "source_id.eq."+id).join(",");
        const r = await fetch(
          SB_URL+"/rest/v1/bellaia_paiements?or=("+ids+")&order=date_paiement.desc&limit=50",
          { headers:{ apikey:SB_KEY, Authorization:"Bearer "+token } }
        );
        const data = r.ok ? await r.json() : [];
        if (actif) setPaiements(Array.isArray(data) ? data : []);
      } catch(e) {
        console.error("[PaiementsClient]", e);
        if (actif) setPaiements([]);
      } finally {
        if (actif) setLoading(false);
      }
    };
    charger();
    return () => { actif = false; };
  }, [dossiersIds]);

  const STATUT_COL = { confirme:"#22c55e", en_attente:"#fb923c", echoue:"#f87171", annule:"#f87171" };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:9}}>
      <div style={{fontFamily:"Georgia,'Times New Roman',serif",fontSize:16,color:"#c9a96e",marginBottom:6}}>Mes paiements</div>
      {loading && <div style={{textAlign:"center",padding:20,color:"rgba(245,240,232,0.6)"}}>Chargement…</div>}
      {!loading && paiements.length===0 && <div style={{textAlign:"center",padding:20,color:"rgba(245,240,232,0.6)",fontStyle:"italic"}}>Aucun paiement enregistré.</div>}
      {paiements.map(p=>(
        <div key={p.id} style={{background:"rgba(21,128,61,0.08)",border:"1px solid rgba(21,128,61,0.2)",borderRadius:12,padding:"12px 14px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div>
            <div style={{fontSize:12,fontWeight:700,color:"#fff"}}>{p.reference}</div>
            <div style={{fontSize:10,color:"rgba(245,240,232,0.6)"}}>{p.notes?.slice(0,40)||p.mode_paiement||"Paiement"}</div>
            <div style={{fontSize:9,color:"rgba(255,255,255,0.35)",marginTop:2}}>{fmtDos(p.date_paiement)}</div>
          </div>
          <div style={{textAlign:"right"}}>
            <div style={{fontSize:14,fontWeight:700,color:"#22c55e"}}>{fmtPx(p.montant)}</div>
            <span style={{fontSize:9,color:STATUT_COL[p.statut]||"rgba(245,240,232,0.6)",fontWeight:700}}>{p.statut}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function DocumentsClient({ dossiersRefs, fmtDos }: any) {
  const [docs,    setDocs]    = React.useState([]);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    let actif = true;
    const charger = async () => {
      if (!SB_URL) return;
      setLoading(true);
      try {
        const token = await getTokenAsync();
        const r = await fetch(SB_URL+"/rest/v1/bellaia_documents?module=eq.EVENTS&order=created_at.desc&limit=30", {
          headers:{ apikey:SB_KEY, Authorization:"Bearer "+token }
        });
        const d = r.ok ? await r.json() : [];
        if (actif) setDocs(Array.isArray(d) ? d : []);
      } catch(e) { console.warn("[Bellaïa][chargement]", e.message); }
      finally { if (actif) setLoading(false); }
    };
    charger();
    return () => { actif = false; };
  }, []);

  const imprimerDoc = (doc) => {
    if (doc.contenu_html) {
      const w = window.open("","_blank");
      if(w){w.document.write(doc.contenu_html);w.document.close();setTimeout(()=>w.print(),400);}
    } else {
      window.open(WA("Bonjour, je souhaite télécharger le document : "+doc.titre+" ("+doc.reference+")"), "_blank");
    }
  };

  const TYPE_ICO = { devis:"📄", facture:"🧾", contrat:"📝", bon_commande:"📦", recu:"💳", autre:"📁" };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:9}}>
      <div style={{fontFamily:"Georgia,'Times New Roman',serif",fontSize:16,color:"#c9a96e",marginBottom:6}}>Mes documents</div>
      {loading && <div style={{textAlign:"center",padding:20,color:"rgba(245,240,232,0.6)"}}>Chargement…</div>}
      {!loading && docs.length===0 && <div style={{textAlign:"center",padding:20,color:"rgba(245,240,232,0.6)",fontStyle:"italic"}}>Aucun document disponible.<br/>Les documents apparaîtront ici après validation de votre devis.</div>}
      {docs.map(doc=>(
        <div key={doc.id} style={{background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:12,padding:"12px 14px",display:"flex",gap:12,alignItems:"center"}}>
          <span style={{fontSize:22,flexShrink:0}}>{TYPE_ICO[doc.categorie]||"📁"}</span>
          <div style={{flex:1}}>
            <div style={{fontSize:12,fontWeight:700,color:"#fff"}}>{doc.titre}</div>
            <div style={{fontSize:10,color:"rgba(245,240,232,0.6)"}}>{doc.reference} · {fmtDos(doc.created_at)}</div>
            <span style={{fontSize:9,color:"rgba(245,240,232,0.5)"}}>{doc.statut}</span>
          </div>
          <button onClick={()=>imprimerDoc(doc)} style={{background:"rgba(201,168,76,0.12)",border:"1px solid rgba(201,168,76,0.3)",borderRadius:7,padding:"5px 10px",color:"#c9a96e",fontSize:10,cursor:"pointer",fontFamily:"system-ui,sans-serif",flexShrink:0}}>
            📄 Voir
          </button>
        </div>
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// Fonction GED auto-save — appelée après tout document créé
// ═══════════════════════════════════════════════════════════
async function gedAutoSave({ titre, module, categorie, reference = undefined, clientNom = undefined, contenuHtml = undefined, entiteId = undefined, entiteTable = undefined }) {
  if (!SB_URL) return null;
  try {
    const docRef = await genererReference("DOC");
    const r = await fetch(SB_URL+"/rest/v1/bellaia_documents", {
      method:"POST",
      headers:{ apikey:SB_KEY, Authorization:"Bearer "+(await getTokenAsync()),
        "Content-Type":"application/json", Prefer:"return=representation" },
      body: JSON.stringify({
        reference:    docRef,
        titre:        titre,
        module:       module||"EVENTS",
        categorie:    categorie||"autre",
        type_fichier: contenuHtml?"html":"texte",
        contenu_html: contenuHtml||null,
        notes:        clientNom?("Client : "+clientNom):null, // pas de colonne client_nom en base (vérifié 2026-10-26)
        entite_table: entiteTable||null,
        entite_id:    entiteId||null,
        statut:       "final",
        version:      1,
      }),
    });
    if (!r.ok) return null;
    const d = await r.json();
    return Array.isArray(d)?d[0]?.id:d?.id;
  } catch { return null; }
}

// Appel d'une fonction sécurisée Supabase (portail client) — renvoie {ok, data, error}
async function rpcClient(fn, args) {
  try {
    const token = await getTokenAsync();
    const r = await fetch(SB_URL+"/rest/v1/rpc/"+fn, { method:"POST", headers:{ apikey:SB_KEY, Authorization:"Bearer "+token, "Content-Type":"application/json" }, body: JSON.stringify(args||{}) });
    const txt = await r.text(); let data = null; try { data = txt ? JSON.parse(txt) : null; } catch { data = txt; }
    if (!r.ok) return { ok:false, data:null, error:(data && (data.message||data.error)) || ("HTTP "+r.status) };
    return { ok:true, data, error:null };
  } catch (e) { return { ok:false, data:null, error:e.message }; }
}

function PortailSuiviClient({ onBack, user }: any) {
  const [ref,        setRef]        = useState("");
  const [contact,    setContact]    = useState("");
  const [dossier,    setDossier]    = useState(null);
  const [dossiers,   setDossiers]   = useState([]);
  const [chargement, setChargement] = useState(false);
  const [erreur,     setErreur]     = useState("");
  const [onglet,     setOnglet]     = useState("demandes");
  const [paiement,   setPaiement]   = useState(null); // {dossier, option:"acompte"|"total"}
  const [payMode,    setPayMode]    = useState(null); // "sumup"|"virement"|"especes"|"cheque"
  const [payLoading, setPayLoading] = useState(false);
  const [paySucces,  setPaySucces]  = useState(null); // ref PAY-

  // ── Chargement automatique des dossiers du client ────────
  React.useEffect(() => {
    const chargerAuto = async () => {
      if (!SB_URL) return;
      setChargement(true);
      try {
        const token = await getTokenAsync();
        const h = { apikey:SB_KEY, Authorization:"Bearer "+token };
        // Sécurité : seuls MES dossiers (e-mail / téléphone de mon compte), vérifiés côté serveur
        const res = await rpcClient("client_mes_dossiers_events", {});
        if (res.ok && Array.isArray(res.data) && res.data.length > 0) setDossiers(res.data);
      } catch {}
      setChargement(false);
    };
    if (user) chargerAuto();
  }, [user]);

  const rechercher = async () => {
    if (!ref.trim()) return;
    setChargement(true); setErreur(""); setDossier(null);
    try {
      // Le dossier n'est renvoyé que si l'e-mail ou le téléphone saisi correspond (ou s'il est à moi)
      const res = await rpcClient("client_dossier_events", { p_reference: ref.trim(), p_contact: contact.trim() });
      if (!res.ok || !res.data) {
        setErreur("Aucun dossier trouvé pour « "+ref.trim()+" » avec ce contact. Indique l'e-mail ou le téléphone donné lors de ta demande.");
      } else {
        const row = res.data;
        setDossier(row);
        setDossiers(prev => prev.find(d=>d.id===row.id) ? prev : [row, ...prev]);
      }
    } catch { setErreur("Connexion impossible."); }
    setChargement(false);
  };

  // ── Acceptation devis → déclenchement paiement ──────────
  const onAccepterDevis = async (dos) => {

    // ── Anti-doublon : si déjà accepté, aller au paiement directement ──
    if (dos.liaison_comptable) {
      setPaiement({dossier:dos, facRef:dos.liaison_comptable, cmdRef:""});
      return;
    }

    // ── Acceptation exécutée CÔTÉ SERVEUR : commande + facture créées une
    //    seule fois (idempotent), après vérification que le dossier est le mien.
    const clientNom = [dos.client_prenom,dos.client_nom].filter(Boolean).join(" ");
    const resAcc = await rpcClient("client_repondre_devis", { p_reference: dos.reference, p_contact: contact.trim(), p_decision: "accepte", p_message: null });
    if (!resAcc.ok || !resAcc.data) {
      alert("Erreur lors de l'enregistrement de votre acceptation.\n"+(resAcc.error||""));
      return;
    }
    const cmdRef = resAcc.data.commande || "";
    const facRef = resAcc.data.facture || "";
    const dosMaj = resAcc.data.dossier || dos;
    setDossiers(prev => prev.map(x => x.id===dos.id ? dosMaj : x));
    if (dossier?.id===dos.id) setDossier(dosMaj);
    // ── Étape 4 : GED + notification (non bloquants) ──────────────────────
    gedAutoSave({
      titre:       "Facture "+facRef+" — "+clientNom,
      module:      "EVENTS", categorie:"facture",
      reference:   facRef,   clientNom,
      entiteId:    dos.id,   entiteTable:"events_demandes",
    }).catch(e=>console.warn("[Bellaïa][GED]",e.message));

    if (dos.numero_devis) {
      gedAutoSave({
        titre:       "Devis "+dos.numero_devis+" — "+clientNom,
        module:      "EVENTS", categorie:"devis",
        reference:   dos.numero_devis, clientNom,
        entiteId:    dos.id, entiteTable:"events_demandes",
      }).catch(e=>console.warn("[Bellaïa][GED]",e.message));
    }

    creerNotification({
      pole:"EVENTS", type:"devis_accepte",
      titre:"Devis accepté — "+dos.reference,
      message:"Le client a accepté le devis "+dos.numero_devis+". CMD "+cmdRef+" · FAC "+facRef+" créés.",
      canal:"interne", sourceTable:"events_demandes", sourceId:dos.id, pushFondatrice:true,
    }).catch(e=>console.warn("[Bellaïa][notif]",e.message));

    // ── Étape 5 : Mettre à jour l'état local + ouvrir le paiement ─────────
    setPaiement({dossier:dosMaj, facRef, cmdRef, demandId:dos.id});
  };

  // ── Enregistrer le paiement ──────────────────────────────
  const confirmerPaiement = async (option, mode) => {
    if (!paiement) return;
    setPayLoading(true);
    const dos     = paiement.dossier;
    const total   = dos.montant_estime || 0;
    const acompte = Math.round(total * 0.3);
    const montant = option==="total" ? total : acompte;

    // ── Déclaration enregistrée côté serveur (statut « en attente », à confirmer par Bella'Events)
    const resPAY = await rpcClient("client_declarer_paiement", { p_reference: dos.reference, p_contact: contact.trim(), p_option: option==="total"?"total":"acompte", p_mode: mode });
    if (!resPAY.ok || !resPAY.data) {
      setPayLoading(false);
      alert("La demande de paiement n'a pas pu être enregistrée.\n"+(resPAY.error||""));
      return; // ← Ne pas afficher de succès si le serveur a refusé
    }
    const payRef = resPAY.data;

    // ── Seulement après succès : WhatsApp + notification + succès ─
    if (mode==="virement"||mode==="especes"||mode==="cheque") {
      const instruc = mode==="virement"
        ? `Virement bancaire — Réf : ${payRef}\nMontant : ${montant.toFixed(2)} €\nVeuillez contacter Bella'Events pour les coordonnées bancaires.`
        : mode==="especes"
        ? `Paiement en espèces — Réf : ${payRef}\nMontant : ${montant.toFixed(2)} €\nVeuillez vous présenter en boutique sur rendez-vous.`
        : `Paiement par chèque — Réf : ${payRef}\nMontant : ${montant.toFixed(2)} €\nÀ l'ordre de Bella'Studio.`;
      window.open("https://wa.me/?text="+encodeURIComponent(instruc), "_blank");
    }

    creerNotification({
      pole:"EVENTS", type:"paiement_recu",
      titre:"Paiement "+payRef+" — "+dos.reference,
      message:"Mode: "+mode+" · Montant: "+montant.toFixed(2)+"€ · Statut: en_attente de confirmation.",
      canal:"interne", sourceTable:"events_demandes", sourceId:dos.id, pushFondatrice:true,
    }).catch(e=>console.warn("[Bellaïa][non-bloquant]",e.message));

    setPayLoading(false);
    setPaySucces(payRef);
  };

  const fmtDos = (s) => { try { return new Date(s).toLocaleDateString("fr-FR",{day:"2-digit",month:"short",year:"numeric"}); } catch { return s||""; } };
  const fmtPx  = (n) => n ? (Number(n).toFixed(2).replace(".",",")+" €") : "Sur devis";

  // ── ÉCRAN PAIEMENT ───────────────────────────────────────
  if (paiement && !paySucces) {
    const dos = paiement.dossier;
    const total   = dos.montant_estime || 0;
    const acompte = Math.round(total * 0.3);
    const MODES = [
      {id:"virement",ico:"🏦",label:"Virement bancaire",desc:"Sous 48–72h · Coordonnées par WhatsApp"},
      {id:"especes", ico:"💵",label:"Espèces",           desc:"En boutique sur rendez-vous"},
      {id:"sumup",   ico:"💳",label:"SumUp (carte)",     desc:"Paiement en ligne — lien à configurer"},
    ];
    return (
      <div style={{minHeight:"100vh",background:"radial-gradient(ellipse at 20% 0%,"+EV.night+",#070d0a 65%)",display:"flex",flexDirection:"column",fontFamily:SA,color:EV.creme}}>
        <div style={{padding:"12px 16px",borderBottom:"1px solid "+EV.line,display:"flex",justifyContent:"space-between",alignItems:"center",background:"rgba(0,0,0,0.3)"}}>
          <div style={{fontFamily:FS,fontSize:14,color:EV.or}}>💳 Finaliser votre réservation</div>
          <button onClick={()=>setPaiement(null)} style={{background:"none",border:"1px solid "+EV.line,borderRadius:8,padding:"4px 10px",color:EV.cremeD,cursor:"pointer",fontSize:10,fontFamily:SA}}>‹ Retour</button>
        </div>
        <div style={{flex:1,overflowY:"auto",padding:"18px 14px 28px"}}>
          {/* Récap dossier */}
          <div style={{background:"rgba(16,185,129,0.08)",border:"1px solid rgba(16,185,129,0.2)",borderRadius:12,padding:"13px 14px",marginBottom:18}}>
            <div style={{fontSize:11,color:EV.cremeD,marginBottom:4}}>Dossier confirmé</div>
            <div style={{fontSize:14,fontWeight:700,color:"#fff"}}>{dos.reference}</div>
            <div style={{fontSize:11,color:EV.cremeD,marginTop:2}}>{dos.prestation||dos.type_evenement||"Prestation Events"}</div>
          </div>
          {/* Choix acompte / total */}
          {!payMode ? (
            <>
              <div style={{fontSize:13,fontWeight:700,color:"#fff",marginBottom:12}}>Choisissez votre option :</div>
              <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:20}}>
                <div onClick={()=>setPayMode("__acompte")} style={{background:"rgba(201,168,76,0.1)",border:"1px solid rgba(201,168,76,0.35)",borderRadius:13,padding:"15px",cursor:"pointer"}}>
                  <div style={{fontSize:13,fontWeight:700,color:EV.or,marginBottom:4}}>Option A — Payer l'acompte (30%)</div>
                  <div style={{fontSize:22,fontWeight:800,color:"#fff",marginBottom:2}}>{fmtPx(acompte)}</div>
                  <div style={{fontSize:11,color:EV.cremeD}}>Solde restant : {fmtPx(total-acompte)} · à régler avant l'événement</div>
                </div>
                <div onClick={()=>setPayMode("__total")} style={{background:"rgba(16,185,129,0.1)",border:"1px solid rgba(16,185,129,0.3)",borderRadius:13,padding:"15px",cursor:"pointer"}}>
                  <div style={{fontSize:13,fontWeight:700,color:"#10b981",marginBottom:4}}>Option B — Payer la totalité</div>
                  <div style={{fontSize:22,fontWeight:800,color:"#fff",marginBottom:2}}>{fmtPx(total)}</div>
                  <div style={{fontSize:11,color:EV.cremeD}}>Règlement complet · Solde : 0 €</div>
                </div>
              </div>
            </>
          ) : (
            <>
              <div style={{background:"rgba(255,255,255,0.04)",border:"1px solid "+EV.line,borderRadius:10,padding:"10px 12px",marginBottom:14,display:"flex",justifyContent:"space-between"}}>
                <span style={{fontSize:12,color:EV.cremeD}}>Montant à régler</span>
                <span style={{fontSize:14,fontWeight:700,color:EV.or}}>{fmtPx(payMode==="__total"?total:acompte)}</span>
              </div>
              <div style={{fontSize:12,fontWeight:700,color:"#fff",marginBottom:10}}>Mode de paiement :</div>
              <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:18}}>
                {MODES.map(m=>{
                  const nonConfig = m.id==="sumup";
                  return (
                    <div key={m.id} onClick={()=>{if(!nonConfig) confirmerPaiement(payMode==="__total"?"total":"acompte",m.id);}}
                      style={{background:"rgba(255,255,255,0.04)",border:"1px solid "+EV.line,borderRadius:11,padding:"12px 14px",cursor:nonConfig?"not-allowed":"pointer",opacity:nonConfig?0.5:1,display:"flex",gap:12,alignItems:"center"}}>
                      <span style={{fontSize:22}}>{m.ico}</span>
                      <div style={{flex:1}}>
                        <div style={{fontSize:12,fontWeight:700,color:"#fff"}}>{m.label}</div>
                        <div style={{fontSize:10,color:EV.cremeD}}>{nonConfig?"Paiement en ligne non configuré — choisissez virement ou contactez Bella'Events":m.desc}</div>
                      </div>
                      {!nonConfig && <span style={{color:"rgba(255,255,255,0.3)",fontSize:16}}>›</span>}
                    </div>
                  );
                })}
              </div>
              <button onClick={()=>setPayMode(null)} style={{background:"transparent",border:"1px solid rgba(255,255,255,0.12)",borderRadius:9,padding:"9px",color:EV.cremeD,fontSize:11,cursor:"pointer",fontFamily:SA,width:"100%"}}>‹ Changer d'option</button>
              {payLoading && <div style={{textAlign:"center",padding:16,color:EV.cremeD,fontSize:12}}>Enregistrement…</div>}
            </>
          )}
        </div>
      </div>
    );
  }

  // ── ÉCRAN SUCCÈS PAIEMENT ────────────────────────────────
  if (paySucces) {
    return (
      <div style={{minHeight:"100vh",background:"radial-gradient(ellipse at 20% 0%,"+EV.night+",#070d0a 65%)",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:24,fontFamily:SA,color:EV.creme}}>
        <div style={{textAlign:"center",maxWidth:340}}>
          <div style={{fontSize:56,marginBottom:16}}>🎉</div>
          <div style={{fontFamily:FS,fontSize:20,color:"#fff",marginBottom:8}}>Paiement enregistré !</div>
          <div style={{fontSize:12,color:EV.cremeD,marginBottom:4}}>Référence : <strong style={{color:EV.or}}>{paySucces}</strong></div>
          <div style={{fontSize:11,color:EV.cremeD,lineHeight:1.7,marginBottom:24}}>
            Demande de paiement enregistrée — en attente de confirmation par Bella'Studio.<br/>
           Vous serez notifié(e) par WhatsApp une fois le paiement validé.</div>
          <button onClick={()=>{setPaiement(null);setPaySucces(null);setOnglet("commandes");}}
            style={{background:"rgba(16,185,129,0.2)",border:"1px solid rgba(16,185,129,0.4)",borderRadius:12,padding:"12px 24px",color:"#10b981",fontWeight:700,cursor:"pointer",fontFamily:SA}}>
            Voir ma commande
          </button>
        </div>
      </div>
    );
  }

  const fmt24 = (s) => {
    if (!s) return "";
    const d = new Date(s);
    return d.toLocaleDateString("fr-FR",{day:"2-digit",month:"long",year:"numeric"})+" à "+d.toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"});
  };

  const ONGLETS_CLIENT = [
    {id:"demandes",      ico:"📋", l:"Demandes"},
    {id:"devis",         ico:"📄", l:"Devis"},
    {id:"commandes",     ico:"📦", l:"Commandes"},
    {id:"factures",      ico:"🧾", l:"Factures"},
    {id:"paiements",     ico:"💳", l:"Paiements"},
    {id:"documents",     ico:"📁", l:"Documents"},
    {id:"notifications", ico:"🔔", l:"Notifs"},
    {id:"suivi",         ico:"🔍", l:"Recherche"},
  ];

  const demandesStatut = (s) => {
    const m = {nouvelle_demande:"Nouvelle",en_attente:"En attente",devis_envoye:"Devis envoyé",accepte:"Accepté",refuse:"Refusé",converti_en_commande:"Commandé","Converti en commande":"Commandé"};
    return m[s]||s;
  };
  const colStatut = (s) => {
    if (["accepte","payee","confirme"].includes(s))   return "#22c55e";
    if (["devis_envoye","en_attente"].includes(s))    return "#fb923c";
    if (["refuse","annule"].includes(s))              return "#f87171";
    return EV.cremeD;
  };

  return (
    <div style={{minHeight:"100vh",background:"radial-gradient(ellipse at 20% 0%,"+EV.night+",#070d0a 65%)",display:"flex",flexDirection:"column",fontFamily:SA,color:EV.creme}}>
      {/* Header */}
      <div style={{padding:"12px 16px",borderBottom:"1px solid "+EV.line,display:"flex",justifyContent:"space-between",alignItems:"center",background:"rgba(0,0,0,0.3)"}}>
        <div style={{fontFamily:FS,fontSize:14,color:EV.or}}>✨ Mon espace Events</div>
        <button onClick={onBack} style={{background:"none",border:"1px solid "+EV.line,borderRadius:8,padding:"4px 10px",color:EV.cremeD,cursor:"pointer",fontSize:10,fontFamily:SA}}>‹ Retour</button>
      </div>

      {/* Onglets nav */}
      <div style={{display:"flex",overflowX:"auto",padding:"6px 12px",borderBottom:"1px solid "+EV.line,background:"rgba(0,0,0,0.15)",flexShrink:0,gap:2}}>
        {ONGLETS_CLIENT.map(o=>(
          <button key={o.id} onClick={()=>setOnglet(o.id)} style={{padding:"5px 11px",borderRadius:99,border:"none",cursor:"pointer",fontSize:10,fontWeight:700,whiteSpace:"nowrap",fontFamily:SA,background:onglet===o.id?EV.or:"transparent",color:onglet===o.id?"#062b1d":"rgba(255,255,255,0.45)",marginRight:2}}>
            {o.ico} {o.l}
          </button>
        ))}
      </div>

      <div style={{flex:1,overflowY:"auto",padding:"14px 14px 28px"}}>

        {/* ── MES DEMANDES ── */}
        {onglet==="demandes" && (
          <div style={{display:"flex",flexDirection:"column",gap:9}}>
            <div style={{fontFamily:FS,fontSize:16,color:EV.or,marginBottom:6}}>Mes demandes</div>
            {chargement && <div style={{textAlign:"center",padding:24,color:EV.cremeD}}>Chargement…</div>}
            {!chargement && dossiers.length===0 && <div style={{textAlign:"center",padding:24,color:EV.cremeD,fontStyle:"italic"}}>Aucune demande. Créez votre première demande depuis l'espace Events.</div>}
            {dossiers.map(d=>(
              <div key={d.id} style={{background:"rgba(255,255,255,0.04)",border:"1px solid "+EV.line,borderRadius:12,padding:"12px 14px"}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
                  <div>
                    <div style={{fontSize:13,fontWeight:700,color:"#fff"}}>{d.reference}</div>
                    <div style={{fontSize:11,color:EV.cremeD}}>{d.prestation||d.type_evenement||"Prestation Events"}</div>
                    <div style={{fontSize:9,color:"rgba(255,255,255,0.35)",marginTop:2}}>{fmtDos(d.created_at)}</div>
                  </div>
                  <div style={{textAlign:"right"}}>
                    <span style={{fontSize:9,color:colStatut(d.statut),fontWeight:700,display:"block",marginBottom:3}}>{demandesStatut(d.statut)}</span>
                    {d.montant_estime && <span style={{fontSize:11,color:EV.or,fontWeight:700}}>{fmtPx(d.montant_estime)}</span>}
                  </div>
                </div>
                <div style={{display:"flex",gap:6}}>
                  {(d.statut==="devis_envoye"||d.statut==="accepte") && (
                    <button onClick={()=>{setOnglet("devis");setDossier(d);}} style={{fontSize:9,padding:"3px 9px",borderRadius:6,cursor:"pointer",border:"1px solid "+EV.or+"44",background:"transparent",color:EV.or,fontFamily:SA}}>
                      📄 Voir le devis
                    </button>
                  )}
                  {d.statut==="accepte" && !d.liaison_comptable && (
                    <button onClick={()=>onAccepterDevis(d)} style={{fontSize:9,padding:"3px 9px",borderRadius:6,cursor:"pointer",border:"1px solid rgba(16,185,129,0.4)",background:"transparent",color:"#10b981",fontFamily:SA}}>
                      💳 Payer
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── MES DEVIS ── */}
        {onglet==="devis" && (
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <div style={{fontFamily:FS,fontSize:16,color:EV.or,marginBottom:6}}>Mes devis</div>
            {dossiers.filter(d=>d.numero_devis||d.statut==="devis_envoye"||d.statut==="accepte"||d.statut==="refuse").length===0 && (
              <div style={{textAlign:"center",padding:24,color:EV.cremeD,fontStyle:"italic"}}>Aucun devis disponible pour l'instant.</div>
            )}
            {dossiers.filter(d=>d.numero_devis||d.statut==="devis_envoye"||d.statut==="accepte"||d.statut==="refuse").map(d=>(
              <div key={d.id}>
                <DevisClientView dossier={dossier||d}
                  onAccepte={async()=>await onAccepterDevis(d)}
                  onRefuse={async()=>{
                    const rRefus = await rpcClient("client_repondre_devis",{ p_reference:d.reference, p_contact:contact.trim(), p_decision:"refuse", p_message:null });
                    if(!rRefus.ok) { alert("Le refus n'a pas pu être enregistré.\n"+(rRefus.error||"")); return; }
                    setDossiers(prev=>prev.map(x=>x.id===d.id?{...x,statut:"refuse",client_reponse:"refuse"}:x));
                  }}
                />
              </div>
            ))}
          </div>
        )}

        {/* ── MES COMMANDES ── */}
        {onglet==="commandes" && (
          <div style={{display:"flex",flexDirection:"column",gap:9}}>
            <div style={{fontFamily:FS,fontSize:16,color:EV.or,marginBottom:6}}>Mes commandes</div>
            {dossiers.filter(d=>d.liaison_comptable||d.statut==="Converti en commande"||d.statut==="converti_en_commande").length===0 && (
              <div style={{textAlign:"center",padding:24,color:EV.cremeD,fontStyle:"italic"}}>Aucune commande confirmée.</div>
            )}
            {dossiers.filter(d=>d.liaison_comptable||["Converti en commande","converti_en_commande"].includes(d.statut)).map(d=>(
              <div key={d.id} style={{background:"rgba(21,128,61,0.08)",border:"1px solid rgba(21,128,61,0.2)",borderRadius:12,padding:"12px 14px"}}>
                <div style={{fontSize:13,fontWeight:700,color:"#fff",marginBottom:3}}>{d.reference}</div>
                <div style={{fontSize:11,color:EV.cremeD}}>{d.prestation||d.type_evenement}</div>
                {d.liaison_comptable && <div style={{fontSize:10,color:"#22c55e",marginTop:4}}>Facture : {d.liaison_comptable}</div>}
                <div style={{fontSize:10,color:EV.cremeD,marginTop:2}}>{fmtPx(d.montant_estime)}</div>
              </div>
            ))}
          </div>
        )}

        {/* ── MES FACTURES ── */}
        {onglet==="factures" && (
          <div style={{display:"flex",flexDirection:"column",gap:9}}>
            <div style={{fontFamily:FS,fontSize:16,color:EV.or,marginBottom:6}}>Mes factures</div>
            {dossiers.filter(d=>d.liaison_comptable).length===0 && (
              <div style={{textAlign:"center",padding:24,color:EV.cremeD,fontStyle:"italic"}}>Aucune facture disponible.</div>
            )}
            {dossiers.filter(d=>d.liaison_comptable).map(d=>{
              const total   = d.montant_estime||0;
              const acompte = Math.round(total*0.3);
              return (
                <div key={d.id} style={{background:"rgba(201,168,76,0.07)",border:"1px solid rgba(201,168,76,0.2)",borderRadius:12,padding:"13px 14px"}}>
                  <div style={{display:"flex",justifyContent:"space-between",marginBottom:8}}>
                    <div>
                      <div style={{fontSize:11,color:EV.cremeD,marginBottom:1}}>Facture liée</div>
                      <div style={{fontSize:13,fontWeight:700,color:EV.or}}>{d.liaison_comptable}</div>
                      <div style={{fontSize:10,color:EV.cremeD}}>{d.reference}</div>
                    </div>
                    <div style={{textAlign:"right"}}>
                      <div style={{fontSize:16,fontWeight:700,color:"#fff"}}>{fmtPx(total)}</div>
                    </div>
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6}}>
                    {[
                      {l:"Acompte (30%)",v:fmtPx(acompte),c:d.acompte_paye?"#22c55e":EV.cremeD},
                      {l:"Solde",         v:fmtPx(total-acompte),c:d.statut_paiement==="solde_paye"?"#22c55e":EV.cremeD},
                    ].map(k=>(
                      <div key={k.l} style={{background:"rgba(0,0,0,0.2)",borderRadius:7,padding:"6px 8px"}}>
                        <div style={{fontSize:9,color:EV.cremeD}}>{k.l}</div>
                        <div style={{fontSize:12,fontWeight:700,color:k.c}}>{k.v}</div>
                      </div>
                    ))}
                  </div>
                  {!d.acompte_paye && (
                    <button onClick={()=>setPaiement({dossier:d,facRef:d.liaison_comptable,cmdRef:""})}
                      style={{marginTop:10,width:"100%",background:"linear-gradient(135deg,#065f46,#047857)",border:"none",borderRadius:9,padding:"10px",color:"#fff",fontWeight:700,fontSize:12,cursor:"pointer",fontFamily:SA}}>
                      💳 Régler maintenant
                    </button>
                  )}
                  <button onClick={()=>{
                    const h=`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${d.liaison_comptable}</title><style>body{font-family:Arial,sans-serif;padding:28px;max-width:680px;margin:0 auto;color:#111;font-size:13px}h1{color:#0d6e3f}@media print{button{display:none}}</style></head><body><h1>🌿 Bella'Events — Facture</h1><p><strong>Réf :</strong> ${d.liaison_comptable}</p><p><strong>Dossier :</strong> ${d.reference}</p><p><strong>Client :</strong> ${[d.client_prenom,d.client_nom].filter(Boolean).join(" ")}</p><p><strong>Prestation :</strong> ${d.prestation||d.type_evenement||"—"}</p><p><strong>Total :</strong> ${fmtPx(total)}</p><p><strong>Acompte :</strong> ${fmtPx(acompte)}</p><p><strong>Solde :</strong> ${fmtPx(total-acompte)}</p><p style="color:#6b7280;font-size:11px;margin-top:20px">Bella'Studio · Sinnamary, Guyane</p></body></html>`;
                    const w=window.open("","_blank");
                    if(w){w.document.write(h);w.document.close();setTimeout(()=>w.print(),400);}
                  }} style={{marginTop:6,width:"100%",background:"transparent",border:"1px solid rgba(201,168,76,0.3)",borderRadius:9,padding:"8px",color:EV.or,fontSize:11,cursor:"pointer",fontFamily:SA}}>
                    📄 Télécharger la facture
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* ── MES PAIEMENTS ── */}
        {onglet==="paiements" && (
          <PaiementsClient dossiersIds={dossiers.map(d=>d.id)} fmtPx={fmtPx} fmtDos={fmtDos}/>
        )}

        {/* ── MES DOCUMENTS ── */}
        {onglet==="documents" && (
          <DocumentsClient dossiersRefs={dossiers.map(d=>d.reference)} fmtDos={fmtDos}/>
        )}

        {/* ── MES PAIEMENTS ── */}
        {onglet==="paiements" && (
          <div style={{display:"flex",flexDirection:"column",gap:9}}>
            <div style={{fontFamily:FS,fontSize:16,color:EV.or,marginBottom:6}}>Mes paiements</div>
            {dossiers.filter(d=>d.acompte_paye||d.statut_paiement==="solde_paye").length===0&&(
              <div style={{textAlign:"center",padding:"24px",color:EV.cremeD,fontStyle:"italic"}}>Aucun paiement enregistré.</div>
            )}
            {dossiers.filter(d=>d.liaison_comptable||(d.montant_estime>0)).map(d=>{
              const total   = d.montant_estime||0;
              const acompte = Math.round(total*0.3);
              return (
                <div key={d.id} style={{background:"rgba(16,185,129,0.07)",border:"1px solid rgba(16,185,129,0.18)",borderRadius:12,padding:"12px 14px"}}>
                  <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                    <div>
                      <div style={{fontSize:12,fontWeight:700,color:"#fff"}}>{d.reference}</div>
                      <div style={{fontSize:10,color:EV.cremeD}}>{d.prestation||d.type_evenement||"Prestation Events"}</div>
                    </div>
                    <div style={{fontSize:13,fontWeight:700,color:EV.or}}>{total>0?total.toFixed(2).replace(".",",")+" €":"Sur devis"}</div>
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,marginBottom:8}}>
                    <div style={{background:"rgba(0,0,0,0.2)",borderRadius:7,padding:"6px 8px"}}>
                      <div style={{fontSize:9,color:EV.cremeD}}>Acompte (30%)</div>
                      <div style={{fontSize:12,fontWeight:700,color:d.acompte_paye?"#22c55e":EV.cremeD}}>{d.acompte_paye?"✅ Reçu":total>0?acompte.toFixed(2).replace(".",",")+" €":"—"}</div>
                    </div>
                    <div style={{background:"rgba(0,0,0,0.2)",borderRadius:7,padding:"6px 8px"}}>
                      <div style={{fontSize:9,color:EV.cremeD}}>Solde</div>
                      <div style={{fontSize:12,fontWeight:700,color:d.statut_paiement==="solde_paye"?"#22c55e":EV.cremeD}}>{d.statut_paiement==="solde_paye"?"✅ Reçu":total>0?(total-acompte).toFixed(2).replace(".",",")+" €":"—"}</div>
                    </div>
                  </div>
                  {!d.acompte_paye && d.liaison_comptable && (
                    <button onClick={()=>setPaiement({dossier:d,facRef:d.liaison_comptable,cmdRef:"",acompte})}
                      style={{width:"100%",background:"linear-gradient(135deg,#065f46,#047857)",border:"none",borderRadius:9,padding:"9px",color:"#fff",fontWeight:700,fontSize:12,cursor:"pointer",fontFamily:SA}}>
                      💳 Régler l'acompte
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ── NOTIFICATIONS ── */}
        {onglet==="notifications" && (
          <div style={{display:"flex",flexDirection:"column",gap:9}}>
            <div style={{fontFamily:FS,fontSize:16,color:EV.or,marginBottom:6}}>Mes notifications</div>
            {dossiers.length===0 && (
              <div style={{textAlign:"center",padding:"24px",color:EV.cremeD,fontStyle:"italic"}}>
                Aucune notification. Vos dossiers apparaîtront ici.
              </div>
            )}
            {dossiers.map(d => {
              const notifs = [];
              if (d.statut==="nouvelle_demande"||d.statut==="en_attente")
                notifs.push({ico:"⏳",txt:"Demande reçue — en cours d'examen",date:d.created_at,lu:true});
              if (d.numero_devis||d.statut==="devis_envoye")
                notifs.push({ico:"📄",txt:"Devis disponible : "+(d.numero_devis||d.reference),date:d.updated_at,lu:false});
              if (d.client_reponse==="accepte")
                notifs.push({ico:"✅",txt:"Devis accepté — commande en cours",date:d.client_reponse_at,lu:true});
              if (d.acompte_paye)
                notifs.push({ico:"💰",txt:"Acompte reçu — réservation confirmée",date:d.updated_at,lu:true});
              if (d.liaison_comptable)
                notifs.push({ico:"🧾",txt:"Facture disponible : "+d.liaison_comptable,date:d.updated_at,lu:false});
              return notifs.map((n,i) => (
                <div key={d.id+"-"+i} style={{
                  background:n.lu?"rgba(255,255,255,0.03)":"rgba(16,185,129,0.1)",
                  border:"1px solid "+(n.lu?EV.line:"rgba(16,185,129,0.3)"),
                  borderRadius:11, padding:"11px 13px",
                  display:"flex", gap:10, alignItems:"flex-start",
                }}>
                  <span style={{fontSize:20,flexShrink:0}}>{n.ico}</span>
                  <div style={{flex:1}}>
                    <div style={{fontSize:12,color:"#fff",fontWeight:n.lu?400:700}}>{n.txt}</div>
                    <div style={{fontSize:10,color:EV.cremeD,marginTop:3}}>{d.reference}</div>
                    {n.date && <div style={{fontSize:9,color:"rgba(255,255,255,0.35)",marginTop:2}}>{fmtDos(n.date)}</div>}
                  </div>
                  {!n.lu && <span style={{width:8,height:8,borderRadius:"50%",background:"#10b981",flexShrink:0,marginTop:4}}/>}
                </div>
              ));
            })}
          </div>
        )}

        {/* ── RECHERCHE PAR RÉFÉRENCE ── */}
        {onglet==="suivi" && (
          <div>
            <div style={{fontFamily:FS,fontSize:16,color:EV.or,marginBottom:10}}>Rechercher un dossier</div>
            <div style={{display:"flex",gap:8,marginBottom:16}}>
              <input value={ref} onChange={e=>setRef(e.target.value.toUpperCase())}
                onKeyDown={e=>e.key==="Enter"&&rechercher()}
                placeholder="BE-2026-XXXXXX"
                style={{flex:1,background:"rgba(255,255,255,0.06)",border:"1px solid "+EV.line,borderRadius:10,padding:"11px 14px",color:EV.creme,fontSize:14,fontFamily:SA,outline:"none",letterSpacing:1}}/>
              <button onClick={rechercher} disabled={chargement} style={{background:EV.or,border:"none",borderRadius:10,padding:"11px 18px",color:"#062b1d",fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:SA,opacity:chargement?0.6:1}}>
                {chargement?"…":"›"}
              </button>
            </div>
            <input value={contact} onChange={e=>setContact(e.target.value)} onKeyDown={e=>e.key==="Enter"&&rechercher()}
              placeholder="E-mail ou téléphone donné lors de la demande" autoComplete="email"
              style={{width:"100%",boxSizing:"border-box",marginTop:-8,marginBottom:16,background:"rgba(255,255,255,0.06)",border:"1px solid "+EV.line,borderRadius:10,padding:"11px 14px",color:EV.creme,fontSize:16,fontFamily:SA,outline:"none"}}/>
            {erreur && <div style={{fontSize:12,color:"#f87171",marginBottom:10}}>{erreur}</div>}
            {dossier && (
          <div style={{display:"flex",flexDirection:"column",gap:14}}>
            {/* Carte identité du dossier */}
            <div style={{background:"rgba(16,185,129,0.08)",border:"1px solid "+EV.line,borderRadius:14,padding:"16px"}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:10}}>
                <div>
                  <div style={{fontSize:10,color:EV.cremeD,marginBottom:2}}>Référence</div>
                  <div style={{fontSize:16,fontWeight:700,color:EV.or,fontFamily:FS}}>{dossier.reference}</div>
                </div>
                <div style={{textAlign:"right"}}>
                  <div style={{fontSize:10,color:EV.cremeD,marginBottom:2}}>Créée le</div>
                  <div style={{fontSize:11,color:EV.cremeD}}>{fmt24(dossier.created_at)}</div>
                </div>
              </div>
              <div style={{borderTop:"1px solid "+EV.line,paddingTop:10,display:"flex",flexDirection:"column",gap:5}}>
                {dossier.client_prenom && <div style={{fontSize:12,color:EV.creme}}><span style={{color:EV.cremeD}}>Client · </span>{dossier.client_prenom} {dossier.client_nom||""}</div>}
                {dossier.prestation    && <div style={{fontSize:12,color:EV.creme}}><span style={{color:EV.cremeD}}>Projet · </span>{dossier.prestation}</div>}
                {dossier.type_evenement&& <div style={{fontSize:12,color:EV.creme}}><span style={{color:EV.cremeD}}>Type · </span>{dossier.type_evenement}</div>}
                {dossier.date_souhaitee&& <div style={{fontSize:12,color:EV.creme}}><span style={{color:EV.cremeD}}>Date souhaitée · </span>{new Date(dossier.date_souhaitee).toLocaleDateString("fr-FR",{day:"2-digit",month:"long",year:"numeric"})}</div>}
              </div>
            </div>

            {/* Statut actuel */}
            <div style={{background:B.card,border:"1px solid "+EV.line,borderRadius:14,padding:"16px"}}>
              <div style={{fontSize:11,color:EV.cremeD,marginBottom:10,fontWeight:700,letterSpacing:1}}>SUIVI DE VOTRE DEMANDE</div>
              <TimelineSuivi statutBrut={dossier.statut}/>
            </div>

            {/* Devis disponible */}
            {dossier.statut === "devis_envoye" || dossier.statut === "accepte" || dossier.statut === "refuse" ? (
              <DevisClientView dossier={dossier} onAccepte={async()=>{
                const rAcc = await sbPatch("events_demandes", dossier.id, {statut:"accepte", client_reponse:"accepte", client_reponse_at:new Date().toISOString()});
                if(!rAcc.ok) { alert("Erreur acceptation.\n"+(rAcc.error||"")); return; }
                await creerNotification({pole:"EVENTS",type:"confirmation_commande",titre:"Devis accepté — "+dossier.reference,message:"Le client a accepté le devis.",canal:"interne",sourceTable:"events_demandes",sourceId:dossier.id,pushFondatrice:true});
                setDossier({...dossier, statut:"accepte", client_reponse:"accepte"});
              }} onRefuse={async()=>{
                const rRef2 = await sbPatch("events_demandes", dossier.id, {statut:"refuse", client_reponse:"refuse", client_reponse_at:new Date().toISOString()});
                if(!rRef2.ok) { alert("Erreur refus.\n"+(rRef2.error||"")); return; }
                await creerNotification({pole:"EVENTS",type:"refus_devis",titre:"Devis refusé — "+dossier.reference,message:"Le client a refusé le devis.",canal:"interne",sourceTable:"events_demandes",sourceId:dossier.id,pushFondatrice:true});
                setDossier({...dossier, statut:"refuse", client_reponse:"refuse"});
              }}/>
            ) : null}

            {/* Historique — prêt pour les futures données d'audit_log */}
            <div style={{background:B.card,border:"1px solid "+EV.line,borderRadius:14,padding:"16px"}}>
              <div style={{fontSize:11,color:EV.cremeD,marginBottom:10,fontWeight:700,letterSpacing:1}}>HISTORIQUE</div>
              <div style={{display:"flex",gap:10,paddingLeft:4}}>
                <div style={{width:2,background:"rgba(16,185,129,0.2)",borderRadius:2}}/>
                <div style={{flex:1,display:"flex",flexDirection:"column",gap:10}}>
                  <div>
                    <div style={{fontSize:10,color:EV.cremeD}}>{fmt24(dossier.created_at)}</div>
                    <div style={{fontSize:12,color:EV.creme,marginTop:1}}>Demande créée</div>
                  </div>
                  {dossier.updated_at && dossier.updated_at !== dossier.created_at && (
                    <div>
                      <div style={{fontSize:10,color:EV.cremeD}}>{fmt24(dossier.updated_at)}</div>
                      <div style={{fontSize:12,color:EV.creme,marginTop:1}}>Dossier mis à jour</div>
                    </div>
                  )}
                  <div style={{display:"flex",flexDirection:"column",gap:6}}>
                    {[
                      {ico:"📋",label:"Demande reçue",date:dossier.created_at},
                      dossier.numero_devis && {ico:"📄",label:"Devis généré : "+dossier.numero_devis,date:dossier.updated_at},
                      dossier.client_reponse==="accepte" && {ico:"✅",label:"Devis accepté par le client",date:dossier.updated_at},
                      dossier.acompte_paye && {ico:"💰",label:"Acompte reçu",date:dossier.updated_at},
                      dossier.liaison_comptable && {ico:"🧾",label:"Facture : "+dossier.liaison_comptable,date:dossier.updated_at},
                    ].filter(Boolean).map((e,i)=>(
                      <div key={i} style={{display:"flex",gap:8,alignItems:"center",padding:"6px 8px",background:"rgba(16,185,129,0.07)",borderRadius:7}}>
                        <span style={{fontSize:14}}>{e.ico}</span>
                        <div>
                          <div style={{fontSize:11,color:"#fff"}}>{e.label}</div>
                          {e.date && <div style={{fontSize:9,color:"rgba(255,255,255,0.35)"}}>{new Date(e.date).toLocaleDateString("fr-FR")}</div>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Notifications à venir */}
            <div style={{background:B.card,border:"1px solid "+EV.line,borderRadius:14,padding:"16px"}}>
              <div style={{fontSize:11,color:EV.cremeD,marginBottom:10,fontWeight:700,letterSpacing:1}}>NOTIFICATIONS</div>
              <div style={{fontSize:12,color:"rgba(255,255,255,0.25)",fontStyle:"italic"}}>🔔 Les notifications apparaîtront ici : nouveau message, devis disponible, confirmation de réservation…</div>
            </div>

            {/* Bouton téléchargement document — ouvre WhatsApp si pas de fichier */}
            <button onClick={() => {
              const msg = `Bonjour, je souhaite télécharger les documents liés à ma demande ${dossier?.numero_devis||dossier?.reference||""}. Pourriez-vous me les envoyer ? Merci.`;
              window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
            }} style={{background:"rgba(16,185,129,0.1)",border:"1px solid rgba(16,185,129,0.3)",borderRadius:10,padding:"10px",color:"#10b981",fontWeight:700,fontSize:12,fontFamily:SA,cursor:"pointer",width:"100%",textAlign:"center"}}>
              📄 Demander mes documents par WhatsApp
            </button>

            {/* Contact WhatsApp */}
            <button onClick={()=>window.open(WA("Bonjour, ma référence est "+dossier.reference+". Je souhaite des informations sur mon dossier."),"_blank")} style={{width:"100%",background:"rgba(37,211,102,0.12)",border:"1px solid rgba(37,211,102,0.3)",borderRadius:10,padding:"12px",color:"#25d366",fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:SA}}>
              💬 Contacter Bella'Events
            </button>
          </div>
        )}
      </div>
    )}
    </div>
  </div>
  );
}

function ClientEvents({ onBack, onNewCommande }: any) {
  const [cat, setCat] = useState(null);
  const [suivi, setSuivi] = useState(false);
  const [modal, setModal] = useState(null);   // {prestation, type} → ouvre le formulaire
  const [succes, setSucces] = useState(null); // référence après soumission
  // Instantané de la demande au moment de l'envoi — form/modal sont
  // remis à zéro juste après soumission, donc sans cette copie l'écran
  // de confirmation et l'imprimable n'avaient plus accès au détail
  // (demande explicite : l'imprimable doit montrer le détail réel de
  // la commande, pas juste un message de confirmation).
  const [derniereDemande, setDerniereDemande] = useState(null);
  const FORM_INIT = {prenom:"",nom:"",tel:"",email:"",date:"",heure:"",typeEvt:"",invites:"",theme:"",couleurs:"",budget:"",message:""};
  const [form, setForm] = useState(FORM_INIT);
  const [envoi, setEnvoi] = useState(false);

  // Prix d'affichage
  const prixAff = (p) => {
    if (p.sur_devis || p.prix == null) return "Sur devis";
    if (p.prix_max) return p.prix+"€ à "+p.prix_max+"€";
    if (p.prix_des) return "À partir de "+p.prix+"€";
    if (p.prix_jusqua) return "Jusqu'à "+p.prix+"€";
    return p.prix+"€"+(p.unite ? " / "+p.unite : "");
  };

  // Soumettre le formulaire devis/réservation — écrit en base (events_demandes)
  const soumettre = async () => {
    if (!form.prenom.trim() || !form.tel.trim()) { alert("Prénom et téléphone requis."); return; }
    setEnvoi(true);
    const p = modal.prestation;
    const type = modal.type;
    const ref = await genererReference("BE");
    const reference = await genererReference("BE");
    const montantNum = p.prix || 0;
    const lignesEstimees = analyserDemandeClient({
      prestation: p.nom, message: form.message, theme: form.theme,
      couleurs: form.couleurs, nbInvites: form.invites,
      typeEvt: form.typeEvt, budget: form.budget,
    });
    const totalEstime = lignesEstimees
      .filter(l => l.statut === "automatique" && l.total)
      .reduce((s, l) => s + l.total, 0);
    const montantEstimeFinal = totalEstime > 0 ? totalEstime : (montantNum || null);
    const acompteNum = Math.round(montantNum * (p.acompte_pct||30) / 100);
    const soldeNum   = montantNum - acompteNum;
    const demande = sanitizeEventsDemandePayload({
      reference,
      statut:           "nouvelle_demande",
      client_prenom:    form.prenom.trim(),
      client_nom:       form.nom.trim(),
      client_tel:       form.tel.trim(),
      client_email:     form.email.trim(),
      date_souhaitee:   form.date || null,
      heure_souhaitee:  form.heure || null,
      type_evenement:   form.typeEvt || null,
      nb_invites:       form.invites || null,
      theme:            form.theme || null,
      couleurs:         form.couleurs || null,
      budget:           form.budget || null,
      message:          form.message || null,
      pole:             "Bella'Events",
      categorie:        p.categorie || null,
      prestation:       p.nom,
      prix:             prixAff(p),
      acompte:          acompteNum > 0 ? acompteNum+"€" : null,
      delai:            p.delai_minimum || null,
      type_prestation:  p.type || "prestation",
      montant_estime:   montantEstimeFinal || null,
      montant_acompte:  acompteNum || null,
      montant_solde:    soldeNum   || null,
    });
    let echecEnregistrement = false;
    let erreurSb = null;
    try {
      const res = await sbPost("events_demandes", demande);
      console.warn("[Bellaïa][soumission] Payload:", demande?.reference, "→", res?.ok);
      if (!res.ok) {
        echecEnregistrement = true;
        erreurSb = res;
        console.error("Erreur Supabase :", res.error);
      } else {
        await ecrireAudit({
          module: "events_demandes", entiteId: ref, entiteRef: reference,
          action: "creation", nouveauStatut: "Nouvelle demande",
          commentaire: "Demande créée via formulaire client — "+p.nom,
        });
      }
    } catch (e) {
      echecEnregistrement = true;
      console.error("Erreur Supabase :", e);
    }
    if (echecEnregistrement) {
      const sb = erreurSb?.error;
      const lignes = [
        "Erreur HTTP "+erreurSb?.status,
        sb?.message    ? "Message : "+sb.message    : null,
        sb?.details    ? "Détails : "+sb.details    : null,
        sb?.hint       ? "Hint : "+sb.hint           : null,
        sb?.code       ? "Code : "+sb.code           : null,
        !sb            ? "Réponse : "+JSON.stringify(erreurSb?.data) : null,
      ].filter(Boolean).join("\n");
      alert("Échec enregistrement Supabase :\n\n"+lignes+"\n\nConsultez la console pour le diagnostic complet.");
      setEnvoi(false);
      return;
    }
    // Compat state local — alimente l'affichage immédiat côté fondatrice (en mémoire)
    const cmd = {
      id: ref,
      client: form.prenom+" "+form.nom.trim(),
      tel: form.tel, email: form.email,
      produit: p.nom,
      categorie: p.categorie, type: p.type||"prestation",
      prix: prixAff(p), montant: montantNum, acompte: acompteNum,
      statut: "Nouvelle demande",
      date: form.date || today(),
      heure: form.heure,
      typeEvt: form.typeEvt,
      invites: form.invites,
      theme: form.theme,
      couleurs: form.couleurs,
      budget: form.budget,
      message: form.message,
      pmt: "À confirmer",
      pole: "Events",
    };
    if (onNewCommande) onNewCommande(cmd);
    // Notification interne → fondatrice alertée d'une nouvelle demande
    creerNotification({
      pole: "EVENTS",
      type: "validation_devis",
      titre: "Nouvelle demande Events — "+p.nom,
      message: "Client : "+(form.prenom||"")+" "+(form.nom||"").trim()+"\nTél : "+(form.tel||"")+"\nPrestation : "+p.nom+"\nRéférence : "+reference,
      canal: "interne", pushFondatrice:true,
      clientEmail: form.email || null,
      clientTel: form.tel || null,
      sourceTable: "events_demandes",
      sourceId: ref,
    });
    // Instantané complet pour l'écran de confirmation + l'imprimable
    // (voir note sur derniereDemande) — capturé avant la remise à zéro
    // de form/modal juste en dessous.
    setDerniereDemande({
      reference, type, prestation: p.nom, prix: prixAff(p),
      client: (form.prenom+" "+form.nom).trim(), tel: form.tel, email: form.email,
      date: form.date, heure: form.heure, typeEvt: form.typeEvt,
      invites: form.invites, theme: form.theme, couleurs: form.couleurs,
      budget: form.budget, message: form.message,
      lignes: lignesEstimees, total: montantEstimeFinal,
      acompte: acompteNum, solde: soldeNum,
    });
    // setSucces en premier — garantit que le re-render affiche l'écran de confirmation
    // avant que modal soit remis à null (évite le flash vers la vue catégorie)
    setSucces(reference);
    setEnvoi(false);
    setModal(null);
    setForm(FORM_INIT);
  };

  // Ouvrir le formulaire
  const ouvrir = (p, type) => {
    // Résoudre le nom lisible de la catégorie courante pour pré-remplir typeEvt
    const catObj = cat ? EVENTS_CATEGORIES.find(c => c.id === cat) : null;
    const typeEvtInit = catObj ? catObj.nom : "";
    setModal({prestation:p, type});
    setForm({...FORM_INIT, typeEvt: typeEvtInit});
    setSucces(null);
    setDerniereDemande(null);
  };

  // Portail suivi de demande
  if (suivi) return <PortailSuiviClient onBack={()=>setSuivi(false)}/>;

  // Vue détail catégorie — seulement si aucune modale ni écran de succès actif
  if (cat && !modal && !succes) {
    const catObj = EVENTS_CATEGORIES.find(c => c.id === cat);
    const prestas = EVENTS_PRESTATIONS.filter(p => p.categorie === cat || p.sous === cat || (p.categories && p.categories.includes(cat)));
    return (
      <div style={{display:"flex",flexDirection:"column",height:"100dvh",paddingTop:"var(--bellaia-haut, env(safe-area-inset-top, 0px))",paddingBottom:"var(--bellaia-bas, env(safe-area-inset-bottom, 0px))",boxSizing:"border-box",background:"radial-gradient(ellipse at 20% 0%,"+EV.night+",#070d0a 65%)",fontFamily:SA,color:EV.creme}}>
        <div style={{padding:"12px 16px",borderBottom:"1px solid "+(EV.line),display:"flex",justifyContent:"space-between",alignItems:"center",background:"rgba(0,0,0,0.3)",flexShrink:0}}>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <span style={{fontSize:22}}>{catObj?.ico}</span>
            <div><div style={{fontFamily:FS,fontSize:14,color:EV.or}}>{catObj?.nom}</div></div>
          </div>
          <button onClick={()=>setCat(null)} style={{background:"none",border:"1px solid "+(EV.line),borderRadius:8,padding:"4px 10px",color:EV.cremeD,cursor:"pointer",fontSize:10,fontFamily:SA}}>‹ Catégories</button>
        </div>
        <div style={{flex:1,overflowY:"auto",padding:16,display:"flex",flexDirection:"column",gap:12}}>
          {/* Bannière catégorie */}
          <div style={{background:"linear-gradient(135deg,"+EV.or+"22,transparent)",border:"1px solid "+(EV.line),borderRadius:14,padding:"16px 18px"}}>
            <div style={{fontSize:13,color:EV.cremeD,lineHeight:1.6}}>{catObj?.desc}</div>
          </div>
          {prestas.length === 0 && <div style={{display:"flex",flexDirection:"column",gap:8,padding:16}}>
            {[
              {ico:"🎉",nom:"Anniversaire",desc:"Décoration, gâteau, papeterie — sur devis"},
              {ico:"💍",nom:"Mariage",desc:"Décoration complète, coordination — sur devis"},
              {ico:"🍼",nom:"Baby Shower",desc:"Mise en scène, papeterie — sur devis"},
              {ico:"🕊",nom:"Baptême / Communion",desc:"Décoration et papeterie — sur devis"},
              {ico:"🎈",nom:"Gender Reveal",desc:"Révélation de genre festive — sur devis"},
              {ico:"🏢",nom:"Corporate / Entreprise",desc:"Événements professionnels — sur devis"},
            ].map(p => (
              <div key={p.nom} style={{background:"rgba(16,185,129,0.07)",border:"1px solid rgba(16,185,129,0.2)",borderRadius:10,padding:"10px 13px"}}>
                <div style={{fontSize:13,fontWeight:700,color:EV.creme}}>{p.ico} {p.nom}</div>
                <div style={{fontSize:11,color:EV.cremeD,marginTop:2}}>{p.desc}</div>
              </div>
            ))}
          </div>}
          {prestas.map((p, idx) => {
            const familles = cat === "unite" ? EVENTS_UNITE_FAMILLES : cat === "anniv" ? EVENTS_ANNIV_FAMILLES : null;
            const fam = familles && p.sous !== prestas[idx-1]?.sous
              ? familles.find(f => f.id === p.sous)
              : null;
            return (
            <React.Fragment key={p.id}>
              {fam && <div style={{fontSize:12,fontWeight:700,color:EV.or,marginTop:idx>0?8:0,paddingLeft:2}}>{fam.ico} {fam.nom}</div>}
            <div style={{background:EV.verre,border:"1px solid "+(EV.line),borderRadius:14,padding:"14px 16px"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:6}}>
                <div style={{fontFamily:FS,fontSize:14,fontWeight:700,color:EV.creme,flex:1}}>{p.nom}</div>
                <span style={{background:EV.or+"22",border:"1px solid "+(EV.or)+("55"),color:EV.or,borderRadius:6,padding:"3px 9px",fontSize:11,fontWeight:700,whiteSpace:"nowrap",marginLeft:8}}>{prixAff(p)}</span>
              </div>
              <div style={{fontSize:12,color:EV.cremeD,marginBottom:8,lineHeight:1.5}}>{p.desc}</div>
              {p.note && <div style={{fontSize:10,color:EV.acc,marginBottom:10,fontStyle:"italic"}}>ℹ️ {p.note}</div>}
              {p.acompte_pct && <div style={{fontSize:10,color:EV.cremeD,marginBottom:10}}>Acompte {p.acompte_pct}%</div>}
              <div style={{display:"flex",gap:8}}>
                <button onClick={()=>ouvrir(p,"Demande de devis")} style={{flex:1,background:"transparent",border:"1px solid "+(EV.or),borderRadius:9,padding:"9px",color:EV.or,fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:SA}}>📋 Demander un devis</button>
                {!p.sur_devis && <button onClick={()=>ouvrir(p,"Réservation")} style={{flex:1,background:EV.or,border:"none",borderRadius:9,padding:"9px",color:"#062b1d",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:SA}}>✓ Réserver</button>}
              </div>
            </div>
            </React.Fragment>
            );
          })}
        </div>
      </div>
    );
  }

  // Modale formulaire devis / réservation
  if (modal) {
    const p = modal.prestation;
    const type = modal.type;
    const inp = (label, key, opts: { req?: boolean; textarea?: boolean; ph?: string; type?: string } = {}) => (
      <div style={{marginBottom:12}}>
        <label style={{fontSize:10,fontWeight:700,color:EV.cremeD,textTransform:"uppercase",letterSpacing:"0.06em",display:"block",marginBottom:4}}>{label}{opts.req?" *":""}</label>
        {opts.textarea
          ? <textarea value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})} rows={3} placeholder={opts.ph||""} style={{width:"100%",background:"rgba(255,255,255,0.05)",border:"1px solid "+(EV.line),borderRadius:10,padding:"10px 12px",color:EV.creme,fontSize:13,outline:"none",fontFamily:SA,boxSizing:"border-box",resize:"vertical"}}/>
          : <input type={opts.type||"text"} value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})} placeholder={opts.ph||""} style={{width:"100%",background:"rgba(255,255,255,0.05)",border:"1px solid "+(EV.line),borderRadius:10,padding:"10px 12px",color:EV.creme,fontSize:13,outline:"none",fontFamily:SA,boxSizing:"border-box"}}/>
        }
      </div>
    );
    return (
      <div style={{display:"flex",flexDirection:"column",height:"100dvh",paddingTop:"var(--bellaia-haut, env(safe-area-inset-top, 0px))",paddingBottom:"var(--bellaia-bas, env(safe-area-inset-bottom, 0px))",boxSizing:"border-box",background:"radial-gradient(ellipse at 20% 0%,"+EV.night+",#070d0a 65%)",fontFamily:SA,color:EV.creme}}>
        <div style={{padding:"12px 16px",borderBottom:"1px solid "+(EV.line),display:"flex",justifyContent:"space-between",alignItems:"center",background:"rgba(0,0,0,0.3)",flexShrink:0}}>
          <div style={{fontFamily:FS,fontSize:13,color:EV.or}}>✨ {type}</div>
          <button onClick={()=>setModal(null)} style={{background:"none",border:"1px solid "+(EV.line),borderRadius:8,padding:"4px 10px",color:EV.cremeD,cursor:"pointer",fontSize:10,fontFamily:SA}}>✕ Annuler</button>
        </div>
        <div style={{flex:1,overflowY:"auto",padding:16}}>
          {/* Récap prestation */}
          <div style={{background:EV.or+"15",border:"1px solid "+(EV.line),borderRadius:12,padding:"12px 14px",marginBottom:16}}>
            <div style={{fontSize:11,color:EV.cremeD,marginBottom:3}}>Prestation sélectionnée</div>
            <div style={{fontSize:14,fontWeight:700,color:EV.creme}}>{p.nom}</div>
            <div style={{display:"flex",gap:8,marginTop:6,flexWrap:"wrap"}}>
              <span style={{fontSize:10,color:EV.or,background:EV.or+"20",borderRadius:4,padding:"2px 7px"}}>{prixAff(p)}</span>
              <span style={{fontSize:10,color:EV.cremeD,background:"rgba(255,255,255,0.06)",borderRadius:4,padding:"2px 7px"}}>Acompte {p.acompte_pct||30}%</span>
              <span style={{fontSize:10,color:EV.cremeD,background:"rgba(255,255,255,0.06)",borderRadius:4,padding:"2px 7px"}}>Pôle Events</span>
            </div>
          </div>
          {/* Coordonnées */}
          <div style={{fontSize:11,fontWeight:700,color:EV.or,marginBottom:10}}>VOS COORDONNÉES</div>
          <div style={{display:"flex",gap:8}}>
            <div style={{flex:1}}>{inp("Prénom","prenom",{req:true})}</div>
            <div style={{flex:1}}>{inp("Nom","nom")}</div>
          </div>
          {inp("Téléphone","tel",{req:true,type:"tel",ph:"+594..."})}
          {inp("Email","email",{type:"email",ph:"votre@email.com"})}
          {/* Détails événement */}
          <div style={{fontSize:11,fontWeight:700,color:EV.or,marginBottom:10,marginTop:4}}>VOTRE ÉVÉNEMENT</div>
          <div style={{display:"flex",gap:8}}>
            <div style={{flex:1}}>{inp("Date souhaitée","date",{type:"date"})}</div>
            <div style={{flex:1}}>{inp("Heure","heure",{ph:"14h00"})}</div>
          </div>
          {inp("Type d'événement","typeEvt",{ph:"Anniversaire, baptême..."})}
          {inp("Nombre d'invités","invites",{type:"number",ph:"20"})}
          {inp("Thème","theme",{ph:"Jungle, princesse, tropical..."})}
          {inp("Couleurs","couleurs",{ph:"Rose, or, blanc..."})}
          {inp("Budget estimé (€)","budget",{type:"number",ph:"Optionnel"})}
          {inp("Message / précisions","message",{textarea:true,ph:"Décrivez votre projet, vos envies..."})}
          {/* Estimation automatique — se met à jour en temps réel */}
          {(()=>{
            const lignesAuto = analyserDemandeClient({
              prestation: p.nom, message: form.message,
              theme: form.theme, couleurs: form.couleurs,
              nbInvites: form.invites, typeEvt: form.typeEvt,
              budget: form.budget,
            });
            return lignesAuto.length > 0 ? <LignesDevisAuto lignes={lignesAuto} nbInvites={parseInt(form.invites)||0}/> : null;
          })()}
          {/* Boutons */}
          <button onClick={soumettre} disabled={envoi} style={{width:"100%",background:EV.or,border:"none",borderRadius:10,padding:"13px",color:"#062b1d",fontWeight:700,fontSize:14,cursor:envoi?"not-allowed":"pointer",fontFamily:SA,marginBottom:10,opacity:envoi?0.7:1}}>
            {envoi?"Envoi en cours…":"✓ Envoyer ma "+type.toLowerCase()}
          </button>
          <button onClick={()=>{
            const msg = [
              "✨ *" + type.toUpperCase() + " BELLA'EVENTS*",
              "",
              "Prestation : " + p.nom,
              "Tarif : " + prixAff(p),
              "Prénom : " + form.prenom,
              "Tél : " + form.tel,
              "Date : " + (form.date || "À définir"),
              "Thème : " + (form.theme || "À définir")
            ].join("\n");
            window.open(WA(msg),"_blank");
          }} style={{width:"100%",background:"transparent",border:"1px solid "+(EV.line),borderRadius:10,padding:"11px",color:EV.cremeD,fontSize:12,cursor:"pointer",fontFamily:SA}}>
            💬 Contacter sur WhatsApp (optionnel)
          </button>
        </div>
      </div>
    );
  }

  // Écran de succès
  if (succes) {
    const maintenant = new Date();
    const dateEnvoi  = maintenant.toLocaleDateString("fr-FR",{day:"2-digit",month:"long",year:"numeric"});
    const heureEnvoi = maintenant.toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"});
    return (
      <div style={{minHeight:"100vh",background:"radial-gradient(ellipse at 20% 0%,"+EV.night+",#070d0a 65%)",display:"flex",flexDirection:"column",fontFamily:SA,color:EV.creme}}>
        {/* Header */}
        <div style={{padding:"12px 16px",borderBottom:"1px solid "+EV.line,display:"flex",justifyContent:"space-between",alignItems:"center",background:"rgba(0,0,0,0.3)"}}>
          <div style={{fontFamily:FS,fontSize:14,color:EV.or}}>✨ Bella'Events</div>
          <div style={{fontSize:9,color:EV.cremeD,letterSpacing:2}}>CONFIRMATION</div>
        </div>

        <div style={{flex:1,overflowY:"auto",padding:"24px 20px"}}>
          {/* Icône + titre */}
          <div style={{textAlign:"center",marginBottom:24}}>
            <div style={{fontSize:52,marginBottom:12}}>✨</div>
            <div style={{fontFamily:FS,fontSize:22,color:EV.or,marginBottom:8}}>Demande envoyée !</div>
            <div style={{fontSize:14,color:EV.cremeD,lineHeight:1.7,maxWidth:320,margin:"0 auto"}}>Votre demande a bien été enregistrée.</div>
          </div>

          {/* Carte référence + date */}
          <div style={{background:"rgba(16,185,129,0.08)",border:"1px solid "+EV.or+"44",borderRadius:14,padding:"16px",marginBottom:20}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",flexWrap:"wrap",gap:8}}>
              <div>
                <div style={{fontSize:10,color:EV.cremeD,marginBottom:3,letterSpacing:1}}>RÉFÉRENCE</div>
                <div style={{fontSize:18,fontWeight:700,color:EV.or,fontFamily:FS}}>{succes}</div>
              </div>
              <div style={{textAlign:"right"}}>
                <div style={{fontSize:10,color:EV.cremeD,marginBottom:3,letterSpacing:1}}>ENVOYÉE LE</div>
                <div style={{fontSize:12,color:EV.creme}}>{dateEnvoi}</div>
                <div style={{fontSize:11,color:EV.cremeD}}>à {heureEnvoi}</div>
              </div>
            </div>
          </div>

          {/* Message délai */}
          <div style={{fontSize:13,color:EV.cremeD,lineHeight:1.7,marginBottom:24,textAlign:"center",padding:"0 8px"}}>
            Nous reviendrons vers vous sous 24 à 48 heures ouvrées afin de confirmer les détails de votre projet.
          </div>

          {/* Détail de la demande — pas juste une confirmation vide */}
          {derniereDemande && (
            <div style={{background:B.card,border:"1px solid "+EV.line,borderRadius:14,padding:"16px",marginBottom:20}}>
              <div style={{fontSize:10,color:EV.cremeD,fontWeight:700,letterSpacing:1,marginBottom:12}}>DÉTAIL DE VOTRE DEMANDE</div>
              <div style={{fontSize:13,color:EV.creme,fontWeight:700,marginBottom:4}}>{derniereDemande.prestation}</div>
              <div style={{fontSize:11,color:EV.or,marginBottom:10}}>{derniereDemande.prix}{derniereDemande.type ? " · "+derniereDemande.type : ""}</div>
              {[
                ["Date souhaitée", derniereDemande.date && (derniereDemande.date + (derniereDemande.heure ? " à "+derniereDemande.heure : ""))],
                ["Type d'événement", derniereDemande.typeEvt],
                ["Invités", derniereDemande.invites],
                ["Thème", derniereDemande.theme],
                ["Couleurs", derniereDemande.couleurs],
                ["Budget estimé", derniereDemande.budget && derniereDemande.budget+"€"],
              ].filter(([,v])=>v).map(([l,v])=>(
                <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"4px 0",borderBottom:"1px solid "+EV.line,fontSize:12}}>
                  <span style={{color:EV.cremeD}}>{l}</span><span style={{color:EV.creme}}>{v}</span>
                </div>
              ))}
              {derniereDemande.message && (
                <div style={{marginTop:10,fontSize:11,color:EV.cremeD,lineHeight:1.6}}>
                  <span style={{color:EV.or,fontWeight:700}}>Message : </span>{derniereDemande.message}
                </div>
              )}
              {derniereDemande.lignes?.length > 0 && (
                <div style={{marginTop:12,paddingTop:10,borderTop:"1px solid "+EV.line}}>
                  {derniereDemande.lignes.map((l,i)=>(
                    <div key={i} style={{display:"flex",justifyContent:"space-between",fontSize:11,padding:"3px 0"}}>
                      <span style={{color:EV.cremeD}}>{l.libelle}</span>
                      <span style={{color:l.total?EV.or:B.muted}}>{l.total ? l.total+"€" : "À confirmer"}</span>
                    </div>
                  ))}
                </div>
              )}
              {derniereDemande.total > 0 && (
                <div style={{marginTop:10,paddingTop:10,borderTop:"1px solid "+EV.line}}>
                  <div style={{display:"flex",justifyContent:"space-between",fontSize:13,fontWeight:700}}>
                    <span style={{color:EV.cremeD}}>Total estimé</span><span style={{color:EV.or}}>{derniereDemande.total}€</span>
                  </div>
                  {derniereDemande.acompte > 0 && (
                    <div style={{display:"flex",justifyContent:"space-between",fontSize:11,marginTop:3}}>
                      <span style={{color:EV.cremeD}}>Acompte (30%)</span><span style={{color:B.warning}}>{derniereDemande.acompte}€</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Timeline des prochaines étapes */}
          <div style={{background:B.card,border:"1px solid "+EV.line,borderRadius:14,padding:"16px",marginBottom:20}}>
            <div style={{fontSize:10,color:EV.cremeD,fontWeight:700,letterSpacing:1,marginBottom:14}}>PROCHAINES ÉTAPES</div>
            <TimelineSuivi statutBrut="nouvelle_demande"/>
          </div>

          {/* Boutons */}
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <button onClick={()=>{setCat(null);setSucces(null);}} style={{background:EV.or,border:"none",borderRadius:10,padding:"13px 24px",color:"#062b1d",fontWeight:700,fontSize:14,cursor:"pointer",fontFamily:SA}}>← Retour aux catégories</button>
            <button onClick={()=>{setSucces(null);setModal(null);}} style={{background:"transparent",border:"1px solid "+EV.or+"66",borderRadius:10,padding:"12px 24px",color:EV.or,fontWeight:600,fontSize:13,cursor:"pointer",fontFamily:SA}}>+ Faire une autre demande</button>
            <button onClick={()=>window.open(WA("Bonjour, ma référence est "+succes+". Je souhaite des informations sur mon dossier."),"_blank")} style={{background:"rgba(37,211,102,0.1)",border:"1px solid rgba(37,211,102,0.3)",borderRadius:10,padding:"12px 24px",color:"#25d366",fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:SA}}>💬 Contacter Bella'Events</button>
            <button onClick={() => {
              const d = derniereDemande;
              const ligneDetail = (label, val) => val ? `<tr><td style="color:#6b7280">${label}</td><td style="text-align:right">${val}</td></tr>` : "";
              const lignesPrestationsHtml = (d?.lignes||[]).map(l =>
                `<tr><td>${l.libelle}</td><td style="text-align:right;font-weight:600">${l.total?l.total+"€":"À confirmer"}</td></tr>`
              ).join("");
              const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><title>Devis Bella'Events</title>
<style>body{font-family:Arial,sans-serif;padding:30px;max-width:680px;margin:0 auto;color:#111;font-size:13px}
h1{color:#0d6e3f;border-bottom:2px solid #0d6e3f;padding-bottom:6px;font-size:20px}
table{width:100%;border-collapse:collapse;margin:14px 0}td{padding:6px 4px;border-bottom:1px solid #e5e7eb}
.total{font-size:15px;font-weight:700;color:#0d6e3f}.muted{color:#6b7280;font-size:11px}
.acompte{background:#fef9ec;border:1px solid #fbbf24;border-radius:6px;padding:8px 12px;margin:12px 0}
@media print{button{display:none}}</style></head><body>
<h1>🌿 Bella'Events — Devis</h1>
<p><strong>Référence :</strong> ${succes||"—"}</p>
<p><strong>Prestation :</strong> ${d?.prestation||"—"} (${d?.type||"—"}) — ${d?.prix||""}</p>
<p><strong>Client :</strong> ${d?.client||"—"} · ${d?.tel||""}${d?.email?" · "+d.email:""}</p>
<table><tbody>
${ligneDetail("Date souhaitée", d?.date ? d.date+(d.heure?" à "+d.heure:"") : "")}
${ligneDetail("Type d'événement", d?.typeEvt)}
${ligneDetail("Nombre d'invités", d?.invites)}
${ligneDetail("Thème", d?.theme)}
${ligneDetail("Couleurs", d?.couleurs)}
${ligneDetail("Budget estimé", d?.budget ? d.budget+"€" : "")}
</tbody></table>
${d?.message ? `<p><strong>Message :</strong> ${d.message}</p>` : ""}
${lignesPrestationsHtml ? `<table><thead><tr><th style="text-align:left">Prestation</th><th style="text-align:right">Montant</th></tr></thead><tbody>${lignesPrestationsHtml}</tbody></table>` : ""}
${d?.total ? `<div style="text-align:right"><span class="total">Total estimé : ${d.total}€</span></div>
<div class="acompte"><strong>Acompte (30%) :</strong> ${d.acompte}€ — <strong>Solde :</strong> ${d.solde}€</div>` : ""}
<p>Votre demande a bien été enregistrée. Bella'Events vous contactera sous 48h pour finaliser votre devis.</p>
<p class="muted">Bella'Studio · Sinnamary, Guyane</p></body></html>`;
              const w = window.open("","_blank");
              if(w){w.document.write(html);w.document.close();setTimeout(()=>w.print(),400);}
            }} style={{background:"rgba(16,185,129,0.1)",border:"1px solid rgba(16,185,129,0.3)",borderRadius:10,padding:"12px",color:"#10b981",fontWeight:700,fontSize:13,fontFamily:SA,cursor:"pointer",width:"100%",textAlign:"center"}}>
              📄 Imprimer la confirmation de demande
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Vue liste des catégories
  return (
    <div style={{display:"flex",flexDirection:"column",height:"100dvh",paddingTop:"var(--bellaia-haut, env(safe-area-inset-top, 0px))",paddingBottom:"var(--bellaia-bas, env(safe-area-inset-bottom, 0px))",boxSizing:"border-box",background:"radial-gradient(ellipse at 20% 0%,"+EV.night+",#070d0a 65%)",fontFamily:SA,color:EV.creme}}>
      <div style={{padding:"12px 16px",borderBottom:"1px solid "+(EV.line),display:"flex",justifyContent:"space-between",alignItems:"center",background:"rgba(0,0,0,0.3)",flexShrink:0}}>
        <div>
          <div style={{fontFamily:FS,fontSize:14,color:EV.or,letterSpacing:2}}>✨ Bella'Events</div>
          <div style={{fontSize:9,color:EV.cremeD,letterSpacing:2}}>ÉVÉNEMENTS · DÉCORATION · PAPETERIE</div>
        </div>
        <div style={{display:"flex",gap:6,alignItems:"center"}}>
          <button onClick={()=>setSuivi(true)} style={{background:"rgba(16,185,129,0.1)",border:"1px solid "+EV.line,borderRadius:8,padding:"4px 10px",color:EV.or,cursor:"pointer",fontSize:9,fontFamily:SA,fontWeight:700}}>🔍 Suivi</button>
          <button onClick={onBack} style={{background:"none",border:"1px solid "+EV.line,borderRadius:8,padding:"8px 14px",minHeight:44,color:EV.cremeD,cursor:"pointer",fontSize:13,fontFamily:SA}}>‹ Portail</button>
        </div>
      </div>
      <div style={{flex:1,overflowY:"auto",padding:16}}>
        {/* Bannière principale */}
        <div style={{background:"linear-gradient(135deg,"+EV.or+"33,transparent)",border:"1px solid "+(EV.line),borderRadius:16,padding:"20px",marginBottom:16,textAlign:"center"}}>
          <div style={{fontSize:32,marginBottom:8}}>✨</div>
          <div style={{fontFamily:FS,fontSize:18,color:EV.or,marginBottom:6}}>Vos événements sur mesure</div>
          <div style={{fontSize:12,color:EV.cremeD,lineHeight:1.6}}>Décoration, papeterie, gâteaux et coordination. Demandez votre devis personnalisé.</div>
        </div>

        {/* Accès rapide Suivi — bien visible */}
        <button onClick={()=>setSuivi(true)} style={{width:"100%",background:"rgba(16,185,129,0.08)",border:"1px solid "+EV.line,borderRadius:12,padding:"13px 16px",display:"flex",justifyContent:"space-between",alignItems:"center",cursor:"pointer",marginBottom:16,textAlign:"left",fontFamily:SA}}>
          <div>
            <div style={{fontSize:13,fontWeight:700,color:EV.or}}>🔎 Suivre ma demande</div>
            <div style={{fontSize:11,color:EV.cremeD,marginTop:2}}>Saisissez votre référence BE-2026-xxxxxx</div>
          </div>
          <span style={{color:EV.or,fontSize:16}}>›</span>
        </button>

        {/* Conditions clés */}
        <div style={{background:EV.verre,border:"1px solid "+(EV.line),borderRadius:12,padding:"12px 14px",marginBottom:16}}>
          <div style={{fontSize:10,color:EV.or,fontWeight:700,marginBottom:6}}>📋 CONDITIONS</div>
          <div style={{fontSize:11,color:EV.cremeD,lineHeight:1.7}}>
            Acompte {EVENTS_CONDITIONS.acompte_evenement}% (événementiel) · {EVENTS_CONDITIONS.acompte_gateau}% (gâteaux)<br/>
            Kit anniversaire : minimum {EVENTS_CONDITIONS.kit_min} exemplaires<br/>
            Livraison {EVENTS_CONDITIONS.livraison_km}€/km · forfait {EVENTS_CONDITIONS.livraison_forfait}€ au-delà de {EVENTS_CONDITIONS.livraison_seuil}km<br/>
            Délais : {EVENTS_CONDITIONS.delai_sucre} (pâte à sucre) · {EVENTS_CONDITIONS.delai_autre} (autres)
          </div>
        </div>
        {/* Grille catégories */}
        <div style={{fontSize:11,color:EV.cremeD,fontWeight:700,letterSpacing:"0.08em",marginBottom:10}}>NOS CATÉGORIES</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          {EVENTS_CATEGORIES.map(c => {
            return (
              <div key={c.id} onClick={()=>setCat(c.id)} style={{background:EV.verre,border:"1px solid "+(EV.line),borderRadius:14,padding:"16px 12px",cursor:"pointer",textAlign:"center"}}>
                <div style={{fontSize:28,marginBottom:8}}>{c.ico}</div>
                <div style={{fontSize:12,fontWeight:700,color:EV.creme}}>{c.nom}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// PORTAIL CLIENT BELLA'STRUCTURE — Modèles numériques
// ═══════════════════════════════════════════════════════════
function ClientStructurePortail({ onBack }: any) {
  const [modal, setModal] = useState(null);
  const { data: modeles } = useP1Data("structure_modeles", { select:"*", filters:{statut:"publié",visible_client:true}, order:"categorie.asc,ordre.asc", limit:100 }, []);

  const CATS = [...new Set(modeles.map(m=>m.categorie))];

  return (
    <div style={{display:"flex",flexDirection:"column",height:"100dvh",paddingTop:"var(--bellaia-haut, env(safe-area-inset-top, 0px))",paddingBottom:"var(--bellaia-bas, env(safe-area-inset-bottom, 0px))",boxSizing:"border-box",background:"radial-gradient(ellipse at 20% 0%,#12100d,"+B.night+" 65%)",fontFamily:SA,color:B.cream}}>
      <div style={{padding:"12px 16px",borderBottom:"1px solid rgba(146,64,14,0.3)",display:"flex",justifyContent:"space-between",alignItems:"center",background:"rgba(0,0,0,0.3)",flexShrink:0}}>
        <div>
          <div style={{fontFamily:FS,fontSize:14,color:"#d97706",letterSpacing:2}}>🏗 Bella'Structure</div>
          <div style={{fontSize:9,color:"rgba(217,119,6,0.7)",letterSpacing:3}}>MODÈLES · TEMPLATES · DOCUMENTS PRO</div>
        </div>
        <button onClick={onBack} style={{background:"none",border:"1px solid rgba(255,255,255,0.15)",borderRadius:8,padding:"4px 10px",color:B.muted,cursor:"pointer",fontSize:10,fontFamily:SA}}>‹ Retour</button>
      </div>

      <div style={{flex:1,overflowY:"auto",padding:"14px 14px 24px"}}>
        <div style={{fontFamily:FS,fontSize:18,fontWeight:900,color:B.cream,marginBottom:4}}>Modèles professionnels</div>
        <div style={{fontSize:12,color:B.muted,marginBottom:16}}>Templates événementiels · Documents pro · Checklists</div>

        {modeles.length===0&&(
          <div style={{textAlign:"center",padding:"40px 20px",color:B.muted}}>
            <div style={{fontSize:40,marginBottom:12}}>📄</div>
            <div style={{fontSize:13,marginBottom:12,color:"rgba(245,240,232,0.8)"}}>Aucun modèle personnalisé — utilisez le bouton ci-dessous pour en demander un.</div>
            <button onClick={()=>window.open(WA("Bonjour, je voudrais des informations sur les modèles Bella'Structure"),"_blank")} style={{background:"linear-gradient(135deg,#92400e,#b45309)",border:"none",borderRadius:10,padding:"10px 20px",color:"#fff",cursor:"pointer",fontWeight:700,fontSize:13,fontFamily:SA}}>💬 Nous contacter</button>
          </div>
        )}

        {CATS.map(cat=>{
          const items = modeles.filter(m=>m.categorie===cat);
          return (
            <div key={cat} style={{marginBottom:18}}>
              <div style={{fontSize:11,fontWeight:800,color:"#d97706",letterSpacing:"0.08em",textTransform:"uppercase",marginBottom:8}}>{cat}</div>
              {items.map(m=>(
                <div key={m.id} style={{background:"rgba(255,255,255,0.04)",border:"1px solid rgba(146,64,14,0.25)",borderRadius:12,padding:"12px 14px",marginBottom:7,cursor:"pointer"}} onClick={()=>setModal(m)}>
                  <div style={{display:"flex",justifyContent:"space-between"}}>
                    <div>
                      <div style={{fontSize:13,fontWeight:700,color:B.cream,marginBottom:2}}>📄 {m.nom}</div>
                      {m.description&&<div style={{fontSize:11,color:"rgba(255,255,255,0.5)"}}>{m.description.slice(0,70)}{m.description.length>70?"…":""}</div>}
                    </div>
                    <div style={{fontSize:14,fontWeight:700,color:"#d97706",flexShrink:0,marginLeft:8}}>{m.prix_vente ? (m.prix_vente)+"€" : m.prix_note||"Gratuit"}</div>
                  </div>
                </div>
              ))}
            </div>
          );
        })}

        <div style={{background:"rgba(146,64,14,0.15)",border:"1px solid rgba(146,64,14,0.3)",borderRadius:14,padding:"16px",textAlign:"center",marginTop:8}}>
          <div style={{fontFamily:FS,fontSize:14,color:"#d97706",marginBottom:6}}>Modèle sur mesure ? 🏗</div>
          <div style={{fontSize:12,color:B.muted,marginBottom:12}}>Je peux créer un modèle adapté à votre activité.</div>
          <button onClick={()=>window.open(WA("Bonjour, je souhaite un modèle personnalisé Bella'Structure"),"_blank")} style={{background:"linear-gradient(135deg,#92400e,#b45309)",border:"none",borderRadius:10,padding:"12px 24px",color:"#fff",cursor:"pointer",fontWeight:700,fontSize:13,fontFamily:SA}}>💬 Demander un modèle</button>
        </div>
      </div>

      {modal&&(
        <Mdl title={modal.nom} onClose={()=>setModal(null)}>
          {modal.description&&<p style={{color:B.muted,fontSize:13,lineHeight:1.7,marginBottom:16}}>{modal.description}</p>}
          <div style={{background:B.surface,border:"1px solid "+(B.border),borderRadius:12,padding:"12px",marginBottom:16,textAlign:"center"}}>
            <div style={{fontSize:22,fontWeight:900,color:"#d97706",fontFamily:FS}}>{modal.prix_vente ? (modal.prix_vente)+"€" : modal.prix_note||"Gratuit"}</div>
          </div>
          <button onClick={()=>{setModal(null);window.open(WA("Bonjour, je souhaite obtenir le modèle : "+(modal.nom)),"_blank");}} style={{width:"100%",background:"linear-gradient(135deg,#92400e,#b45309)",border:"none",borderRadius:10,padding:"12px",color:"#fff",cursor:"pointer",fontWeight:700,fontSize:14,fontFamily:SA}}>💬 Obtenir ce modèle →</button>
        </Mdl>
      )}
    </div>
  );
}

// ── PlaceholderModule → défini dans APP ROOT



// ═══════════════════════════════════════════════════════════
// CATALOGUE IA — Photo → Fiche produit automatique
// ═══════════════════════════════════════════════════════════
function CatalogueIAF({ user, gotoEvents }: any) {
  const [etape, setEtape] = useState("accueil");
  const [imgB64, setImgB64] = useState(null);
  const [imgPreview, setImgPreview] = useState(null);
  const [imgType, setImgType] = useState("image/jpeg");
  const [analyse, setAnalyse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<any>({});
  const [saved, setSaved] = useState(false);

  const CATS = ["Papeterie personnalisée","Créations personnalisées","Décoration événementielle",
    "Location de matériel","Vaisselle","Mobilier","Fleurs artificielles",
    "Accessoires photo","Bougies","Lingerie & BSH","Beauté","Alimentaire","Autre"];
  const TYPES = ["prestation","location","creation","pack","vente","stock_interne"];

  const handleImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const mtype = file.type || "image/jpeg";
    setImgType(mtype);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result;
      if (typeof result !== "string") return;
      setImgPreview(result);
      setImgB64(result.split(",")[1]);
      setEtape("analyse");
      setAnalyse(null); setSaved(false);
    };
    reader.readAsDataURL(file);
  };

  const analyser = async () => {
    if (!imgB64) return;
    setLoading(true);
    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system: "Tu es Bellaïa, assistante commerciale de Bella'Studio en Guyane française.\nAnalyse la photo et retourne UNIQUEMENT un JSON valide (pas de markdown, pas de backticks) :\n{\"nom_commercial\":\"...\",\"categorie\":\"...\",\"type_item\":\"prestation|location|creation|pack|vente|stock_interne\",\"description_client\":\"2-3 phrases vendeuses\",\"usages\":[\"...\"],\"mots_cles\":[\"...\",\"...\"],\"prix_suggestion\":\"À définir\",\"visible_client\":false,\"statut\":\"brouillon\",\"notes_fondatrice\":\"...\"}",
          messages: [{
            role: "user",
            content: [
              { type: "image", source: { type: "base64", media_type: imgType, data: imgB64 } },
              { type: "text", text: "Analyse cet article et génère la fiche produit JSON pour Bella'Studio." }
            ]
          }]
        })
      });
      const d = await r.json();
      const txt = d.content?.[0]?.text || "{}";
      const clean = txt.replace(/```json|```/g,"").trim();
      const p = JSON.parse(clean);
      setAnalyse(p);
      setForm({
        nom: p.nom_commercial || "",
        categorie: p.categorie || "Autre",
        type_item: p.type_item || "vente",
        description: p.description_client || "",
        prix_note: p.prix_suggestion || "À définir",
        visible_client: false,
        statut: "brouillon",
        notes: p.notes_fondatrice || "",
        mots_cles: (p.mots_cles||[]).join(", "),
      });
      setEtape("validation");
    } catch {
      setAnalyse({ erreur: "Analyse impossible. Photo trop sombre ou connexion IA indisponible." });
      setEtape("validation");
    }
    setLoading(false);
  };

  const sauvegarder = async () => {
    if (!form.nom?.trim()) return;
    setLoading(true);
    const _rec9081 = await sbPost("events_catalogue", {
      fondatrice_id: user?.id,
      nom: form.nom,
      categorie: form.categorie || "Autre",
      sous_categorie: form.type_item,
      description: form.description,
      type_item: form.type_item || "vente",
      prix_note: form.prix_note || "À définir",
      visible_client: !!form.visible_client,
      statut: form.statut || "brouillon",
      ordre: 999,
    });
    setSaved(true);
    setEtape("done");
    setLoading(false);
  };

  const reset = () => { setEtape("accueil"); setImgPreview(null); setImgB64(null); setAnalyse(null); setForm({}); setSaved(false); };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:16}}>
      <div style={{background:"linear-gradient(135deg,"+B.violet+"22,"+B.gold+"10)",border:"1px solid "+B.border,borderRadius:16,padding:"14px",textAlign:"center"}}>
        <div style={{fontSize:36,marginBottom:5}}>📸</div>
        <div style={{fontFamily:FS,fontSize:17,fontWeight:900,color:B.cream,marginBottom:2}}>Catalogue IA</div>
        <div style={{fontSize:11,color:B.muted}}>Photo → Fiche produit · Validation obligatoire avant publication</div>
      </div>
      {etape==="accueil"&&(
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          <label style={{display:"block",background:"linear-gradient(135deg,"+B.violet+","+B.violetD+")",borderRadius:13,padding:"16px",color:"#fff",cursor:"pointer",fontWeight:700,fontSize:15,fontFamily:SA,textAlign:"center"}}>
            📷 Prendre une photo
            <input type="file" accept="image/*" capture="environment" onChange={handleImage} style={{display:"none"}}/>
          </label>
          <label style={{display:"block",background:"transparent",border:"1px solid "+B.border,borderRadius:13,padding:"14px",color:B.mutedL,cursor:"pointer",fontSize:13,fontFamily:SA,textAlign:"center"}}>
            🖼 Choisir depuis la galerie
            <input type="file" accept="image/*" onChange={handleImage} style={{display:"none"}}/>
          </label>
        </div>
      )}
      {etape==="analyse"&&(
        <div style={{display:"flex",flexDirection:"column",gap:12}}>
          {imgPreview&&<img src={imgPreview} alt="Article" style={{width:"100%",maxHeight:260,objectFit:"cover",borderRadius:13,border:"1px solid "+B.border}}/>}
          <div style={{background:B.card,border:"1px solid "+B.border,borderRadius:13,padding:"16px",textAlign:"center"}}>
            {!loading ? (
              <>
                <div style={{fontSize:13,color:B.cream,marginBottom:14,lineHeight:1.6}}>Photo chargée. Bellaïa va identifier l'article.</div>
                <Btn v="primary" full onClick={analyser}>◎ Analyser avec Bellaïa</Btn>
                <button onClick={reset} style={{marginTop:10,background:"none",border:"none",color:B.muted,cursor:"pointer",fontSize:12,fontFamily:SA}}>← Changer de photo</button>
              </>
            ) : (
              <div>
                <div style={{fontSize:28,marginBottom:8,color:B.gold}}>◎</div>
                <div style={{fontSize:13,color:B.gold}}>Bellaïa analyse…</div>
              </div>
            )}
          </div>
        </div>
      )}
      {etape==="validation"&&(
        <div style={{display:"flex",flexDirection:"column",gap:12}}>
          {imgPreview&&<img src={imgPreview} alt="Article" style={{width:"100%",maxHeight:160,objectFit:"cover",borderRadius:12,border:"1px solid "+B.border}}/>}
          {analyse?.erreur ? (
            <div style={{background:"rgba(180,80,80,0.1)",border:"1px solid rgba(180,80,80,0.3)",borderRadius:12,padding:"14px",textAlign:"center"}}>
              <div style={{fontSize:13,color:B.danger,marginBottom:10}}>{analyse.erreur}</div>
              <Btn v="ghost" onClick={()=>setEtape("analyse")}>← Réessayer</Btn>
            </div>
          ) : (
            <>
              <Fld label="Nom commercial *"><Inp value={form.nom||""} onChange={e=>setForm({...form,nom:e.target.value})} placeholder="Nom du produit"/></Fld>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                <Fld label="Catégorie"><Sel value={form.categorie||"Autre"} onChange={e=>setForm({...form,categorie:e.target.value})} options={CATS}/></Fld>
                <Fld label="Type"><Sel value={form.type_item||"vente"} onChange={e=>setForm({...form,type_item:e.target.value})} options={TYPES}/></Fld>
              </div>
              <Fld label="Description client"><Inp value={form.description||""} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Description vendeuse" rows={3}/></Fld>
              <div style={{display:"flex",gap:8}}>
                <Btn v="gold" full onClick={sauvegarder} disabled={loading}>{loading?"Sauvegarde…":"✅ Valider et sauvegarder"}</Btn>
                <Btn v="ghost" onClick={reset}>Annuler</Btn>
              </div>
            </>
          )}
        </div>
      )}
      {etape==="done"&&(
        <div style={{textAlign:"center",padding:"28px 16px"}}>
          <div style={{fontSize:52,marginBottom:10}}>✅</div>
          <div style={{fontFamily:FS,fontSize:18,fontWeight:800,color:B.success,marginBottom:6}}>Fiche sauvegardée</div>
          <div style={{display:"flex",flexDirection:"column",gap:9}}>
            <Btn v="primary" full onClick={reset}>📸 Analyser un autre article</Btn>
            {gotoEvents&&<Btn v="ghost" full onClick={gotoEvents}>→ Voir le catalogue Events</Btn>}
          </div>
        </div>
      )}
    </div>
  );
}
// ═══════════════════════════════════════════════════════════
// NAVIGATION + APP ROOT
// ═══════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════
// BOUTON PAIEMENT SUMUP — Composant principal
// Toute logique sensible côté serveur (/api/payments/sumup)
// ═══════════════════════════════════════════════════════════
function BoutonSumup({ montant, description, commande_id, client_id, univers, disabled = false }: any) {
  const [loading, setLoading] = useState(false);
  const [erreur, setErreur] = useState(null);

  const payer = async () => {
    if (!montant || montant <= 0) { setErreur("Montant invalide."); return; }
    setLoading(true); setErreur(null);
    try {
      const r = await fetch("/api/payments/sumup/create-checkout", {
        method: "POST",
        // Lien de paiement à montant libre : réservé à la fondatrice (vérifié par le serveur).
        headers: { "Content-Type": "application/json", Authorization: "Bearer "+(await getTokenAsync()) },
        body: JSON.stringify({ source: "lien", montant, description, univers }),
      });
      const d = await r.json();
      if (d.url) window.location.href = d.url;
      else setErreur(d.error || "Erreur SumUp");
    } catch (e) {
      setErreur("Impossible de contacter SumUp. Vérifiez votre connexion.");
    }
    setLoading(false);
  };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:6}}>
      <button onClick={payer} disabled={loading||disabled}
        style={{
          background: loading ? "rgba(0,180,216,0.5)" : "linear-gradient(135deg,#00b4d8,#0077b6)",
          border:"none",borderRadius:10,padding:"12px",color:"#fff",
          cursor:loading||disabled?"not-allowed":"pointer",
          fontWeight:700,fontSize:13,fontFamily:"Inter,system-ui,sans-serif",
          display:"flex",alignItems:"center",justifyContent:"center",gap:8,
          opacity:disabled?0.5:1,
        }}>
        {loading ? "⏳ Redirection…" : "💳 Payer avec SumUp — "+montant+"€"}
      </button>
      {erreur&&<div style={{fontSize:11,color:"#ef4444",textAlign:"center"}}>{erreur}</div>}
      <div style={{fontSize:9,color:"rgba(255,255,255,0.3)",textAlign:"center"}}>🔒 Paiement sécurisé SumUp · Aucune donnée bancaire stockée</div>
    </div>
  );
}

// Bouton WhatsApp paiement (fallback toujours disponible)
function BoutonPaymentWhatsApp({ montant, description }: any) {
  return (
    <button onClick={()=>window.open(WA("Bonjour, je souhaite régler "+(montant)+"€ pour : "+(description)+". Merci de me communiquer les modalités de paiement."),"_blank")}
      style={{width:"100%",background:"linear-gradient(135deg,#25d366,#128c7e)",border:"none",borderRadius:10,padding:"12px",color:"#fff",cursor:"pointer",fontWeight:700,fontSize:13,fontFamily:"Inter,system-ui,sans-serif"}}>
      💬 Régler via WhatsApp
    </button>
  );
}

// ═══════════════════════════════════════════════════════════
// ERP PROJETS — Vue fondatrice
// ═══════════════════════════════════════════════════════════
function ErpProjetsF({ user }: any) {
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState<any>({});
  const [filtreStatut, setFiltreStatut] = useState("tous");
  const [filtreUnivers, setFiltreUnivers] = useState("tous");

  const { data: projets, loading, reload } = useP1Data("erp_projets", { select:"*", order:"priorite.asc,echeance.asc", limit:200 }, []);
  const { data: kpis } = useP1Data("v_erp_projets_dashboard", { select:"*", order:null, limit:1 }, []);

  const STATUTS = ["tous","backlog","en_cours","en_attente","en_validation","validé","archivé"];
  const UNIVERS = ["tous","BSH","EVENTS","ODYSSEE","FOOD","VILO","STRUCTURE","GENERAL"];
  const PRIORITES = ["basse","normale","haute","urgente"];
  const SOURCES = ["Interne","ChatGPT","Client","IA Bellaïa","Brainstorm"];

  const getFondId = () => user?.id || "";

  const projetsFiltres = projets.filter(p => {
    const s = filtreStatut  === "tous" || p.statut  === filtreStatut;
    const u = filtreUnivers === "tous" || p.univers === filtreUnivers;
    return s && u;
  });

  const prioriteColor = p => ({ urgente:"#ef4444",haute:B.warning,normale:B.violetL,basse:B.muted })[p]||B.muted;
  const statutColor   = s => ({ en_cours:B.violet+"25",validé:"rgba(80,180,120,0.2)",backlog:"rgba(80,80,80,0.2)",en_attente:"rgba(201,168,76,0.2)",en_validation:"rgba(59,130,246,0.2)",archivé:"rgba(80,80,80,0.15)" })[s]||"transparent";
  const statutTxt     = s => ({ en_cours:B.violetL,validé:B.success,backlog:B.muted,en_attente:B.warning,en_validation:"#60a5fa",archivé:B.muted })[s]||B.muted;

  const save = async () => {
    if (!form.titre?.trim()) return;
    const d = { ...form, fondatrice_id: getFondId(), updated_at: new Date().toISOString() };
    delete d._edit;
    if (form._edit) await sbPatch("erp_projets", form._edit, d);
    else (await sbPost("erp_projets", d)).ok || console.error("[erp_projets] post échec");
    reload(); setModal(null);
  };

  const k = kpis[0] || {};

  return (
    <div style={{display:"flex",flexDirection:"column",gap:14}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div>
          <div style={{fontSize:16,fontWeight:900,color:B.cream,fontFamily:"'Cormorant Garamond',serif"}}>Projets ERP</div>
          <div style={{fontSize:11,color:B.muted}}>{projets.length} projets · {k.en_cours||0} en cours</div>
        </div>
        <Btn sm onClick={()=>{setForm({statut:"backlog",priorite:"normale",avancement:0,source:"Interne"});setModal("proj");}}>+ Projet</Btn>
      </div>

      {/* KPIs */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:7}}>
        {[{l:"En cours",v:k.en_cours||0,c:B.violetL},{l:"Urgents",v:k.urgents||0,c:"#ef4444"},{l:"En retard",v:k.en_retard||0,c:B.warning},{l:"Backlog",v:k.backlog||0},{l:"ChatGPT",v:k.depuis_chatgpt||0},{l:"Avancement",v:k.avancement_moyen||0+"%",c:B.gold}].map(s=>(
          <div key={s.l} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:10,padding:"9px 10px",textAlign:"center"}}>
            <div style={{fontSize:17,fontWeight:900,color:s.c||B.cream,fontFamily:"'Cormorant Garamond',serif"}}>{s.v}</div>
            <div style={{fontSize:9,color:B.muted}}>{s.l}</div>
          </div>
        ))}
      </div>

      {/* Filtres */}
      <div style={{display:"flex",gap:4,overflowX:"auto",paddingBottom:2}}>
        {STATUTS.map(s=>(
          <button key={s} onClick={()=>setFiltreStatut(s)} style={{padding:"4px 9px",borderRadius:99,border:"1px solid "+(B.border),cursor:"pointer",fontSize:9,fontWeight:700,background:filtreStatut===s?B.surface:"transparent",color:filtreStatut===s?B.cream:B.muted,flexShrink:0,fontFamily:"Inter,system-ui,sans-serif"}}>{s}</button>
        ))}
      </div>

      {loading&&<div style={{textAlign:"center",padding:"16px",color:B.muted,fontSize:12}}>Chargement…</div>}
      {!loading&&projetsFiltres.length===0&&<div style={{textAlign:"center",padding:"24px",color:B.muted,fontSize:13}}>Aucun projet</div>}

      {projetsFiltres.map(p=>(
        <div key={p.id} style={{background:B.card,border:"1px solid "+(B.border),borderRadius:13,padding:"12px 14px",borderLeft:"3px solid "+prioriteColor(p.priorite)}}>
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
            <div style={{flex:1}}>
              <div style={{fontSize:13,fontWeight:700,color:B.cream,marginBottom:3}}>{p.titre}</div>
              <div style={{display:"flex",gap:5,flexWrap:"wrap",marginBottom:4}}>
                <span style={{background:statutColor(p.statut),color:statutTxt(p.statut),borderRadius:99,padding:"2px 7px",fontSize:9,fontWeight:700}}>{p.statut}</span>
                {p.univers&&<span style={{background:B.violet+"18",color:B.violetL,borderRadius:4,padding:"2px 6px",fontSize:9,fontWeight:700}}>{p.univers}</span>}
                {p.source&&p.source!=="Interne"&&<span style={{background:"rgba(201,168,76,0.15)",color:B.gold,borderRadius:4,padding:"2px 6px",fontSize:9,fontWeight:700}}>📎 {p.source}</span>}
              </div>
              {p.echeance&&<div style={{fontSize:10,color:new Date(p.echeance)<new Date()?B.danger:B.muted}}>📅 {fmt(p.echeance)}</div>}
            </div>
            <div style={{textAlign:"right",flexShrink:0}}>
              <div style={{fontSize:13,fontWeight:700,color:prioriteColor(p.priorite),marginBottom:4}}>{p.priorite}</div>
              <div style={{display:"flex",gap:4}}>
                <Btn sm v="ghost" onClick={()=>{setForm({...p,_edit:p.id});setModal("proj");}}>✏</Btn>
                <Btn sm v="danger" onClick={()=>{if(confirm("Supprimer ?"))sbDelete("erp_projets",p.id).then(reload);}}>✕</Btn>
              </div>
            </div>
          </div>
          {/* Barre d'avancement */}
          <div style={{background:"rgba(255,255,255,0.08)",borderRadius:4,height:5,overflow:"hidden"}}>
            <div style={{background:"linear-gradient(90deg,"+B.violet+","+B.gold+")",height:"100%",width:p.avancement||0+"%",borderRadius:4,transition:"width 0.3s"}}/>
          </div>
          <div style={{fontSize:9,color:B.muted,marginTop:3}}>{p.avancement||0}% complété</div>
        </div>
      ))}

      {/* MODAL */}
      {modal==="proj"&&(
        <Mdl title={form._edit?"Modifier projet":"Nouveau projet"} onClose={()=>setModal(null)}>
          <Fld label="Titre *"><Inp value={form.titre||""} onChange={e=>setForm({...form,titre:e.target.value})} placeholder="Titre du projet"/></Fld>
          <Fld label="Description"><Inp value={form.description||""} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Description" rows={2}/></Fld>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Univers"><Sel value={form.univers||"GENERAL"} onChange={e=>setForm({...form,univers:e.target.value})} options={UNIVERS.slice(1)}/></Fld>
            <Fld label="Source"><Sel value={form.source||"Interne"} onChange={e=>setForm({...form,source:e.target.value})} options={SOURCES}/></Fld>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Statut"><Sel value={form.statut||"backlog"} onChange={e=>setForm({...form,statut:e.target.value})} options={STATUTS.slice(1)}/></Fld>
            <Fld label="Priorité"><Sel value={form.priorite||"normale"} onChange={e=>setForm({...form,priorite:e.target.value})} options={PRIORITES}/></Fld>
          </div>
          <Fld label="Échéance"><Inp type="date" value={form.echeance||""} onChange={e=>setForm({...form,echeance:e.target.value})}/></Fld>
          <Fld label={"Avancement : "+form.avancement||0+"%"}>
            <input type="range" min={0} max={100} value={form.avancement||0} onChange={e=>setForm({...form,avancement:parseInt(e.target.value)})} style={{width:"100%",accentColor:B.violet}}/>
          </Fld>
          <Fld label="Notes"><Inp value={form.notes||""} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Notes" rows={2}/></Fld>
          <div style={{display:"flex",gap:8}}><Btn onClick={save} full>Enregistrer</Btn><Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn></div>
        </Mdl>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// ERP TÂCHES — Vue fondatrice
// ═══════════════════════════════════════════════════════════
function ErpTachesF({ user }: any) {
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState<any>({});
  const [filtre, setFiltre] = useState("tous");

  const { data: taches, loading, reload } = useP1Data("v_erp_taches_urgentes", { select:"*", order:null, limit:100 }, []);
  const { data: projets } = useP1Data("erp_projets", { select:"id,titre", order:"titre.asc", limit:100 }, []);

  const tachesFiltres = taches.filter(t => filtre==="tous" || t.niveau_urgence===filtre);

  const urgenceColor = n => ({ en_retard:"#ef4444",aujourd_hui:B.warning,urgent:"#f97316",normal:B.muted })[n]||B.muted;
  const prioriteIco  = p => ({ urgente:"🔴",haute:"🟠",normale:"🟡",basse:"🟢" })[p]||"⚪";

  const save = async () => {
    if (!form.titre?.trim()) return;
    const d = { ...form, fondatrice_id: user?.id, updated_at: new Date().toISOString() };
    delete d._edit;
    if (form._edit) await sbPatch("erp_taches", form._edit, d);
    else (await sbPost("erp_taches", d)).ok || console.error("[erp_taches] post échec");
    reload(); setModal(null);
  };

  const terminer = async (id) => {
    await sbPatch("erp_taches", id, { statut: "terminé", updated_at: new Date().toISOString() });
    reload();
  };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:12}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div>
          <div style={{fontSize:16,fontWeight:900,color:B.cream,fontFamily:"'Cormorant Garamond',serif"}}>Tâches</div>
          <div style={{fontSize:11,color:B.muted}}>{taches.filter(t=>t.statut!=="terminé").length} actives</div>
        </div>
        <Btn sm onClick={()=>{setForm({statut:"à_faire",priorite:"normale",type_tache:"action"});setModal("task");}}>+ Tâche</Btn>
      </div>

      <div style={{display:"flex",gap:4,overflowX:"auto",paddingBottom:2}}>
        {["tous","en_retard","aujourd_hui","urgent","normal"].map(f=>(
          <button key={f} onClick={()=>setFiltre(f)} style={{padding:"4px 9px",borderRadius:99,border:"1px solid "+(B.border),cursor:"pointer",fontSize:9,fontWeight:700,background:filtre===f?B.surface:"transparent",color:filtre===f?B.cream:B.muted,flexShrink:0,fontFamily:"Inter,system-ui,sans-serif"}}>{f}</button>
        ))}
      </div>

      {loading&&<div style={{textAlign:"center",padding:"16px",color:B.muted,fontSize:12}}>Chargement…</div>}
      {!loading&&tachesFiltres.length===0&&<div style={{textAlign:"center",padding:"24px",color:B.muted,fontSize:13}}>✅ Aucune tâche en attente</div>}

      {tachesFiltres.map(t=>(
        <div key={t.id} style={{background:B.card,border:"1px solid "+(urgenceColor(t.niveau_urgence))+("33"),borderRadius:12,padding:"11px 13px",borderLeft:"3px solid "+urgenceColor(t.niveau_urgence)}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
            <div style={{flex:1}}>
              <div style={{fontSize:12,fontWeight:700,color:B.cream,marginBottom:2}}>{prioriteIco(t.priorite)} {t.titre}</div>
              {t.echeance&&<div style={{fontSize:10,color:urgenceColor(t.niveau_urgence)}}>📅 {fmt(t.echeance)} · {t.niveau_urgence}</div>}
              {t.univers&&<div style={{fontSize:9,color:B.violetL,marginTop:2}}>{t.univers}</div>}
            </div>
            <div style={{display:"flex",gap:4,flexShrink:0}}>
              <Btn sm v="gold" onClick={()=>terminer(t.id)}>✓</Btn>
              <Btn sm v="ghost" onClick={()=>{setForm({...t,_edit:t.id});setModal("task");}}>✏</Btn>
            </div>
          </div>
        </div>
      ))}

      {modal==="task"&&(
        <Mdl title={form._edit?"Modifier tâche":"Nouvelle tâche"} onClose={()=>setModal(null)}>
          <Fld label="Titre *"><Inp value={form.titre||""} onChange={e=>setForm({...form,titre:e.target.value})} placeholder="Titre de la tâche"/></Fld>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Priorité"><Sel value={form.priorite||"normale"} onChange={e=>setForm({...form,priorite:e.target.value})} options={["basse","normale","haute","urgente"]}/></Fld>
            <Fld label="Statut"><Sel value={form.statut||"à_faire"} onChange={e=>setForm({...form,statut:e.target.value})} options={["à_faire","en_cours","bloqué","terminé"]}/></Fld>
          </div>
          <Fld label="Univers"><Sel value={form.univers||"GENERAL"} onChange={e=>setForm({...form,univers:e.target.value})} options={["BSH","EVENTS","ODYSSEE","FOOD","VILO","STRUCTURE","GENERAL"]}/></Fld>
          <Fld label="Échéance"><Inp type="date" value={form.echeance||""} onChange={e=>setForm({...form,echeance:e.target.value})}/></Fld>
          <Fld label="Projet lié"><select value={form.projet_id||""} onChange={e=>setForm({...form,projet_id:e.target.value})} style={{width:"100%",background:"rgba(255,255,255,0.06)",border:"1px solid "+(B.border),borderRadius:10,padding:"9px 12px",color:B.cream,fontSize:13,outline:"none",fontFamily:"Inter,system-ui,sans-serif"}}>
            <option value="">— Aucun —</option>
            {projets.map(p=><option key={p.id} value={p.id}>{p.titre}</option>)}
          </select></Fld>
          <div style={{display:"flex",gap:8}}><Btn onClick={save} full>Enregistrer</Btn><Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn></div>
        </Mdl>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// STOCKS — Vue fondatrice tous pôles
// ═══════════════════════════════════════════════════════════
function StocksF({ user }: any) {
  const [stocks, setStocks] = useState([]);
  const [filtreUnivers, setFiltreUnivers] = useState("tous");
  const [loading, setLoading] = useState(true);
  const [erreurChargement, setErreurChargement] = useState("");
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState<any>({});
  const [uploadEnCours, setUploadEnCours] = useState(false);
  const [erreurSauvegarde, setErreurSauvegarde] = useState("");
  const [enregistrement, setEnregistrement] = useState(false);
  const [calcOuvert, setCalcOuvert] = useState(false);

  // Envoie la photo dans le bucket stocks-images (migration 0007) et
  // stocke son URL publique dans le formulaire — pas d'écriture en
  // base tant que "Enregistrer" n'est pas cliqué.
  const uploaderImage = async (file) => {
    setUploadEnCours(true);
    try {
      const token = await getTokenAsync();
      const SB_URL_local = process.env.NEXT_PUBLIC_SUPABASE_URL || SB_URL;
      const chemin = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.\-_]/g,"_")}`;
      const r = await fetch(`${SB_URL_local}/storage/v1/object/stocks-images/${chemin}`, {
        method: "POST",
        headers: { apikey: SB_KEY, Authorization: "Bearer "+token, "Content-Type": file.type || "application/octet-stream" },
        body: file,
      });
      if (r.ok) {
        setForm(f => ({...f, image_url: `${SB_URL_local}/storage/v1/object/public/stocks-images/${chemin}`}));
      } else {
        alert("Échec de l'envoi de la photo. Réessayez.");
      }
    } catch { alert("Erreur lors de l'envoi de la photo."); }
    setUploadEnCours(false);
  };

  const UNIVERS_STOCK = ["tous","BSH","EVENTS","ODYSSEE","FOOD","GENERAL"];

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setErreurChargement("");
      try {
        // getTokenAsync() retombe silencieusement sur la clé anonyme si
        // le rafraîchissement de session a échoué (même bug déjà corrigé
        // ailleurs ce chantier) — sbGet renvoie alors [] sans distinguer
        // "vraiment aucun article" de "session expirée", ce qui a déjà
        // affiché à tort "0 articles" alors que des lignes existaient.
        const token = await getTokenAsync();
        if (token === SB_KEY) {
          setErreurChargement("Votre session a expiré. Déconnectez-vous puis reconnectez-vous, et réessayez.");
          setLoading(false);
          return;
        }
        const data = await sbGet("stocks", {
          select: "*",
          order: "quantite.asc",
          limit: 200,
        });
        setStocks(data || []);
      } catch {}
      setLoading(false);
    };
    load();
  }, []);

  const stocksFiltres = filtreUnivers === "tous"
    ? stocks
    : stocks.filter(s => s.univers === filtreUnivers);

  const critiques = stocks.filter(s => parseFloat(s.quantite) <= parseFloat(s.quantite_min) && s.statut === "actif");
  const valeurTotale = stocks.reduce((sum, s) => sum + (parseFloat(s.quantite)||0) * (parseFloat(s.prix_vente)||0), 0);

  const sauvegarder = async () => {
    if (!form.nom?.trim()) return;
    setErreurSauvegarde("");
    setEnregistrement(true);
    try {
      const payload = {
        nom: form.nom, nom_produit: form.nom, categorie: form.categorie || "Général",
        univers: form.univers || "GENERAL",
        quantite: parseFloat(form.quantite) || 0,
        quantite_min: parseFloat(form.quantite_min) || 1,
        prix_vente: parseFloat(form.prix_vente) || 0,
        prix_achat: parseFloat(form.prix_achat) || 0,
        unite: form.unite || "unité",
        statut: "actif", notes: form.notes || "",
        tailles: form.tailles || null,
        composition: form.composition || null,
        usage_conseils: form.usage_conseils || null,
        entretien: form.entretien || null,
        image_url: form.image_url || null,
      };
      const SB_URL_local = process.env.NEXT_PUBLIC_SUPABASE_URL || SB_URL;
      const token = await getTokenAsync();
      if (form._edit) {
        const r = await fetch(SB_URL_local+"/rest/v1/stocks?id=eq."+form._edit, {
          method: "PATCH",
          headers: { apikey: SB_KEY, Authorization: "Bearer "+token, "Content-Type": "application/json", Prefer: "return=representation" },
          body: JSON.stringify({...payload, updated_at: new Date().toISOString()}),
        });
        if (!r.ok) {
          const d = await r.json().catch(() => null);
          throw new Error(d?.message || d?.hint || "Échec HTTP "+r.status);
        }
        const [modifie] = await r.json();
        if (modifie) setStocks(s => s.map(x => x.id === form._edit ? modifie : x));
      } else {
        const r = await fetch(SB_URL_local+"/rest/v1/stocks", {
          method: "POST",
          headers: { apikey: SB_KEY, Authorization: "Bearer "+token, "Content-Type": "application/json", Prefer: "return=representation" },
          body: JSON.stringify(payload),
        });
        if (!r.ok) {
          const d = await r.json().catch(() => null);
          throw new Error(d?.message || d?.hint || "Échec HTTP "+r.status);
        }
        const [created] = await r.json();
        if (created) setStocks(s => [created, ...s]);
      }
      setModal(null);
    } catch (e: any) {
      console.error(e);
      setErreurSauvegarde(e.message || "Erreur lors de l'enregistrement.");
    }
    setEnregistrement(false);
  };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:12}}>
      {/* Header */}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div>
          <div style={{fontSize:16,fontWeight:800,color:B.cream,fontFamily:FS}}>📦 Stocks</div>
          <div style={{fontSize:10,color:B.muted}}>{stocks.length} articles · {critiques.length} critiques · {Math.round(valeurTotale)}€ valeur</div>
        </div>
        <button onClick={()=>{setForm({univers:"BSH",unite:"unité",quantite:0,quantite_min:1,statut:"actif"});setModal("edit");}}
          style={{background:"linear-gradient(135deg,"+B.violet+",#9333ea)",border:"none",borderRadius:10,padding:"8px 14px",color:"#fff",cursor:"pointer",fontSize:12,fontWeight:700,fontFamily:SA}}>
          + Stock
        </button>
      </div>

      {/* Alertes critiques */}
      {critiques.length > 0 && (
        <div style={{background:"rgba(239,68,68,0.08)",border:"1px solid rgba(239,68,68,0.3)",borderRadius:12,padding:"10px 13px"}}>
          <div style={{fontSize:11,fontWeight:700,color:"#ef4444",marginBottom:6}}>⚠ {critiques.length} article{critiques.length>1?"s":""} en rupture ou critique</div>
          {critiques.slice(0,5).map(s=>(
            <div key={s.id} style={{fontSize:11,color:B.cream,marginBottom:3,display:"flex",justifyContent:"space-between"}}>
              <span>{s.nom}</span>
              <span style={{color:"#ef4444",fontWeight:700}}>{s.quantite} / min {s.quantite_min} {s.unite}</span>
            </div>
          ))}
        </div>
      )}

      {/* KPIs */}
      <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
        {[
          {l:"Total articles",v:stocks.length,c:B.violetL},
          {l:"Critiques",v:critiques.length,c:"#ef4444"},
          {l:"Valeur stock",v:Math.round(valeurTotale)+"€",c:B.gold},
          {l:"Pôles",v:new Set(stocks.map(s=>s.univers)).size,c:"#0d9488"},
        ].map(k=>(
          <div key={k.l} style={{flex:1,minWidth:70,background:k.c+"12",border:"1px solid "+(k.c)+("30"),borderRadius:10,padding:"10px 8px",textAlign:"center"}}>
            <div style={{fontSize:17,fontWeight:700,color:k.c,fontFamily:FS}}>{k.v}</div>
            <div style={{fontSize:9,color:B.muted,marginTop:2}}>{k.l}</div>
          </div>
        ))}
      </div>

      {/* Filtre univers */}
      <div style={{display:"flex",gap:6,overflowX:"auto",WebkitOverflowScrolling:"touch",paddingBottom:2}}>
        {UNIVERS_STOCK.map(u=>(
          <button key={u} onClick={()=>setFiltreUnivers(u)}
            style={{padding:"5px 12px",borderRadius:20,border:"1px solid "+(filtreUnivers===u?B.gold:B.border),background:filtreUnivers===u?(B.gold+"18"):"transparent",color:filtreUnivers===u?B.gold:B.muted,cursor:"pointer",fontSize:10,fontWeight:filtreUnivers===u?700:400,whiteSpace:"nowrap",fontFamily:SA}}>
            {u}
          </button>
        ))}
      </div>

      {/* Liste stocks */}
      {erreurChargement && (
        <div style={{background:"rgba(239,68,68,0.1)",border:"1px solid rgba(239,68,68,0.3)",borderRadius:8,padding:"10px 14px",marginBottom:10,fontSize:12,color:"#ef4444"}}>
          ⚠ {erreurChargement}
        </div>
      )}
      {loading ? (
        <div style={{textAlign:"center",color:B.muted,padding:20}}>Chargement…</div>
      ) : stocksFiltres.length === 0 && !erreurChargement ? (
        <div style={{textAlign:"center",color:B.muted,padding:20,fontSize:13}}>
          Aucun article{filtreUnivers!=="tous" ? " pour "+(filtreUnivers) : ""}.
        </div>
      ) : (
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          {stocksFiltres.map(s => {
            const critique = parseFloat(s.quantite) <= parseFloat(s.quantite_min);
            return (
              <div key={s.id} style={{background:"rgba(255,255,255,0.04)",border:"1px solid "+(critique?"rgba(239,68,68,0.4)":B.border),borderRadius:12,padding:"11px 13px",borderLeft:"3px solid "+critique?"#ef4444":B.violetL}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <div style={{flex:1}}>
                    <div style={{fontSize:12,fontWeight:600,color:B.cream}}>{s.nom}</div>
                    <div style={{fontSize:10,color:B.muted,marginTop:2}}>{s.univers} · {s.categorie||"—"}</div>
                    <div style={{display:"flex",gap:6,marginTop:5,flexWrap:"wrap"}}>
                      {s.prix_vente>0&&<span style={{fontSize:9,padding:"2px 7px",borderRadius:20,background:B.gold+"15",color:B.gold,fontWeight:700}}>Vente {s.prix_vente}€</span>}
                      {s.prix_achat>0&&<span style={{fontSize:9,padding:"2px 7px",borderRadius:20,background:"rgba(255,255,255,0.07)",color:B.muted}}>Achat {s.prix_achat}€</span>}
                      {s.prix_vente>0&&s.prix_achat>0&&(()=>{const m=Math.round(((s.prix_vente-s.prix_achat)/s.prix_vente)*1000)/10;return <span style={{fontSize:9,padding:"2px 7px",borderRadius:20,background:(m>=0?"rgba(74,222,128,0.15)":"rgba(239,68,68,0.15)"),color:(m>=0?B.success:"#ef4444"),fontWeight:700}}>Marge {m}%</span>;})()}
                    </div>
                  </div>
                  <div style={{textAlign:"right",flexShrink:0,marginLeft:10}}>
                    <div style={{fontSize:22,fontWeight:700,color:critique?"#ef4444":B.success,fontFamily:FS}}>{s.quantite}</div>
                    <div style={{fontSize:9,color:B.muted}}>{s.unite} · min {s.quantite_min}</div>
                    <div style={{display:"flex",gap:4,marginTop:6,justifyContent:"flex-end"}}>
                      <button onClick={()=>{setForm({...s,_edit:s.id});setModal("edit");}}
                        style={{background:"rgba(255,255,255,0.07)",border:"1px solid "+(B.border),borderRadius:7,padding:"3px 8px",color:B.muted,cursor:"pointer",fontSize:10,fontFamily:SA}}>✏</button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal édition */}
      {modal === "edit" && (
        <Mdl title={form._edit ? "Modifier stock" : "Nouveau stock"} onClose={()=>setModal(null)}>
          <Fld label="Nom article"><Inp value={form.nom||""} onChange={e=>setForm({...form,nom:e.target.value})} placeholder="Nom"/></Fld>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Univers"><Sel value={form.univers||"GENERAL"} onChange={e=>setForm({...form,univers:e.target.value})} options={["BSH","EVENTS","ODYSSEE","FOOD","GENERAL"]}/></Fld>
            <Fld label="Catégorie"><Inp value={form.categorie||""} onChange={e=>setForm({...form,categorie:e.target.value})} placeholder={form.univers==="BSH" ? "Ex : Lingerie & Tenues, Sextoys & Accessoires…" : "Ex : Lingerie"}/></Fld>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8}}>
            <Fld label="Quantité"><Inp type="number" value={form.quantite||0} onChange={e=>setForm({...form,quantite:parseFloat(e.target.value)||0})}/></Fld>
            <Fld label="Min seuil"><Inp type="number" value={form.quantite_min||1} onChange={e=>setForm({...form,quantite_min:parseFloat(e.target.value)||1})}/></Fld>
            <Fld label="Unité"><Inp value={form.unite||"unité"} onChange={e=>setForm({...form,unite:e.target.value})} placeholder="unité"/></Fld>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Fld label="Prix vente €"><Inp type="number" value={form.prix_vente||0} onChange={e=>setForm({...form,prix_vente:parseFloat(e.target.value)||0})}/></Fld>
            <Fld label="Prix achat €"><Inp type="number" value={form.prix_achat||0} onChange={e=>setForm({...form,prix_achat:parseFloat(e.target.value)||0})}/></Fld>
          </div>
          {form.prix_vente>0&&form.prix_achat>0&&(
            <div style={{fontSize:10,color:B.muted,marginTop:-4}}>
              Marge actuelle : <span style={{color:B.gold,fontWeight:700}}>{Math.round(((form.prix_vente-form.prix_achat)/form.prix_vente)*1000)/10}%</span>
            </div>
          )}
          <button type="button" onClick={()=>setCalcOuvert(true)}
            style={{background:"rgba(124,58,237,0.12)",border:"1px solid rgba(124,58,237,0.4)",borderRadius:9,padding:"8px 12px",color:"#a78bfa",cursor:"pointer",fontSize:11,fontWeight:700,fontFamily:SA,textAlign:"left"}}>
            🧮 Calculer la marge / le prix conseillé…
          </button>
          <Fld label="Notes"><Inp value={form.notes||""} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Notes" rows={2}/></Fld>
          <Fld label="Photo produit">
            <div style={{display:"flex",gap:10,alignItems:"center"}}>
              {form.image_url && (
                <img src={form.image_url} alt="" style={{width:56,height:56,objectFit:"cover",borderRadius:8,border:"1px solid "+(B.border)}}/>
              )}
              <label style={{background:"rgba(255,255,255,0.06)",border:"1px solid "+(B.border),borderRadius:8,padding:"8px 12px",color:B.muted,cursor:uploadEnCours?"default":"pointer",fontSize:11,fontFamily:SA}}>
                {uploadEnCours ? "Envoi…" : form.image_url ? "Changer la photo" : "Ajouter une photo"}
                <input type="file" accept="image/*" style={{display:"none"}} disabled={uploadEnCours}
                  onChange={e=>{ const f=e.target.files && e.target.files[0]; if(f) uploaderImage(f); }}/>
              </label>
            </div>
          </Fld>
          {form.univers === "BSH" && (
            <>
              <div style={{fontSize:11,fontWeight:700,color:B.mutedL,letterSpacing:"0.06em",textTransform:"uppercase",margin:"14px 0 6px"}}>Fiche produit BSH (optionnel)</div>
              <Fld label="Tailles disponibles"><Inp value={form.tailles||""} onChange={e=>setForm({...form,tailles:e.target.value})} placeholder="Ex : XS–6XL+, Taille unique"/></Fld>
              <Fld label="Composition"><Inp value={form.composition||""} onChange={e=>setForm({...form,composition:e.target.value})} placeholder="Ex : 95% polyamide, 5% élasthanne"/></Fld>
              <Fld label="Conseils d'usage"><Inp value={form.usage_conseils||""} onChange={e=>setForm({...form,usage_conseils:e.target.value})} placeholder="Ex : Lavage main recommandé avant premier usage" rows={2}/></Fld>
              <Fld label="Entretien"><Inp value={form.entretien||""} onChange={e=>setForm({...form,entretien:e.target.value})} placeholder="Ex : Lavage à la main, 30°C, ne pas essorer" rows={2}/></Fld>
            </>
          )}
          {erreurSauvegarde && (
            <div style={{background:"rgba(239,68,68,0.1)",border:"1px solid rgba(239,68,68,0.3)",borderRadius:8,padding:"8px 12px",marginBottom:10,fontSize:11,color:"#ef4444"}}>
              ⚠ {erreurSauvegarde}
            </div>
          )}
          <div style={{display:"flex",gap:8}}>
            <Btn onClick={sauvegarder} full v="gold" disabled={enregistrement}>{enregistrement?"Enregistrement…":"Enregistrer"}</Btn>
            <Btn onClick={()=>setModal(null)} v="ghost">Annuler</Btn>
          </div>
        </Mdl>
      )}

      {/* Modal calculateur de marge — pré-rempli avec le prix d'achat du formulaire */}
      {calcOuvert && (
        <Mdl title="Calculateur de marge" onClose={()=>setCalcOuvert(false)}>
          <CalculateurWrapper
            pole={form.univers || "GENERAL"}
            prixFournisseurInitial={form.prix_achat || undefined}
            onPrixRetenu={(prix) => { setForm(f => ({...f, prix_vente: prix})); setCalcOuvert(false); }}
          />
        </Mdl>
      )}
    </div>
  );
}

// Navigation principale fondatrice — scrollable horizontalement
// Navigation fondatrice regroupée : un onglet par grand domaine, des
// sous-onglets pour les écrans qui ont la même fonction (CRM, factures,
// stocks, éditions…). Les identifiants de pages ne changent pas.
const NAV_GROUPES: {id:string; ico:string; l:string; pages:[string,string][]}[] = [
  {id:"g_accueil",  ico:"◈",  l:"Accueil",      pages:[["dashboard","Tableau de bord"],["actions","📌 Actions requises"],["exigences","🧭 Suivi des exigences"],["notifications","Notifications"],["messagerie","Messages"],["recherche","Recherche"],["parametres","⚙️ Paramètres · Diagnostic"]]},
  {id:"g_clients",  ico:"👥", l:"Clients",      pages:[["crm","Clientes"],["crm_central","CRM central"]]},
  {id:"g_gestion",  ico:"🧾", l:"Gestion",      pages:[["administratif","Documents & factures"],["reductions","🎁 Réductions"],["finances","Finances"],["compta","Compta"],["workflow_erp","Suivi factures ERP"],["documents","Fichiers"]]},
  {id:"g_orga",     ico:"📅", l:"Organisation", pages:[["equipe","🤝 Équipe"],["partenaires","✨ Vil'Dor Pâtisse"],["acces","🔐 Accès & permissions"],["repertoire","📇 Répertoire"],["documents_bib","📚 Bellaïa Documents"],["library","📖 Bellaïa Library"],["voice_studio","🎙️ Bellaïa Voice Studio"],["core_rapports","🧭 Core · Rapports et tâches"],["candidatures","📨 Candidatures"],["consignes","🧠 Consignes IA"],["planning","Planning"],["calendrier","Calendrier"],["erp_projets","Projets"],["erp_taches","Tâches"]]},
  {id:"g_events",   ico:"✨", l:"Events",       pages:[["events","Bella'Even's"]]},
  {id:"g_food",     ico:"🍃", l:"Food",         pages:[["food","Bella'Food"]]},
  {id:"g_bsh",      ico:"✦",  l:"BSH",          pages:[["bsh","Bella'Secret Home"],["bsh_members","Membres"]]},
  {id:"g_odyssee",  ico:"💅", l:"Odyssée",      pages:[["odyssee","Bella'Odyssée"]]},
  {id:"g_editions", ico:"📚", l:"Éditions",     pages:[["editions","Éditions & ebooks"],["atelier_pedago","Atelier pédagogique"],["motipy","Mo Ti-Péyi"],["editorial","Éditorial"],["biblio","Bibliothèque"]]},
  {id:"g_stocks",   ico:"📦", l:"Stocks",       pages:[["stocks","Stocks"],["stock_central","Stock ERP"],["catalogue_admin","Catalogue"]]},
  {id:"g_studio",   ico:"🎨", l:"Studio",       pages:[["studio","Studio IA"],["ia","IA"],["identite","Identité"],["apercu_ux","Aperçu"]]},
  {id:"g_vilo",     ico:"🤝", l:"Vilo",         pages:[["vilo","Vilo'Assistance"],["struct","Structure"]]},
];
// Assistante (Bella'Food / Bella'Even's, hôtesse BSH) : son espace et ses pôles.
const NAV_GROUPES_ASSISTANTE = [
  // Depuis le 18/11, une assistante n'a plus les droits de la fondatrice :
  // seuls ses missions et ses messages lui sont ouverts (vérifié en base).
  {id:"g_equipe", ico:"🤝", l:"Mes missions", pages:[["equipe","Mes missions"]] as [string,string][]},
  {id:"g_msg",    ico:"💬", l:"Messages",     pages:[["messagerie","Messages"],["notifications","Notifications"]] as [string,string][]},
  // Bella'Food : contenu selon les permissions accordées par la fondatrice
  // (découvrir sans coûts, prendre une commande, proposer une fiche).
  {id:"g_food",   ico:"🍽", l:"Bella'Food",   pages:[["food_equipe","Bella'Food"]] as [string,string][]},
];
const groupeDe = (groupes: typeof NAV_GROUPES, page: string) => groupes.find(g => g.pages.some(([id]) => id === page));


// Placeholder pôle fondatrice
function PlaceholderModule({ ico, nom, desc }: any) {
  return (
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",minHeight:300,gap:14,padding:"20px"}}>
      <div style={{fontSize:52}}>{ico}</div>
      <div style={{fontFamily:FS,fontSize:18,fontWeight:800,color:B.cream,textAlign:"center"}}>{nom}</div>
      <div style={{fontSize:13,color:B.muted,textAlign:"center",lineHeight:1.6}}>{desc}</div>
      <div style={{background:B.violet+"18",border:"1px solid "+(B.border),borderRadius:12,padding:"12px 16px",textAlign:"center"}}>
        <div style={{fontSize:11,color:B.mutedL}}>Module en préparation</div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// MODE APERÇU UTILISATEUR — Dashboard fondatrice
// Visualiser Bellaïa comme si on était un utilisateur final
// Sans modifier les vraies données
// ═══════════════════════════════════════════════════════════
function ApercuUXF({ user, setPreview, setActiveUnivers }: any) {
  const [deviceMode, setDeviceMode] = useState("iphone");   // iphone | android | desktop
  const [contextActif, setContextActif] = useState(null);   // null = liste, sinon config aperçu

  // Contextes disponibles
  const CONTEXTES = [
    {
      id: "cliente_portail",
      ico: "👤", label: "Portail client",
      desc: "Vue générale espace client — commandes, factures, réservations",
      couleur: B.violetL,
      preview: "client", univers: null,
    },
    {
      id: "prestataire",
      ico: "🧰", label: "Prestataire",
      desc: "Espace prestataire : missions, documents, interventions",
      couleur: "#0d9488",
      preview: "hote", univers: "prestataire",
    },
    {
      id: "partenaire_vildor",
      ico: "✨", label: "Partenaire Vil'Dor Pâtisse",
      desc: "Espace de l'entreprise partenaire (mode préparation) — sans données internes Bella'Food",
      couleur: "#c9a96e",
      preview: "partenaire_vildor", univers: null,
    },
    {
      id: "assistante",
      ico: "🤝", label: "Profil assistante",
      desc: "Ce que voit une assistante : ses missions, ses messages — sans finances ni clientes",
      couleur: B.gold,
      preview: "assistante", univers: null,
    },
    {
      id: "cliente_bsh",
      ico: "✦", label: "Cliente BSH",
      desc: "Boutique Bella'Secret Home avec contrôle +18",
      couleur: "#be185d",
      preview: "client", univers: "bsh",
      note: "⚠️ Le contrôle +18 s'affiche côté client uniquement",
    },
    {
      id: "cliente_odyssee",
      ico: "💅", label: "Cliente Odyssée",
      desc: "Réservations prestations beauté et catalogue produits",
      couleur: "#7c3aed",
      preview: "client", univers: "bo",
    },
    {
      id: "cliente_events",
      ico: "✨", label: "Cliente Bella'Even's",
      desc: "Catalogue événementiel, demande de devis, commandes",
      couleur: "#0d9488",
      preview: "client", univers: "events",
    },
    {
      id: "cliente_structure",
      ico: "🗂", label: "Cliente Bella'Structure",
      desc: "Modèles numériques, téléchargements, commandes graphiques",
      couleur: "#d97706",
      preview: "client", univers: "struct",
    },
    {
      id: "cliente_mtp",
      ico: "🌺", label: "Cliente Mo Ti-Péyi",
      desc: "Livres et produits pédagogiques jeunesse",
      couleur: "#b45309",
      preview: "client", univers: "mtp",
    },
    {
      id: "cliente_vilo",
      ico: "📋", label: "Cliente Vilo'Assistance",
      desc: "Services administratifs, devis, dossiers",
      couleur: "#0369a1",
      preview: "client", univers: "vilo",
    },
    {
      id: "prospect",
      ico: "🎯", label: "Prospect",
      desc: "Vue publique sans compte — formulaire de contact",
      couleur: B.gold,
      preview: "client", univers: null,
      note: "Navigation sans login actif",
    },
    {
      id: "hote_bsh",
      ico: "💜", label: "Hôte / Hôtesse BSH",
      desc: "Missions, documents et profil — espace propre à Bella'Secret Home",
      couleur: "#c6a15b",
      preview: "hote", univers: "bsh",
    },
    {
      id: "hote_odyssee",
      ico: "💅", label: "Talent Odyssée",
      desc: "Planning, missions et documents — espace Bella'Odyssée",
      couleur: "#9b59b6",
      preview: "hote", univers: "odyssee",
    },
    {
      id: "hote_autre",
      ico: "🏠", label: "Autre espace hôte",
      desc: "Vue générique — univers sans espace hôte dédié pour l'instant",
      couleur: "#059669",
      preview: "hote", univers: null,
    },
    {
      id: "partenaire",
      ico: "🤝", label: "Espace partenaire",
      desc: "Vue partenaire / fournisseur",
      couleur: "#6b7280",
      preview: "partenaire", univers: null,
    },
  ];

  // Devices
  const DEVICES = [
    { id:"iphone",  ico:"📱", label:"iPhone",  w:390,  h:844 },
    { id:"android", ico:"📱", label:"Android", w:412,  h:917 },
    { id:"desktop", ico:"🖥", label:"Desktop", w:"100%", h:600 },
  ];

  const device = DEVICES.find(d=>d.id===deviceMode) || DEVICES[0];

  // Lancer l'aperçu — ne modifie aucune donnée réelle
  const lancerApercu = (ctx) => {
    setPreview(ctx.preview);
    if (ctx.univers !== undefined) setActiveUnivers(ctx.univers);
  };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:12}}>
      {/* Header */}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div>
          <div style={{fontSize:16,fontWeight:800,color:B.cream,fontFamily:FS}}>👁 Mode aperçu utilisateur</div>
          <div style={{fontSize:10,color:B.muted}}>Visualisez Bellaïa depuis la perspective de chaque utilisateur · Aucune donnée modifiée</div>
        </div>
      </div>

      {/* Avertissement */}
      <div style={{background:"rgba(201,168,76,0.08)",border:"1px solid rgba(201,168,76,0.25)",borderRadius:12,padding:"10px 13px",display:"flex",gap:10,alignItems:"flex-start"}}>
        <span style={{fontSize:16,flexShrink:0}}>ℹ️</span>
        <div style={{fontSize:11,color:B.muted,lineHeight:1.6}}>
          Le mode aperçu vous permet de visualiser exactement ce que voient vos utilisateurs. Les écritures (commandes, demandes, statuts…) sont désactivées pendant l'aperçu — seule la lecture est possible. Vous retournez au Dashboard en appuyant sur <strong style={{color:B.gold}}>← Retour fondatrice</strong> dans l'aperçu.
        </div>
      </div>

      {/* Sélecteur device */}
      <div>
        <div style={{fontSize:10,fontWeight:700,color:B.muted,textTransform:"uppercase",letterSpacing:"0.06em",marginBottom:6}}>Appareil simulé</div>
        <div style={{display:"flex",gap:6}}>
          {DEVICES.map(d=>(
            <button key={d.id} onClick={()=>setDeviceMode(d.id)}
              style={{flex:1,padding:"8px 6px",borderRadius:10,border:"2px solid "+(deviceMode===d.id?B.gold:B.border),background:deviceMode===d.id?(B.gold+"15"):"transparent",color:deviceMode===d.id?B.gold:B.muted,cursor:"pointer",fontSize:11,fontWeight:deviceMode===d.id?700:400,fontFamily:SA,textAlign:"center"}}>
              <div style={{fontSize:18,marginBottom:3}}>{d.ico}</div>
              <div>{d.label}</div>
              {d.id!=="desktop"&&<div style={{fontSize:9,color:B.muted,marginTop:1}}>{d.w}×{d.h}</div>}
            </button>
          ))}
        </div>
      </div>

      {/* Grille des contextes */}
      <div>
        <div style={{fontSize:10,fontWeight:700,color:B.muted,textTransform:"uppercase",letterSpacing:"0.06em",marginBottom:8}}>Choisir un contexte utilisateur</div>
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          {CONTEXTES.map(ctx=>(
            <div key={ctx.id}
              style={{background:B.card,border:"1px solid "+(ctx.couleur)+("25"),borderRadius:12,padding:"12px 14px",borderLeft:"3px solid "+ctx.couleur,cursor:"pointer",transition:"all 0.15s"}}
              onClick={()=>setContextActif(ctx)}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                <div style={{flex:1}}>
                  <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:3}}>
                    <span style={{fontSize:18}}>{ctx.ico}</span>
                    <span style={{fontSize:13,fontWeight:700,color:B.cream}}>{ctx.label}</span>
                  </div>
                  <div style={{fontSize:11,color:B.muted,lineHeight:1.5}}>{ctx.desc}</div>
                  {ctx.note&&(
                    <div style={{fontSize:10,color:"#f59e0b",marginTop:4,fontWeight:600}}>{ctx.note}</div>
                  )}
                </div>
                <div style={{flexShrink:0,marginLeft:12}}>
                  <div style={{background:ctx.couleur+"20",border:"1px solid "+(ctx.couleur)+("40"),borderRadius:8,padding:"5px 12px",color:ctx.couleur,fontSize:11,fontWeight:700,fontFamily:SA,textAlign:"center"}}>
                    Aperçu →
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal confirmation aperçu */}
      {contextActif && (
        <div style={{position:"fixed", paddingTop:"env(safe-area-inset-top, 0px)", paddingBottom:"env(safe-area-inset-bottom, 0px)", boxSizing:"border-box",inset:0,background:"rgba(0,0,0,0.85)",zIndex:300,display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
          <div style={{background:"#13111a",borderRadius:"20px 20px 0 0",width:"100%",maxWidth:480,padding:"20px 16px 32px"}}>
            <div style={{textAlign:"center",marginBottom:16}}>
              <div style={{fontSize:36,marginBottom:8}}>{contextActif.ico}</div>
              <div style={{fontSize:16,fontWeight:800,color:B.cream,fontFamily:FS}}>{contextActif.label}</div>
              <div style={{fontSize:11,color:B.muted,marginTop:4}}>{contextActif.desc}</div>
            </div>

            {/* Info device */}
            <div style={{background:"rgba(255,255,255,0.04)",border:"1px solid "+(B.border),borderRadius:12,padding:"10px 14px",marginBottom:14}}>
              <div style={{fontSize:11,color:B.muted}}>
                {device.ico} Aperçu en mode <strong style={{color:B.cream}}>{device.label}</strong>
                {device.id!=="desktop"&&<span> ({device.w}×{device.h}px)</span>}
              </div>
            </div>

            {/* Rappels */}
            <div style={{background:"rgba(201,168,76,0.07)",border:"1px solid rgba(201,168,76,0.2)",borderRadius:10,padding:"10px 13px",marginBottom:16}}>
              <div style={{fontSize:10,color:B.gold,fontWeight:700,marginBottom:4}}>Rappels mode aperçu</div>
              <div style={{fontSize:10,color:B.muted,lineHeight:1.7}}>
                ✅ Aucune écriture réelle pendant l'aperçu (commandes, demandes, statuts…)<br/>
                ✅ Toute tentative affiche "Action désactivée en mode aperçu"<br/>
                ✅ Retour Dashboard via ← Retour fondatrice<br/>
                {contextActif.id==="cliente_bsh"&&"✅ Le contrôle +18 s'affichera comme pour une vraie cliente"}
              </div>
            </div>

            <div style={{display:"flex",gap:8}}>
              <button onClick={()=>lancerApercu(contextActif)}
                style={{flex:2,padding:"13px",borderRadius:12,border:"none",background:"linear-gradient(135deg,"+contextActif.couleur+","+B.violet+")",color:"#fff",cursor:"pointer",fontSize:14,fontWeight:700,fontFamily:SA}}>
                🚀 Lancer l'aperçu
              </button>
              <button onClick={()=>setContextActif(null)}
                style={{flex:1,padding:"13px",borderRadius:12,border:"1px solid "+(B.border),background:"transparent",color:B.muted,cursor:"pointer",fontSize:13,fontFamily:SA}}>
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Wrapper Pré-comptabilité
function ComptaWrapper({ user }: any) {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => {
    import("../modules/compta/ComptaF").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "ComptaF"));
  }, []);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement Pré-comptabilité…</div>;
  return <Comp user={user}/>;
}

// ── Wrapper Studio IA (chargement dynamique)
function StudioIAWrapper({ user }: any) {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => {
    import("../modules/assistant/BellaiaAssistant")
      .then(m => setComp(()=>m.default))
      .catch(() => {
        import("../modules/core/StudioIAF").then(m => setComp(()=>m.default)).catch(e=>console.warn("[Bellaïa] StudioIAF fallback non disponible:",e.message));
      });
  }, []);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement Bellaïa IA…</div>;
  return <Comp user={user}/>;
}

// ── Wrapper Calculateur
function CalculateurWrapper({ pole, onPrixRetenu, prixFournisseurInitial }: any) {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => {
    import("../modules/core/CalculateurUI").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "CalculateurUI"));
  }, []);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:20}}>Chargement calculateur…</div>;
  return <Comp pole={pole} onPrixRetenu={onPrixRetenu} prixFournisseurInitial={prixFournisseurInitial}/>;
}

// ── Bella'Event : Préparation & budget, Atelier papeterie, Médiathèque
// (chargés à la demande pour ne pas alourdir l'application)
function EventsModuleLazy({ nom }: { nom: "preparation" | "papeterie" | "mediatheque" }) {
  const [Comp, setComp] = React.useState<any>(null);
  const [err, setErr] = React.useState("");
  React.useEffect(() => {
    setComp(null);
    const imp = nom === "preparation" ? import("../modules/events/EventsPreparation")
      : nom === "papeterie" ? import("../modules/events/EventsAtelierPapeterie")
      : import("../modules/events/EventsMediatheque");
    imp.then(m => setComp(() => m.default)).catch(e => { if (!rechargerSiVersionObsolete(e, nom === "papeterie" ? "EventsAtelierPapeterie" : nom === "mediatheque" ? "EventsMediatheque" : "EventsPreparation")) setErr(String(e?.message || e)); });
  }, [nom]);
  if (err) return <div style={{color:"#f87171",fontSize:12,padding:16}}>⚠️ Chargement impossible : {err}</div>;
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:20}}>Chargement…</div>;
  return <Comp/>;
}

// ── Wrapper Bella'Food
function FoodWrapper({ user }: any) {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => {
    import("../modules/food/FoodF").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "FoodF"));
  }, []);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement Bella'Food…</div>;
  return <Comp user={user}/>;
}

// ── Wrapper Catalogue Admin (core)
function CatalogueAdminWrapper({ user }: any) {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => {
    import("../modules/core/CatalogueAdmin").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "CatalogueAdmin"));
  }, []);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement Catalogue…</div>;
  return <Comp user={user}/>;
}

// ── Wrapper Stock Central (core)
function StockCentralWrapper({ user }: any) {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => {
    import("../modules/core/BellaiaStocks").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "BellaiaStocks"));
  }, []);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement Stock central…</div>;
  return <Comp user={user}/>;
}

// ── Wrapper Workflow ERP (core)
function WorkflowERPWrapper({ user }: any) {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => {
    import("../modules/core/BellaWorkflowF").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "BellaWorkflowF"));
  }, []);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement Workflow…</div>;
  return <Comp user={user}/>;
}


// ── Wrapper CRM Central (crm module)
function CRMWrapper({ user }: any) {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => {
    import("../modules/crm/ClientCenter").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "ClientCenter"));
  }, []);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement CRM…</div>;
  return <Comp user={user}/>;
}

// ── Wrapper Recherche Globale (search module)
function RechercheWrapper({ user }: any) {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => {
    import("../modules/search/GlobalSearch").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "GlobalSearch"));
  }, []);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement Recherche…</div>;
  return <Comp profil="fondatrice"/>;
}

// ── Wrapper Messagerie (messaging module)
// Messagerie réservée à la fondatrice tant que la correction de sécurité (migration 0133) n'est pas en production.
const MESSAGERIE_OUVERTE_A_TOUS = false;
function MessagerieWrapper({ user }: any) {
  const autorise = MESSAGERIE_OUVERTE_A_TOUS || user?.role === "fondatrice";
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => {
    if (!autorise) return;
    import("../modules/messaging/MessagingCenter").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "MessagingCenter"));
  }, [autorise]);
  if (!autorise) return <div role="status" style={{textAlign:"center",color:"rgba(255,255,255,0.75)",padding:"48px 24px",lineHeight:1.6}}>🔒 La messagerie interne est en cours de sécurisation.<br/>Elle sera ouverte après validation par la fondatrice.</div>;
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement messagerie…</div>;
  return <Comp user={user}/>;
}

// ── Wrapper Documents / GED (docs module)
// ── Administratif : devis, factures, bons, bordereaux, courriers
// Chargement à la demande des écrans Équipe / Partenaires.
function ModuleEquipe({ nom, props, libelle }: { nom: string; props: any; libelle: string }) {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => {
    const charge = nom === "EspaceVildor" ? import("../modules/equipe/EspaceVildor") : nom === "BellaiaDocuments" ? import("../modules/documents/BellaiaDocuments") : nom === "BellaiaLibrary" ? import("../modules/bibliotheque/BellaiaLibrary") : nom === "ValidationRapports" ? import("../modules/core/ValidationRapports") : nom === "ReductionsF" ? import("../modules/admin/ReductionsF") : nom === "Candidatures" ? import("../modules/equipe/Candidatures") : nom === "BibliothequeConsignes" ? import("../modules/equipe/BibliothequeConsignes") : nom === "Repertoire" ? import("../modules/repertoire/Repertoire") : nom === "VoiceStudio" ? import("../modules/voix/VoiceStudio") : nom === "AtelierPedagogique" ? import("../modules/editions/atelier/AtelierPedagogique") : import("../modules/equipe/AccesPermissions");
    charge.then(m => setComp(()=>m.default)).catch(rechargerSiVersionObsolete);
  }, [nom]);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement {libelle}…</div>;
  return <Comp {...props}/>;
}
// Espace professionnel commun (missions, agenda, documents, profil) : remplace les anciens écrans
// hôte et partenaire, qui lisaient des tables absentes et renvoyaient vers WhatsApp.
function EspaceProLazy({ user, onLogout, titre }: any) {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => { import("../modules/portails/EspacePro").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "EspacePro")); }, []);
  return (
    <div style={{minHeight:"100dvh",background:"#faf6ef",paddingTop:"var(--bellaia-haut, env(safe-area-inset-top,0px))"}}>
      <div style={{display:"flex",justifyContent:"flex-end",padding:"8px 12px 0"}}>
        <button onClick={onLogout} style={{minHeight:44,background:"none",border:"1px solid rgba(28,34,70,0.15)",borderRadius:22,padding:"6px 14px",color:"#1c2246",fontSize:13,fontFamily:SA}}>Déconnexion</button>
      </div>
      {Comp ? <Comp user={user} titre={titre}/> : <div style={{textAlign:"center",padding:40,color:"rgba(28,34,70,0.6)"}}>Chargement…</div>}
    </div>
  );
}
// Espace d'un compte PARTENAIRE : son espace professionnel s'il est relié
// à une organisation (Vil'Dor Pâtisse), sinon l'ancien espace partenaire.
function EspacePartenaireUnifie({ user, onLogout }: any) {
  const [etat, setEtat] = React.useState<"charge"|"org"|"ancien">("charge");
  React.useEffect(() => {
    import("../modules/equipe/equipeLib").then(m => m.mesAcces()).then(a => setEtat(a.roles.some(r => r.organisation_id) ? "org" : "ancien")).catch(() => setEtat("ancien"));
  }, []);
  if (etat === "charge") return <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:"100vh",background:B.night,color:B.muted}}>Chargement…</div>;
  if (etat === "ancien") return <EspaceProLazy user={user} onLogout={onLogout} titre="Mon espace partenaire"/>;
  return (
    <div style={{minHeight:"100vh",background:B.night,display:"flex",flexDirection:"column"}}>
      <div style={{padding:"calc(10px + env(safe-area-inset-top,0px)) 14px 8px",borderBottom:"1px solid "+(B.border),display:"flex",justifyContent:"space-between",alignItems:"center",background:B.deep}}>
        <div style={{display:"flex",alignItems:"center",gap:9}}><BellaiaLogo size={30}/><div style={{fontSize:13,fontWeight:900,color:B.cream,fontFamily:FS}}>Espace professionnel</div></div>
        <button onClick={onLogout} style={{background:"none",border:"1px solid "+(B.border),borderRadius:6,padding:"6px 10px",color:B.muted,cursor:"pointer",fontSize:12,fontFamily:SA}}>Déconnexion</button>
      </div>
      <div style={{flex:1,overflowY:"auto",padding:"14px 12px 40px"}}><ModuleEquipe nom="EspaceVildor" props={{ user, mode: "partenaire" }} libelle="de votre espace"/></div>
    </div>
  );
}
function SuiviExigencesWrapper({ onRetour }: any) {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => { import("../modules/equipe/SuiviExigences").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "SuiviExigences")); }, []);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement du suivi…</div>;
  return <Comp onRetour={onRetour}/>;
}
function ActionsRequisesWrapper() {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => { import("../modules/equipe/ActionsRequises").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "ActionsRequises")); }, []);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement des actions…</div>;
  return <Comp/>;
}
function FoodEquipeWrapper({ user }: any) {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => { import("../modules/food/EspaceFoodEquipe").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "EspaceFoodEquipe")); }, []);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement de Bella'Food…</div>;
  return <Comp boutique={<ClientFood user={user} onBack={()=>{}}/>}/>;
}
function ApercuAssistanteWrapper({ user }: any) {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => { import("../modules/equipe/ApercuAssistante").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "ApercuAssistante")); }, []);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement de l'aperçu assistante…</div>;
  return <Comp user={user}/>;
}
function EquipeWrapper({ user, role }: any) {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => { import("../modules/equipe/EspaceEquipe").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "EspaceEquipe")); }, []);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement de l'espace équipe…</div>;
  return <Comp user={user} role={role}/>;
}
function AdministratifWrapper() {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => { import("../modules/admin/AdministratifF").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "AdministratifF")); }, []);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement de l'administratif…</div>;
  return <Comp/>;
}

function DocumentsWrapper({ user }: any) {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => {
    import("../modules/docs/DocumentCenter").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "DocumentCenter"));
  }, []);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement documents…</div>;
  return <Comp user={user}/>;
}

// ── Wrapper Générateur éditorial
function EditorialWrapper({ user }: any) {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => {
    import("../modules/editorial/GenerateurEditorial").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "GenerateurEditorial"));
  }, []);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement Éditorial…</div>;
  return <Comp user={user}/>;
}

// ── Wrapper Odyssée (chargement dynamique du module)
function OdysseeWrapper({ user }: any) {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => {
    import("../modules/odyssee/OdysseeF").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "OdysseeF"));
  }, []);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement Bella'Odyssée…</div>;
  return <Comp user={user}/>;
}

// ── Wrapper Vilo'Assistance
function ViloWrapper({ user }: any) {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => {
    import("../modules/vilo/ViloF").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "ViloF"));
  }, []);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement Vilo'Assistance…</div>;
  return <Comp user={user}/>;
}

// ── Wrapper Bella'Studio Éditions
function EditionsWrapper({ user }: any) {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => {
    import("../modules/editions/EditionsF").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "EditionsF"));
  }, []);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement Bella'Studio Éditions…</div>;
  return <Comp user={user}/>;
}

// ── Wrapper Mo Ti-Péyi
function MoTiPeyiWrapper({ user }: any) {
  const [Comp, setComp] = React.useState<any>(null);
  React.useEffect(() => {
    import("../modules/motipy").then(m => setComp(()=>m.default)).catch(e => rechargerSiVersionObsolete(e, "motipy"));
  }, []);
  if (!Comp) return <div style={{textAlign:"center",color:"rgba(255,255,255,0.4)",padding:40}}>Chargement Mo Ti-Péyi…</div>;
  return <Comp user={user}/>;
}

export default function BellaiaApp() {
  const [user, setUser] = useState(null);
  // Invitation à usage unique (?invitation=…) : conservée le temps de la connexion, retirée de l'adresse affichée
  const [invitation, setInvitation] = useState<string | null>(null);
  useEffect(() => {
    try {
      const u = new URL(window.location.href); const j = u.searchParams.get("invitation");
      if (j && /^[0-9a-f]{64}$/.test(j)) { sessionStorage.setItem("bellaia_invitation", j); u.searchParams.delete("invitation"); window.history.replaceState(window.history.state, "", u.pathname + u.search + u.hash); }
      setInvitation(sessionStorage.getItem("bellaia_invitation"));
    } catch {}
  }, []);
  const [InvitComp, setInvitComp] = useState<any>(null);
  // Lien « mot de passe oublié » reçu par e-mail : jeton lu puis retiré de l'adresse affichée
  const [recup, setRecup] = useState<string | null>(null);
  const [RecupComp, setRecupComp] = useState<any>(null);
  useEffect(() => {
    try {
      const h = window.location.hash || "";
      if (/type=recovery/.test(h)) {
        import("../lib/securiteCompte").then(m => { const r = m.lienRecuperation(h); if (r) setRecup(r.jeton); });
        window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
      }
    } catch {}
  }, []);
  useEffect(() => { if (recup && !RecupComp) import("../modules/portails/SecuriteCompte").then(m => setRecupComp(() => m.NouveauMotDePasse)).catch(e => rechargerSiVersionObsolete(e, "SecuriteCompte")); }, [recup, RecupComp]);
  useEffect(() => { if (invitation && user && !InvitComp) import("../modules/portails/InvitationAccepter").then(m => setInvitComp(() => m.default)).catch(e => rechargerSiVersionObsolete(e, "InvitationAccepter")); }, [invitation, user, InvitComp]);
  const [activeF, setActiveF] = useState("dashboard");
  const roleNav = (user as any)?.role;
  const groupes = roleNav === "assistante" ? NAV_GROUPES_ASSISTANTE : NAV_GROUPES;
  // Rubrique mémorisée PAR RÔLE et restaurée seulement si elle figure dans la navigation autorisée
  // de ce rôle (une assistante ne peut jamais rouvrir une page de la fondatrice).
  const restaureF = useRef<string | null>(null);
  useEffect(() => {
    if (!roleNav) return;
    const accueil = roleNav === "assistante" ? "equipe" : "dashboard";
    const m = ecranMemorise("f:" + roleNav);
    const permis = !!m && groupes.some(g => g.pages.some(([id]) => id === m));
    restaureF.current = roleNav;
    setActiveF(permis ? m! : accueil);
    if (permis && m !== accueil) journaliser("ecran_restaure", { module: m! });
  }, [roleNav]);
  useEffect(() => { if (roleNav && restaureF.current === roleNav) { memoriserEcran("f:" + roleNav, activeF); memoriserEcran("dernier", activeF === "bsh" ? "bsh/" + (ecranMemorise("bsh-sec") || "dash") : activeF); } }, [activeF, roleNav]);
  // Retour (bouton du navigateur, geste Safari, balayage dans l'application installée) : rubrique → accueil
  const accueilF = roleNav === "assistante" ? "equipe" : "dashboard";
  useRetourNavigateur(activeF !== accueilF, () => setActiveF(accueilF), "rubrique");
  useEffect(() => installerBalayageRetour(), []);
  const groupeActif = groupeDe(groupes, activeF);
  const dernierePage = useRef<Record<string,string>>({});
  const allerA = (id: string) => { const g = groupeDe(groupes, id); if (g) dernierePage.current[g.id] = id; setActiveF(id); };
  // Badge des actions : une erreur réseau n'est jamais « 0 action » — dernière valeur connue conservée et datée.
  const [badgeActions, setBadgeActions] = useState<EtatBadge>(() => { try { return lireBadgeCache(window.localStorage); } catch { return lireBadgeCache(null); } });
  const nbActions = badgeActions.valeur ?? 0;
  // Relecture du badge quand un écran modifie des actions (ex. clôture validée dans Core › Rapports et tâches).
  const [majActions, setMajActions] = useState(0);
  useEffect(() => { const f = () => setMajActions(n => n + 1); window.addEventListener("bellaia:actions-maj", f); return () => window.removeEventListener("bellaia:actions-maj", f); }, []);
  useEffect(() => {
    if (roleNav !== "fondatrice") return;
    let vivant = true;
    (async () => {
      let lecture: { ok: true; actions: any[] } | { ok: false } = { ok: false };
      try {
        const t = await (window as any).getTokenAsync?.();
        const r = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/bellaia_actions?${REQUETE_ACTIONS}`, { headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "", Authorization: `Bearer ${t}` } });
        if (r.ok) lecture = { ok: true, actions: await r.json() };
      } catch { /* réseau indisponible : lecture.ok reste faux */ }
      if (!vivant) return;
      setBadgeActions(prec => {
        const suivant = badgeApresLecture(prec, lecture);
        if (suivant.synchro === "a_jour") { try { window.localStorage.setItem(CLE_CACHE_BADGE, JSON.stringify({ valeur: suivant.valeur, le: suivant.le })); } catch { /* stockage indisponible */ } }
        return suivant;
      });
    })();
    return () => { vivant = false; };
  }, [roleNav, activeF === "actions", majActions]);
  const [previewDemande, setPreview] = useState(null);
  const [activeUnivers, setActiveUnivers] = useState(null);
  const [hydrated, setHydrated] = useState(false);
  // Badge notifications (nouvelles commandes site, etc.) visible dans
  // l'en-tête fondatrice sur TOUTE page, pas seulement dans l'onglet
  // Notifications — rafraîchi toutes les 60s tant qu'elle est connectée.
  const [notifsNonLues, setNotifsNonLues] = useState(0);
  useEffect(() => {
    if (!user || (user.role !== "fondatrice" && user.role !== "assistante")) return;
    let actif = true;
    const chargerNotifs = async () => {
      try {
        const token = await getTokenAsync();
        const r = await fetch(SB_URL+"/rest/v1/notifications?statut=eq.a_envoyer&select=id&limit=50", {
          headers:{apikey:SB_KEY, Authorization:"Bearer "+token}
        });
        const d = r.ok ? await r.json() : [];
        if (actif) setNotifsNonLues(Array.isArray(d) ? d.length : 0);
      } catch {}
    };
    chargerNotifs();
    const interval = setInterval(chargerNotifs, 60000);
    return () => { actif = false; clearInterval(interval); };
  }, [user]);

  // Notifications push (Web Push/VAPID, migration 0077) — jamais
  // activées automatiquement, seulement en réponse au bouton dans
  // l'en-tête fondatrice. On vérifie juste l'état courant pour savoir
  // si on doit encore proposer le bouton.
  const [pushPret, setPushPret] = useState(false);
  const [pushActivation, setPushActivation] = useState(false);
  useEffect(() => {
    if (!user || (user.role !== "fondatrice" && user.role !== "assistante")) return;
    statutPermissionPush().then(s => setPushPret(s !== "granted" && pushSupporte()));
  }, [user]);
  const activerPush = async () => {
    setPushActivation(true);
    const token = await getTokenAsync();
    // getTokenAsync() retombe silencieusement sur la clé anonyme si le
    // rafraîchissement de session a échoué (même cause que le bug
    // déjà corrigé sur Commandes site) — jamais utilisable pour
    // s'abonner aux notifications, jamais envoyée au serveur : message
    // clair et actionnable plutôt que le "Session invalide" opaque
    // renvoyé sinon par /api/push/subscribe.
    if (token === SB_KEY) {
      setPushActivation(false);
      alert("Notifications push : votre session a expiré. Déconnectez-vous puis reconnectez-vous, et réessayez.");
      return;
    }
    const res = await activerNotificationsPush(token);
    setPushActivation(false);
    if (!res.ok) { alert("Notifications push : " + (res.error || "échec d'activation.")); return; }
    setPushPret(false);
  };

  // Bloque les écritures Supabase (REST + Storage) tant que l'aperçu
  // utilisateur est actif — jamais l'auth (voir setApercuActif).
  // Désactivation seulement quand l'aperçu se termine réellement (ou au démontage) : l'ancien nettoyage
  // `return () => setApercuActif(false)` s'exécutait à l'OUVERTURE d'un aperçu, entre l'activation (faite au rendu) et
  // les lectures des écrans d'aperçu, qui pouvaient alors partir avec les droits de la fondatrice.
  useEffect(() => { setApercuActif(!!previewDemande); }, [previewDemande]);
  useEffect(() => () => setApercuActif(false), []);

  // BSH — Supabase avec fallback localStorage
  // Clientes et visiteurs : vue catalogue publique (SANS prix d'achat).
  // Fondatrice : table complète (prix d'achat nécessaire aux marges).
  const [bshProd, setBshProd] = useBSHSupabase((user as any)?.role === "fondatrice" && !previewDemande ? "stocks" : "v_catalogue_public", (user as any)?.role === "fondatrice" && !previewDemande ? "b5:bsh:prod" : "b5:bsh:prod:public", PRODS_BSH_INIT,
    r => ({
      id: r.id, name: r.nom, cat: r.categorie || "Lingerie",
      ico: "✨", image: r.image_url || null, prix: parseFloat(r.prix_vente) || 0,
      achat: parseFloat(r.prix_achat) || 0,
      stock: parseFloat(r.quantite) || 0,
      min: parseFloat(r.quantite_min) || 3,
      desc: r.notes || "",
    }),
    "univers=eq.BSH"
  );
  const { commandes: bshCmds, setCommandesLocal: setBshCmds, recharger: rechargerBshCmds } = useBshCommandesReel("BSH");
  const [bshCli, setBshCli] = useBSHSupabase("clients", "b5:bsh:cli", CLIENTES_BSH_INIT,
    r => ({
      id: r.id, nom: r.prenom ? (r.prenom)+" "+(r.nom || "").trim() : r.nom || "Client",
      ville: r.ville || "", canal: r.canal_acquisition || "WhatsApp",
      vip: r.vip_level || "Bronze",
      total: parseFloat(r.total_achats) || 0,
      preferences: r.notes || "", notes: r.notes_internes || "",
    })
  );
  // bsh_evenements (migration 0020) — avant, useStore() seul : jamais
  // lu depuis Supabase, jamais visible par une vraie cliente ni d'un
  // appareil à l'autre.
  const [bshEvts, setBshEvts] = useBSHSupabase("bsh_evenements", "b5:bsh:evts", EVTS_BSH_INIT,
    r => ({
      id: r.id, nom: r.nom, ico: r.ico||"✨", date: r.date_evenement||"",
      lieu: r.lieu||"", cap: r.capacite||20, dispo: r.places_restantes??20,
      prix: parseFloat(r.prix)||0, statut: r.statut||"actif",
    }),
    // Aperçu : relecture (droits visiteur, filtrés par la base) — jamais les événements vus avec les droits de la fondatrice
    previewDemande ? "select=*" : ""
  );

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const s = localStorage.getItem("bellaia_user");
        if (s) { const u = JSON.parse(s); setUser(u); actualiserProfilServeur(u).then(n => { if (n) setUser(n); }); }
        // PWA : lien direct espace client (?espace=client)
        const params = new URLSearchParams(window.location.search);
        if (params.get("espace") === "client") {
          // On laisse le routage par rôle gérer — prévu pour Phase 2
        }
      } catch {}
    }
    setHydrated(true);
  }, []);

  // Le rôle et les espaces se lisent en base, pas seulement sur l'appareil : une fonction accordée (ou retirée)
  // par la fondatrice s'applique à la prochaine ouverture ou au retour dans l'application, sans déconnexion.
  useEffect(() => {
    const surRetour = () => { if (document.visibilityState !== "visible") return; try { const s = localStorage.getItem("bellaia_user"); if (s) actualiserProfilServeur(JSON.parse(s)).then(n => { if (n) setUser(n); }); } catch {} };
    document.addEventListener("visibilitychange", surRetour);
    return () => document.removeEventListener("visibilitychange", surRetour);
  }, []);

  const deconnexion = async () => {
    // Révoque la session côté serveur (jeton de rafraîchissement inutilisable ensuite), puis efface l'appareil.
    try { const j = localStorage.getItem("bellaia_token"); if (j) await fetch("/api/auth/logout", { method: "POST", headers: { Authorization: `Bearer ${j}` } }); } catch {}
    clearSession();
    setUser(null); setPreview(null); setActiveUnivers(null);
  };

  if (!hydrated) return (
    <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:"100vh",background:B.night}}>
      <div style={{fontSize:28,color:B.violet,animation:"pulse 1.5s infinite"}}>◎</div>
    </div>
  );

  if (recup) return RecupComp ? <RecupComp jeton={recup} onTermine={() => { setRecup(null); clearSession(); setUser(null); }}/> : <div style={{padding:40,textAlign:"center",color:B.muted}}>Chargement…</div>;
  if (!user) return <EcranConnexion onConnecte={setUser}/>;
  if (invitation && InvitComp) return <InvitComp jeton={invitation} onTermine={(ok: boolean) => { try { sessionStorage.removeItem("bellaia_invitation"); } catch {} setInvitation(null); if (ok) window.location.reload(); }}/>;

  const role = user.role;
  // Sécurité (19/11) : seul le rôle « fondatrice » ouvre l'espace fondatrice.
  // L'assistante a son propre portail ; tout rôle inconnu est refusé par
  // défaut (auparavant, un rôle non prévu tombait dans l'espace fondatrice).
  // Les données restent protégées en base (RLS) dans tous les cas.
  const espaceEffectif =
    (role === "fondatrice")                     ? "fondatrice"
    : (role === "assistante")                   ? "assistante"
    : (role === "cliente" || role === "client") ? "client"
    : (role === "prestataire" || role === "hote") ? "hote"
    : (role === "partenaire")                   ? "partenaire"
    : "inconnu";
  // Les aperçus « voir comme » sont réservés à la fondatrice.
  const preview = role === "fondatrice" ? previewDemande : null;
  // Interception activée DÈS le rendu de l'aperçu (et non dans un effet) : les écrans d'aperçu lancent leurs lectures dans
  // leurs propres effets, exécutés avant ceux de ce composant ; aucune ne doit partir avec les droits de la fondatrice.
  if (previewDemande && typeof window !== "undefined") setApercuActif(true);

  // ── Prévisualisations fondatrice
  // ── Bandeau retour fondatrice en mode aperçu
  // Sur iPhone, le haut de l'écran est sous l'encoche / la barre d'état :
  // le bandeau commence sous la zone sûre, passe au-dessus de tout écran
  // d'aperçu, et un second bouton reste toujours accessible en bas.
  // Un SEUL bouton de retour, dans le bandeau fixe (toujours visible, sous l'encoche) : l'ancien bouton flottant du bas,
  // redondant, masquait le contenu (retour de recette du 09/12). Zone tactile de 44 pt.
  const BandeauApercu = () => (
    <div style={{position:"fixed",top:0,left:0,right:0,zIndex:2147483000,background:"linear-gradient(90deg,#9d2539,#c9a84c)",padding:"calc(env(safe-area-inset-top, 0px) + 6px) 12px 6px",display:"flex",justifyContent:"space-between",alignItems:"center",gap:10}}>
      <div style={{fontSize:12,fontWeight:700,color:"#fff"}}>Mode aperçu · lecture seule</div>
      <button onClick={()=>{setPreview(null);setActiveUnivers(null);}} aria-label="Retour à l'espace fondatrice"
        style={{minHeight:44,background:"rgba(0,0,0,0.25)",border:"1px solid rgba(255,255,255,0.35)",borderRadius:22,padding:"6px 16px",color:"#fff",cursor:"pointer",fontSize:14,fontWeight:700,fontFamily:"Inter,system-ui,sans-serif"}}>
        ← Retour fondatrice
      </button>
    </div>
  );

  if (preview === "client") {
    if (!activeUnivers) return <><BandeauApercu/><div style={{paddingTop:"calc(env(safe-area-inset-top, 0px) + 58px)",paddingBottom:"calc(env(safe-area-inset-bottom, 0px) + 24px)",...({"--bellaia-haut":"0px","--bellaia-bas":"0px"} as React.CSSProperties)}}><PortailClient user={{...user,role:"cliente"}} produits={bshProd} evenements={bshEvts}
      onLogout={()=>{setPreview(null);setActiveUnivers(null);}}
      onNewCommande={()=>{setTimeout(rechargerBshCmds,1500);}}/></div></>;
    if (activeUnivers==="bsh")    return <><BandeauApercu/><div style={{paddingTop:"calc(env(safe-area-inset-top, 0px) + 58px)",paddingBottom:"calc(env(safe-area-inset-bottom, 0px) + 24px)",...({"--bellaia-haut":"0px","--bellaia-bas":"0px"} as React.CSSProperties)}}><ClientBSH produits={bshProd} evenements={bshEvts} onBack={()=>setActiveUnivers(null)} onNewCommande={()=>{setTimeout(rechargerBshCmds,1500);}} user={user}/></div></>;
    if (activeUnivers==="bo")     return <><BandeauApercu/><div style={{paddingTop:"calc(env(safe-area-inset-top, 0px) + 58px)",paddingBottom:"calc(env(safe-area-inset-bottom, 0px) + 24px)",...({"--bellaia-haut":"0px","--bellaia-bas":"0px"} as React.CSSProperties)}}><ClientOdyssee user={{...user,role:"cliente"}} rdvs={[]} onBack={()=>setActiveUnivers(null)}/></div></>;
    if (activeUnivers==="events") return <><BandeauApercu/><div style={{paddingTop:"calc(env(safe-area-inset-top, 0px) + 58px)",paddingBottom:"calc(env(safe-area-inset-bottom, 0px) + 24px)",...({"--bellaia-haut":"0px","--bellaia-bas":"0px"} as React.CSSProperties)}}><ClientEvents onBack={()=>setActiveUnivers(null)} onNewCommande={async cmd=>setBshCmds(p=>[cmd,...p])}/></div></>;
    if (activeUnivers==="struct") return <><BandeauApercu/><div style={{paddingTop:"calc(env(safe-area-inset-top, 0px) + 58px)",paddingBottom:"calc(env(safe-area-inset-bottom, 0px) + 24px)",...({"--bellaia-haut":"0px","--bellaia-bas":"0px"} as React.CSSProperties)}}><ClientStructurePortail onBack={()=>setActiveUnivers(null)}/></div></>;
    return <><BandeauApercu/><div style={{paddingTop:"calc(env(safe-area-inset-top, 0px) + 58px)",paddingBottom:"calc(env(safe-area-inset-bottom, 0px) + 24px)",...({"--bellaia-haut":"0px","--bellaia-bas":"0px"} as React.CSSProperties)}}><PlaceholderUnivers univers={activeUnivers} onBack={()=>setActiveUnivers(null)}/></div></>;
  }
  if (preview === "hote") {
    // activeUnivers vient du choix fait dans Mode aperçu (ApercuUXF) —
    // prioritaire ici, sinon l'aperçu hôte retombait toujours sur les
    // champs du compte de la fondatrice elle-même (jamais "bsh").
    const univHote = activeUnivers || user?.univers || user?.module || "";
    if (univHote === "odyssee" || univHote === "bo" || user?.pole === "ODYSSEE") {
      return <><BandeauApercu/><div style={{paddingTop:"calc(env(safe-area-inset-top, 0px) + 58px)",paddingBottom:"calc(env(safe-area-inset-bottom, 0px) + 24px)",...({"--bellaia-haut":"0px","--bellaia-bas":"0px"} as React.CSSProperties)}}><HoteOdyssee user={user} onBack={()=>setPreview(null)}/></div></>;
    }
    if (univHote === "bsh" || user?.pole === "BSH") {
      return <><BandeauApercu/><div style={{paddingTop:"calc(env(safe-area-inset-top, 0px) + 58px)",paddingBottom:"calc(env(safe-area-inset-bottom, 0px) + 24px)",...({"--bellaia-haut":"0px","--bellaia-bas":"0px"} as React.CSSProperties)}}><HoteBSH user={user} onBack={()=>setPreview(null)}/></div></>;
    }
    return <><BandeauApercu/><div style={{paddingTop:"calc(env(safe-area-inset-top, 0px) + 58px)",paddingBottom:"calc(env(safe-area-inset-bottom, 0px) + 24px)",...({"--bellaia-haut":"0px","--bellaia-bas":"0px"} as React.CSSProperties)}}><EspaceHote user={user} onLogout={()=>setPreview(null)}/></div></>;
  }
  if (preview === "partenaire") return <><BandeauApercu/><div style={{paddingTop:"calc(env(safe-area-inset-top, 0px) + 58px)",paddingBottom:"calc(env(safe-area-inset-bottom, 0px) + 24px)",...({"--bellaia-haut":"0px","--bellaia-bas":"0px"} as React.CSSProperties)}}><EspacePartenaire user={user} onLogout={()=>setPreview(null)}/></div></>;
  if (preview === "partenaire_vildor") return <><BandeauApercu/><div style={{paddingTop:"calc(env(safe-area-inset-top, 0px) + 58px)",paddingBottom:"calc(env(safe-area-inset-bottom, 0px) + 24px)",...({"--bellaia-haut":"0px","--bellaia-bas":"0px"} as React.CSSProperties)}}><div style={{maxWidth:860,margin:"0 auto",padding:"12px"}}><ModuleEquipe nom="EspaceVildor" props={{ user, mode: "partenaire" }} libelle="de l'espace partenaire"/></div></div></>;
  if (preview === "assistante") return <><BandeauApercu/><div style={{paddingTop:"calc(env(safe-area-inset-top, 0px) + 58px)",paddingBottom:"calc(env(safe-area-inset-bottom, 0px) + 24px)",...({"--bellaia-haut":"0px","--bellaia-bas":"0px"} as React.CSSProperties)}}><ApercuAssistanteWrapper user={user}/></div></>;

  // ── Routage par rôle
  // Accueil client pour chacun + sélecteur « Mes espaces » (espaces attribués en base uniquement)
  if (["client","assistante","hote","partenaire"].includes(espaceEffectif)) {
    const accueilClient = () => PREMIUM_ACTIF
      ? <EspaceClientPremium user={user} produits={bshProd} evenements={bshEvts} onLogout={deconnexion} onNewCommande={()=>{setTimeout(rechargerBshCmds,1500);}}/>
      : <PortailClient user={user} produits={bshProd} evenements={bshEvts} onLogout={deconnexion} onNewCommande={()=>{setTimeout(rechargerBshCmds,1500);}}/>;
    const espacePro = (cle: string, retour: () => void) => {
      if (cle === "assistante") return <EspaceAssistanteApp user={user} onLogout={deconnexion}/>;
      if (cle === "partenaire" || cle.startsWith("org:")) return <EspacePartenaireUnifie user={user} onLogout={deconnexion}/>;
      const univHote = user?.univers || user?.module || "";
      if (univHote === "odyssee" || univHote === "bo" || user?.pole === "ODYSSEE") return <HoteOdyssee user={user} onBack={retour}/>;
      if (univHote === "bsh" || user?.pole === "BSH") return <HoteBSH user={user} onBack={retour}/>;
      return <EspaceProLazy user={user} onLogout={deconnexion} titre="Mon espace hôte"/>;
    };
    return <MaisonMultiEspaces user={user} rendreClient={accueilClient} rendreEspace={espacePro}/>;
  }
  if (espaceEffectif !== "fondatrice") return <EspaceRoleInconnu onLogout={deconnexion}/>;

  // ── Espace Fondatrice
  const views = {
    dashboard:   PREMIUM_ACTIF ? <PortailFondatriceWrapper user={user} goto={allerA}/> : <DashF user={user} goto={setActiveF}/>,
    crm:         <CrmF user={user}/>,
    finances:    <FinancesP1 user={user}/>,
    compta:      <ComptaWrapper user={user}/>,
    administratif: <AdministratifWrapper/>,
    actions:     <ActionsRequisesWrapper/>,
    exigences:   <SuiviExigencesWrapper onRetour={() => allerA("actions")}/>,
    reductions:  <ModuleEquipe nom="ReductionsF" props={{}} libelle="des réductions"/>,
    equipe:      <EquipeWrapper user={user} role={role}/>,
    food_equipe: <FoodEquipeWrapper user={user}/>,
    partenaires: <ModuleEquipe nom="EspaceVildor" props={{ user, mode: "fondatrice" }} libelle="de l'espace partenaire"/>,
    acces:       <ModuleEquipe nom="AccesPermissions" props={{}} libelle="des accès"/>,
    repertoire:  <ModuleEquipe nom="Repertoire" props={{}} libelle="du répertoire"/>,
    documents_bib: <ModuleEquipe nom="BellaiaDocuments" props={{}} libelle="de Bellaïa Documents"/>,
    library: <ModuleEquipe nom="BellaiaLibrary" props={{}} libelle="de Bellaïa Library"/>,
    voice_studio: <ModuleEquipe nom="VoiceStudio" props={{ utilisateur: user }} libelle="de Bellaïa Voice Studio"/>,
    parametres: <div style={{maxWidth:640,margin:"0 auto"}}><div style={{fontFamily:FS,fontSize:20,color:"#c9a84c",marginBottom:10}}>Paramètres</div><DiagnosticBellaia/></div>,
    core_rapports: <ModuleEquipe nom="ValidationRapports" props={{}} libelle="de Bellaïa Core"/>,
    candidatures: <ModuleEquipe nom="Candidatures" props={{}} libelle="des candidatures"/>,
    consignes:   <ModuleEquipe nom="BibliothequeConsignes" props={{}} libelle="de la bibliothèque de consignes"/>,
    calendrier:  PREMIUM_ACTIF ? <CalendrierFondatriceWrapper user={user}/> : <CalendrierP1 user={user}/>,
    biblio:      <BibliothequeF user={user}/>,
    bsh:         <BSHF produits={bshProd} setProduits={setBshProd} commandes={bshCmds} setCommandes={setBshCmds} clientes={bshCli} setClientes={setBshCli} evenements={bshEvts} setEvenements={setBshEvts}/>,
    bsh_members: <BSHMembersAdmin user={user}/>,
    ia:          <IAF user={user} bshCmds={bshCmds} bshProduits={bshProd} aller={allerA} pagesConnues={groupes.flatMap((g: any) => (g.pages || []).map((p: any) => p[0]))}/>,
    // Pôles opérationnels
    events:      <BellaEventsF user={user}/>,
    struct:      <BellaStructureF user={user}/>,
    catalogue_ia:<CatalogueIAF user={user} gotoEvents={()=>setActiveF("events")}/>,
    erp_projets:<ErpProjetsF user={user}/>,
    erp_taches: <ErpTachesF user={user}/>,
    planning:       <PlanningCentralF user={user}/>,
    notifications:  <NotificationsF user={user}/>,
    identite:    <IdentiteVisuelleWrapper/>,
    // Stocks (vue Supabase v_stocks_critiques)
    stocks:      <StocksF user={user}/>,
    // Bella'Odyssée — module complet
    odyssee:     <OdysseeWrapper user={user}/>,
    // Mode aperçu utilisateur
    apercu_ux:   <ApercuUXF user={user} setPreview={setPreview} setActiveUnivers={setActiveUnivers}/>,
    // Studio IA — module central
    studio:      <StudioIAWrapper user={user}/>,
    // Pôles Phase 2
    food:        <FoodWrapper user={user}/>,
    editorial:   <EditorialWrapper user={user}/>,
    mtp:         <PlaceholderModule ico="🌺" nom="Mo Ti-Péyi" desc="Livres jeunesse — Bibliothèque Éditoriale"/>,
    // ── ERP Central (LOT VI)
    catalogue_admin: <CatalogueAdminWrapper user={user}/>,
    stock_central:   <StockCentralWrapper user={user}/>,
    workflow_erp:    <WorkflowERPWrapper user={user}/>,
    crm_central:     <CRMWrapper user={user}/>,
    recherche:       <RechercheWrapper user={user}/>,
    messagerie:      <MessagerieWrapper user={user}/>,
    documents:       <DocumentsWrapper user={user}/>,
    vilo:            <ViloWrapper user={user}/>,
    editions:        <EditionsWrapper user={user}/>,
    motipy:          <MoTiPeyiWrapper user={user}/>,
    atelier_pedago:  <ModuleEquipe nom="AtelierPedagogique" props={{ user, onVoiceStudio: () => allerA("voice_studio"), onAtelierGS: () => allerA("motipy") }} libelle="de l'atelier pédagogique"/>,
  };

  // Coque fondatrice : identité premium (nuit, or champagne) en prévisualisation ; inchangée en production.
  const K: any = PREMIUM_ACTIF ? { ...B, night: COQUE_PREMIUM.fond, deep: COQUE_PREMIUM.barre, border: COQUE_PREMIUM.ligne, gold: COQUE_PREMIUM.or, muted: COQUE_PREMIUM.doux, mutedL: COQUE_PREMIUM.doux, cream: COQUE_PREMIUM.texte } : B;
  return (
    <div style={{display:"flex",flexDirection:"column",height:"100vh",background:K.night,fontFamily:SA,color:K.cream,overflowX:"hidden"}}>

      {/* Header Fondatrice — padding haut tenant compte de l'encoche/Dynamic
          Island (sinon l'horloge du téléphone chevauche le logo), et
          groupe de boutons défilable horizontalement (sinon, avec le
          bouton "Activer" push en plus, certains boutons sortaient de
          l'écran et devenaient inatteignables sur iPhone). */}
      <div style={{padding:"calc(10px + env(safe-area-inset-top,0px)) 14px 8px",borderBottom:"1px solid "+(K.border),display:"flex",justifyContent:"space-between",alignItems:"center",background:K.deep,flexShrink:0,gap:8}}>
        <div style={{display:"flex",alignItems:"center",gap:9,minWidth:0,flexShrink:1}}>
          <BellaiaLogo size={32}/>
          <div style={{minWidth:0,overflow:"hidden"}}>
            <div style={{fontSize:13,fontWeight:900,color:K.cream,fontFamily:FS,whiteSpace:"nowrap"}}>Bellaïa</div>
            <div style={{fontSize:7,color:K.muted,letterSpacing:"0.1em",textTransform:"uppercase",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>
              {role==="assistante"?"Assistante":"Fondatrice"} · {user.prenom||user.nom||user.email}
            </div>
          </div>
        </div>
        <div style={{display:"flex",gap:3,alignItems:"center",overflowX:"auto",WebkitOverflowScrolling:"touch",flexShrink:0,maxWidth:"62%",paddingBottom:2}}>
          {pushPret && (
            <button onClick={activerPush} disabled={pushActivation} title="Activer les notifications push sur cet appareil"
              style={{flexShrink:0,background:"rgba(201,168,76,0.15)",border:"1px solid rgba(201,168,76,0.4)",borderRadius:6,padding:"4px 7px",color:K.gold,cursor:pushActivation?"wait":"pointer",fontSize:9,fontFamily:SA,fontWeight:700,whiteSpace:"nowrap"}}>
              {pushActivation?"…":"🔔+ Activer"}
            </button>
          )}
          <button onClick={()=>setActiveF("notifications")} title="Notifications"
            style={{flexShrink:0,position:"relative",background:"none",border:"1px solid "+(K.border),borderRadius:6,padding:"4px 7px",color:notifsNonLues>0?K.gold:K.muted,cursor:"pointer",fontSize:13,fontFamily:SA}}>
            🔔
            {notifsNonLues>0 && (
              <span style={{position:"absolute",top:-5,right:-5,background:"#ef4444",color:"#fff",borderRadius:99,minWidth:15,height:15,fontSize:9,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center",padding:"0 3px"}}>
                {notifsNonLues>9?"9+":notifsNonLues}
              </span>
            )}
          </button>
          <button onClick={()=>{setPreview("client");setActiveUnivers(null);}} title="Prévisualiser espace client"
            style={{flexShrink:0,background:"rgba(107,26,43,0.2)",border:"1px solid rgba(107,26,43,0.4)",borderRadius:6,padding:"4px 7px",color:K.gold,cursor:"pointer",fontSize:9,fontFamily:SA,fontWeight:700,whiteSpace:"nowrap"}}>👁 Client</button>
          <button onClick={()=>{setPreview("assistante");setActiveUnivers(null);}} title="Prévisualiser le profil assistante"
            style={{flexShrink:0,background:"rgba(201,169,110,0.15)",border:"1px solid rgba(201,169,110,0.4)",borderRadius:6,padding:"4px 7px",color:K.gold,cursor:"pointer",fontSize:9,fontFamily:SA,fontWeight:700,whiteSpace:"nowrap"}}>Assistante</button>
          <button onClick={()=>{setPreview("hote");setActiveUnivers("bsh");}} title="Prévisualiser espace hôte BSH"
            style={{flexShrink:0,background:"rgba(13,148,136,0.15)",border:"1px solid rgba(13,148,136,0.35)",borderRadius:6,padding:"4px 7px",color:"#0d9488",cursor:"pointer",fontSize:9,fontFamily:SA,fontWeight:700,whiteSpace:"nowrap"}}>Hôte</button>
          <button onClick={deconnexion} title="Déconnexion"
            style={{flexShrink:0,background:"none",border:"1px solid "+(K.border),borderRadius:6,padding:"4px 7px",color:K.muted,cursor:"pointer",fontSize:9,fontFamily:SA}}>✕</button>
        </div>
      </div>

      {/* Contenu */}
      {groupeActif && groupeActif.pages.length > 1 && (
        <div style={{display:"flex",gap:6,overflowX:"auto",WebkitOverflowScrolling:"touch",padding:"8px 12px",borderBottom:"1px solid "+(K.border),background:K.deep,flexShrink:0}}>
          {groupeActif.pages.map(([id,l])=>(
            <button key={id} onClick={()=>allerA(id)}
              style={{flexShrink:0,minHeight:36,padding:"6px 12px",borderRadius:99,border:"1px solid "+(activeF===id?K.gold:K.border),background:activeF===id?"rgba(201,168,76,0.15)":"transparent",color:activeF===id?K.gold:K.mutedL,fontSize:12,fontWeight:700,fontFamily:SA,cursor:"pointer",whiteSpace:"nowrap"}}>
              {l}{id==="actions"&&nbActions>0?` · ${nbActions}${badgeActions.synchro==="hors_ligne"?" (non synchronisé)":""}`:""}
            </button>
          ))}
        </div>
      )}
      <div style={{flex:1,overflowY:"auto",padding:activeF==="bsh"||(PREMIUM_ACTIF&&activeF==="dashboard")?"0 0 70px":"14px 12px 84px"}}>
        <GardeModule key={activeF} nom={activeF}>{views[activeF] ?? <PlaceholderModule ico="🔧" nom={activeF} desc="Module en construction"/>}</GardeModule>
        <div style={{textAlign:"center",fontSize:10,color:K.muted,padding:"18px 0 6px"}}>
          Bellaïa · version {VERSION_APP} · <button onClick={()=>window.dispatchEvent(new Event("bellaia-ouvrir-diagnostic"))} style={{background:"none",border:"none",color:K.muted,textDecoration:"underline",fontSize:10,padding:"6px 2px",cursor:"pointer"}}>Diagnostic</button>
        </div>
      </div>

      {/* Bottom nav fixe — scrollable horizontalement pour 10 modules */}
      <div style={{position:"fixed",bottom:0,left:0,width:"100%",borderTop:"1px solid "+(K.border),background:K.deep,padding:"5px 0 calc(5px + env(safe-area-inset-bottom))",zIndex:100,overflowX:"auto",WebkitOverflowScrolling:"touch"}}>
        <div style={{display:"flex",minWidth:"max-content",padding:"0 4px"}}>
          {groupes.map(g=>{ const on = groupeActif?.id===g.id; return (
            <button key={g.id} onClick={()=>allerA(dernierePage.current[g.id] || g.pages[0][0])}
              style={{position:"relative",display:"flex",flexDirection:"column",alignItems:"center",gap:2,background:"none",border:"none",cursor:"pointer",padding:"3px 10px",minWidth:58,minHeight:44,WebkitTapHighlightColor:"transparent",borderBottom:on?"2px solid "+(K.gold):"2px solid transparent"}}>
              <span style={{fontSize:17,color:on?K.gold:K.muted,transition:"color 0.15s"}}>{g.ico}</span>
              <span style={{fontSize:9,color:on?K.gold:K.muted,fontWeight:700,letterSpacing:"0.02em",whiteSpace:"nowrap"}}>{g.l}</span>
              {g.id==="g_accueil" && nbActions>0 && <span style={{position:"absolute",top:0,right:8,background:"#ef4444",color:"#fff",borderRadius:99,minWidth:15,height:15,fontSize:9,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center",padding:"0 3px"}}>{nbActions>9?"9+":nbActions}</span>}
            </button>
          );})}
        </div>
      </div>
    </div>
  );
}