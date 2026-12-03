// Bellaïa Voice Studio — règles pures. Usage : node tests/unit/t_voix.js
const path = require('path'); const { charger } = require('./charger_ts');
const D = p => path.join(__dirname, '../../src/modules/voix/', p);
const C = charger(D('couches.ts')), K = charger(D('commandes.ts')), S = charger(D('session.ts')), M = charger(D('moteurs.ts')), L = charger(D('lexique.ts')), E = charger(D('editorial.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };

// ── Couches : l'original n'est jamais remplacé
let d = C.docVide();
d = C.ajouterOriginal(d, 'il était une fois virgule un petit colibri point final', 'a1', 'dictee', '2026-12-03T10:00:00Z');
d = C.ajouterOriginal(d, 'il vivait à courou', 'a1', 'dictee', '2026-12-03T10:01:00Z');
t('original : ajout en fin de texte', C.texteDe(d, 'original') === 'il était une fois virgule un petit colibri point final il vivait à courou');
const r1 = C.modifier(d, 'original', 'autre chose', 'a1', 'correction_manuelle');
t('original : remplacement refusé avec explication', !r1.ok && /jamais remplacée/.test(r1.raison));
const corr = C.corrigerDictee(C.texteDe(d, 'original'));
t('correction déterministe : ponctuation dictée et majuscules', corr === 'Il était une fois, un petit colibri. Il vivait à courou');
t('correction : le nom commun « point » n’est pas transformé', C.corrigerDictee('le point de vue du lion') === 'Le point de vue du lion');
t('correction : typographie française (espace fine avant ? !)', C.corrigerDictee('tu viens point d\'interrogation') === 'Tu viens ?');
t('correction : à la ligne', C.corrigerDictee('titre point à la ligne il était') === 'Titre.\nIl était');
let r2 = C.modifier(d, 'corrige', corr, 'a1', 'correction_auto'); t('couche corrigée créée', r2.ok); d = r2.doc;
t('original intact après correction', C.texteDe(d, 'original').includes('virgule'));
r2 = C.modifier(d, 'corrige', corr + ' en Guyane.', 'a1', 'correction_manuelle'); d = r2.doc;
const an = C.annuler(d, 'corrige', 'a1'); t('annuler : reprend la version précédente, traçable', an.ok && C.texteDe(an.doc, 'corrige') === corr && an.doc.versions.length === d.versions.length + 1);
const an2 = C.annuler(an.doc, 'corrige', 'a1'); t('annuler deux fois : remonte l’historique (pas d’aller-retour)', an2.ok && C.texteDe(an2.doc, 'corrige') === '');
t('annuler : impossible sur l’original', !C.annuler(d, 'original', 'a1').ok);
t('validation réservée', !C.modifier(d, 'valide', 'x', 'a1', 'validation').ok && C.modifier(d, 'valide', 'x', 'f', 'validation', { peutValider: true }).ok);
t('texte de travail = couche la plus avancée', C.coucheDeTravail(d) === 'corrige');
t('différence mot à mot', C.difference('le chat dort', 'le chien dort').some(x => x.type === 'ajout' && x.texte.includes('chien')));
t('dernière phrase', C.dernierePhrase('Il pleut. Le lion dort !') === 'Le lion dort !');
t('nombre de mots (apostrophes)', C.nbMots("L'enfant joue à l'abattis") === 4);

// ── Commandes : dictée et commande séparées
t('dictée : une phrase d’histoire n’est jamais une commande', K.interpreter('Léa dit : crée une histoire', 'dictee').type === 'texte');
t('dictée : « Bellaïa, crée une histoire » reste du texte en mode dictée', K.interpreter('Bellaïa, crée une histoire', 'dictee').type === 'texte');
t('dictée : seule sortie « Bellaïa, mode commande »', K.interpreter('Bella ïa mode commande', 'dictee').intention?.action === 'mode_commande');
const cases = [
  ['Bellaïa, crée une histoire', 'creer_histoire'], ['Crée une fiche de Grande Section', 'creer_fiche'], ['Ouvre mon dernier document', 'ouvrir_dernier'],
  ['Ajoute un personnage', 'ajouter_personnage'], ['Crée un nouveau chapitre', 'nouveau_chapitre'], ['Corrige les fautes', 'corriger'], ['Reformule ce paragraphe', 'reformuler'],
  ['Simplifie le vocabulaire', 'simplifier'], ['Relis-moi le texte', 'relire'], ['Répète la dernière phrase', 'repeter_phrase'], ['Annule la dernière modification', 'annuler'],
  ['Enregistre mon travail', 'enregistrer'], ['Recherche un livre', 'rechercher_livre'], ['Ajoute cette création à Mo Ti-Péyi', 'ajouter_motipy'], ['Transmets cette fiche pour validation', 'transmettre_validation'],
];
for (const [ph, a] of cases) t(`commande « ${ph} »`, K.interpreter(ph, 'commande').intention?.action === a);
t('fiche : niveau GS reconnu', K.interpreter('Crée une fiche de Grande Section', 'commande').intention.niveau === 'GS');
t('fiche : CE1 reconnu', K.niveauDe('fiche de ce un sur les fruits') === 'CE1');
t('actions sensibles : confirmation exigée', K.interpreter('Transmets cette fiche pour validation', 'commande').intention.sensible && K.interpreter('Ajoute cette création à Mo Ti-Péyi', 'commande').intention.sensible);
t('commande non sensible : relire', !K.interpreter('Relis-moi le texte', 'commande').intention.sensible);
t('commande inconnue signalée (aucune action devinée)', K.interpreter('fais le ménage', 'commande').type === 'inconnue');
t('personnage nommé', K.interpreter('ajoute un personnage qui s’appelle Awa', 'commande').intention.nom === 'awa');
t('confirmation oui / non', K.confirmation('Oui') === 'oui' && K.confirmation('non') === 'non' && K.confirmation('peut-être') === null);
t('liste d’aide = 15 commandes', K.AIDE_COMMANDES.length === 15);

// ── Session : états, interruptions, sauvegarde
t('démarrer → écoute', S.transition('inactif', { type: 'demarrer' }).etat === 'ecoute');
t('pause / reprise', S.transition('ecoute', { type: 'pause' }).etat === 'pause' && S.transition('pause', { type: 'reprendre' }).etat === 'ecoute');
t('fin du moteur pendant l’écoute : relance + sauvegarde (dictée longue)', (x => x.relancer && x.sauvegarder && x.etat === 'ecoute')(S.transition('ecoute', { type: 'fin_moteur' }, 3)));
t('fin du moteur : pause après un silence prolongé (relances consécutives sans parole)', S.transition('ecoute', { type: 'fin_moteur' }, S.RELANCES_MAX).etat === 'pause');
t('arrière-plan (appel téléphonique) : pause + sauvegarde, jamais d’écoute cachée', (x => x.etat === 'pause' && x.sauvegarder && /arrière-plan/.test(x.message))(S.transition('ecoute', { type: 'arriere_plan' })));
t('perte de connexion : pause + message clair', (x => x.etat === 'pause' && /connexion/.test(x.message))(S.transition('ecoute', { type: 'hors_ligne' })));
t('micro refusé : message compréhensible', /Réglages/.test(S.transition('inactif', { type: 'erreur', code: 'not-allowed' }).message));
t('annuler : jette seulement la phrase en cours', S.transition('ecoute', { type: 'annuler' }).jeterEnCours);
t('découpage d’un enregistrement de 23 min en tranches de 5 min', S.decouper(23 * 60000).length === 5 && S.decouper(23 * 60000)[4].fin === 23 * 60000);
let s = S.nouvelleSession('s1', 'a1', 'histoire', undefined, '2026-12-03T10:00:00Z');
s = S.recevoir(s, 'il était une', false, 'web_speech'); t('résultat provisoire affiché, non ajouté', s.enCours === 'il était une' && !C.texteDe(s.doc, 'original'));
s = S.recevoir(s, 'il était une fois', true, 'web_speech'); t('résultat définitif ajouté à l’original + segment', C.texteDe(s.doc, 'original') === 'il était une fois' && s.segments.length === 1 && s.enCours === '');
s = S.recevoir(s, 'un colibri', false, 'web_speech'); const f = S.figerEnCours(s);
t('fermeture brutale : le provisoire est conservé et marqué', C.texteDe(f.doc, 'original').endsWith('un colibri') && /provisoire/.test(f.segments[1].moteur));
const rel = S.charger(S.serialiser(f)); t('reprise après fermeture : session relue à l’identique', rel && C.texteDe(rel.doc, 'original') === C.texteDe(f.doc, 'original'));
t('sauvegarde corrompue ignorée sans plantage', S.charger('{oups') === null && S.charger(JSON.stringify({ v: 1, s: { id: 3 } })) === null);
const h = S.historique([[S.cle('a1', 's1'), S.serialiser(f)], [S.cle('a2', 's9'), S.serialiser(f)], ['autre', 'x']], 'a1');
t('historique : uniquement les sessions de la personne, à reprendre', h.length === 1 && h[0].aReprendre && h[0].mots === 6);

// ── Document structuré (gabarit, rien d'inventé)
let sf = S.nouvelleSession('f1', 'a1', 'fiche'); sf.niveau = 'GS';
const gf = S.structurer(sf, 'Colorie les fruits de Guyane.');
t('fiche GS structurée : niveau, âge indicatif, consignes, corrigé séparé, manques signalés', /Grande section \(GS\)/.test(gf) && /5-6 ans \(indicatif/.test(gf) && gf.includes('Colorie les fruits') && /Corrigé : document séparé/.test(gf) && /Objectifs pédagogiques : \[à compléter\]/.test(gf));
let sh = S.nouvelleSession('h1', 'a1', 'histoire'); sh.collection = 'Ti-Colibri'; sh.personnages = ['Awa'];
sh = S.recevoir(sh, 'il était une fois', true, 'web_speech'); sh.chapitre = 2; sh = S.recevoir(sh, 'le lendemain virgule il pleut', true, 'web_speech');
const gh = S.structurer(sh);
t('histoire structurée par chapitres dictés, personnages et collection', /Chapitre 1\nIl était une fois/.test(gh) && /Chapitre 2\nLe lendemain, il pleut/.test(gh) && /Personnages : Awa/.test(gh) && /Collection : Ti-Colibri/.test(gh));

// ── Moteurs et capacités (jamais supposées)
const iphone = { navigator: { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) Safari', onLine: true, mediaDevices: { getUserMedia() {} }, standalone: true }, webkitSpeechRecognition: function () {}, MediaRecorder: Object.assign(function () {}, { isTypeSupported: f => f === 'audio/mp4' }), speechSynthesis: { getVoices: () => [{ lang: 'fr-FR' }, { lang: 'en-US' }] }, SpeechSynthesisUtterance: function () {} };
const firefox = { navigator: { userAgent: 'Mozilla/5.0 (Windows NT 10.0) Firefox/130', onLine: true }, speechSynthesis: { getVoices: () => [] }, SpeechSynthesisUtterance: function () {} };
const ci = M.detecter(iphone), cf = M.detecter(firefox);
t('iPhone : plateforme, application installée, préfixe webkit, format mp4, 1 voix française', ci.plateforme === 'ios' && ci.pwaInstallee && ci.reconnaissance.prefixe === 'webkit' && ci.enregistrement.formats.join() === 'audio/mp4' && ci.synthese.voixFr === 1);
t('reconnaissance détectée mais non essayée sur l’appareil = expérimentale', M.MOTEURS[0].statut(ci) === 'experimental' && M.MOTEURS[0].statut(ci, true) === 'operationnel');
t('Firefox : reconnaissance indisponible → repli sur la dictée du clavier', M.MOTEURS[0].statut(cf) === 'indisponible' && M.choisirMoteur(cf).id === 'clavier');
t('moteur payant jamais choisi sans autorisation', M.choisirMoteur(ci, 'elevenlabs_scribe').id === 'web_speech');
t('aucun moteur payant n’est marqué gratuit', M.MOTEURS.filter(m => m.cout === 'payant').every(m => m.statut(ci) === 'indisponible'));
t('données vocales : l’envoi au service du navigateur est annoncé', /ne reste pas sur l'appareil/.test(M.MOTEURS[0].donnees));
t('transcription de fichier importé : indisponible (non supposée)', M.fonctionnalites(ci).find(x => /importé/.test(x.nom)).statut === 'indisponible');

// ── Lexique
const lx = L.appliquerLexique('le ti colibri de courou mange du couaque à saint laurent du maroni');
t('lexique : noms de collection et lieux rétablis', lx.texte === 'le Ti-Colibri de Kourou mange du couac à Saint-Laurent-du-Maroni' && lx.remplacements.length === 4);
const lx2 = L.ajouterEntree(L.LEXIQUE_INITIAL, { forme: 'mo kontan', variantes: [], categorie: 'creole', langue: 'gcr' }, true);
t('lexique : une expression ordinaire (« petit colibri », « petit lion ») n’est jamais transformée en nom de collection', L.appliquerLexique('un petit colibri et un petit lion').texte === 'un petit colibri et un petit lion');
t('créole : toujours « à vérifier », même ajouté par la fondatrice', lx2.find(e => e.forme === 'mo kontan').verifie === false && L.appliquerLexique('Awa dit mo kontan', lx2).aVerifier.includes('mo kontan'));
t('aucun mot créole fourni d’office', !L.LEXIQUE_INITIAL.some(e => e.categorie === 'creole' || e.langue === 'gcr'));
t('langues : seul le français activé', L.LANGUES.filter(l => l[3]).map(l => l[0]).join() === 'fr');

// ── Éditorial
t('11 permissions éditoriales individuelles', E.PERMISSIONS_EDITORIALES.length === 11 && E.PERMISSIONS_EDITORIALES.every(p => p.code.startsWith('editions.')));
t('14 statuts de production', E.STATUTS_PRODUCTION.length === 14);
t('assistante : ne valide pas, ne publie pas', !E.peutPasser('a_valider', 'valide', false).ok && !E.peutPasser('finalise', 'publie', false).ok);
t('assistante : transmet seulement avec la permission', !E.peutPasser('redaction', 'a_valider', false, []).ok && E.peutPasser('redaction', 'a_valider', false, ['editions.transmettre']).ok);
t('fondatrice : demande de corrections puis retour en rédaction', E.peutPasser('a_valider', 'corrections_demandees', true).ok && E.peutPasser('corrections_demandees', 'redaction', false).ok);
t('passage non prévu refusé', !E.peutPasser('idee', 'publie', true).ok);
t('avancement calculé à partir des livrables', E.avancement({ texte_mots: 700, objectif_mots: 700, corrige: true, structure: false, illustrations: 0, illustrations_prevues: 0, mise_en_page: false, audio: false, audio_prevu: false, valide: false }).pourcentage === 60);
t('isolation : contenus adultes jamais proposés', !E.ouvrageAutorise('after_dark') && !E.ouvrageAutorise('editions', 'secret-stories') && E.ouvrageAutorise('jeunesse', 'ti-colibri'));
t('mission incomplète signalée', E.missionComplete({ projet: 'Ti-Colibri 2' }).length === 3);
t('statuts reliés à Bellaïa Library (aucun doublon)', Object.keys(E.VERS_LIBRARY).length === 14);

// ── Moteur vocal commun (Bellaïa Core)
const MV = charger(path.join(__dirname, '../../src/lib/voix/moteurVocal.ts'));
{
  const journal = []; let inst = null;
  class Faux { start() { inst = this; journal.push('start'); } stop() { journal.push('stop'); } }
  const w = { webkitSpeechRecognition: Faux };
  const recus = []; let fins = 0; const erreurs = [];
  const m = new MV.MoteurVocal({ resultat: (x, d) => recus.push([x, d]), erreur: c => erreurs.push(c), fin: () => fins++ }, 'fr-FR', w);
  t('moteur commun : disponible si le navigateur le propose, jamais démarré tout seul', m.disponible && !m.actif && journal.length === 0);
  t('moteur commun : démarrage explicite, français, résultats provisoires', m.demarrer() && inst.lang === 'fr-FR' && inst.interimResults === true);
  const r1 = [{ transcript: 'il était' }]; r1.isFinal = false; inst.onresult({ resultIndex: 0, results: [r1] });
  const r2 = [{ transcript: 'il était une fois' }]; r2.isFinal = true; inst.onresult({ resultIndex: 0, results: [r2] });
  t('moteur commun : provisoire puis définitif remontés', recus[0][0] === 'il était' && !recus[0][1] && recus.some(([x, d]) => d && x === 'il était une fois'));
  const ancien = inst; ancien.onend(); t('moteur commun : fin décidée par le moteur signalée une fois', fins === 1 && !m.actif);
  m.demarrer(); const courant = inst; m.arreter(); t('moteur commun : arrêt volontaire sans signal de fin (aucune relance)', fins === 1 && !m.actif && courant.onend === null && journal.includes('stop'));
  m.demarrer(); inst.onerror({ error: 'not-allowed' }); t('moteur commun : erreurs remontées telles quelles', erreurs[0] === 'not-allowed');
  t('moteur commun : absent (Firefox) : indisponible, ne démarre pas', !new MV.MoteurVocal({ resultat() {}, erreur() {}, fin() {} }, 'fr-FR', {}).demarrer());
}

console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
