// Factures importées depuis un PDF d'origine : contrôles avant validation + facture au modèle d'origine.
// Données SYNTHÉTIQUES uniquement (aucune donnée de cliente dans le dépôt public).
// Option : FACTURES_DOSSIER=<dossier privé> rejoue le rendu sur les vrais PDF (hors dépôt) avec un numéro fictif.
const { charger } = require('./charger_ts');
const path = require('path'), fs = require('fs');
const { PDFDocument, StandardFonts, PDFName, PDFArray, PDFRawStream, decodePDFRawStream } = require('pdf-lib');
const M = charger(path.join(__dirname, '../../src/modules/admin/factureModele.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC :', nom); };

const base = () => ({ type: 'facture', bu: 'ODYSSEE', numero: null, date_document: '2026-12-14', date_echeance: null, total_ttc: 70,
  destinataire: { nom: 'Cliente Test' }, lignes: [{ designation: 'Article', qte: 2, pu: 35 }],
  champs: { mode_paiement: 'Lien de paiement', date_prestation: '', import: { sha256: 'x', gabarit: 'bella-facture-v1', date_emission_source: '2026-12-14', total_source: 70, lignes_source: [{ designation: 'Article', qte: 2, pu: 35 }] } } });

// 1. Contrôles avant validation
let c = M.controlesAvantValidation(base(), '2026-12-14');
t('adresse manquante = bloquant', c.some(x => x.cle === 'adresse' && x.bloquant));
t('date de vente manquante = bloquant', c.some(x => x.cle === 'vente' && x.bloquant));
t('échéance manquante = avertissement non bloquant', c.some(x => x.cle === 'echeance' && !x.bloquant));
t('validation refusée tant que des champs manquent', !M.peutValider(base(), '2026-12-14'));
const complet = () => { const p = base(); p.destinataire = { nom: 'Cliente Test', adresse: '1 rue Exemple', code_postal: '97300', ville: 'Cayenne' }; p.champs.date_prestation = '14/12/2026'; return p; };
t('facture complète, émise le jour même : validable', M.peutValider(complet(), '2026-12-14'));
t('émission un autre jour : date à remettre à la date réelle (pas d\'antidatage)', !M.peutValider(complet(), '2026-12-16') && M.controlesAvantValidation(complet(), '2026-12-16').some(x => x.cle === 'date'));
const bloq = complet(); bloq.champs.blocage_sanitaire = true;
t('blocage sanitaire = bloquant', !M.peutValider(bloq, '2026-12-14'));
const pussy = complet(); pussy.lignes = [{ designation: 'Article', qte: 2, pu: 35 }, { designation: 'Miel Pussycat', qte: 1, pu: 0, detail: 'Offert' }];
t('ligne surveillée, même offerte : bloquant sans flag', !M.peutValider(pussy, '2026-12-14') && M.controlesAvantValidation(pussy, '2026-12-14').some(x => x.cle === 'sanitaire'));
const passe = JSON.parse(JSON.stringify(pussy)); passe.champs.operation_passee = { attestation: true, date_remise: '2026-12-10', references_lots: 'Réf. X lot Y' };
t('opération passée documentée (remise antérieure, lot vérifié) : validable, mesures signalées', M.peutValider(passe, '2026-12-14') && M.controlesAvantValidation(passe, '2026-12-14').some(x => x.cle === 'sanitaire_mesures'));
const futur = JSON.parse(JSON.stringify(passe)); futur.champs.operation_passee.date_remise = '2026-12-20';
t('remise future = nouvelle distribution : refusée', !M.peutValider(futur, '2026-12-14'));
const sansLot = JSON.parse(JSON.stringify(passe)); sansLot.champs.operation_passee.references_lots = '';
t('référence et lot obligatoires', !M.peutValider(sansLot, '2026-12-14'));
t('lignes d\'origine jamais modifiées par le contrôle', passe.lignes.length === 2 && passe.lignes[1].designation === 'Miel Pussycat');
t('continuité chronologique : date antérieure à la dernière facture de la série refusée', !M.peutValider(complet(), '2026-12-14', '2026-12-15') && M.peutValider(complet(), '2026-12-14', '2026-12-13'));
const prevu = complet(); prevu.champs.numero_origine_prevu = 'BF00004';
t('numéro d\'origine prévu : validation suspendue', !M.peutValider(prevu, '2026-12-14'));
const fut = complet(); delete fut.champs.import; fut.date_document = '2026-12-30';
t('date d\'émission future refusée', !M.peutValider(fut, '2026-12-14'));
const sansImport = complet(); delete sansImport.champs.import; sansImport.date_document = '2026-12-01';
t('facture ordinaire (sans PDF d\'origine) : pas de contrainte de date d\'import', M.peutValider(sansImport, '2026-12-14'));
t('devis : aucun contrôle de facture', M.controlesAvantValidation({ type: 'devis' }, '2026-12-14').length === 0);

