// Tests synthétiques de l'écran Food › Pilotage des fiches (conversion, validations, potentiel, rentabilité, étiquettes, CSV).
const M = require('./charger_ts').charger(require('path').join(__dirname, '../../src/modules/food/finalisationFiches.ts'));
let ok = 0, ko = 0; const t = (n, c) => { if (c) ok++; else { ko++; console.log('ÉCHEC', n); } };
const ligne = o => ({ id: 'r1', nom: 'Gâteau test', statut: 'actif', categorie: 'gateau', sous_cat: null, tags: [], ingredients: [{ nom: 'farine', quantite: 200 }, { nom: 'oeufs', quantite: null }], etapes: ['mélanger', ' ', 'cuire'], rendement: null, nb_parts: 8, temps_prepa: 20, temps_cuisson: null, temperature: 180, conservation: '', allergenes: [], prix_revient: null, cout_matiere: null, prix_conseille: null, validee_le: null, ...o });
// Conversion
const r = M.resumeDepuisDb(ligne({}), []);
t('ingrédients comptés', r.nbIngredients === 2);
t('quantité manquante comptée', r.nbQuantitesManquantes === 1);
t('étapes vides ignorées', r.nbEtapes === 2);
t('rendement par nb_parts', r.rendement === true);
t('rendement absent si nb_parts nul', M.resumeDepuisDb(ligne({ nb_parts: null }), []).rendement === false);
t('conservation vide = absente', r.conservation === false);
t('pas de coût inventé', r.cout === false && r.prix === false);
t('en vente via catalogue visible', M.resumeDepuisDb(ligne({}), [{ recette_id: 'r1', visible_client: true, prix: 3 }]).enVente === true);
t('produit masqué ≠ en vente', M.resumeDepuisDb(ligne({}), [{ recette_id: 'r1', visible_client: false, prix: 3 }]).enVente === false);
t('prix depuis le catalogue', M.resumeDepuisDb(ligne({}), [{ recette_id: 'r1', visible_client: false, prix: 3 }]).prix === true);
t('texte des ingrédients pour les restrictions', /farine/.test(r.texte));
t('chaînes acceptées comme ingrédients', M.resumeDepuisDb(ligne({ ingredients: ['gélatine'] }), []).texte.includes('gélatine'));
// Validations
const d = M.diagnostic(r);
const v = M.validationsNecessaires(d);
t('incomplète → test en cuisine demandé', v.some(x => /Test en cuisine/.test(x)));
t('toujours la validation finale', v.some(x => /Validation finale/.test(x)));
const dg = M.diagnostic(M.resumeDepuisDb(ligne({ ingredients: [{ nom: 'feuille de gélatine', quantite: 4 }] }), []));
t('gélatine → validation alimentaire en tête', M.validationsNecessaires(dg)[0].startsWith('Validation alimentaire'));
const dp = M.diagnostic(M.resumeDepuisDb(ligne({ nom: 'Crêpe jambon fromage' }), []));
t('porc → décision fondatrice', M.validationsNecessaires(dp)[0].startsWith('Décision fondatrice'));
// Potentiel
t('en vente → élevé', M.potentielCommercial({ ...r, enVente: true }, d, 1).niveau === 'eleve');
t('non éligible → nul', M.potentielCommercial(r, dp, 1).niveau === 'nul');
t('base → faible', M.potentielCommercial(r, { ...d, base: true }, 1).niveau === 'faible');
// Rentabilité
t('non calculable sans coût', M.rentabilite(ligne({ prix_conseille: 4 })).statut === 'non_calculable');
t('raison explicite', M.rentabilite(ligne({})).raison === 'coût et prix manquants');
const rc = M.rentabilite(ligne({ cout_matiere: 8, nb_parts: 8, prix_conseille: 4 }));
t('coût/portion = matière ÷ parts', rc.coutPortion === 1);
t('marge sur prix de vente', rc.margePct === 75);
t('prix catalogue prioritaire', M.rentabilite(ligne({ prix_revient: 1, prix_conseille: 4 }), 2).margePct === 50);
t('prix de revient prioritaire sur matière', M.rentabilite(ligne({ prix_revient: 2, cout_matiere: 80, prix_conseille: 4 })).coutPortion === 2);
// Étiquettes (réversibles, sans autre modification)
t('ajout', JSON.stringify(M.tagsApres(['a'], 'pilotage:priorite', true)) === '["a","pilotage:priorite"]');
t('ajout idempotent → null', M.tagsApres(['pilotage:priorite'], 'pilotage:priorite', true) === null);
t('retrait conserve les autres tags', JSON.stringify(M.tagsApres(['a', 'pilotage:priorite', 'b'], 'pilotage:priorite', false)) === '["a","b"]');
t('retrait absent → null', M.tagsApres(['a'], 'pilotage:a_tester', false) === null);
t('tags nuls acceptés', JSON.stringify(M.tagsApres(null, 'pilotage:a_completer', true)) === '["pilotage:a_completer"]');
// CSV
const L = M.tableauPilotage([r]).map(l => ({ ...l, potentiel: 'Moyen', marge: 'n.c.' }));
const csv = M.csvPilotage(L);
t('en-tête CSV', csv.split('\n')[0].startsWith('Recette;Univers'));
t('guillemets échappés', M.csvPilotage([{ ...L[0], nom: 'Tarte "maison"' }]).includes('"Tarte ""maison"""'));
t('une ligne par recette', csv.split('\n').length === 2);
t('alternatives gélatine proposées (5), dont poisson avec allergène', M.ALTERNATIVES_GELATINE.length === 5 && M.ALTERNATIVES_GELATINE.some(a => /poissons/.test(a.attention)));
t('détection gélatine', M.contientGelatine('Feuilles de GÉLATINE') && !M.contientGelatine('agar-agar'));
console.log(`${ok}/${ok + ko}`); if (ko) process.exit(1);
