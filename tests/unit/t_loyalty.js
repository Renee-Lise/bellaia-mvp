// Bellaïa Loyalty — moteur commun (règles pures). Usage : node tests/unit/t_loyalty.js
const path = require('path'); const { charger } = require('./charger_ts');
const L = charger(path.join(__dirname, '../../src/lib/loyalty/fidelite.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const NOW = new Date('2026-12-10T15:00:00-03:00');
const prog = (m, statut = 'actif') => ({ ...L.nouveauProgramme(L.PROGRAMMES_MODELES.find(x => x.nom.includes(m)), m), statut });
const food = prog('Gourmet'), ongles = prog('Onglerie'), bsh = prog('Members'), vildor = prog("Vil'Dor"), lecteurs = prog('Cercle');
t('10 programmes modèles, dont 3 cartes distinctes pour Bella\'Odyssée', L.PROGRAMMES_MODELES.length === 10 && L.PROGRAMMES_MODELES.filter(p => p.pole === 'ODYSSEE').length === 3);
t('nouveau programme toujours en brouillon', L.nouveauProgramme(L.PROGRAMMES_MODELES[0], 'x').statut === 'brouillon');
const T = (ref, montant, extra = {}) => ({ referencePaiement: ref, entreprise: "Bella'Studio", statut: 'confirme', montantEncaisse: montant, ...extra });
t('programme brouillon : aucun point', L.gainPour(prog('Gourmet', 'brouillon'), T('p1', 5000)).valeur === 0);
t('paiement espèces confirmé 50 € → 50 points', L.gainPour(food, T('p1', 5000)).valeur === 50);
t('paiement en attente : aucun point', L.gainPour(food, T('p1', 5000, { statut: 'en_attente' })).valeur === 0);
t('acompte 20 € puis solde 30 € : 20 + 30 points (montants réellement encaissés)', L.gainPour(food, T('ac', 2000)).valeur + L.gainPour(food, T('so', 3000)).valeur === 50);
t('autre entreprise (Vil\'Dor) : isolée', L.gainPour(food, T('p1', 5000, { entreprise: "Vil'Dor Pâtisse" })).valeur === 0 && L.gainPour(vildor, T('v1', 1000, { entreprise: "Vil'Dor Pâtisse" })).valeur === 1);
t('carte onglerie : tampon seulement pour une prestation onglerie', L.gainPour(ongles, T('o1', 4500, { lignes: [{ categorie: 'onglerie', montant: 4500 }] })).valeur === 1 && L.gainPour(ongles, T('o2', 4500, { lignes: [{ categorie: 'cils', montant: 4500 }] })).valeur === 0);
// Journal et idempotence
let j = [];
const M = (type, valeur, reference, extra = {}) => ({ carte: 'c1', programme: food.id, type, valeur, reference, auteur: 'pos', le: NOW.toISOString(), ...extra });
let r = L.enregistrer(j, M('gain', 50, 'PAY-42')); j = r.journal;
r = L.enregistrer(j, M('gain', 50, 'PAY-42', { auteur: 'webhook' }));
t('même paiement confirmé par webhook ET caisse : un seul gain', !r.ajoute && r.refus === null && L.solde(r.journal, 'c1', food.id) === 50);
t('bienvenue enregistrée une fois', L.enregistrer(L.enregistrer(j, M('bienvenue', 10, 'inscription')).journal, M('bienvenue', 10, 'inscription')).journal.length === 2);
t('ajustement manuel sans droit refusé', /réservé/.test(L.enregistrer(j, M('ajustement', 5, 'adj1', { motif: 'geste commercial' })).refus));
t('ajustement sans justification refusé', /justification/.test(L.enregistrer(j, M('ajustement', 5, 'adj1'), { ajustement: true }).refus));
t('ajustement justifié accepté et historisé', L.enregistrer(j, M('ajustement', 5, 'adj1', { motif: 'Geste commercial : retard' }), { ajustement: true }).ajoute);
t('utilisation au-delà du solde refusée', /insuffisant/.test(L.enregistrer(j, M('utilisation', -80, 'u1')).refus));
r = L.enregistrer(j, M('utilisation', -30, 'u1')); j = r.journal;
t('utilisation 30 points : solde 20', L.solde(j, 'c1', food.id) === 20);
t('une utilisation positive est refusée', /négative/.test(L.enregistrer(j, M('utilisation', 30, 'u2')).refus));
// Remboursements
const a1 = L.annulationPour(j, food.id, 'PAY-42', 5000, 2000);
t('remboursement partiel 20 € sur 50 € : −20 points', a1 === -20);
j = L.enregistrer(j, M('annulation', a1, 'PAY-42#1')).journal;
t('second remboursement du reste : −30 points, jamais plus que le gain', L.annulationPour(j, food.id, 'PAY-42', 5000, 5000) === -30);
j = L.enregistrer(j, M('annulation', -30, 'PAY-42#2')).journal;
t('points déjà utilisés : solde négatif (récompenses bloquées), jamais effacé', L.solde(j, 'c1', food.id) === -30);
t('remboursement d\'un paiement sans gain : rien', L.annulationPour(j, food.id, 'INCONNU', 1000, 1000) === 0);
// Niveaux et tampons
t('niveaux BSH : 0 → Members, 600 → Gold, 2000 → Diamond', L.niveauDe(bsh, 0).nom === 'Members' && L.niveauDe(bsh, 600).nom === 'Gold' && L.niveauDe(bsh, 2000).nom === 'Diamond');
t('10 tampons onglerie → récompense', L.recompenseAtteinte(ongles, 10) && !L.recompenseAtteinte(ongles, 9));
// QR
const jeton = L.jetonCarte(new Uint8Array(20).map((_, i) => i * 13));
t('QR individuel opaque, format contrôlé, sans donnée personnelle', L.formatJetonValide(jeton) && !/@|\s/.test(jeton) && jeton.startsWith('BLY1.'));
t('aléa insuffisant refusé', (() => { try { L.jetonCarte(new Uint8Array(8)); return false; } catch { return true; } })());
t('QR d\'inscription : identifiant du programme seulement', L.qrInscription('https://bellaia.app', food.id) === 'https://bellaia.app/fidelite/rejoindre/Gourmet');
const scan = { le: new Date(NOW.getTime() - 60_000).toISOString(), carte: 'c1', operateur: 'fondatrice' };
t('scan seul (sans transaction confirmée) : aucun crédit', !L.peutCrediterApresScan(scan, T('x', 100, { statut: 'en_attente' }), NOW).ok);
t('scan récent + paiement confirmé : crédit possible', L.peutCrediterApresScan(scan, T('x', 100), NOW).ok);
t('scan expiré (> 5 min) refusé', !L.peutCrediterApresScan({ ...scan, le: new Date(NOW.getTime() - 600_000).toISOString() }, T('x', 100), NOW).ok);
// Animations
const lots = [{ id: 'a', libelle: 'Vernis offert', probabilite: 0.1, stock: 2, valeurCommerciale: 800 }, { id: 'b', libelle: '-10 %', probabilite: 0.3, stock: 0, valeurCommerciale: 0 }];
t('tirage serveur : aléa 0,05 → lot a', L.tirer(lots, 0.05)?.id === 'a');
t('lot épuisé : perdu, jamais remplacé', L.tirer(lots, 0.15) === null);
t('lot monétaire retirable interdit', (() => { try { L.tirer([{ ...lots[0], monetaireRetirable: true }], 0.1); return false; } catch { return true; } })());
t('probabilités > 100 % refusées', (() => { try { L.tirer([{ ...lots[0], probabilite: 0.8 }, { ...lots[0], id: 'c', probabilite: 0.5 }], 0.1); return false; } catch { return true; } })());
t('une participation par jour', !L.participationAutorisee([new Date(NOW.getTime() - 3600_000).toISOString()], NOW, 24, 5).ok && L.participationAutorisee([], NOW, 24, 5).ok);
// Automatisations
const regle = { active: true, canal: 'notification', heureDebut: 9, heureFin: 19, joursFermes: [0], plafondParSemaine: 2, delaiMinHeures: 48 };
const dest = { consentements: { notification: true }, envoisRecents: [] };
t('envoi autorisé (consentement, horaires, plafond)', L.envoiAutorise(regle, dest, NOW).ok);
t('règle suspendue par la fondatrice : rien', !L.envoiAutorise({ ...regle, active: false }, dest, NOW).ok);
t('désabonnement respecté', !L.envoiAutorise(regle, { ...dest, desabonne: true }, NOW).ok);
t('sans consentement du canal : rien', !L.envoiAutorise({ ...regle, canal: 'sms' }, dest, NOW).ok);
t('hors horaires : rien', !L.envoiAutorise({ ...regle, heureFin: 10 }, dest, NOW).ok);
t('jour de fermeture : rien', !L.envoiAutorise({ ...regle, joursFermes: [NOW.getDay()] }, dest, NOW).ok);
t('envoi trop rapproché : rien', !L.envoiAutorise(regle, { ...dest, envoisRecents: [new Date(NOW.getTime() - 3600_000).toISOString()] }, NOW).ok);
// Confidentialité et séparation
t('BSH : notification neutre (rien de lisible écran verrouillé)', !/BSH|Secret|Members|point/i.test(JSON.stringify(L.texteNotification('BSH', '120 points Members'))));
t('programme adulte jamais visible en espace jeunesse ni sans âge vérifié', !L.programmeVisible(bsh, 'jeunesse', true) && !L.programmeVisible(bsh, 'adulte', false) && L.programmeVisible(bsh, 'adulte', true));
t('Cercle des lecteurs jamais proposé dans l\'espace adulte', !L.programmeVisible(lecteurs, 'adulte', true) && L.programmeVisible(lecteurs, 'jeunesse', false));
console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
