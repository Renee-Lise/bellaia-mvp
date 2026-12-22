// Atelier pédagogique — SIMULATEUR Chromium iPhone 13 (pas un iPhone réel), base simulée reproduisant 0159 (MOCK_ATELIER=1).
// Usage : MOCK_ATELIER=1 node tests/iphone/mockapp.js & ; next start -p 3160 ; node tests/iphone/t_atelier_pedagogique.js [dossier_captures]
const { chromium, devices } = require('playwright');
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
const { zipSync } = require('fflate');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337'; const D = process.argv[2] || null;
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const UID = { fondatrice: '00000000-0000-0000-0000-0000000000f0', assistante: '00000000-0000-0000-0000-0000000000e0', collaborateur: '00000000-0000-0000-0000-0000000000c0' };
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const cap = (p, nom) => D ? p.screenshot({ path: `${D}/${nom}.png`, fullPage: false }) : null;
const etat = () => fetch(MOCK + '/rest/v1/__atelier').then(r => r.json());
const attendre = ms => new Promise(r => setTimeout(r, ms));
async function pdf(pages, titre) {
  const d = await PDFDocument.create(); const f = await d.embedFont(StandardFonts.HelveticaBold);
  for (let i = 1; i <= pages; i++) { const p = d.addPage([595, 842]); p.drawRectangle({ x: 40, y: 40, width: 515, height: 762, borderColor: rgb(0.2, 0.3, 0.6), borderWidth: 4 }); p.drawText(`${titre} — fiche ${i}`, { x: 70, y: 760, size: 26, font: f, color: rgb(0.1, 0.13, 0.3) }); for (let k = 0; k < 8; k++) p.drawCircle({ x: 120 + (k % 4) * 110, y: 560 - Math.floor(k / 4) * 130, size: 38, color: rgb(0.95, 0.6, 0.1) }); }
  return Buffer.from(await d.save());
}
const contexte = async (b, qui, role, nav) => {
  const c = await b.newContext({ ...devices['iPhone 13'], permissions: ['clipboard-read', 'clipboard-write'] });
  await c.addInitScript(([u, tk, nav]) => {
    localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000));
    if (nav) localStorage.setItem('bellaia-nav', JSON.stringify({ 'f:fondatrice': { v: nav, t: Date.now() } }));
    if (u.role !== 'fondatrice') localStorage.setItem('bellaia_espace_' + u.id, 'assistante');   // « Mes espaces » : espace professionnel choisi
  }, [{ id: UID[qui], role, prenom: qui === 'fondatrice' ? 'Fondatrice' : 'Test' }, jwt(UID[qui]), nav]);
  return c;
};
const onglet = async (p, k) => { await p.locator(`[data-testid="onglet-${k}"]`).click(); await attendre(400); };

