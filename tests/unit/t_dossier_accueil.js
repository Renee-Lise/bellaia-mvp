// Dossier d'accueil de l'assistante éditoriale : statut non présumé, cohérence avec les droits réellement appliqués.
const path = require('path'); const { charger } = require('./charger_ts');
const A = charger(path.join(__dirname, '../../src/modules/voix/dossierAccueil.ts'));
const E = charger(path.join(__dirname, '../../src/modules/voix/editorial.ts'));
let ok = 0, ko = 0; const t = (n, c) => { if (c) ok++; else { ko++; console.log('ÉCHEC : ' + n); } };

const d = A.construireDossierAccueil();
t('brouillon à vérifier, jamais signé', d.statut_document === 'brouillon_a_verifier' && /BROUILLON À VÉRIFIER/.test(d.contenu) && /\[SIGNATURES\]/.test(d.contenu));
t('aucun statut présumé par défaut', /Statut : \*\*À définir \(aucun statut présumé\)\*\*/.test(d.contenu) && !/\(statut retenu\)/.test(d.contenu));
t('les 4 statuts possibles sont décrits avec leurs pièces', ['Salariée', 'Indépendante (prestataire)', 'Stagiaire', 'Bénévole'].every(s => d.contenu.includes('### ' + s)));
t('prénom absent : champ à compléter, rien d\'inventé', d.contenu.includes('[PRÉNOM]') && d.contenu.includes('[DATE]'));
t('chaque permission réellement accordée figure au dossier', E.PERMISSIONS_EDITORIALES.every(p => d.contenu.includes(p.libelle)));
t('permissions sensibles signalées « sur autorisation »', E.PERMISSIONS_EDITORIALES.filter(p => p.sensibilite === 'sensible').every(p => d.contenu.includes(p.libelle + ' (sur autorisation explicite de la fondatrice)')));
t('tous les interdits par défaut figurent au dossier', E.INTERDITS_PAR_DEFAUT.every(i => d.contenu.includes(i)));
t('les 12 statuts du circuit, dans l\'ordre', E.STATUTS_CIRCUIT.every((s, i) => d.contenu.includes(`${i + 1}. ${s[1]}`)));
t('statuts réservés à la fondatrice cités', E.RESERVES_FONDATRICE.every(r => d.contenu.includes(E.libelleStatut(r))));
t('adultes jamais visibles, jeunesse séparée', /contenus pour adultes ne sont jamais visibles/i.test(d.contenu) && /Contenus adultes BSH/.test(d.contenu));
t('aucune donnée réelle d\'enfant dans les essais', /Aucune donnée réelle d'enfant/.test(d.contenu));
t('transmission honnête rappelée', /transmission en attente, non envoyée/.test(d.contenu));
t('instruction écrite jamais exécutée', /n'est jamais exécutée/.test(d.contenu));
t('mot de passe jamais transmis', /jamais transmis/.test(d.contenu));
t('aucune référence d\'article de loi affirmée sans vérification', !/article[s]? \d+|L\d{3,4}-\d+/i.test(d.contenu) && /À VÉRIFIER/.test(d.contenu));
const ds = A.construireDossierAccueil({ prenom: 'Awa', statut: 'independante', date_arrivee: '05/01/2027' });
t('statut choisi : marqué « retenu », les autres restent visibles', /### Indépendante \(prestataire\) \(statut retenu\)/.test(ds.contenu) && ds.contenu.includes('### Salariée') && /Prénom : Awa/.test(ds.contenu));
t('indépendante : SIRET vérifié et aucune fiche de paie', /SIRET/.test(ds.contenu) && /n'établit pas de fiche de paie/.test(ds.contenu));
t('statut inconnu : retombe sur « à définir »', /À définir/.test(A.construireDossierAccueil({ statut: 'xyz' }).contenu.split('\n').find(x => x.startsWith('Statut :'))));
t('semaine 1 : 5 jours, essai sur texte inventé', A.SEMAINE_UNE.length === 5 && /texte inventé/.test(d.contenu));

console.log(`t_dossier_accueil : ${ok}/${ok + ko}`); if (ko) process.exit(1);
