// Bellaïa Voice Studio — SIMULATEURS iPhone 13 et Pixel 7 (Playwright). Reconnaissance vocale et synthèse SIMULÉES
// (aucun micro réel) ; base simulée par page.route. Un test sur simulateur n'est pas un test sur appareil réel.
// Usage : node tests/iphone/t_voice_studio.js [dossier_captures]
const { chromium, devices } = require('playwright');
const fs = require('fs'); const path = require('path');
const BASE = process.env.BASE || 'http://localhost:3160';
const CAPT = process.argv[2] || null; if (CAPT) fs.mkdirSync(CAPT, { recursive: true });
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };

// Moteur simulé : window.__dire(texte, definitif) produit un résultat ; window.__finMoteur() simule l'arrêt après un silence ;
// window.__erreurMoteur(code) une erreur. Synthèse vocale : les phrases lues sont gardées dans window.__lu.
const SIMULATION = () => {
  window.__demarrages = 0; window.__lu = []; window.__rec = null;
  class FauxSR {
    constructor() { this.lang = ''; this.continuous = false; this.interimResults = false; this.onresult = null; this.onend = null; this.onerror = null; this.resultats = []; }
    start() { window.__demarrages++; window.__rec = this; if (window.__refusMicro) setTimeout(() => { this.onerror && this.onerror({ error: 'not-allowed' }); this.onend && this.onend(); }, 10); }
    stop() { setTimeout(() => this.onend && this.onend(), 5); if (window.__rec === this) window.__rec = null; }
    abort() { this.stop(); }
  }
  window.webkitSpeechRecognition = FauxSR; window.SpeechRecognition = FauxSR;
  window.__dire = (texte, definitif) => { const r = window.__rec; if (!r) return false; const res = [{ transcript: texte }]; res.isFinal = !!definitif; r.resultats.push(res); const idx = r.resultats.length - 1; r.onresult && r.onresult({ resultIndex: idx, results: r.resultats }); if (definitif) { r.resultats = []; } return true; };
  window.__finMoteur = () => { const r = window.__rec; if (r) { window.__rec = null; r.onend && r.onend(); } };
  window.__erreurMoteur = code => { const r = window.__rec; if (r) { r.onerror && r.onerror({ error: code }); } };
  const synth = { speaking: false, getVoices: () => [{ lang: 'fr-FR', name: 'Voix simulée' }], speak: u => { window.__lu.push(u.text); setTimeout(() => u.onend && u.onend(), 5); }, cancel: () => {}, addEventListener: () => {} };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  window.SpeechSynthesisUtterance = function (txt) { this.text = txt; };
};

