// Courrier fiscal prérempli — aucune donnée inventée. Usage : node tests/unit/t_courrier_fiscal.js
const path = require('path'); const { charger } = require('./charger_ts');
const C = charger(path.join(__dirname, '../../src/modules/caisse/courrierTexte.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const vide = C.texteCourrier({ nom: null, adresse: null, ville: null, email: null, tel: null, siret: '', signataire: '', destinataire: 'sie' }, new Date('2026-12-12T12:00:00Z'));
t('rien d\'inventé : champs manquants entre crochets', /\[raison sociale à compléter\]/.test(vide) && /\[SIRET à compléter\]/.test(vide) && /\[Prénom Nom, fonction\]/.test(vide) && /\[adresse à compléter\]/.test(vide));
t('références de la fondatrice citées', ['BOI-TVA-DECLA-30-10-30', 'BOI-CF-COM-20-60', 'article 294 du CGI', 'article 125 de la loi de finances pour 2026'].every(r => vide.includes(r)));
t('destinataire SIE', /Service des impôts des entreprises/.test(vide));
const plein = C.texteCourrier({ nom: 'Entreprise fictive', adresse: '1 rue fictive', ville: 'Sinnamary', email: 'contact@exemple.test', tel: '0594 00 00 00', siret: '123 456 789 00012', signataire: 'Prénom Nom, gérante', destinataire: 'comptable' }, new Date('2026-12-12T12:00:00Z'));
t('coordonnées reprises telles quelles', plein.startsWith('Entreprise fictive\n1 rue fictive, Sinnamary\nSIRET : 123 456 789 00012'));
t('date à l\'heure de Cayenne', /Sinnamary, le 12 décembre 2026/.test(plein));
t('destinataire comptable ; aucun envoi automatique', /expert-comptable/.test(plein) && !/envoyé/i.test(plein));
console.log(`courrier fiscal : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
