// Bellaïa Documents — SIMULATEURS iPhone 13 et Pixel 7. Base simulée (page.route) : données fictives, rien n'est écrit en vrai.
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3160';
const SUPA = process.env.SUPA || 'http://localhost:54337';
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const DATA = {
  bellaia_emetteurs: [{ bu: 'GENERAL', raison_sociale: 'Bella Studio (fictif)', siret: '00000000000000', adresse: '1 rue Fictive', code_postal: '97300', ville: 'Cayenne', mention_tva: null }, { bu: 'BSH', raison_sociale: null, siret: null }],
  bellaia_organisations: [{ id: 'org-vd', nom_commercial: "Vil'Dor (fictif)", siret: '11111111111111', adresse: '2 rue Fictive' }],
  clients: [{ id: 'c1', nom: 'Fictif', prenom: 'Client', email: 'client@exemple.invalid', tel: null, adresse: '3 rue Fictive', ville: 'Kourou' }],
};
async function scenario(nom, appareil) {
  const b = await chromium.launch(); const p = await (await b.newContext({ ...appareil })).newPage();
  const erreurs = []; p.on('pageerror', e => erreurs.push(String(e)));
  const ecrits = []; let coupe = false;
  await p.route(SUPA + '/**', r => {
    const u = new URL(r.request().url()); const table = u.pathname.split('/').pop();
    if (u.pathname.endsWith('/rpc/mes_acces')) return r.fulfill({ status: 200, json: { fondatrice: true, roles: [], permissions: [], hote_bsh: false } });
    if (coupe) return r.abort('internetdisconnected');
    if (r.request().method() === 'POST') { ecrits.push({ table, corps: r.request().postDataJSON() }); return r.fulfill({ status: 201, json: [{ id: 'doc-1' }] }); }
    return r.fulfill({ status: 200, json: DATA[table] || [] });
  });
  const T = s => `[${nom}] ${s}`;
  await p.goto(BASE + '/apercu/documents'); await p.waitForSelector('[data-test="bellaia-documents"]', { timeout: 120000 });
  t(T('bibliothèque fusionnée : 53 modèles'), (await p.textContent('[data-test="doc-nb"]')).includes('53'));
  await p.fill('[data-test="doc-recherche"]', 'confidentialite'); await p.waitForTimeout(300);
  t(T('recherche sans accents'), /[2-9] modèle/.test(await p.textContent('[data-test="doc-nb"]')));
  await p.fill('[data-test="doc-recherche"]', ''); await p.selectOption('[data-test="doc-famille"]', 'recrutement'); await p.selectOption('[data-test="doc-pole"]', 'BSH');
  t(T('filtres famille + pôle'), (await p.textContent('[data-test="doc-nb"]')).includes('4'));
  await p.selectOption('[data-test="doc-famille"]', ''); await p.selectOption('[data-test="doc-pole"]', '');
  await p.click('[data-test="doc-vue-couverture"]');
  const cvt = await p.textContent('[data-test="doc-couverture"]');
  t(T('familles attendues : 41 couvertes sur 41, aucune « à rédiger », statut à vérifier rappelé'), cvt.includes('41 familles couvertes sur 41') && !cvt.includes('À rédiger') && cvt.includes('brouillon à vérifier'));
  await p.click('[data-test="doc-vue-bibliotheque"]'); await p.fill('[data-test="doc-recherche"]', 'retractation'); await p.waitForTimeout(300);
  t(T('nouveau modèle trouvé : formulaire de rétractation'), await p.isVisible('[data-test="doc-modele-BEL-23"]'));
  await p.fill('[data-test="doc-recherche"]', '');
  await p.click('[data-test="doc-vue-bibliotheque"]'); await p.click('[data-test="doc-modele-PACK-12"]'); await p.waitForSelector('[data-test="doc-generateur"]');
  await p.waitForTimeout(800);
  await p.selectOption('[data-test="doc-cible"]', 'bu:GENERAL'); await p.selectOption('[data-test="doc-client"]', 'c1');
  await p.fill('[data-test="doc-date"]', '2026-12-12'); await p.fill('[data-test="doc-montant"]', '450');
  const ap = (await p.textContent('[data-test="doc-apercu"]')).replace(/ | /g, ' ');
  t(T('préremplissage : entreprise, SIRET et adresse réels'), ap.includes('Bella Studio (fictif), SIRET 00000000000000, 1 rue Fictive 97300 Cayenne'));
  t(T('préremplissage : client, date, montant'), ap.includes('Client Fictif') && ap.includes('12/12/2026') && ap.includes('450,00 €'));
  t(T('mention TVA absente : signalée, non inventée'), (await p.textContent('[data-test="doc-manquants"]')).includes("mention TVA de l'entreprise"));
  t(T('finalisation bloquée (champs + validation juridique)'), (await p.textContent('[data-test="doc-blocage"]')).includes('validation juridique'));
  await p.selectOption('[data-test="doc-cible"]', 'org:org-vd');
  t(T("Vil'Dor : ses propres informations"), (await p.textContent('[data-test="doc-apercu"]')).includes('11111111111111') && !(await p.textContent('[data-test="doc-apercu"]')).includes('00000000000000'));
  await p.click('[data-test="doc-enregistrer"]'); await p.waitForSelector('[role="status"]');
  t(T('enregistrement : document + version 1'), ecrits.some(e => e.table === 'bellaia_documents' && e.corps.statut === 'brouillon') && ecrits.some(e => e.table === 'bellaia_document_versions' && e.corps.version === 1));
  const dl = p.waitForEvent('download'); await p.click('[data-test="doc-export-html"]'); const f = await dl;
  t(T('export HTML téléchargé'), /\.html$/.test(f.suggestedFilename()));
  t(T('bouton « Télécharger en Word (.docx) » présent'), (await p.textContent('[data-test="doc-export-docx"]')).includes('Word (.docx)'));
  const dlw = p.waitForEvent('download'); await p.click('[data-test="doc-export-docx"]'); const fw = await dlw;
  const octets = require('fs').readFileSync(await fw.path());
  t(T('export Word : fichier .docx téléchargé, archive ZIP valide'), /\.docx$/.test(fw.suggestedFilename()) && octets.slice(0, 4).toString('hex') === '504b0304' && octets.includes(Buffer.from('word/document.xml')));
  t(T("export Word : en-tête avec l'entreprise émettrice choisie (Vil'Dor)"), octets.includes(Buffer.from("Vil'Dor (fictif)")));
  const hb = await p.evaluate(() => { const e = document.querySelector('[data-test="doc-export-docx"]').getBoundingClientRect(); return { h: e.height, d: e.right <= window.innerWidth + 1 }; });
  t(T('bouton Word : cible tactile ≥ 44 px, dans l\'écran'), hb.h >= 44 && hb.d);
  t(T('aucun débordement horizontal'), !(await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)));
  // Coupure réseau : modèles toujours disponibles, données manquantes signalées
  coupe = true; await p.reload(); await p.waitForSelector('[data-test="bellaia-documents"]', { timeout: 60000 }).catch(() => {});
  if (await p.isVisible('[data-test="doc-modele-PACK-01"]')) { await p.click('[data-test="doc-modele-PACK-01"]'); await p.waitForTimeout(1500); }
  t(T('coupure réseau : modèles disponibles et avertissement affiché'), await p.isVisible('text=n\'ont pas pu être lues'));
  t(T('aucune erreur JavaScript'), erreurs.length === 0); if (erreurs.length) console.log(erreurs.slice(0, 3));
  await b.close();
}
(async () => { await scenario('iPhone 13', devices['iPhone 13']); await scenario('Pixel 7', devices['Pixel 7']); console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1); })().catch(e => { console.error(e); process.exit(1); });
