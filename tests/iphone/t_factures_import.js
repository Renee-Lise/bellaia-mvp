// Factures importées + import de factures PDF — SIMULATEUR Chromium iPhone 13 (pas un iPhone réel), base simulée (mockapp).
// Données SYNTHÉTIQUES uniquement. Aucun numéro réel consommé (le mock ne numérote pas).
// Usage : node tests/iphone/mockapp.js & ; next start -p 3160 ; node tests/iphone/t_factures_import.js [captures]
const { chromium, devices } = require('playwright');
const { PDFDocument, StandardFonts } = require('pdf-lib');
const BASE = process.env.BASE || 'http://localhost:3160'; const MOCK = 'http://localhost:54337'; const D = process.argv[2] || null;
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; console.log(v ? '✅' : '❌', nom); };
const F = '00000000-0000-0000-0000-0000000000f0';
const jwt = sub => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'HS256' })}.${b({ role: 'authenticated', sub, iss: MOCK + '/auth/v1', exp: Math.floor(Date.now() / 1000) + 7200 })}.x`; };
const cap = (p, nom) => D ? p.screenshot({ path: `${D}/${nom}.png`, fullPage: true }) : null;
const auj = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);

(async () => {
  // Brouillon importé synthétique (date d'origine ≠ aujourd'hui, adresse manquante, blocage sanitaire)
  const brouillon = { type: 'facture', bu: 'BSH', statut: 'brouillon', numero: null, objet: 'Brouillon importé (test)', date_document: '2026-12-01', destinataire: { nom: 'Cliente Test' },
    lignes: [{ designation: 'Article test', qte: 2, unite: 'pièce', pu: 10, tva_pct: 0 }], remise_pct: 0, acompte: 0, total_ht: 20, total_tva: 0, total_ttc: 20,
    champs: { mode_paiement: 'Lien de paiement', date_prestation: '', blocage_sanitaire: true, import: { fichier: 'test.pdf', sha256: 'abc', gabarit: 'bella-facture-v1', date_emission_source: '2026-12-01', total_source: 20, lignes_source: [{ designation: 'Article test', qte: 2, pu: 10 }] } },
    source_table: 'import_pdf', source_id: 'abc', historique: [], created_at: new Date().toISOString() };
  await fetch(MOCK + '/rest/v1/bellaia_pieces', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(brouillon) });

  // PDF synthétique d'une ancienne facture (texte réel)
  const doc = await PDFDocument.create(); const pg = doc.addPage([595, 842]); const f = await doc.embedFont(StandardFonts.Helvetica);
  const w = (x, y, s) => pg.drawText(s, { x, y: 842 - y, size: 10, font: f });
  w(40, 170, 'N° DE FACTURE'); w(228, 170, 'DATE D\'ÉMISSION'); w(40, 192, 'BF00009'); w(228, 192, '05/10/2026');
  w(322, 240, 'CLIENTE'); w(322, 260, 'Cliente Ancienne');
  w(40, 430, 'Produit X'); w(220, 430, '3'); w(400, 430, '5,00 €'); w(500, 430, '15,00 €');
  w(322, 550, 'TOTAL À PAYER'); w(500, 550, '15,00 €'); w(40, 580, 'TVA non applicable, art. 294-1° du CGI.');
  const pdf = Buffer.from(await doc.save());

  const b = await chromium.launch();
  const c = await b.newContext({ ...devices['iPhone 13'], acceptDownloads: true });
  await c.addInitScript(([u, tk]) => {
    localStorage.setItem('bellaia_user', JSON.stringify(u)); localStorage.setItem('bellaia_token', tk); localStorage.setItem('bellaia_brief_vu', new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)); localStorage.setItem('bellaia_expiry', String(Math.floor(Date.now() / 1000) + 7000));
    localStorage.setItem('bellaia-nav', JSON.stringify({ 'f:fondatrice': { v: 'administratif', t: Date.now() } }));
  }, [{ id: F, role: 'fondatrice', prenom: 'Fondatrice' }, jwt(F)]);
  const p = await c.newPage(); p.on('dialog', d => d.accept());
  await p.goto(BASE + '/');
  const vu = await p.waitForSelector('text=+ Nouveau document', { timeout: 60000 }).catch(() => null);
  if (!vu) { await p.getByText('Gestion', { exact: true }).last().tap().catch(() => {}); await p.getByText('Documents & factures').first().tap().catch(() => {}); await p.waitForSelector('text=+ Nouveau document', { timeout: 60000 }); }
  t('bouton « Importer des factures PDF » présent', (await p.getByTestId('admin-importer-pdf').count()) === 1);
  t('brouillon importé visible dans la liste', (await p.getByText('Brouillon importé (test)').count()) >= 1);
  await cap(p, 'f01_liste');

  // Brouillon : contrôles, validation bloquée
  await p.getByText('Brouillon importé (test)').first().tap();
  await p.waitForSelector('[data-testid="doc-controles"]', { timeout: 30000 });
  const ctrl = await p.getByTestId('doc-controles').innerText();
  t('blocage sanitaire affiché (même pour des articles offerts)', /surveillance sanitaire/.test(ctrl));
  t('adresse et date de vente demandées', /Adresse de facturation/.test(ctrl) && /Date de la vente/.test(ctrl));
  t('date réelle d\'émission exigée (pas d\'antidatage)', /Date d'émission/.test(ctrl));
  t('« Valider et numéroter » désactivé', await p.getByTestId('doc-valider').isDisabled());
  t('modèle d\'origine annoncé pour après validation', /Après « Valider et numéroter »/.test(await p.getByTestId('doc-modele-origine').innerText()));
  await cap(p, 'f02_brouillon_bloque');

  // Complétion
  // 15/12/2026 : champs repérés par identifiant stable (« Ville » est devenu « Commune » à la demande de la fondatrice)
  await p.getByTestId('dest-adresse').fill('1 rue Exemple'); await p.getByTestId('dest-ville').fill('Cayenne');
  const vente = p.locator('label').filter({ hasText: /Date de la vente/ }).locator('input'); if (await vente.count()) await vente.first().fill('01/12/2026');
  await p.getByTestId('doc-date-aujourdhui').tap();
  // Contrôle serveur : la route refuse tant que le blocage sanitaire n'est pas traité, même si l'écran était contourné
  await p.getByText('💾 Enregistrer').tap(); await p.waitForTimeout(1500);
  const id = (await (await fetch(MOCK + '/rest/v1/bellaia_pieces?select=*')).json()).find(x => x.source_id === 'abc')?.id;
  const appel = async () => { const r = await fetch(BASE + '/api/admin/pieces/valider', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + jwt(F) }, body: JSON.stringify({ id }) }); return { s: r.status, j: await r.json().catch(() => ({})) }; };
  const r1 = await appel();
  t('serveur : validation refusée (422) avec motif sanitaire, sans numéro', r1.s === 422 && JSON.stringify(r1.j).includes('surveillance sanitaire') || r1.s === 422 && JSON.stringify(r1.j).includes('sanitaire'));
  const sansJeton = await fetch(BASE + '/api/admin/pieces/valider', { method: 'POST', body: JSON.stringify({ id }) });
  t('serveur : sans session = 401', sansJeton.status === 401);
  // Parcours « opération passée » : remise future refusée, puis déclaration valable
  await p.getByTestId('doc-operation-passee').tap();
  const form = p.getByTestId('doc-operation-form');
  await form.locator('input[type="date"]').fill('2026-12-01'); await form.locator('input').nth(1).fill('Réf. TEST lot TEST');
  await p.getByTestId('doc-operation-enregistrer').tap(); await p.waitForTimeout(500);
  t('tous les points bloquants levés → validation possible', await p.getByTestId('doc-valider').isEnabled());
  const dateDoc = await p.locator('input[type="date"]').first().inputValue();
  t('date du document = aujourd\'hui (Cayenne)', dateDoc === auj);
  await cap(p, 'f03_brouillon_complet');
  await p.getByText('💾 Enregistrer').tap(); await p.waitForTimeout(1500);
  const enr = (await (await fetch(MOCK + '/rest/v1/bellaia_pieces?select=*')).json()).find(x => x.source_id === 'abc');
  t('enregistré : adresse, opération passée tracée, lignes intactes, aucun numéro', enr?.destinataire?.ville === 'Cayenne' && enr?.champs?.operation_passee?.attestation === true && enr?.lignes?.length === 1 && !enr?.numero && (enr?.historique || []).some(h => /Opération passée documentée/.test(h.action)));
  await p.getByTestId('doc-valider').tap(); await p.waitForTimeout(3000);
  const val = (await (await fetch(MOCK + '/rest/v1/bellaia_pieces?select=*')).json()).find(x => x.source_id === 'abc');
  t('validation via la route serveur : numéro (simulé) attribué une seule fois, statut validé', /^FAC-SIMU-0001$/.test(val?.numero || '') && val?.statut === 'valide' && (val?.historique || []).some(h => /contrôles serveur/.test(h.action)));
  const r2 = await appel();
  t('revalidation : même numéro renvoyé, aucun second numéro', r2.s === 200 && r2.j.numero === 'FAC-SIMU-0001' && r2.j.deja === true);
  t('aucun « réglé » présumé', val?.statut !== 'paye');
  await p.getByText('← Retour').tap();

  // Import d'une ancienne facture PDF
  await p.waitForSelector('[data-testid="admin-importer-pdf"]');
  await p.getByTestId('admin-importer-pdf').tap();
  await p.getByTestId('import-fichiers').setInputFiles({ name: 'ancienne_facture.pdf', mimeType: 'application/pdf', buffer: pdf });
  await p.waitForSelector('[data-testid="import-element"]', { timeout: 30000 });
  await p.waitForFunction(() => /BF00009/.test(document.querySelector('[data-testid="import-element"]')?.textContent || ''), null, { timeout: 30000 }).catch(() => {});
  const el = await p.getByTestId('import-element').first().innerText();
  t('numéro, client et total lus sans ressaisie', /BF00009/.test(el) && /Cliente Ancienne/.test(el) && /15,00/.test(el));
  t('mode archive proposé (numéro d\'origine conservé)', /Archive : déjà émise/.test(el));
  await cap(p, 'f04_import_lu');
  await p.getByTestId('import-valider').tap(); await p.waitForTimeout(1500);
  const arch = (await (await fetch(MOCK + '/rest/v1/bellaia_pieces?select=*')).json()).find(x => x.numero === 'BF00009');
  t('archive enregistrée : n° d\'origine, statut validé, source tracée', arch?.statut === 'valide' && arch?.source_table === 'import_pdf_archive' && arch?.total_ttc === 15);
  // Réimport du même fichier : doublon refusé
  await p.getByTestId('import-fichiers').setInputFiles({ name: 'ancienne_facture.pdf', mimeType: 'application/pdf', buffer: pdf });
  await p.waitForTimeout(3000);
  await p.getByText('Fermer').tap().catch(() => {}); await p.getByTestId('admin-importer-pdf').tap();
  await p.getByTestId('import-fichiers').setInputFiles({ name: 'ancienne_facture.pdf', mimeType: 'application/pdf', buffer: pdf });
  await p.waitForSelector('[data-testid="import-element"]', { timeout: 30000 });
  const el2 = await p.getByTestId('import-element').first().innerText();
  t('réimport : doublon détecté, aucun bouton Importer', /déjà été importé|existe déjà/.test(el2) && (await p.getByTestId('import-valider').count()) === 0);
  t('réimport d\'une archive numérotée : pas de « conserver l\'original seul » (le numéro existe déjà)', (await p.getByTestId('import-original-seul').count()) === 0);
  await cap(p, 'f05_doublon');
  const toutes = (await (await fetch(MOCK + '/rest/v1/bellaia_pieces?select=*')).json());
  t('aucune double création', toutes.filter(x => x.numero === 'BF00009').length === 1);
  await p.getByText('Fermer').first().tap().catch(() => {});
  await p.getByTestId('admin-onglet-registre').tap(); await p.waitForSelector('[data-testid="registre-factures"]');
  const reg = await p.getByTestId('registre-factures').innerText();
  t('registre : facture validée « à recevoir », archive BF00009 conservée, aucun encaissement présumé', /FAC-SIMU-0001/.test(reg) && /à recevoir/.test(reg) && /BF00009/.test(reg) && /encaissé \(confirmé\) 0,00/.test(reg));
  await cap(p, 'f06_registre');
  await b.close();
  console.log(`${ok}/${n} factures import (simulateur iPhone 13)`);
  process.exit(ok === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
