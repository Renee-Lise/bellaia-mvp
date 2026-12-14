// Bellaïa Identity — règles pures (nom affiché, exigences par service, téléphone international, âge déclaré, audit).
const { charger } = require('./charger_ts'); const path = require('path');
const I = charger(path.join(__dirname, '../../src/lib/identite.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };

const id = '1a2b3c4d-5e6f-7a8b-9c0d-112233445566';
t('profil sans nom : « Profil à compléter » + identifiant interne, jamais inventé', I.nomAffiche({ id, prenom: '', nom: null }) === 'Profil à compléter · #1a2b3c4d');
t('prénom seul affiché', I.nomAffiche({ id, prenom: ' Lise ', nom: '' }) === 'Lise');
t('compte : prénom et nom exigés', I.champsManquants({ id, prenom: 'A' }, 'compte').join() === 'nom');
t('commande : téléphone exigé', I.champsManquants({ id, prenom: 'A', nom: 'B' }, 'commande').join() === 'telephone');
t('anniversaire : seule la date est exigée', I.champsManquants({ id }, 'anniversaire').join() === 'date_naissance');
t('compte général : date de naissance facultative', !I.champsManquants({ id, prenom: 'A', nom: 'B' }, 'compte').includes('date_naissance'));

t('téléphone Guyane 0694 → +594694…', I.normaliserTelephone('06 94 12 34 56') === '+594694123456');
t('téléphone Guadeloupe 0690 → +590690…', I.normaliserTelephone('0690123456') === '+590690123456');
t('téléphone Martinique 0696 → +596696…', I.normaliserTelephone('0696 12 34 56') === '+596696123456');
t('téléphone Réunion 0692 → +262692…', I.normaliserTelephone('0692123456') === '+262692123456');
t('téléphone métropole 07 → +337…', I.normaliserTelephone('07 69 76 34 97') === '+33769763497');
t('international 00 → +', I.normaliserTelephone('0044 20 7946 0958') === '+442079460958');
t('international avec zéro national superflu corrigé', I.normaliserTelephone('+33 0 7 69 76 34 97') === '+33769763497');
t('numéro étranger conservé', I.normaliserTelephone('+1 (415) 555-0100') === '+14155550100');
t('numéro invalide : null, rien deviné', I.normaliserTelephone('12345') === null && I.normaliserTelephone('') === null);

const now = new Date('2026-12-14T12:00:00');
t('âge déclaré calculé', I.ageDeclare('2000-12-15', now) === 25 && I.ageDeclare('2000-12-14', now) === 26);
t('âge invalide : null', I.ageDeclare('3000-01-01', now) === null && I.ageDeclare('n\'importe', now) === null);
t('espace adulte : date déclarée majeure ≠ majorité vérifiée', I.accesAdulte({ id, date_naissance: '1990-01-01', age_verifi: false }).ok === false);
t('espace adulte : mineur déclaré refusé', /mineur/.test(I.accesAdulte({ id, date_naissance: '2015-01-01' }).motif));
t('espace adulte : majorité vérifiée acceptée', I.accesAdulte({ id, age_verifi: true }).ok === true);

let v = I.validerCompletion({ prenom: '  Renée-Lise ', nom: "D'Or", telephone: '0694123456' }, 'commande');
t('complétion valide : valeurs normalisées', v.ok && v.valeurs.prenom === 'Renée-Lise' && v.valeurs.nom === "D'Or" && v.valeurs.telephone === '+594694123456');
v = I.validerCompletion({ prenom: '', nom: 'B' }); t('complétion : prénom requis', !v.ok && /Prénom requis/.test(v.erreurs.join()));
v = I.validerCompletion({ prenom: 'A', nom: 'B' }, 'commande'); t('complétion commande : téléphone requis', !v.ok && /Téléphone requis/.test(v.erreurs.join()));
v = I.validerCompletion({ prenom: 'A1<script>', nom: 'B' }); t('complétion : caractères refusés', !v.ok);
v = I.validerCompletion({ prenom: 'A', nom: 'B', telephone: 'abc' }); t('complétion : téléphone invalide refusé', !v.ok);

const audit = I.auditerComptes([
  { id: 'a', prenom: 'Anne', nom: 'Doe', telephone: '0694111111', role: 'cliente', age_verifi: false },
  { id: 'b', prenom: 'anne', nom: 'DOÉ', telephone: '', role: 'cliente', email_confirme: false },
  { id: 'c', prenom: '', nom: '', telephone: '+594 694 11 11 11', role: 'partenaire', date_naissance: '1990-01-01', age_verifi: true },
]);
t('audit : comptes complets / incomplets', audit.total === 3 && audit.complets === 1 && audit.incomplets === 2);
t('audit : sans prénom, sans téléphone, e-mail non confirmé', audit.sansPrenom === 1 && audit.sansTelephone === 1 && audit.emailNonConfirme === 1);
t('audit : homonymes signalés (jamais fusionnés)', audit.doublonsPotentiels.some(d => d.ids.join() === 'a,b' && /homonymes/.test(d.motif)));
t('audit : même téléphone signalé', audit.doublonsPotentiels.some(d => d.ids.join() === 'a,c'));
t('audit : âge inconnu / non vérifié', audit.ageInconnu === 2 && audit.ageNonVerifie === 2);
t('audit : rôles', audit.parRole.cliente === 2 && audit.parRole.partenaire === 1);

// Statuts de profil distincts (L5)
{ const S = I.statutsProfil;
  t('statuts : profil vide → incomplet, rien d\'autre inventé', JSON.stringify(S({ id: 'x', prenom: '', nom: '' })) === '["incomplet"]');
  t('statuts : âge déclaré ≠ majorité vérifiée', S({ id: 'x', prenom: 'A', nom: 'B', date_naissance: '1990-01-01' }).includes('age_declare') && !S({ id: 'x', prenom: 'A', nom: 'B', date_naissance: '1990-01-01' }).includes('majorite_verifiee'));
  t('statuts : majorité vérifiée seulement si age_verifi', S({ id: 'x', age_verifi: true }).includes('majorite_verifiee'));
  t('statuts : téléphone renseigné ≠ vérifié ; e-mail vérifié si confirmé', S({ id: 'x', telephone: '0694000000', email_confirme: true }).join() .includes('telephone_renseigne') && S({ id: 'x', email_confirme: true }).includes('email_verifie'));
  t('statuts : professionnel validé (rôle) / en attente (candidature)', S({ id: 'x', role: 'partenaire' }).includes('pro_valide') && S({ id: 'x', role: 'cliente', candidature_pro: 'en_attente' }).includes('pro_en_attente'));
  t('statuts : suspendu en premier', S({ id: 'x', statut: 'suspendu' })[0] === 'suspendu');
}
console.log(`identité : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