async function scenario(nom, appareil, acces) {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...appareil }); const p = await ctx.newPage();
  const erreurs = []; p.on('pageerror', e => erreurs.push(String(e)));
  const externes = []; p.on('request', r => { const u = new URL(r.url()); if (!['localhost', '127.0.0.1'].includes(u.hostname)) externes.push(u.hostname); });
  await p.addInitScript(SIMULATION);
  // La page d'aperçu est gardée par un compte fondatrice (1er appel) ; le studio reçoit ensuite les accès du scénario.
  let appels = 0; let coupe = false;
  const MISSIONS = [{ id: 'm1', titre: 'Fiche GS fictive : les fruits', type: 'fiche', statut: 'a_faire', priorite: 1, echeance: '2026-12-10', updated_at: '2026-12-03T10:00:00Z' }, { id: 'm2', titre: 'Relecture fictive Ti-Colibri 2', type: 'relecture', statut: 'en_cours', priorite: 2, echeance: null, updated_at: '2026-12-02T10:00:00Z' }];
  await p.route((process.env.SUPA || 'http://localhost:54337') + '/**', r => {
    const u = new URL(r.request().url());
    if (u.pathname.endsWith('/rpc/mes_acces')) return r.fulfill({ status: 200, json: appels++ === 0 ? { fondatrice: true, roles: [], permissions: [] } : acces });
    if (u.pathname.endsWith('/bellaia_missions')) { if (coupe) return r.abort('internetdisconnected'); return r.fulfill({ status: 200, json: u.searchParams.get('univers') === 'eq.EDITIONS' ? MISSIONS : [] }); }
    return r.fulfill({ status: 200, json: [] });
  });
  const T = s => `[${nom}] ${s}`;
  const capture = async f => { if (CAPT) await p.screenshot({ path: path.join(CAPT, `${nom.replace(/\W+/g, '_')}_${f}.png`) }); };
  const attendreMsg = async re => { await p.waitForFunction(src => new RegExp(src).test(document.querySelector('[data-test="voix-message"]')?.textContent || ''), re.source, { timeout: 5000 }).catch(() => {}); };
  const texte = async () => (await p.textContent('[data-test="voix-texte"]')) || '';
  await p.goto(BASE + '/apercu/voix'); await p.waitForSelector('[data-test="voice-studio"]', { timeout: 180000 });

  if (acces.fondatrice) {
    // Tutoriel de première utilisation, lu à voix haute
    t(T('tutoriel affiché à la première utilisation'), await p.isVisible('[data-test="voix-tuto"]'));
    await capture('01_tutoriel');
    await p.click('[data-test="voix-tuto-ecouter"]'); t(T('tutoriel : consigne lue à voix haute'), (await p.evaluate(() => window.__lu.length)) === 1);
    for (let i = 0; i < 4; i++) await p.click('[data-test="voix-tuto-suivant"]');
    await p.click('[data-test="voix-tuto-fin"]'); t(T('tutoriel terminé et mémorisé'), !(await p.isVisible('[data-test="voix-tuto"]')));
    t(T('aucun micro ouvert au chargement'), (await p.evaluate(() => window.__demarrages)) === 0);
    t(T('mode simple : 6 grandes tuiles'), (await p.$$('[data-test^="voix-tuile-"]:not([data-test="voix-tuile-fonctions"])')).length === 6);
    await capture('02_accueil_simple');
    await p.click('[data-test="voix-mode-avance"]'); t(T('mode avancé : 12 tuiles'), (await p.$$('[data-test^="voix-tuile-"]:not([data-test="voix-tuile-fonctions"])')).length === 12);
    const h = await p.$eval('[data-test="voix-tuile-dicter"]', e => e.getBoundingClientRect().height); t(T('grands boutons (tuile ≥ 120 px)'), h >= 120);

    // Dictée
    await p.click('[data-test="voix-tuile-dicter"]'); await p.waitForSelector('[data-test="voix-studio"]');
    await p.click('[data-test="voix-parler"]'); t(T('information sur les données vocales avant le premier micro'), await p.isVisible('[data-test="voix-info"]') && (await p.evaluate(() => window.__demarrages)) === 0);
    await capture('03_information_donnees');
    await p.click('[data-test="voix-info-ok"]');
    t(T('écoute : bandeau rouge visible'), await p.isVisible('[data-test="voix-ecoute"]') && (await p.evaluate(() => window.__demarrages)) === 1);
    await p.evaluate(() => window.__dire('il était une', false));
    t(T('transcription affichée en direct (provisoire)'), (await p.textContent('[data-test="voix-provisoire"]')).includes('il était une'));
    await p.evaluate(() => window.__dire('il était une fois virgule un ti colibri point final', true));
    await p.waitForFunction(() => document.querySelector('[data-test="voix-texte"]').textContent.includes('ti colibri'));
    t(T('phrase définitive ajoutée à la transcription originale'), (await texte()).startsWith('il était une fois virgule'));
    await capture('04_ecoute');
    await p.evaluate(() => window.__dire('Léa dit crée une histoire', true));
    t(T('dictée : « crée une histoire » dans une phrase reste du texte'), (await texte()).includes('Léa dit crée une histoire') && !(await p.isVisible('[data-test="voix-confirmation"]')));
    // Dictée longue : le moteur s'arrête après chaque silence, l'écoute reprend seule (même geste initial)
    for (let i = 1; i <= 25; i++) { await p.evaluate(i => window.__dire(`phrase ${i} de la longue dictée`, true), i); await p.evaluate(() => window.__finMoteur()); await p.waitForFunction(() => !!window.__rec); }
    t(T('dictée longue (25 relances) sans perte'), (await texte()).includes('phrase 25 de la longue dictée') && (await texte()).includes('phrase 1 de la longue'));
    t(T('sauvegarde automatique affichée'), /enregistré à/.test(await p.textContent('[data-test="voix-statut"]')));
    // Pause / reprise
    await p.click('[data-test="voix-pause"]'); t(T('pause : bandeau d’écoute retiré, micro fermé'), !(await p.isVisible('[data-test="voix-ecoute"]')) && (await p.evaluate(() => !window.__rec)));
    t(T('bouton « Reprendre »'), /Reprendre/.test(await p.textContent('[data-test="voix-parler"]')));
    await p.click('[data-test="voix-parler"]'); t(T('reprise de l’écoute'), await p.isVisible('[data-test="voix-ecoute"]'));
    // Interruption téléphonique / arrière-plan
    await p.evaluate(() => { window.__dire('phrase coupée par un appel', false); Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    await attendreMsg(/arrière-plan/);
    t(T('appel / arrière-plan : pause automatique et message'), !(await p.isVisible('[data-test="voix-ecoute"]')) && /arrière-plan/.test(await p.textContent('[data-test="voix-message"]')));
    t(T('appel : la phrase en cours est conservée'), (await texte()).includes('phrase coupée par un appel'));
    t(T('aucune écoute en arrière-plan'), await p.evaluate(() => !window.__rec));
    await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); });
    // Perte de connexion
    await p.click('[data-test="voix-parler"]'); await ctx.setOffline(true); await p.evaluate(() => window.dispatchEvent(new Event('offline'))); await attendreMsg(/connexion/);
    t(T('perte de connexion : pause et message clair'), !(await p.isVisible('[data-test="voix-ecoute"]')) && /connexion/.test(await p.textContent('[data-test="voix-message"]')));
    await p.click('[data-test="voix-parler"]'); t(T('hors ligne : le micro ne démarre pas, explication'), !(await p.isVisible('[data-test="voix-ecoute"]')) && /connexion/i.test(await p.textContent('[data-test="voix-message"]')));
    await ctx.setOffline(false);
    // Commandes vocales
    await p.click('[data-test="voix-parler"]');
    await p.evaluate(() => window.__dire('Bellaïa mode commande', true));
    await p.waitForFunction(() => document.querySelector('[data-test="voix-commande"]')?.getAttribute('aria-pressed') === 'true', null, { timeout: 5000 }).catch(() => {});
    t(T('« Bellaïa, mode commande » : bascule visible'), await p.getAttribute('[data-test="voix-commande"]', 'aria-pressed') === 'true');
    const avant = await texte();
    await p.evaluate(() => window.__dire('relis-moi le texte', true));
    t(T('commande « relis-moi le texte » : lecture à voix haute, rien ajouté au texte'), (await p.evaluate(() => window.__lu[window.__lu.length - 1] || '')).includes('ti colibri') && (await texte()) === avant);
    await p.evaluate(() => window.__dire('répète la dernière phrase', true));
    t(T('commande « répète la dernière phrase »'), (await p.evaluate(() => window.__lu[window.__lu.length - 1])).includes('phrase coupée par un appel'));
    await p.evaluate(() => window.__dire('transmets cette fiche pour validation', true));
    await p.waitForSelector('[data-test="voix-confirmation"]', { timeout: 5000 }).catch(() => {});
    t(T('action sensible : confirmation demandée'), await p.isVisible('[data-test="voix-confirmation"]'));
    await capture('05_confirmation');
    await p.evaluate(() => window.__dire('oui', true));
    t(T('confirmation vocale « oui » : transmission annoncée « en attente, NON envoyée » (jamais présentée comme réussie)'), /NON envoyée|pas encore envoy/i.test(await p.textContent('[data-test="voix-message"]')));
    await p.evaluate(() => window.__dire('fais le ménage', true)); await attendreMsg(/non comprise/);
    t(T('commande inconnue : aucune action, message'), /non comprise/.test(await p.textContent('[data-test="voix-message"]')));
    // Espace vocal de l'assistante (04/12) : titre, chapitre, avancement, tutoriel vocal
    await p.evaluate(() => window.__dire('Bellaïa, le titre est le voyage de Ti-Colibri', true)); await attendreMsg(/Titre enregistré/);
    t(T('voix : « le titre est … » enregistre le titre (accents et tiret gardés) et le dit à voix haute'), /Titre enregistré : Le voyage de Ti-Colibri/.test(await p.textContent('[data-test="voix-message"]')) && (await p.evaluate(() => window.__lu[window.__lu.length - 1] || '')).includes('Le voyage de Ti-Colibri'));
    await p.evaluate(() => window.__dire('nouveau chapitre intitulé La forêt', true)); await attendreMsg(/Chapitre \d+ commencé/);
    t(T('voix : nouveau chapitre titré'), /Chapitre \d+ commencé : La forêt/.test(await p.textContent('[data-test="voix-message"]')));
    await p.evaluate(() => window.__dire("où j'en suis", true)); await attendreMsg(/Avancement estimé/);
    t(T('voix : « où j\'en suis » donne titre, chapitre et avancement réels'), /Le voyage de Ti-Colibri.*chapitre \d+.*Avancement estimé : \d+ %/.test(await p.textContent('[data-test="voix-message"]')));
    await p.evaluate(() => window.__dire('lance le tutoriel', true)); await p.waitForSelector('[data-test="voix-tuto"]', { timeout: 5000 }).catch(() => {});
    t(T('voix : tutoriel lancé et lu à voix haute'), await p.isVisible('[data-test="voix-tuto"]') && (await p.evaluate(() => window.__lu[window.__lu.length - 1] || '')).startsWith('Tutoriel.'));
    await p.evaluate(() => window.__dire('suivant', true)); await p.waitForFunction(() => /Étape 2 sur/.test(document.querySelector('[data-test="voix-tuto"]')?.textContent || ''), null, { timeout: 5000 }).catch(() => {});
    t(T('voix : « suivant » passe à l\'étape 2 du tutoriel'), /Étape 2 sur/.test(await p.textContent('[data-test="voix-tuto"]')));
    await capture('05b_tutoriel_vocal');
    await p.click('[data-test="voix-tuto"] >> text=Passer').catch(() => {});
    await p.click('[data-test="voix-pause"]');
    // Micro refusé
    await p.evaluate(() => { window.__refusMicro = true; }); await p.click('[data-test="voix-parler"]'); await p.waitForTimeout(100);
    t(T('micro refusé : message compréhensible, pas d’écoute'), /Réglages/.test(await p.textContent('[data-test="voix-message"]')) && !(await p.isVisible('[data-test="voix-ecoute"]')));
    await p.evaluate(() => { window.__refusMicro = false; });
    // Correction : proposition, différence, couche distincte ; original intact
    await p.click('[data-test="voix-mode-avance"]').catch(() => {});
    await p.click('[data-test="voix-corriger"]'); t(T('correction proposée avec différences'), await p.isVisible('[data-test="voix-proposition"]'));
    await capture('06_correction');
    await p.click('[data-test="voix-garder"]');
    t(T('texte corrigé : ponctuation et lexique (Ti-Colibri)'), (await texte()).includes('Il était une fois, un Ti-Colibri.'));
    await p.click('[data-test="voix-couche-original"]'); t(T('transcription originale intacte'), (await texte()).includes('virgule un ti colibri point final'));
    await p.click('[data-test="voix-couche-corrige"]'); await p.click('[data-test="voix-modifier"]'); await p.fill('[data-test="voix-edition"]', 'Texte corrigé à la main.'); await p.click('[data-test="voix-edition-ok"]');
    t(T('correction manuelle au clavier'), (await texte()) === 'Texte corrigé à la main.');
    await p.click('[data-test="voix-annuler"]'); t(T('annulation de la dernière modification'), (await texte()).includes('Ti-Colibri'));
    await p.click('[data-test="voix-couche-original"]'); await p.click('[data-test="voix-annuler"]').catch(() => {});
    t(T('original : ni modifiable ni annulable'), await p.isDisabled('[data-test="voix-modifier"]'));
    // Reprise après fermeture
    await p.reload(); await p.waitForSelector('[data-test="voice-studio"]');
    await p.click('[data-test="voix-tuile-creations"]'); t(T('reprise après fermeture : travail listé'), (await p.$$('[data-test="voix-creation"]')).length === 1);
    await p.click('[data-test="voix-reprendre"]'); await p.waitForSelector('[data-test="voix-texte"]');
    t(T('travail repris sans perte (couche corrigée)'), (await texte()).includes('Ti-Colibri'));
    await p.click('[data-test="voix-couche-original"]'); t(T('original relu sans perte (25 phrases + appel)'), (await texte()).includes('phrase 25') && (await texte()).includes('phrase coupée par un appel'));
    // Fiche pédagogique GS et structure
    await p.click('[data-test="voix-retour"]'); await p.click('[data-test="voix-tuile-fiche"]'); await p.click('[data-test="voix-niveau-GS"]');
    await p.click('summary:has-text("Écrire ou dicter avec le clavier")');
    await p.fill('[data-test="voix-saisie"]', 'colorie les fruits de guyane'); await p.click('[data-test="voix-saisie-ajouter"]');
    t(T('repli clavier : texte ajouté à la transcription'), (await texte()).includes('colorie les fruits'));
    await p.click('[data-test="voix-structurer"]'); await p.click('[data-test="voix-garder"]');
    const st = await texte(); t(T('fiche GS structurée (niveau, âge indicatif, corrigé séparé, manques signalés)'), /Grande section \(GS\)/.test(st) && /indicatif/.test(st) && /Corrigé : document séparé/.test(st) && /\[à compléter\]/.test(st));
    await capture('07_fiche_structuree');
    // Import audio (fichier WAV fictif de 1 s)
    await p.click('[data-test="voix-retour"]'); await p.click('[data-test="voix-tuile-import"]');
    const wav = (() => { const sr = 8000, nb = sr; const buf = Buffer.alloc(44 + nb * 2); buf.write('RIFF', 0); buf.writeUInt32LE(36 + nb * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(nb * 2, 40); return buf; })();
    await p.setInputFiles('[data-test="voix-fichier"]', { name: 'consigne-fictive.wav', mimeType: 'audio/wav', buffer: wav });
    t(T('import audio : lecteur et message, transcription annoncée indisponible'), await p.isVisible('[data-test="voix-lecteur"]') && /consigne-fictive\.wav/.test(await p.textContent('[data-test="voix-message"]')) && /pas encore disponible/.test(await p.textContent('[data-test="voix-import"]')));
    await capture('08_import');
    // Mes missions (table existante, lecture seule) et règle réseau
    await p.click('[data-test="voix-retour"]'); await p.click('[data-test="voix-tuile-missions"]'); await p.waitForSelector('[data-test="voix-mission"]');
    t(T('mes missions : missions éditoriales listées (urgence, échéance)'), (await p.$$('[data-test="voix-mission"]')).length === 2 && /urgente/.test(await p.textContent('[data-test="voix-missions"]')));
    await capture('11_missions');
    coupe = true; await p.click('[data-test="voix-retour"]'); await p.click('[data-test="voix-tuile-missions"]'); await p.waitForSelector('[data-test="voix-missions-hors-ligne"]');
    t(T('coupure réseau : dernières missions connues, datées (jamais « 0 »)'), (await p.$$('[data-test="voix-mission"]')).length === 2 && /dernières missions connues/.test(await p.textContent('[data-test="voix-missions-hors-ligne"]')));
    coupe = false;
    await p.click('[data-test="voix-mission"] button'); t(T('travailler sur une mission : studio ouvert, rattaché à la mission'), /Mission : Fiche GS fictive/.test(await p.inputValue('[data-test="voix-titre"]')));
    // Assistance conversationnelle (à la voix, aucune IA)
    await p.click('[data-test="voix-parler"]'); await p.click('[data-test="voix-commande"]');
    await p.evaluate(() => window.__dire('Bellaïa crée une histoire pour un enfant de cinq ans', true));
    await p.waitForSelector('[data-test="voix-confirmation"]', { timeout: 5000 }).catch(() => {});
    t(T('« crée une histoire pour un enfant de cinq ans » : confirmation demandée'), await p.isVisible('[data-test="voix-confirmation"]'));
    await p.evaluate(() => window.__dire('oui', true)); await p.waitForSelector('[data-test="voix-guide"]');
    t(T('nouveau travail pendant l’écoute : le bandeau du micro reste affiché (jamais d’écoute masquée)'), await p.isVisible('[data-test="voix-ecoute"]') && await p.evaluate(() => !!window.__rec));
    t(T('accompagnement : âge déjà compris, première question = personnages, lue à voix haute'), /personnages/.test(await p.textContent('[data-test="voix-guide-question"]')) && /personnages/.test(await p.evaluate(() => window.__lu[window.__lu.length - 1])));
    await p.evaluate(() => window.__dire('Awa et son chien Kali', true));
    t(T('réponse dictée : question suivante (lieu), réponse gardée dans la transcription originale'), /Où se passe/.test(await p.textContent('[data-test="voix-guide-question"]')) && (await texte()).includes('Awa et son chien Kali'));
    await p.evaluate(() => window.__dire('Bellaïa transmets mon travail pour validation', true));
    t(T('sécurité : une instruction dictée pendant l’accompagnement reste du texte (aucune confirmation, aucune action)'), !(await p.isVisible('[data-test="voix-confirmation"]')) && /thème/.test(await p.textContent('[data-test="voix-guide-question"]')));
    await p.evaluate(() => window.__dire('répète', true)); t(T('« répète » : la question est relue'), /thème/.test(await p.evaluate(() => window.__lu[window.__lu.length - 1])));
    await p.click('[data-test="voix-guide-passer"]');
    await p.fill('[data-test="voix-guide-reponse"]', 'Awa se perd puis retrouve son chemin'); await p.click('[data-test="voix-guide-envoyer"]');
    t(T('réponse au clavier acceptée'), /dialogues/.test(await p.textContent('[data-test="voix-guide-question"]')));
    await p.click('[data-test="voix-guide-terminer"]'); await p.waitForSelector('[data-test="voix-proposition"]');
    const plan = await p.textContent('[data-test="voix-proposition"]');
    t(T('plan : âge 5 ans, idées de l’assistante, aucune proposition d’IA inventée, manques « à compléter »'), /5 ans/.test(plan) && /Idées de l'assistante/.test(plan) && /Propositions de l'intelligence artificielle : aucune/.test(plan) && /\[à compléter\]/.test(plan));
    await capture('12_accompagnement');
    await p.click('[data-test="voix-garder"]');
    await p.click('[data-test="voix-commande"]');
    await p.evaluate(() => window.__dire('Bellaïa lis-moi les corrections de la fondatrice', true)); await attendreMsg(/Aucune correction/);
    t(T('« lis-moi les corrections » : réponse honnête (rien n’est simulé)'), /Aucune correction à lire/.test(await p.textContent('[data-test="voix-message"]')));
    await p.evaluate(() => window.__dire('Bellaïa simplifie cette consigne', true)); await attendreMsg(/intelligence artificielle/);
    t(T('« simplifie cette consigne » : indisponible annoncé (aucune IA simulée)'), /intelligence artificielle/.test(await p.textContent('[data-test="voix-message"]')));
    await p.evaluate(() => window.__dire('Bellaïa ouvre ma dernière mission', true)); await p.waitForFunction(() => /Mission : /.test(document.querySelector('[data-test="voix-titre"]')?.value || ''));
    t(T('« ouvre ma dernière mission » : mission ouverte dans le studio'), /Mission : Fiche GS fictive/.test(await p.inputValue('[data-test="voix-titre"]')));
    await p.click('[data-test="voix-pause"]');
    // Ce qui fonctionne réellement
    await p.click('[data-test="voix-retour"]'); await p.click('[data-test="voix-tuile-fonctions"]');
    const fx = await p.$$eval('[data-test="voix-fonction"]', l => l.map(e => [e.textContent, e.getAttribute('data-statut')]));
    t(T('statuts réels : transcription de fichier indisponible, dictée expérimentale (simulateur)'), fx.some(([x, s]) => /importé/.test(x) && s === 'indisponible') && fx.some(([x, s]) => /en direct/.test(x) && s === 'experimental'));
    await capture('09_fonctionnalites');
    // Appareil partagé : effacement des brouillons de la personne
    await p.click('[data-test="voix-retour"]'); await p.click('[data-test="voix-mode-avance"]'); await p.click('[data-test="voix-tuile-creations"]');
    p.once('dialog', d => d.accept()); await p.click('[data-test="voix-effacer-appareil"]');
    t(T('appareil partagé : brouillons de la personne effacés de l’appareil'), (await p.$$('[data-test="voix-creation"]')).length === 0 && /effacés/.test(await p.textContent('[data-test="voix-message"]')));
  } else {
    // Assistante éditoriale : seulement « Dictée » et « Consulter » ; aucune permission « transmettre » ni « fiches »
    await p.click('[data-test="voix-tuto-fin"]').catch(async () => { for (let i = 0; i < 4; i++) await p.click('[data-test="voix-tuto-suivant"]'); await p.click('[data-test="voix-tuto-fin"]'); });
    await p.click('[data-test="voix-mode-avance"]');
    t(T('assistante : tuile « fiche » refusée sans la permission'), await p.isDisabled('[data-test="voix-tuile-fiche"]') && /Non autorisé/.test(await p.textContent('[data-test="voix-tuile-fiche"]')));
    t(T('assistante : dictée autorisée'), !(await p.isDisabled('[data-test="voix-tuile-dicter"]')));
    await capture('10_assistante_permissions');
    await p.click('[data-test="voix-tuile-dicter"]'); await p.click('summary:has-text("Écrire ou dicter avec le clavier")'); await p.fill('[data-test="voix-saisie"]', 'texte de test'); await p.click('[data-test="voix-saisie-ajouter"]');
    await p.click('[data-test="voix-transmettre"]'); await p.click('[data-test="voix-oui"]');
    t(T('assistante : transmission refusée sans la permission'), /n'est pas accordée/.test(await p.textContent('[data-test="voix-message"]')) && !/attente/.test(await p.textContent('[data-test="voix-statut"]')));
    await p.click('[data-test="voix-couche-valide"]'); t(T('assistante : ne peut pas écrire la version validée'), await p.isDisabled('[data-test="voix-modifier"]'));
  }
  t(T('aucun débordement horizontal'), !(await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)));
  t(T('aucun appel à un service externe (0 € : ni IA, ni transcription payante)'), externes.length === 0); if (externes.length) console.log([...new Set(externes)]);
  t(T('aucune erreur JavaScript'), erreurs.length === 0); if (erreurs.length) console.log(erreurs.slice(0, 3));
  await b.close();
}
const FONDATRICE = { fondatrice: true, roles: [], permissions: [], hote_bsh: false };
const ASSISTANTE = { fondatrice: false, roles: [{ role: 'assistante', pole: 'EDITIONS' }], permissions: ['editions.voix.dicter:EDITIONS', 'editions.ressources.consulter:EDITIONS'], hote_bsh: false };
(async () => {
  await scenario('iPhone 13', devices['iPhone 13'], FONDATRICE); await scenario('Pixel 7', devices['Pixel 7'], FONDATRICE);
  await scenario('iPhone 13 assistante', devices['iPhone 13'], ASSISTANTE);
  console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
