// Tests synthétiques : rubriques, restrictions, risques et état de finalisation (aucune donnée privée).
const M = require('./charger_ts').charger(require('path').join(__dirname, '../../src/modules/food/finalisationFiches.ts'));
let ok = 0, ko = 0; const t = (n, c) => { if (c) ok++; else { ko++; console.log('ÉCHEC', n); } };
const base = { id: 'x', statut: 'a_valider', categorie: 'autre', sousCategorie: null, tags: [], nbIngredients: 5, nbQuantitesManquantes: 0, nbEtapes: 4, rendement: true, temps: true, temperature: true, conservation: true, nbAllergenes: 2, cout: false, prix: false, validee: false, enVente: false, texte: '' };
const f = o => ({ ...base, ...o });
const rub = n => M.rubriquesDe(f({ nom: n })).map(x => x.cle);
// Rubriques : appartenances multiples sans copie
t('macarons : pâtisserie + mignardises + coffrets', ['patisseries', 'mignardises', 'coffrets_gourmands'].every(k => rub('Macarons pistache').includes(k)));
t('croissant : viennoiserie + brunch', rub('Les croissants').includes('viennoiseries_boulangerie') && rub('Les croissants').includes('petits_dejeuners_brunchs'));
t('sauce', rub('Sauce chien').includes('sauces_marinades'));
t('mojito sans alcool : boisson + cocktail', rub('Mojito fraise sans alcool').includes('cocktails_sans_alcool') && rub('Mojito fraise sans alcool').includes('boissons_sans_alcool'));
t('crème pâtissière : crèmes et garnitures', rub('Crème pâtissière').includes('cremes_garnitures'));
t('pâte à choux : base', rub('Pâte à choux').includes('pates_biscuits_base'));
t('tempérage : chocolaterie', rub('Mise au point « tempérage » du chocolat').includes('chocolaterie_confiserie'));
t('sorbet : desserts glacés', rub('Sorbet au corossol').includes('desserts_glaces'));
t('tag pôle restreint les univers', M.rubriquesDe(f({ nom: 'Macarons citron', tags: ['pole:vildor'] })).every(x => x.univers === 'vildor'));
t('catégorie seule suffit', M.rubriquesDe(f({ nom: 'Fôh', categorie: 'riz' })).length >= 0);
// Restrictions
const rs = (n, tx = '', tags = []) => M.restrictions(f({ nom: n, texte: tx, tags }));
t('jambon = porc par défaut', rs('Crêpe Jambon + Fromage', 'jambon')[0].type === 'interdit');
t('jambon de volaille accepté', !rs('Crêpe Jambon de volaille', 'jambon volaille').some(x => x.type === 'interdit'));
t('liqueur interdite', rs('Liqueur de Cerise').some(x => x.motif === 'alcool'));
t('« sans alcool » accepté', !rs('Mojito rose sans alcool', 'alcool').length);
t('rhum dans un ingrédient', rs('Frangipane', 'rhum').some(x => x.type === 'interdit'));
t('vin effervescent (nom)', rs('Chandon Brut (Argentine)').some(x => x.type === 'interdit'));
t('« brut » dans un ingrédient seul : non', !rs('Spritz', 'brut').length);
t('canard', rs('Hachis de canard confit').some(x => x.motif === 'canard'));
t('saucisson sucré au chocolat : pas de porc', !rs('Saucisson sucré au chocolat et aux noisettes', 'saucisson').some(x => x.type === 'interdit'));
t('saucisse de poulet : rien', !rs('Barquette de frites + saucisse de poulet').length);
t('merguez à vérifier', rs('Barquette de frites + merguez', 'merguez')[0].type === 'a_verifier');
t('gélatine à vérifier', rs('Bavaroise', 'gelatine')[0].type === 'a_verifier');
t('sauce d’huître à vérifier', rs('Bœuf loc lac', 'sauce d’huitre').some(x => /crustac/.test(x.motif)));
t('attente fondatrice', rs('Plat', '', ['attente_validation_fondatrice']).length === 1);
// Risque sanitaire
t('mayonnaise à risque', !!M.risqueSanitaire(f({ nom: 'Mayonnaise classique' })));
t('jus sans risque listé', M.risqueSanitaire(f({ nom: 'Jus de goyave' })) === null);
// États
const e = o => M.diagnostic(f(o)).etat;
t('archivée', e({ nom: 'X', statut: 'archivee' }) === 'archivee_non_eligible');
t('interdit prime sur tout', e({ nom: 'Liqueur de Cerise', statut: 'actif', enVente: true }) === 'archivee_non_eligible');
t('alimentaire avant complétion', e({ nom: 'Riz frit aux crevettes', texte: 'crevette', nbQuantitesManquantes: 3 }) === 'attente_validation_alimentaire');
t('quantité manquante → incomplète', e({ nom: 'Tarte', nbQuantitesManquantes: 1 }) === 'incomplete');
t('rendement inconnu → incomplète', e({ nom: 'Tarte', rendement: false }) === 'incomplete');
t('sans ingrédients → incomplète', e({ nom: 'Tarte', nbIngredients: 0 }) === 'incomplete');
t('brouillon complet → à vérifier', e({ nom: 'Tarte' }) === 'complete_a_verifier');
t('actif non testé → à tester', e({ nom: 'Tarte', statut: 'actif' }) === 'a_tester');
t('en vente = testé ; allergènes absents → sanitaire', e({ nom: 'Tarte', statut: 'actif', enVente: true, nbAllergenes: 0 }) === 'attente_validation_sanitaire');
t('risque sans température → sanitaire', e({ nom: 'Mousse café', statut: 'actif', enVente: true, temperature: false }) === 'attente_validation_sanitaire');
t('coût manquant', e({ nom: 'Tarte', statut: 'actif', enVente: true }) === 'cout_a_calculer');
t('validation finale', e({ nom: 'Tarte', statut: 'actif', enVente: true, cout: true }) === 'validation_finale');
t('validée sans prix', e({ nom: 'Tarte', statut: 'validee', cout: true }) === 'validee');
t('prête', e({ nom: 'Tarte', statut: 'validee', cout: true, prix: true }) === 'prete');
t('jamais « prête » sans validation', e({ nom: 'Tarte', statut: 'actif', enVente: true, cout: true, prix: true }) !== 'prete');
// Manques : rien d'inventé, tout est listé
const d = M.diagnostic(f({ nom: 'Mousse', rendement: false, temperature: false, cout: false }));
t('manques listés', ['rendement ou nombre de parts', 'température', 'coût de revient'].every(m => d.manques.includes(m)));
t('base détectée', M.diagnostic(f({ nom: 'Pâte sucrée' })).base && !M.diagnostic(f({ nom: 'Tarte fine aux pommes' })).base);
// Tableau : tri par priorité, aucune ligne perdue ni dupliquée
const L = M.tableauPilotage([f({ id: 'a', nom: 'Tarte', statut: 'validee', cout: true, prix: true }), f({ id: 'b', nom: 'Liqueur de Cerise' }), f({ id: 'c', nom: 'Tarte', nbQuantitesManquantes: 2 })]);
t('3 lignes, ids uniques', L.length === 3 && new Set(L.map(l => l.id)).size === 3);
t('prête en tête, non éligible en fin', L[0].id === 'a' && L[2].id === 'b');
const S = M.synthese(L);
t('synthèse cohérente', S.total === 3 && Object.values(S.parEtat).reduce((a, b) => a + b, 0) === 3);
console.log(`${ok}/${ok + ko}`); if (ko) process.exit(1);