(async () => {
  const p3 = await pdf(3, 'MTP-L01-GS-01 Compter'), p1 = await pdf(1, 'Graphisme boucles MS'), p1b = await pdf(1, 'Sons CP lecture');
  const zip = Buffer.from(zipSync({ 'Lot/MTP-L01-GS-01.pdf': new Uint8Array(p3), 'Lot/graphisme-boucles-MS.pdf': new Uint8Array(p1b), 'Lot/outil.exe': new Uint8Array([1, 2, 3]), '../evasion.pdf': new Uint8Array(p1) }));
  const b = await chromium.launch();

  // ═══ 1. FONDATRICE ═══
  let c = await contexte(b, 'fondatrice', 'fondatrice', 'atelier_pedago'); let p = await c.newPage();
  const erreursJs = []; p.on('pageerror', e => erreursJs.push(String(e)));
  await p.goto(BASE + '/');
  let vu = await p.waitForSelector('[data-testid="atelier-pedagogique"]', { timeout: 90000 }).catch(() => null);
  if (!vu) { await p.getByText('Éditions', { exact: true }).first().tap().catch(() => {}); await p.getByText('Atelier pédagogique').first().tap().catch(() => {}); vu = await p.waitForSelector('[data-testid="atelier-pedagogique"]', { timeout: 60000 }).catch(() => null); }
  t('fondatrice : l\'atelier s\'ouvre (Éditions › Atelier pédagogique)', !!vu);
  await p.waitForSelector('[data-testid="compteurs-statuts"]');
  await cap(p, '01_fondatrice_tableau');
  let corps = await p.locator('body').innerText();
  t('tableau : 10 statuts du circuit affichés', ['Idée', 'À étudier', 'À produire', 'En cours', 'À corriger', 'À valider', 'Validé', 'Prêt à publier', 'Publié', 'Archivé'].every(s => corps.includes(s)));
  t('séparation : aucun contenu BSH dans l\'atelier', !/Contenu BSH|NE-DOIT-PAS/.test(corps));
  t('rappels : idée en retard et idée de demain', /en retard de 2 j/.test(corps) && /dans 1 j/.test(corps));
  t('doublons : 1 groupe signalé (même empreinte)', /DEMO-MATHS-GS-01\s+=\s+demo-maths-gs › DEMO-COPIE/.test(corps));
  t('collection incomplète : n° 06 manquant', /DEMO-MATHS-GS : il manque 06/.test(corps));
  t('pack proposé : GS · Mathématiques (5), sans prix', /Pack GS · Mathématiques \(5 ressources\)/.test(corps) && /aucun prix fixé/.test(corps));
  t('productions à réaliser listées (À produire, En cours, À corriger)', /Productions à réaliser \(3\)/.test(corps));
  await p.locator('[data-testid="productions"] button', { hasText: 'Copier la liste' }).click(); await attendre(300);
  const presse = await p.evaluate(() => navigator.clipboard.readText()).catch(() => '');
  t('liste des productions copiée (texte)', /Productions à réaliser — Bella'Studio Éditions/.test(presse) && /Affiche des sons complexes/.test(presse));

  // Import
  await onglet(p, 'importer');
  await p.fill('[data-testid="import-collection"]', 'bsh-edit-test');
  await p.setInputFiles('[data-testid="import-fichiers"]', { name: 'x.pdf', mimeType: 'application/pdf', buffer: p1 });
  await attendre(500); corps = await p.locator('body').innerText();
  t('import : collection BSH refusée dans l\'atelier jeunesse', /BSH Edit ou aux contenus adultes/.test(corps));
  await p.fill('[data-testid="import-collection"]', 'lot-recette');
  await p.setInputFiles('[data-testid="import-fichiers"]', [{ name: 'MTP-L01-GS-01.pdf', mimeType: 'application/pdf', buffer: p3 }, { name: 'lot01.zip', mimeType: 'application/zip', buffer: zip }, { name: 'photo-exemple.png', mimeType: 'image/png', buffer: await (async () => { const pg = await c.newPage(); await pg.setContent('<canvas id=c width=200 height=140></canvas><script>const x=c.getContext("2d");x.fillStyle="#3a7";x.fillRect(0,0,200,140);x.fillStyle="#fff";x.font="30px sans-serif";x.fillText("Exemple",30,80)</script>'); const s = await pg.locator('#c').screenshot(); await pg.close(); return s; })() }]);
  await p.waitForSelector('[data-testid="plan-import"]', { timeout: 60000 });
  await cap(p, '02_fondatrice_plan_import');
  corps = await p.locator('[data-testid="plan-import"]').innerText();
  // Attendu : PDF 3 p. (original + 3 pages) = 4 ; ZIP (archive) = 1 ; dans le ZIP : PDF 3 p. identique (4 doublons du lot) + PDF 1 p. = 1 ; PNG = 1 → 7
  t('plan : 7 fichiers à déposer dont 3 pages découpées', /7 fichier\(s\) à déposer/.test(corps) && /dont 3 page\(s\) découpée\(s\)/.test(corps));
  t('plan : doublons du lot détectés par empreinte (copie dans le ZIP)', /4 doublon\(s\) dans ce lot/.test(corps));
  t('plan : exécutable et chemin remontant refusés', /2 refusé\(s\)/.test(corps));
  t('plan : quota affiché (offre gratuite 1 Go)', /utilisés sur 1024,0 Mo/.test(corps));
  await p.locator('[data-testid="lancer-import"]').click();
  await p.waitForSelector('[data-testid="bilan-import"]', { timeout: 120000 });
  await cap(p, '03_fondatrice_bilan_import');
  corps = await p.locator('[data-testid="bilan-import"]').innerText();
  t('import : 7 fichiers déposés sans erreur', /^7 fichier\(s\) déposé\(s\)\./.test(corps.trim()));
  let e = await etat(); const lot = e.ress.filter(x => x.collection === 'lot-recette');
  const orig = lot.find(x => x.identifiant === 'MTP-L01-GS-01'); const pages = lot.filter(x => x.original_id === orig?.id);
  t('original conservé + 3 pages reliées à l\'original (numérotées)', !!orig && pages.length === 3 && pages.map(x => x.page).sort().join() === '1,2,3');
  t('archive ZIP conservée et fichiers extraits reliés à l\'archive', lot.some(x => x.identifiant === 'lot01' && lot.some(y => y.original_id === x.id)));
  t('miniatures créées (PDF via pdf.js, image) dans le dossier privé', lot.filter(x => x.apercu_chemin).length >= 6 && lot.every(x => !x.apercu_chemin || x.apercu_chemin.startsWith(UID.fondatrice + '/')));
  t('tous les dépôts au statut « À étudier », non publiés', lot.every(x => x.statut_production === 'a_etudier' && x.publication === 'brouillon'));
  t('classement certain par code (MTP-L01-GS → GS)', pages.every(x => x.niveau === 'GS'));
  t('fichiers stockés dans <uid fondatrice>/lot-recette/…', e.fichiers.filter(f => f.includes('/lot-recette/')).length === 7);
  // Reprise : mêmes fichiers → rien à redéposer
  await p.setInputFiles('[data-testid="import-fichiers"]', [{ name: 'MTP-L01-GS-01.pdf', mimeType: 'application/pdf', buffer: p3 }, { name: 'lot01.zip', mimeType: 'application/zip', buffer: zip }]);
  await p.waitForSelector('[data-testid="plan-import"]', { timeout: 60000 }); corps = await p.locator('[data-testid="plan-import"]').innerText();
  if (!/10 déjà/.test(corps)) console.log('   plan reprise :', corps.replace(/\n/g, ' | '));
  t('reprise : fichiers déjà déposés reconnus par empreinte, 0 à redéposer', /0 fichier\(s\) à déposer/.test(corps) && /10 déjà présent\(s\)/.test(corps));
  t('reprise : bouton d\'import désactivé', await p.locator('[data-testid="lancer-import"]').isDisabled());

  // Bibliothèque
  await onglet(p, 'bibliotheque');
  await p.selectOption('[data-testid="filtre-niveau"]', 'GS'); await attendre(300);
  corps = await p.locator('[data-testid="nb-resultats"]').innerText();
  t('filtre niveau GS : 3 pages importées + 7 fiches de démonstration', /^10 ressource/.test(corps));
  await p.fill('[data-testid="recherche"]', 'mtp p02'); await attendre(300);
  t('recherche : « mtp p02 » trouve la page 2', /^1 ressource/.test(await p.locator('[data-testid="nb-resultats"]').innerText()));
  await p.waitForFunction(() => [...document.querySelectorAll('[data-testid="carte-ressource"] img')].some(i => i.complete && i.naturalWidth > 0), null, { timeout: 30000 }).catch(() => {});
  t('miniature affichée (image réelle chargée par lien signé)', await p.evaluate(() => [...document.querySelectorAll('[data-testid="carte-ressource"] img')].some(i => i.complete && i.naturalWidth > 0)));
  await cap(p, '04_fondatrice_bibliotheque_filtre');
  await p.locator('[data-testid="carte-ressource"]').first().click(); await p.waitForSelector('[data-testid="fiche-ressource"]');
  const signes = []; c.on('request', r => { if (r.method() === 'GET' && /\/object\/sign\/editions-pedago\/.+token=/.test(r.url())) signes.push(r.url()); });
  const [popup] = await Promise.all([c.waitForEvent('page', { timeout: 15000 }).catch(() => null), p.locator('[data-testid="apercu"]').click()]);
  await attendre(2500);   // Chromium sans écran TÉLÉCHARGE un PDF au lieu de l'afficher : on vérifie la requête du lien signé
  t('aperçu : onglet ouvert pendant le geste puis chargement du lien signé temporaire (compatible Safari)', !!popup && signes.length >= 1);
  if (popup) await popup.close();
  await cap(p, '05_fondatrice_fiche');
  await p.locator('button', { hasText: '‹ Bibliothèque' }).click();
  await p.fill('[data-testid="recherche"]', ''); await p.selectOption('[data-testid="filtre-niveau"]', '');
  // Validation : conformité Mo Ti-Péyi obligatoire
  await p.fill('[data-testid="recherche"]', 'animaux foret'); await attendre(300);
  await p.locator('[data-testid="carte-ressource"]').first().click(); await p.waitForSelector('[data-testid="fiche-ressource"]');
  t('classement incertain soumis à confirmation (raisons affichées)', await p.locator('[data-testid="classement-a-confirmer"]').isVisible());
  await p.locator('[data-testid="vers-valide"]').click(); await attendre(500);
  corps = await p.locator('body').innerText();
  t('validation refusée tant que les règles Mo Ti-Péyi ne sont pas vérifiées', /Validation impossible : 5 règle\(s\)/.test(corps));
  for (const k of ['capitales', 'consigne', 'laicite', 'impression', 'droits']) { await p.locator(`[data-testid="regle-${k}"]`).click(); await attendre(450); }
  await p.selectOption('[data-testid="fiche-niveau"]', 'MS'); await p.locator('[data-testid="confirmer-classement"]').click(); await attendre(600);
  await cap(p, '06_fondatrice_conformite');
  await p.locator('[data-testid="vers-valide"]').click(); await attendre(700);
  e = await etat(); const guy = e.ress.find(x => x.identifiant === 'DEMO-GUY-01');
  t('règles cochées puis « Validé » accepté', guy.statut_production === 'valide' && guy.classement.conformite.droits === true);
  t('classement confirmé (niveau MS, plus « à confirmer »)', guy.niveau === 'MS' && guy.classement.a_valider === false);
  await p.locator('[data-testid="vers-a_corriger"]').click(); await attendre(400);
  t('« À corriger » exige le texte de la correction', /Écrivez la correction demandée/.test(await p.locator('body').innerText()));
  await p.fill('[data-testid="texte-correction"]', 'Remplacer la photo du jaguar par une illustration originale.');
  await p.locator('[data-testid="vers-a_corriger"]').click(); await attendre(700);
  e = await etat(); t('correction transmise (statut et note)', e.ress.find(x => x.identifiant === 'DEMO-GUY-01').statut_production === 'a_corriger' && /jaguar/.test(e.ress.find(x => x.identifiant === 'DEMO-GUY-01').note));
  await p.locator('[data-testid="dupliquer"]').click(); await attendre(900);
  e = await etat(); const cp = e.ress.find(x => x.identifiant === 'DEMO-GUY-01-copie-1');
  t('duplication : copie « En cours » reliée à la source', !!cp && cp.statut_production === 'en_cours' && cp.original_id === guy.id);
  await p.locator('button', { hasText: '‹ Bibliothèque' }).click();

  // Idées → mission
  await onglet(p, 'idees');
  await p.fill('[data-testid="idee-titre"]', 'Cahier des nombres avec les fruits péyi');
  await p.fill('[data-testid="idee-contenu"]', 'Une page par nombre, de 1 à 10.');
  await p.fill('[data-testid="idee-liens"]', 'https://www.instagram.com/p/exemple');
  await attendre(200);
  t('lien Instagram : avertissement « inspiration uniquement »', /Inspiration uniquement/.test(await p.locator('[data-testid="form-idee"]').innerText()));
  await p.locator('[data-testid="enregistrer-idee"]').click(); await attendre(900);
  e = await etat(); const ideeF = e.idees.find(x => x.titre === 'Cahier des nombres avec les fruits péyi');
  t('idée de la fondatrice enregistrée (source lien/texte, lien conservé)', !!ideeF && ideeF.liens[0] === 'https://www.instagram.com/p/exemple');
  const carteLoto = p.locator('[data-testid="carte-idee"]', { hasText: 'Loto des fruits de Guyane' });
  await carteLoto.locator('[data-testid="transformer-mission"]').click();
  await p.fill('[data-testid="mission-consignes"]', 'Créer 12 cartes recto, illustrations originales, lettres capitales.');
  await p.fill('[data-testid="mission-echeance"]', new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10));
  await p.selectOption('[data-testid="mission-assignee"]', UID.assistante);
  await cap(p, '07_fondatrice_idee_vers_mission');
  await p.locator('[data-testid="creer-mission"]').click(); await attendre(1200);
  e = await etat(); const mis = e.missions.find(x => /Loto des fruits/.test(x.titre)); const loto = e.idees.find(x => /Loto des fruits/.test(x.titre));
  t('mission créée (consignes, références, échéance, priorité, assignée)', !!mis && /12 cartes/.test(mis.details) && /pinterest/.test(mis.details) && mis.echeance && mis.priorite === 1 && mis.assigne_a === UID.assistante);
  t('idée passée à « À produire » et reliée à la mission', loto.statut === 'a_produire' && loto.mission_id === mis.id && loto.historique.length === 1);
  t('aucune erreur JavaScript (fondatrice)', erreursJs.length === 0); if (erreursJs.length) console.log(erreursJs.slice(0, 3));
  await c.close();

  // ═══ 2. ASSISTANTE ÉDITORIALE ═══
  c = await contexte(b, 'assistante', 'assistante'); p = await c.newPage(); const errA = []; p.on('pageerror', x => errA.push(String(x)));
  await p.goto(BASE + '/');
  vu = await p.waitForSelector('text=Atelier pédagogique', { timeout: 90000 }).catch(() => null);
  t('assistante : outil « Atelier pédagogique » dans son espace', !!vu);
  await p.getByText('Atelier pédagogique (idées, bibliothèque, import)').first().click();
  await p.waitForSelector('[data-testid="atelier-pedagogique"]', { timeout: 30000 });
  await cap(p, '08_assistante_tableau');
  corps = await p.locator('body').innerText();
  t('assistante : rôle affiché, sans packs commerciaux', /assistante éditoriale/.test(corps) && !/Packs commerciaux/.test(corps));
  t('assistante : séparation BSH respectée', !/Contenu BSH/.test(corps));
  await onglet(p, 'idees'); corps = await p.locator('body').innerText();
  t('assistante : voit ses idées, pas celles de la fondatrice', /Loto des fruits de Guyane/.test(corps) && !/Affiche des sons complexes/.test(corps) && !/Cahier des nombres/.test(corps));
  await p.fill('[data-testid="idee-titre"]', 'Jeu de mémoire des animaux');
  await p.setInputFiles('[data-testid="idee-fichiers"]', { name: 'capture.png', mimeType: 'image/png', buffer: Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex') });
  await p.locator('[data-testid="enregistrer-idee"]').click(); await attendre(1000);
  e = await etat(); const ideeA = e.idees.find(x => x.titre === 'Jeu de mémoire des animaux');
  t('assistante : idée avec photo enregistrée (source photo, fichier dans SON dossier)', !!ideeA && ideeA.source === 'photo' && ideeA.auteur === UID.assistante && ideeA.fichiers[0].chemin.startsWith(UID.assistante + '/idees/'));
  const carteA = p.locator('[data-testid="carte-idee"]', { hasText: 'Jeu de mémoire des animaux' });
  const boutons = await carteA.locator('button').allInnerTexts();
  t('assistante : seul « À étudier » proposé (Archivé, Validé… réservés)', boutons.some(x => /À étudier/.test(x)) && !boutons.some(x => /Archivé|Validé|Publié|mission/i.test(x)));
  await carteA.locator('[data-testid="idee-vers-a_etudier"]').click(); await attendre(700);
  e = await etat(); t('assistante : Idée → À étudier accepté', e.idees.find(x => x.titre === 'Jeu de mémoire des animaux').statut === 'a_etudier');
  await cap(p, '09_assistante_idees');
  // Bibliothèque : ses fiches modifiables, celles de la fondatrice en lecture seule
  await onglet(p, 'bibliotheque'); await p.fill('[data-testid="recherche"]', 'compter 14'); await attendre(300);
  await p.locator('[data-testid="carte-ressource"]').first().click(); await p.waitForSelector('[data-testid="fiche-ressource"]');
  const circ = await p.locator('[data-testid="circuit-fiche"]').innerText();
  t('assistante : sa fiche « En cours » → « À valider » seulement (transmission)', /À valider/.test(circ) && !/→ Validé|→ Publié/.test(circ));
  await p.locator('[data-testid="vers-a_valider"]').click(); await attendre(700);
  e = await etat(); t('assistante : travail transmis (À valider), publication toujours brouillon', e.ress.find(x => x.identifiant === 'DEMO-MATHS-GS-07').statut_production === 'a_valider' && e.ress.find(x => x.identifiant === 'DEMO-MATHS-GS-07').publication === 'brouillon');
  await p.locator('button', { hasText: '‹ Bibliothèque' }).click(); await p.fill('[data-testid="recherche"]', 'compter jusqu 2 demo'); await attendre(300);
  await p.locator('[data-testid="carte-ressource"]').first().click(); await p.waitForSelector('[data-testid="fiche-ressource"]');
  corps = await p.locator('[data-testid="fiche-ressource"]').innerText();
  t('assistante : fiche de la fondatrice en lecture seule', /Lecture seule/.test(corps) && await p.locator('[data-testid="fiche-titre"]').isDisabled());
  await p.locator('button', { hasText: '‹ Bibliothèque' }).click();
  // Import refusé dans une collection adulte ; import autorisé dans le dossier privé
  await onglet(p, 'importer'); await p.fill('[data-testid="import-collection"]', 'after dark');
  t('assistante : collection adulte refusée', /contenus adultes : refusée ici/.test(await p.locator('body').innerText()));
  await p.fill('[data-testid="import-collection"]', 'lot-assistante');
  await p.setInputFiles('[data-testid="import-fichiers"]', { name: 'sons-cp.pdf', mimeType: 'application/pdf', buffer: p1b });
  await p.waitForSelector('[data-testid="plan-import"]'); corps = await p.locator('[data-testid="plan-import"]').innerText();
  t('assistante : fichier déjà importé par la fondatrice reconnu (doublon, rien à déposer)', /0 fichier\(s\) à déposer/.test(corps) && /1 déjà présent/.test(corps));
  const pA = await pdf(2, 'Sons complexes CP assistante');
  await p.setInputFiles('[data-testid="import-fichiers"]', { name: 'sons-complexes-CP.pdf', mimeType: 'application/pdf', buffer: pA });
  await p.waitForFunction(() => /3 fichier\(s\) à déposer/.test(document.querySelector('[data-testid="plan-import"]')?.textContent || ''), null, { timeout: 30000 }).catch(() => {});
  await p.locator('[data-testid="lancer-import"]').click(); await p.waitForSelector('[data-testid="bilan-import"]', { timeout: 60000 });
  e = await etat(); const depA = e.ress.filter(x => x.collection === 'lot-assistante');
  t('assistante : original + 2 pages déposés à son nom, privés, « À étudier »', depA.length === 3 && depA.every(x => x.depose_par === UID.assistante && x.publication === 'brouillon' && x.statut_production === 'a_etudier') && e.fichiers.filter(f => f.startsWith(UID.assistante + '/lot-assistante/')).length === 3);
  t('assistante : niveau CP classé « probable » (à confirmer)', depA.filter(x => x.page).every(x => x.niveau === 'CP' && x.classement.a_valider === true));
  // Missions : corrections, écoute, Voice Studio
  await onglet(p, 'missions'); corps = await p.locator('body').innerText();
  t('assistante : corrections de la fondatrice visibles', /Corrections demandées/.test(corps) && /agrandir le lignage/.test(corps));
  t('assistante : mission créée par la fondatrice reçue avec consignes', /Éditions : Loto des fruits de Guyane/.test(corps));
  // Voix officielle de Bellaïa simulée (Chromium sans voix française) : le service central (O2) ne parle qu'avec elle.
  await p.evaluate(() => { window.__lu = []; window.speechSynthesis.getVoices = () => [{ name: 'Amélie', lang: 'fr-FR' }]; window.SpeechSynthesisUtterance = function (x) { this.text = x; }; window.speechSynthesis.speak = u => window.__lu.push(u.text); });
  await p.locator('[data-testid="ecouter-consignes"]').first().click();
  t('assistante : consignes lues à voix haute (synthèse de l\'appareil)', (await p.evaluate(() => window.__lu.join(' '))).includes('12 cartes'));
  await cap(p, '10_assistante_missions');
  await p.locator('[data-testid="ouvrir-voice-studio"]').click();
  t('assistante : Voice Studio ouvert depuis l\'atelier', !!(await p.waitForSelector('text=Voice Studio', { timeout: 30000 }).catch(() => null)));
  t('aucune erreur JavaScript (assistante)', errA.length === 0); if (errA.length) console.log(errA.slice(0, 3));
  await c.close();

  // ═══ 3. COLLABORATRICE SANS PERMISSION ÉDITIONS ═══
  c = await contexte(b, 'collaborateur', 'collaborateur'); p = await c.newPage();
  await p.goto(BASE + '/'); await p.waitForSelector('text=Mes missions', { timeout: 90000 }).catch(() => null); await attendre(1500);
  t('sans permission : l\'outil Atelier pédagogique n\'apparaît pas', !(await p.locator('body').innerText()).includes('Atelier pédagogique'));
  await c.close(); await b.close();
  console.log(`\nRÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