(async () => {
  // 2. PDF synthétique au même gabarit (6 champs + mention BROUILLON)
  const doc = await PDFDocument.create(); const page = doc.addPage([595, 842]); const f = await doc.embedFont(StandardFonts.Helvetica);
  page.node.setFontDictionary(PDFName.of('F1'), f.ref);
  const brut0 = 'BT /F1 9 Tf 1 0 0 1 439.485 725 Tm (BROUILLON   /   NON \\311MIS) Tj T* ET\nBT /F1 11 Tf 1 0 0 1 228 643 Tm (14/12/2026) Tj T* ET\n';
  page.node.set(PDFName.of('Contents'), doc.context.register(doc.context.flateStream(Buffer.from(brut0, 'latin1'))));
  const form = doc.getForm();
  const champs = { Numero: [40, 186, 187, 203], Vente: [410, 186, 555, 203], Adresse: [322, 297, 555, 314], Ville: [322, 320, 555, 337], Reglement: [40, 722, 274, 739], Echeance: [322, 722, 555, 739] };
  for (const [nom, [x0, y0, x1, y1]] of Object.entries(champs)) { const tf = form.createTextField(nom); if (nom === 'Reglement') tf.setText('Lien de paiement'); tf.addToPage(page, { x: x0, y: 842 - y1, width: x1 - x0, height: y1 - y0 }); }
  const source = await doc.save();
  const sha = await M.sha256Hex(source);
  const p = complet(); p.champs.import.sha256 = sha;

  const refus = async (piece, src, motif) => { try { await M.factureAuModeleOrigine(src, piece); return false; } catch (e) { return String(e.message).includes(motif); } };
  t('refus sans numéro serveur', await refus(p, source, 'non validée'));
  const pn = { ...p, numero: 'TEST-0001', date_document: '2026-12-16' };
  t('refus si le fichier n\'est pas l\'original (empreinte)', await refus(pn, new Uint8Array([...source, 0]), 'empreinte'));
  t('refus si blocage sanitaire', await refus({ ...pn, champs: { ...pn.champs, blocage_sanitaire: true } }, source, 'sanitaire'));
  t('refus si les lignes ont changé depuis l\'import', await refus({ ...pn, lignes: [{ designation: 'Article', qte: 1, pu: 35 }], total_ttc: 35 }, source, 'ont changé'));
  t('refus si pôle non prévu par le modèle', await refus({ ...pn, bu: 'FOOD' }, source, 'non prévu'));
  const sortie = await M.factureAuModeleOrigine(source, pn);
  const relu = await PDFDocument.load(sortie);
  t('formulaire aplati (plus de champ modifiable)', relu.getForm().getFields().length === 0);
  t('source inchangée (empreinte identique après rendu)', (await M.sha256Hex(source)) === sha);
  t('titre = numéro serveur', relu.getTitle() === 'Facture TEST-0001');
  const brut = Buffer.from(sortie).toString('latin1');
  t('PDF valide, une page', relu.getPageCount() === 1 && brut.startsWith('%PDF'));
  const fluxDe = (d) => { const c = d.context.lookup(d.getPage(0).node.get(PDFName.of('Contents'))); const l = c instanceof PDFArray ? c.asArray().map(r => d.context.lookup(r)) : [c]; return l.map(x => x instanceof PDFRawStream ? Buffer.from(decodePDFRawStream(x).decode()).toString('latin1') : '').join('\n'); };
  const texte = fluxDe(relu);
  t('mention BROUILLON réellement retirée du contenu (pas un cache visuel)', !texte.includes('BROUILLON'));
  t('date du brouillon remplacée par la date réelle d\'émission', texte.includes('(16/12/2026) Tj') && !texte.includes('(14/12/2026)'));
  const sansMention = await PDFDocument.create(); sansMention.addPage([595, 842]); const srcSans = await sansMention.save();
  t('refus si la mention à retirer est introuvable', await refus({ ...pn, champs: { ...pn.champs, import: { ...pn.champs.import, sha256: await M.sha256Hex(srcSans) } } }, srcSans, 'introuvable') || await refus({ ...pn, champs: { ...pn.champs, import: { ...pn.champs.import, sha256: await M.sha256Hex(srcSans) } } }, srcSans, 'inattendue'));

  // 3. Option privée : vrais PDF (hors dépôt), numéro fictif, sortie dans le dossier privé
  const dossier = process.env.FACTURES_DOSSIER;
  if (dossier) {
    for (const [fic, bu] of [['Facture_BellaOdyssee.pdf', 'ODYSSEE'], ['Facture_BellaSecretHome.pdf', 'BSH']]) {
      const src = fs.readFileSync(path.join(dossier, fic));
      const q = complet(); q.bu = bu; q.numero = 'TEST-NON-EMIS'; q.date_document = '2026-12-16'; q.champs.import.sha256 = await M.sha256Hex(src);
      const out = await M.factureAuModeleOrigine(src, q);
      fs.writeFileSync(path.join(dossier, fic.replace('.pdf', '_TEST_rendu.pdf')), out);
      t('rendu réel ' + bu, out.length > 1000);
    }
  }
  console.log(`${ok}/${n} tests factureModele`);
  process.exit(ok === n ? 0 : 1);
})();
