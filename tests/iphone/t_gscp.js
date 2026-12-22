// Mon grand cahier GS-CP — Accueil → Création → Pédagogie GS-CP. SIMULATEUR Chromium iPhone 13 (pas un iPhone réel).
// Routes /api/pedago/gscp* simulées par page.route avec des données SYNTHÉTIQUES (aucun contenu du cahier dans le dépôt).
// Le simulateur vérifie aussi que le navigateur ne reçoit et n'affiche jamais de corrigé.
const { chromium, devices } = require('playwright'); const path = require('path');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337';
const CAP = path.join(__dirname, '../../docs/editions/gscp/captures'); require('fs').mkdirSync(CAP, { recursive: true });
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const uid = k => `00000000-0000-4000-8000-${String(k).padStart(12, '0')}`;
// Fiches synthétiques (mêmes formes que l'import réel : liste blanche, aucun corrigé).
const FICHES = [
  { id: '001', ref: uid(1), niveau: 'GS', titre: 'Essai lettres', domaine_editorial: 'Alphabet', domaines: ['alphabet'], competence: null, ordre: 1, pdf_page: 5, statut: 'brouillon', version: 1, controle: [],
    exercices: [{ id: uid(11), numero: 1, type: 'selection', consigne: 'Entoure les lettres X.', mode: 'interactif', donnees: [['X', 'Y'], ['Y', 'X']] },
      { id: uid(12), numero: 2, type: 'ecriture', consigne: 'Écris la lettre X.', mode: 'observation', donnees: null }] },
  { id: '002', ref: uid(2), niveau: 'CP', titre: 'Essai calcul', domaine_editorial: 'Mathématiques • Nombres et calcul', domaines: ['calcul'], competence: 'Calculer avec des petits nombres', ordre: 2, pdf_page: 6, statut: 'valide', version: 1, controle: [],
    exercices: [{ id: uid(21), numero: 1, type: 'calcul', consigne: 'Calcule.', mode: 'interactif', donnees: [[1, 1, '+'], [3, 1, '−']] },
      { id: uid(22), numero: 2, type: 'dictee_mots', consigne: 'Écoute les mots dictés et écris-les.', mode: 'adulte', donnees: { nombre: 2 } }] },
  { id: '003', ref: uid(3), niveau: 'GS-CP', titre: 'Essai syllabes', domaine_editorial: 'Phonologie • Combinatoire', domaines: ['phonologie', 'lecture'], competence: null, ordre: 3, pdf_page: 7, statut: 'brouillon', version: 1, controle: [],
    exercices: [{ id: uid(31), numero: 1, type: 'ordre_syllabes', consigne: 'Remets les morceaux dans l\'ordre.', mode: 'interactif', donnees: [['ba', 'ca']] }] },
];
const CORRIGES = { [uid(11)]: [1, 4], [uid(21)]: [2, 2], [uid(31)]: ['caba'] }; // côté « serveur simulé » uniquement
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(([u, tk]) => { localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000)); localStorage.setItem('bellaia_brief_vu', new Date().toISOString().slice(0, 10)); }, [{ id: F, role: 'fondatrice', prenom: 'Renée-Lise' }, jwt(F)]);
  const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(String(e))); const T = s => p.locator(`[data-test="${s}"]`);
  const recus = []; const patchs = []; let verifs = 0;
  await p.route('**/api/pedago/gscp/verifier', async r => { verifs++; const { exercice, reponse } = JSON.parse(r.request().postData() || '{}');
    const cor = CORRIGES[exercice]; let res = null;
    if (Array.isArray(cor) && typeof cor[0] === 'number' && exercice === uid(11)) res = [JSON.stringify([...(reponse || [])].sort()) === JSON.stringify(cor)];
    else if (cor) res = cor.map((v, i) => String((reponse || [])[i]) === String(v));
    const corps = { resultat: res, etat: res && res.every(Boolean) ? 'reussi' : res ? 'a_revoir' : 'observe' }; recus.push(JSON.stringify(corps)); r.fulfill({ json: corps }); });
  await p.route('**/api/pedago/gscp/fichier**', r => r.fulfill({ status: 404, json: { error: 'Fichier pas encore déposé sur ce serveur.' } }));
  await p.route('**/api/pedago/gscp', async r => {
    if (r.request().method() === 'PATCH') { patchs.push(JSON.parse(r.request().postData() || '{}')); return r.fulfill({ json: { fiche: {} } }); }
    const corps = { collection: { id: 'bellastudio-gscp-v1', statut: 'brouillon' }, fondatrice: true, fiches: FICHES }; recus.push(JSON.stringify(corps)); r.fulfill({ json: corps }); });
  await p.goto(BASE + '/'); await p.waitForSelector('[data-test="coque-signature"]', { timeout: 90000 }); await p.waitForTimeout(1200);
  if (await T('brief').count()) { const f = p.locator('[data-test="brief-fermer"]'); if (await f.count()) await f.first().click(); }
  await T('sig-espace-creation').click(); await T('sig-lien-cahier_gscp').first().click();
  await p.waitForSelector('[data-test="gscp"]', { timeout: 30000 }); await p.waitForTimeout(800);
  t('chemin Accueil → Création → Pédagogie GS-CP', await T('gscp').count() === 1);
  t('fondatrice : vue Atelier et aperçu privé (rien de visible pour les autres avant publication)', await T('gscp-vue-atelier').count() === 1 && /Rien n'est visible des autres comptes/.test(await T('gscp-apercu').innerText()));
  t('fondatrice : ouverture sur la vue Atelier (statuts visibles)', await T('gscp-vue-atelier').getAttribute('aria-selected') === 'true');
  t('3 fiches listées', await p.locator('[data-test^="gscp-fiche-"]').count() === 3);
  // Vue Famille : seulement les fiches PUBLIÉES (ici 0) ; aperçu des brouillons explicite pour la fondatrice
  await T('gscp-vue-famille').click(); await p.waitForTimeout(300);
  t('vue Famille : brouillons non présentés comme publiés (0 fiche, « Aucune fiche publiée »)', await p.locator('[data-test^="gscp-fiche-"]').count() === 0 && await T('gscp-vide').count() === 1);
  await T('gscp-apercu-brouillons').locator('input').check(); await p.waitForTimeout(300);
  t('aperçu des brouillons : 3 fiches marquées « aperçu, non visible des familles »', await p.locator('[data-test^="gscp-fiche-"]').count() === 3 && /non visible des familles/.test(await p.locator('[data-test="gscp-fiche-001"]').innerText()));
  await T('gscp-apercu-brouillons').locator('input').uncheck(); await T('gscp-vue-atelier').click(); await p.waitForTimeout(300);
  t('aucun débordement horizontal sur iPhone', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  await p.screenshot({ path: path.join(CAP, 'gscp_atelier.png') });
  await T('gscp-filtre-niveau').selectOption('CP'); await p.waitForTimeout(200);
  t('filtre par niveau (CP : 1 fiche)', await p.locator('[data-test^="gscp-fiche-"]').count() === 1);
  await T('gscp-filtre-niveau').selectOption(''); await T('gscp-filtre-domaine').selectOption('phonologie'); await p.waitForTimeout(200);
  t('filtre par domaine (phonologie : 1 fiche)', await p.locator('[data-test^="gscp-fiche-"]').count() === 1);
  await T('gscp-filtre-domaine').selectOption(''); await T('gscp-recherche').fill('calcul'); await p.waitForTimeout(200);
  t('recherche', await p.locator('[data-test^="gscp-fiche-"]').count() === 1);
  await T('gscp-recherche').fill('');
  await p.locator('[data-test="gscp-fiche-002"] button[aria-label="Ajouter aux favoris"]').click(); await T('gscp-favoris').click(); await p.waitForTimeout(200);
  t('favoris', await p.locator('[data-test^="gscp-fiche-"]').count() === 1); await T('gscp-favoris').click();
  await T('gscp-pdf-complet').click(); await p.waitForTimeout(400);
  t('PDF absent du serveur : message honnête (aucun faux téléchargement)', /pas encore déposé/.test(await T('gscp-message').innerText()));
  await p.locator('[data-test="gscp-fiche-001"] button').first().click(); await p.waitForSelector('[data-test="gscp-detail"]');
  t('fiche : compétence à renseigner avant publication', /à renseigner/.test(await T('gscp-competence').innerText()));
  t('circuit : brouillon → « à contrôler » ou archive ; pas de publication directe', await T('gscp-statut-a_controler').count() === 1 && await T('gscp-statut-publie').count() === 0);
  await T('gscp-statut-a_controler').click(); await p.waitForTimeout(300);
  t('changement de statut envoyé au serveur', patchs.some(x => x.id === '001' && x.statut === 'a_controler'));
  await p.screenshot({ path: path.join(CAP, 'gscp_fiche.png') });
  // Vue enfant (depuis la liste : toutes les fiches filtrées, une activité à la fois ; depuis une fiche : ses activités)
  await p.getByRole('button', { name: '← Retour à la liste' }).click();
  await T('gscp-vue-enfant').click(); await p.waitForTimeout(300);
  t('vue Enfant : aucune fiche en brouillon sans aperçu explicite', await T('gscp-enfant').count() === 0);
  await T('gscp-apercu-brouillons').locator('input').check(); await p.waitForSelector('[data-test="gscp-enfant"]');
  t('enfant : une activité à la fois, consigne en grand, bouton d\'écoute', await T('gscp-consigne').count() === 1 && await T('gscp-ecouter').count() === 1);
  await T('gscp-case-2').click(); await T('gscp-valider').click(); await p.waitForTimeout(300);
  t('enfant : réponse incomplète → encouragement, sans la solution', /réessaie|Presque/.test(await T('gscp-retour').innerText()) && !/[1-4],\s*[1-4]/.test(await T('gscp-retour').innerText()));
  await T('gscp-case-2').click(); await T('gscp-case-1').click(); await T('gscp-case-4').click(); await T('gscp-valider').click(); await p.waitForTimeout(300);
  t('enfant : réponse juste → « Bravo »', /Bravo/.test(await T('gscp-retour').innerText()));
  await p.screenshot({ path: path.join(CAP, 'gscp_enfant.png') });
  await T('gscp-suivant').click(); await p.waitForTimeout(200);
  t('écriture : observée par l\'adulte (pas de correction automatique)', /l'adulte regarde/.test(await T('gscp-hors-ecran').innerText()));
  await T('gscp-suivant').click(); await T('gscp-saisie-0').fill('2'); await T('gscp-saisie-1').fill('3'); await T('gscp-valider').click(); await p.waitForTimeout(300);
  t('calcul : « 1 sur 2 », sans donner la bonne réponse', /1 sur 2/.test(await T('gscp-retour').innerText()));
  await T('gscp-suivant').click(); await p.waitForTimeout(200);
  t('dictée : faite avec l\'adulte (liste jamais envoyée au navigateur)', /avec l'adulte/.test(await T('gscp-hors-ecran').innerText()));
  t('cibles tactiles d\'au moins 44 px', await p.evaluate(() => [...document.querySelectorAll('[data-test="gscp-enfant"] button')].every(x => x.getBoundingClientRect().height >= 44)));
  t('aucun corrigé reçu ni affiché dans le navigateur', !recus.some(x => /corrige|liste_adulte|caba/.test(x)) && !/caba/.test(await p.content()));
  t('vérification faite par le serveur', verifs >= 3);
  t('aucune erreur JavaScript', err.length === 0); if (err.length) console.log(err.slice(0, 3));
  await b.close();
  console.log(`cahier GS-CP (simulateur iPhone 13) : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
