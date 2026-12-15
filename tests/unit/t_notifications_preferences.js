// Notifications V2 : préférences, consentements, rappels, vues, lecture vocale (règles pures).
const path = require('path'); const { charger } = require('./charger_ts');
const P = charger(path.join(__dirname, '../../src/modules/notifications/preferences.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const M = new Date('2026-12-15T15:00:00Z'); // 12 h à Cayenne
const d = P.prefsDepuis(null);
t('défaut : seul « Dans Bellaïa » actif (rien activé à la place de la personne)', d.canaux.interne && !d.canaux.push && !d.canaux.email && !d.canaux.sms && !d.canaux.whatsapp && !d.lecture_vocale);
t('« Dans Bellaïa » ne se désactive pas', P.basculerCanal(d, 'interne').canaux.interne === true);
const p = P.basculerPole(P.basculerCanal(d, 'email'), 'BSH');
t('bascule canal et pôle', p.canaux.email && p.poles_coupes.includes('BSH') && !P.basculerPole(p, 'BSH').poles_coupes.includes('BSH'));
t('silence 22:00→07:00 : actif à 23 h, inactif à midi', P.enSilence({ ...d, silence_debut: '22:00', silence_fin: '07:00' }, new Date('2026-12-16T02:00:00Z')) && !P.enSilence({ ...d, silence_debut: '22:00', silence_fin: '07:00' }, M));
const C = [
  { user_id: 'u', finalite: 'informations_commerciales', canal: 'email', accorde: true, version_texte: 'v', cree_le: '2026-12-15T10:00:00Z' },
  { user_id: 'u', finalite: 'informations_commerciales', canal: 'email', accorde: false, version_texte: 'v', cree_le: '2026-12-15T11:00:00Z' },
  { user_id: 'u', finalite: 'informations_commerciales', canal: 'sms', accorde: true, version_texte: 'v', cree_le: '2026-12-15T09:00:00Z' }];
t('consentement = dernière ligne : e-mail retiré, SMS accordé, WhatsApp jamais donné = non', !P.consentementActif(C, 'informations_commerciales', 'email') && P.consentementActif(C, 'informations_commerciales', 'sms') && !P.consentementActif(C, 'informations_commerciales', 'whatsapp'));
t('aucune ligne = aucun consentement (rien de déduit)', !P.consentementActif([], 'newsletter', 'email'));
const L = P.ligneConsentement('u', 'informations_commerciales', 'push', false);
t('retrait = nouvelle ligne avec version du texte', L.accorde === false && L.version_texte === P.VERSION_TEXTE && L.source === 'application');
t('historique trié du plus récent au plus ancien, rien supprimé', P.historique(C).length === 3 && P.historique(C)[0].cree_le === '2026-12-15T11:00:00Z');
const tous = { ...d, canaux: { interne: true, push: true, email: true, sms: true, whatsapp: true, voix: true } };
t('commercial e-mail après retrait : refusé', !P.peutEnvoyer({ nature: 'commerciale', canal: 'email' }, tous, C, M).ok);
t('commercial SMS avec consentement + canal actif : autorisé', P.peutEnvoyer({ nature: 'commerciale', canal: 'sms' }, tous, C, M).ok);
t('commercial SMS consenti mais canal coupé dans les préférences : refusé', !P.peutEnvoyer({ nature: 'commerciale', canal: 'sms' }, d, C, M).ok);
t('commercial « Dans Bellaïa » : refusé (canal non prévu)', !P.peutEnvoyer({ nature: 'commerciale', canal: 'interne' }, tous, C, M).ok);
t('service interne : autorisé sans consentement commercial', P.peutEnvoyer({ nature: 'service', canal: 'interne' }, d, [], M).ok);
t('service sur pôle en sourdine : refusé sauf urgent', !P.peutEnvoyer({ nature: 'service', canal: 'interne', pole: 'BSH', priorite: 'normale' }, p, [], M).ok && P.peutEnvoyer({ nature: 'service', canal: 'interne', pole: 'BSH', priorite: 'urgente' }, p, [], M).ok);
t('rappel dans 1 h / ce soir 18 h / demain 8 h (Cayenne)', P.dateRappel('1h', M) === '2026-12-15T16:00:00.000Z' && P.dateRappel('ce_soir', M) === '2026-12-15T21:00:00.000Z' && P.dateRappel('demain', M) === '2026-12-16T11:00:00.000Z');
t('vues : non lues / lues / traitées / historique', P.dansVue('creee', false, 'non_lues') && P.dansVue('lue', true, 'lues') && !P.dansVue('lue', true, 'non_lues') && P.dansVue('traitee', true, 'traitees') && P.dansVue('envoyee', false, 'toutes'));
t('compatibilité avant 0175 : « lu » seul', P.dansVue(undefined, true, 'lues') && P.dansVue(undefined, false, 'non_lues'));
const v = P.texteVocal([{ titre: 'Stock bas', priorite: 'normale' }, { titre: 'Paiement en retard', priorite: 'urgente' }, { titre: 'Ancienne', priorite: 'urgente', etat: 'lue' }]);
t('lecture vocale : non lues seulement, urgentes d\'abord', /2 notifications non lues, dont 1 urgente/.test(v) && v.indexOf('Paiement') < v.indexOf('Stock') && !/Ancienne/.test(v));
t('lecture vocale : rien à lire', P.texteVocal([]) === "Vous n'avez aucune notification non lue.");
console.log(`${ok}/${n}`); process.exit(ok === n ? 0 : 1);
