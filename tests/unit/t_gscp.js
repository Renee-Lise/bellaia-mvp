// Mon grand cahier GS-CP : règles pures (données SYNTHÉTIQUES : aucun contenu du cahier dans le dépôt public).
// Option : GSCP_DOSSIER=<dossier privé> rejoue en plus les contrôles sur le vrai catalogue (hors dépôt).
const { charger } = require('./charger_ts');
const fs = require('fs'), path = require('path');
const R = charger(path.join(__dirname, '../../src/modules/editions/gscp/regles.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC :', nom); };

// Séparation public / privé
const ex = (type, donnees, corrige, numero = 1) => ({ numero, type, consigne: 'Consigne', donnees, corrige });
const sep = (e) => R.separerExercice(e);
const s1 = sep(ex('selection', [['X', 'Y'], ['Y', 'X']], [1, 4]));
t('sélection : grille publique, indices de solution privés', s1.public.mode === 'interactif' && !JSON.stringify(s1.public).includes('[1,4]') && JSON.stringify(s1.prive.corrige) === '[1,4]');
const s2 = sep(ex('combinatoire', [['r', 'i', 'ri'], ['t', 'o', 'to']], ['ri', 'to']));
t('combinatoire : syllabe-solution retirée des données publiques', JSON.stringify(s2.public.donnees) === '[["r","i"],["t","o"]]');
const s3 = sep(ex('ordre_syllabes', [[['ba', 'ca'], 'caba'], [['de', 'fe'], 'defe']], ['caba', 'defe']));
t('ordre des syllabes : mot-solution retiré ; jamais dans l\'ordre de la solution', !JSON.stringify(s3.public).includes('caba') && JSON.stringify(s3.public.donnees[1]) === '["fe","de"]');
const s4 = sep(ex('ordre_phrase', [[['dort', 'Zoé'], 'Zoé dort.']], ['Zoé dort.']));
t('ordre de phrase : phrase-solution retirée', !JSON.stringify(s4.public).includes('Zoé dort'));
const s5 = sep(ex('dictee_mots', { nombre: 2, liste_adulte: ['zinc', 'quai'] }, ['zinc', 'quai']));
t('dictée : seule la quantité est publique, la liste est réservée à l\'adulte', s5.public.mode === 'adulte' && JSON.stringify(s5.public.donnees) === '{"nombre":2}' && JSON.stringify(s5.prive.donnees_adulte) === '["zinc","quai"]');
const s6 = sep(ex('choix', { mot: 'KIWI', lettres: ['K', 'B'] }, 'K'));
t('choix : le mot écrit (qui révèle la réponse) n\'est pas public', !JSON.stringify(s6.public).includes('KIWI') && s6.public.mode === 'adulte');
const s7 = sep(ex('association', { gauche: ['A', 'B'], droite: ['b', 'a'] }, { A: 'a', B: 'b' }));
t('association : correspondances privées', !JSON.stringify(s7.public).includes('"A":"a"'));
const s7b = sep(ex('association', { gauche: ['A', 'B'], droite: ['b', 'a'] }, ['a', 'b']));
t('association : corrigé en liste normalisé en correspondances et vérifiable', JSON.stringify(s7b.prive.corrige) === '{"A":"a","B":"b"}' && JSON.stringify(R.verifierReponse('association', s7b.prive.corrige, { A: 'a', B: 'a' })) === '[true,false]');
const s8 = sep(ex('type_inconnu_v9', { secret: 'x' }, 'x'));
t('type inconnu : PDF seulement, aucune donnée exposée', s8.public.mode === 'pdf' && s8.public.donnees === null);
const s9 = sep(ex('ecriture', ['Q'], 'Observation du tracé.'));
t('écriture : observation humaine (pas de correction automatique)', s9.public.mode === 'observation' && s9.public.donnees === null);
t('aucun champ « corrige » dans la partie publique', [s1, s2, s3, s4, s5, s6, s7, s8, s9].every(s => !('corrige' in s.public)));

