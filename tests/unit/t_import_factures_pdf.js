// Import d'anciennes factures PDF : analyse déterministe (données SYNTHÉTIQUES).
// Option : FACTURES_DOSSIER=<dossier privé> rejoue l'extraction sur de vrais PDF (hors dépôt).
const { charger } = require('./charger_ts');
const path = require('path'), fs = require('fs');
const M = charger(path.join(__dirname, '../../src/modules/admin/importFacturesPdf.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC :', nom); };

const L = (y, ...seg) => ({ y, segments: seg.map(([x, t]) => ({ x, t })) });
const fac = [
  L(30, [414, 'FACTURE']),
  L(170, [40, 'N° DE FACTURE'], [228, 'DATE D’ÉMISSION'], [410, 'DATE DE VENTE']),
  L(192, [40, 'BF00007'], [228, '03/11/2026'], [410, '02/11/2026']),
  L(240, [40, 'VENDEUSE'], [322, 'CLIENTE']),
  L(260, [40, 'Vendeuse Test - EI'], [322, 'Cliente Exemple']),
  L(400, [40, 'DÉSIGNATION'], [220, 'QTÉ'], [300, 'P.U. INITIAL'], [400, 'P.U. NET'], [500, 'MONTANT']),
  L(430, [40, 'Article A'], [220, '2'], [300, '12,00 €'], [400, '10,00 €'], [500, '20,00 €']),
  L(460, [40, 'Article B'], [220, '1'], [300, '—'], [400, 'Offert'], [500, '0,00 €']),
  L(500, [322, 'Avant remise'], [500, '24,00 €']),
  L(520, [322, 'Remise'], [500, '- 4,00 €']),
  L(550, [322, 'TOTAL À PAYER'], [500, '20,00 €']),
  L(580, [40, 'TVA non applicable, art. 294-1° du CGI.']),
  L(620, [40, 'MODE DE RÈGLEMENT'], [322, 'ÉCHÉANCE']),
  L(640, [40, 'Virement']),
];
const a = M.analyserFacture(fac, {});
t('numéro lu sous l\'en-tête', a.numero === 'BF00007');
t('date d\'émission (pas la date de vente)', a.date === '2026-11-03');
t('cliente lue dans sa colonne', a.client === 'Cliente Exemple');
t('2 lignes reconnues, offert à 0', a.lignes.length === 2 && a.lignes[0].pu === 10 && a.lignes[0].qte === 2 && a.lignes[1].pu === 0);
t('prix initial conservé en détail', /12,00/.test(a.lignes[0].detail || ''));
t('remise et total', a.remise === 4 && a.total === 20 && a.avantRemise === 24);
t('contrôle arithmétique sans alerte', !a.alertes.some(x => /arithm|incohérente/.test(x)));
t('mention TVA reprise', /294/.test(a.mentionTva || ''));
t('mode de règlement', a.modePaiement === 'Virement');

const champs = M.analyserFacture(fac.filter(l => l.y !== 192), { Numero: 'FAC-2025-0012', Reglement: 'Espèces' });
t('champ de formulaire prioritaire', champs.numero === 'FAC-2025-0012' && champs.modePaiement === 'Espèces');
const sansNum = M.analyserFacture(fac.filter(l => l.y !== 192), {});
t('sans numéro : alerte « brouillon »', sansNum.numero === null && sansNum.alertes.some(x => /brouillon/.test(x)));
const faux = fac.map(l => l.y === 550 ? L(550, [322, 'TOTAL À PAYER'], [500, '25,00 €']) : l);
t('total incohérent : alerte', M.analyserFacture(faux, {}).alertes.some(x => /arithm|incohérente/.test(x)));
t('scan sans texte : illisible, aucune invention', M.analyserFacture([], {}).lisible === false && M.analyserFacture([], {}).numero === null);
t('montants français', M.lireMontant('1 234,50 €') === 1234.5 && M.lireMontant('- 4,00 €') === -4 && M.lireMontant('abc') === null);
t('doublon par empreinte', M.doublons({ sha256: 'h', numero: null }, [{ source_table: 'import_pdf_archive', source_id: 'h' }]).length === 1);
t('doublon par numéro', M.doublons({ sha256: 'x', numero: 'BF00007' }, [{ numero: 'BF00007' }]).length === 1);
t('regroupement en lignes', M.regrouperLignes([{ x: 50, y: 10, t: 'B' }, { x: 10, y: 11, t: 'A' }, { x: 10, y: 40, t: 'C' }]).map(l => l.segments.map(s => s.t).join('')).join('|') === 'AB|C');

(async () => {
  const dossier = process.env.FACTURES_DOSSIER;
  if (dossier) {
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const { PDFDocument } = require('pdf-lib');
    for (const [fic, total] of [['Facture_BellaOdyssee.pdf', 70], ['Facture_BellaSecretHome.pdf', 20]]) {
      const oct = new Uint8Array(fs.readFileSync(path.join(dossier, fic)));
      const doc = await pdfjs.getDocument({ data: oct.slice(), isEvalSupported: false }).promise;
      const page = await doc.getPage(1); const h = page.getViewport({ scale: 1 }).height; const c = await page.getTextContent();
      const el = c.items.filter(i => i.str).map(i => ({ x: i.transform[4], y: h - i.transform[5], t: i.str }));
      const champs = {}; for (const f of (await PDFDocument.load(oct)).getForm().getFields()) { const v = f.getText?.(); if (v) champs[f.getName()] = v; }
      const r = M.analyserFacture(M.regrouperLignes(el), champs);
      t(`réel ${fic} : total ${total}`, r.total === total);
      t(`réel ${fic} : date 14/12`, r.date === '2026-12-14');
      t(`réel ${fic} : cliente lue`, !!r.client && r.client.length > 3);
      t(`réel ${fic} : lignes reconnues`, r.lignes.length >= 1);
      t(`réel ${fic} : pas de numéro inventé`, r.numero === null);
      console.log(fic, JSON.stringify({ n: r.lignes.length, remise: r.remise, total: r.total, alertes: r.alertes }));
    }
  }
  // Original d'un fichier déjà importé (brouillons créés avant le lot F2) : conservation seule, jamais de nouveau brouillon
  const sha = 'a'.repeat(64), oct = new Uint8Array([1, 2, 3]);
  const deja = M.doublons({ sha256: sha, numero: null }, [{ source_table: 'import_pdf', source_id: sha }]);
  t('original seul : proposé si le seul motif est « déjà importé »', M.originalSeulPossible({ doublons: deja, octets: oct, sha256: sha }));
  t('original seul : refusé si un numéro existe déjà', !M.originalSeulPossible({ doublons: [...deja, 'Le numéro BF00004 existe déjà dans Bellaïa.'], octets: oct, sha256: sha }));
  t('original seul : refusé sans doublon (import normal), sans contenu lu, ou empreinte invalide', !M.originalSeulPossible({ doublons: [], octets: oct, sha256: sha }) && !M.originalSeulPossible({ doublons: deja, sha256: sha }) && !M.originalSeulPossible({ doublons: deja, octets: oct, sha256: 'x' }));
  console.log(`${ok}/${n} tests import factures PDF`);
  process.exit(ok === n ? 0 : 1);
})();
