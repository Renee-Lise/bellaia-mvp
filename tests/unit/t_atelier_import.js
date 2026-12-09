// Atelier pédagogique : import (archives sûres, découpage PDF, empreintes, plan, versions, reprise). node tests/unit/t_atelier_import.js
const { charger } = require('./charger_ts');
const L = charger(__dirname + '/../../src/modules/editions/atelier/importLib.ts');
const { zipSync } = require('fflate');
const { PDFDocument, StandardFonts } = require('pdf-lib');
let ok = 0, ko = 0;
const t = (nom, c) => { if (c) ok++; else { ko++; console.log('ÉCHEC :', nom); } };

async function pdf(pages, texte = 'Fiche') {
  const d = await PDFDocument.create(); const f = await d.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= pages; i++) d.addPage([595, 842]).drawText(`${texte} ${i}`, { x: 50, y: 780, size: 24, font: f });
  return d.save();
}
(async () => {
  const p3 = await pdf(3, 'MTP GS'), p1 = await pdf(1, 'Seule');
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
  // 1. Contrôle des fichiers déposés
  t('pdf accepté', L.controlerFichier('a.pdf', p1) === null);
  t('faux pdf refusé', /n'est pas un PDF/.test(L.controlerFichier('a.pdf', new Uint8Array([1, 2, 3, 4, 5]))));
  t('exécutable refusé', /non accepté/.test(L.controlerFichier('a.exe', p1)));
  t('faux zip refusé', /n'est pas une archive/.test(L.controlerFichier('a.zip', p1)));
  t('type Word', L.typeDe('x.docx').includes('wordprocessingml'));

  // 2. Archive : extraction sûre
  const zip = zipSync({
    'Lot01/MTP-L01-GS-01.pdf': p3, 'Lot01/MTP-L01-GS-02.pdf': p1, 'Lot01/image.png': png, 'Lot01/copie.pdf': p1,
    '../evasion.pdf': p1, 'Lot01/script.exe': p1, '__MACOSX/Lot01/._x.pdf': p1, 'Lot01/.cache.pdf': p1, 'Lot01/faux.pdf': new Uint8Array([9, 9, 9, 9, 9]),
  });
  const a = L.developperArchive(zip, 'lot01.zip');
  t('4 fichiers acceptés', a.elements.length === 4);
  t('ordre naturel', a.elements.map(e => e.nom).join() === 'copie.pdf,image.png,MTP-L01-GS-01.pdf,MTP-L01-GS-02.pdf');
  t('chemin remontant refusé', a.ignores.some(x => x.chemin === '../evasion.pdf'));
  t('exécutable refusé', a.ignores.some(x => x.chemin.endsWith('script.exe')));
  t('__MACOSX refusé', a.ignores.some(x => x.chemin.startsWith('__MACOSX')));
  t('fichier caché refusé', a.ignores.some(x => x.chemin.endsWith('.cache.pdf')));
  t('faux PDF dans l\'archive refusé', a.ignores.some(x => x.chemin.endsWith('faux.pdf') && /n'est pas un PDF/.test(x.raison)));
  t('parent = archive', a.elements.every(e => e.parent === 'lot01.zip'));
  // « Bombe » : 60 Mo de zéros compressés en quelques Ko, refusés AVANT décompression
  const bombe = zipSync({ 'grosse.pdf': new Uint8Array(60 * 1024 ** 2) }, { level: 9 });
  t('bombe compacte', bombe.length < 1024 ** 2);
  const b = L.developperArchive(bombe, 'bombe.zip');
  t('bombe refusée', b.elements.length === 0 && /50 Mo/.test(b.ignores[0].raison));
  const illisible = L.developperArchive(new Uint8Array([0x50, 0x4b, 3, 4, 0, 0, 0]), 'x.zip');
  t('archive illisible signalée', illisible.elements.length === 0 && /illisible/.test(illisible.ignores[0].raison));

  // 3. Découpage PDF
  const d = await L.decouperPdf(p3, 'MTP-L01-GS-01.pdf');
  t('3 pages', d.total === 3 && d.pages.length === 3);
  t('noms des pages', d.pages.map(p => p.nom).join() === 'mtp-l01-gs-01-p01.pdf,mtp-l01-gs-01-p02.pdf,mtp-l01-gs-01-p03.pdf');
  const relu = await PDFDocument.load(d.pages[1].octets);
  t('page extraite = 1 page', relu.getPageCount() === 1);
  t('rôle et numéro', d.pages[2].role === 'page' && d.pages[2].page === 3 && d.pages[2].parent === 'MTP-L01-GS-01.pdf');
  const d2 = await L.decouperPdf(p3, 'MTP-L01-GS-01.pdf');
  t('découpage déterministe : même page = même empreinte (reprise)', (await L.empreinte(d.pages[1].octets)) === (await L.empreinte(d2.pages[1].octets)));
  t('pdf d\'une page non découpé', (await L.decouperPdf(p1, 'x.pdf')).pages.length === 0);
  t('pdf illisible : original conservé', /original est conservé/.test((await L.decouperPdf(new Uint8Array([0x25, 0x50, 0x44, 0x46, 1, 2]), 'x.pdf')).erreur || ''));

  // 4. Empreintes et plan
  for (const e of a.elements) e.sha256 = await L.empreinte(e.octets);
  t('empreinte sha256 hexadécimale', /^[0-9a-f]{64}$/.test(a.elements[0].sha256));
  t('copie identique = même empreinte', a.elements.find(e => e.nom === 'copie.pdf').sha256 === a.elements.find(e => e.nom === 'MTP-L01-GS-02.pdf').sha256);
  const deja = new Map([[a.elements.find(e => e.nom === 'image.png').sha256, 'image']]);
  const plan = L.planifier(a.elements, deja, new Set(['Lot01-MTP-L01-GS-01']), 0);
  t('déjà présent sauté (reprise)', plan.dejaPresents.length === 1 && plan.dejaPresents[0].nom === 'image.png');
  t('doublon du lot signalé', plan.doublonsLot.length === 1);
  t('2 à déposer', plan.aDeposer.length === 2);
  const v = plan.aDeposer.find(e => e.nom === 'MTP-L01-GS-01.pdf');
  t('nouvelle version -v2', v.identifiant === 'Lot01-MTP-L01-GS-01-v2' && v.version === '2');
  t('classement certain par code', v.classement.niveau === 'GS' && v.classement.confiance.niveau === 'certain');
  t('octets comptés', plan.octets === p3.length + p1.length);
  t('quota correct', plan.quota.ok && !plan.quota.alerte);
  const plein = L.planifier(a.elements, new Map(), new Set(), 1024 ** 3 - 10);
  t('quota dépassé : refus', !plein.quota.ok && /Import refusé/.test(plein.quota.message));
  t('sans empreinte refusé', L.planifier([{ nom: 'x', chemin: 'x', octets: p1, type: 'application/pdf', role: 'fichier' }], new Map(), new Set(), 0).refuses.length === 1);
  t('versionLibre v3', L.versionLibre('a', new Set(['a', 'a-v2'])).identifiant === 'a-v3');
  t('identifiant sûr', L.identifiantDe('Fiche n°3 : école.pdf') === 'Fiche-n-3-ecole');

  // 5. Stockage privé, séparation, reprise
  const c = L.cheminStockage('uid-1', 'Mo Ti-Péyi GS', 'abcdef0123456789', 'Fiche été (1).pdf');
  t('chemin dans le dossier de la personne', c === 'uid-1/mo-ti-peyi-gs/abcdef012345-Fiche-ete-1-.pdf');
  t('BSH interdit', L.collectionInterdite('BSH Edit') && L.collectionInterdite('secret-world') && L.collectionInterdite('After Dark'));
  t('jeunesse autorisée', !L.collectionInterdite('mo-ti-peyi-gs'));
  t('pas de reprise si terminé', L.resteAFaire({ collection: 'x', debut: new Date().toISOString(), total: 2, faits: ['a', 'b'], noms: [] }) === null);
  const r = L.resteAFaire({ collection: 'lot', debut: new Date().toISOString(), total: 5, faits: ['a', 'b'], noms: [] });
  t('reprise : 3 restants', r.reste === 3 && /2 sur 5/.test(r.message) && /empreinte/.test(r.message));

  console.log(`${ok}/${ok + ko} ${ko ? 'ÉCHECS' : 'OK'}`); process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