// Vérification serveur
t('sélection juste / incomplète', R.verifierReponse('selection', [1, 4], [4, 1])[0] === true && R.verifierReponse('selection', [1, 4], [1])[0] === false);
t('calcul : résultat par élément', JSON.stringify(R.verifierReponse('calcul', [3, 5], ['3', 4])) === '[true,false]');
t('déterminant : sans tenir compte de la casse ni des accents', JSON.stringify(R.verifierReponse('determinant', ['une', 'un'], ['Une', 'un'])) === '[true,true]');
t('ordre de nombres', JSON.stringify(R.verifierReponse('ordre_nombres', [[1, 2, 3]], [['1', '2', '3']])) === '[true]');
t('écriture, dictée, réponse libre : non vérifiables automatiquement', R.verifierReponse('ecriture', 'x', 'x') === null && R.verifierReponse('dictee', ['a'], ['a']) === null && R.verifierReponse('expression_libre', null, 'x') === null);
t('la vérification ne renvoie que des booléens', R.verifierReponse('association', { A: 'a' }, { A: 'b' }).every(x => typeof x === 'boolean'));

// Domaines, consignes, statuts
t('20 domaines', R.DOMAINES.length === 20);
t('domaines : éditorial + types d\'exercices', JSON.stringify(R.domainesFiche('Mathématiques • Monnaie', ['monnaie_jeu', 'problemes_monnaie'])) === '["problemes","monnaie"]');
t('consignes proscrites détectées', !R.consigneConforme('Repasse sur le modèle') && !R.consigneConforme('Continue seul') && R.consigneConforme('Suis les pointillés.'));
t('publication réservée à la fondatrice', R.transitionFiche('valide', 'publie', true) && !R.transitionFiche('valide', 'publie', false) && !R.transitionFiche('brouillon', 'publie', true));

// Contrôle de catalogue (synthétique)
const fiches = Array.from({ length: 117 }, (_, i) => ({ id: String(i + 1).padStart(3, '0'), titre: 'T', niveau: 'GS', domaine: 'Jeux', page_pdf: i + 5, exercices: [ex('calcul', [[1, 1, '+']], [2])] }));
const cat = { collection_id: R.COLLECTION_ID, titre: 'T', version: '1', nombre_fiches: 117, fiches };
t('catalogue synthétique conforme', R.controlerCatalogue(cat, 121).ok);
t('doublon d\'identifiant détecté', !R.controlerCatalogue({ ...cat, fiches: [...fiches.slice(0, 116), { ...fiches[0], page_pdf: 200 }] }, 121).ok);
t('page hors PDF détectée', !R.controlerCatalogue({ ...cat, fiches: fiches.map((f, i) => i ? f : { ...f, page_pdf: 999 }) }, 121).ok);

// Option : vrai catalogue (dossier privé, jamais dans le dépôt)
if (process.env.GSCP_DOSSIER) {
  const c = JSON.parse(fs.readFileSync(path.join(process.env.GSCP_DOSSIER, 'BellaStudio_GS_CP_activites.json'), 'utf8'));
  const k = R.controlerCatalogue(c, 121);
  t('vrai catalogue : 117 fiches, identifiants et pages uniques', k.ok);
  const publics = c.fiches.flatMap(f => f.exercices.map(e => ({ f, e, s: R.separerExercice(e) })));
  // Fuite : (hors association, dont les deux colonnes sont par nature visibles ; seul l'appariement est privé) une solution textuelle (mot ou phrase de 3 lettres ou plus) présente telle quelle dans les données publiques d'un exercice interactif.
  const fuites = publics.filter(({ e, s }) => s.public.mode === 'interactif' && e.type !== 'association' && [].concat(e.corrige || []).flat(3).some(v => typeof v === 'string' && v.length >= 3 && JSON.stringify(s.public.donnees).includes(JSON.stringify(v))));
  t(`vrai catalogue : aucune solution textuelle dans les données publiques interactives (${fuites.length})`, fuites.length === 0);
  if (fuites.length) console.log(fuites.slice(0, 5).map(x => `${x.f.id}/${x.e.numero} ${x.e.type}`).join('\n'));
  const modes = {}; publics.forEach(({ s }) => { modes[s.public.mode] = (modes[s.public.mode] || 0) + 1; }); console.log('modes :', JSON.stringify(modes));
}
console.log(`gscp : ${ok}/${n}`);
process.exit(ok === n ? 0 : 1);
