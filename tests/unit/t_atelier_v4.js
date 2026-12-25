// Atelier pédagogique V4 : gabarits, générateurs, contrôle qualité mesuré. Usage : node tests/unit/t_atelier_v4.js
const path = require('path'); const { charger } = require('./charger_ts');
const Q = charger(path.join(__dirname, '../../src/modules/editions/atelier/controleQualite.ts'));
const G = charger(path.join(__dirname, '../../src/modules/editions/atelier/gabaritsV4.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const fiche = (ex, extra = {}) => ({ titre: 'Essai', niveau: 'CP', collection: 'gscp', exercices: ex, mise_en_page: { marge_mm: 12, format: 'A4' }, ...extra });
const a = (f) => Q.controler(f);
const a1 = (consigne, extra = {}) => a(fiche([{ type: 'texte', consigne, ...extra }]));

// 1. Référentiels
t('10 contrôles demandés', Q.CONTROLES.length === 10);
t('9 statuts demandés dans l’ordre', Q.STATUTS_V4.map(x => x[1]).join(' → ') === 'Importé → À analyser → À créer → À corriger → À vérifier → À valider → Validé → Prêt à commercialiser → Publié');
t('32 gabarits, tous avec compétence et chapitre', G.GABARITS_V4.length === 32 && G.GABARITS_V4.every(g => g.competence && g.chapitre && g.niveaux.length));
t('identifiants de gabarits uniques', new Set(G.GABARITS_V4.map(g => g.id)).size === G.GABARITS_V4.length);
t('fractions, multiplications, rendu de monnaie : passerelle', ['m_fractions', 'm_multiplications', 'm_rendre_monnaie'].every(id => G.GABARITS_V4.find(g => g.id === id).collection === 'passerelle'));
t('101 références V4 rattachées : gabarits + non converties motivées', G.GABARITS_V4.reduce((s, g) => s + g.refsAnalysees, 0) + G.REFERENCES_NON_CONVERTIES.reduce((s, r) => s + r.nombre, 0) === 101);
t('aucun gabarit ne cite une marque tierce', !G.GABARITS_V4.some(g => Q.MARQUES_TIERCES.test(JSON.stringify(g))));

// 2. Consignes proscrites
t('« Repasse sur les pointillés » bloqué', a1('Repasse sur les pointillés.').verdict === 'bloquee');
t('« Recopie le mot » bloqué', a1('Recopie le mot.').verdict === 'bloquee');
t('« Observe le modèle » bloqué', a1('Observe le modèle et continue.').verdict === 'bloquee');
t('« Continue seul » bloqué', a1('Continue seul la ligne.').verdict === 'bloquee');
t('conseil de reformulation fourni', a1('Repasse.').constats.some(c => /Suis le tracé/.test(c.message)));
t('consigne claire acceptée', a1('Trace en suivant les points.').constats.every(c => c.controle !== 'consignes'));
t('consigne trop longue signalée (à vérifier)', a1('Lis bien toutes les phrases puis entoure chaque mot qui commence par la lettre demandée et colorie ensuite le dessin qui va avec le mot que tu as trouvé dans la liste.').constats.some(c => c.controle === 'consignes' && c.gravite === 'a_verifier'));

// 3. Orthographe et traductions
t('« grenge » bloqué (attendu green)', a(fiche([{ type: 'texte', consigne: 'Classe.', texte: 'Things that are grenge' }])).constats.some(c => /green/.test(c.message)));
t('virgule décimale anglo-saxonne bloquée', a(fiche([{ type: 'texte', consigne: 'Compose.', texte: '18´50 €' }])).verdict === 'bloquee');
t('créole : toujours vérification humaine', a(fiche([{ type: 'imagier', consigne: 'Dis le mot.' }], { langue: 'gcr' })).constats.some(c => /créolophone/.test(c.message)));

// 4. Calculs, bornes, corrigés
t('évaluer 7 + 5 = 12', Q.evaluer('7 + 5') === 12);
t('évaluer 20 + 5 + 2 + 1 = 28', Q.evaluer('20 + 5 + 2 + 1') === 28);
t('évaluer 12 : 3 = 4 et 3 × 4 = 12', Q.evaluer('12 : 3') === 4 && Q.evaluer('3 x 4') === 12);
t('évaluer division non entière → null', Q.evaluer('7 : 2') === null);
const hb = a(fiche([{ type: 'addition', consigne: 'Calcule.', borne: 20, calculs: ['16 + 8', '9 + 3'], reponses: [24, 12] }]));
t('somme hors borne annoncée bloquée (16 + 8 > 20)', hb.constats.some(c => /dépasse la borne/.test(c.message)));
t('corrigé faux bloqué', a(fiche([{ type: 'addition', consigne: 'Calcule.', calculs: ['4 + 3'], reponses: [8] }])).constats.some(c => /corrigé faux/.test(c.message)));
t('corrigé incomplet bloqué', a(fiche([{ type: 'addition', consigne: 'Calcule.', calculs: ['4 + 3', '2 + 2'], reponses: [7] }])).constats.some(c => /incomplet/.test(c.message)));
t('résultat négatif bloqué', a(fiche([{ type: 'addition', consigne: 'Calcule.', calculs: ['3 - 5'], reponses: [-2] }])).verdict === 'bloquee');

// 5. Réponse unique
const multi = a(fiche([{ type: 'qcm', consigne: 'Coche le bon mode de déplacement.', items: [{ libelle: 'canard', bonnes: ['nage', 'vole'] }] }]));
t('réponses multiples non annoncées bloquées', multi.constats.some(c => /admet 2 réponses/.test(c.message)));
t('réponses multiples annoncées acceptées', a(fiche([{ type: 'qcm', consigne: 'Coche toutes les bonnes réponses.', items: [{ libelle: 'oiseau', bonnes: ['vole', 'marche'] }] }])).constats.every(c => !/admet/.test(c.message)));
t('relier : étiquette utilisée deux fois bloquée', a(fiche([{ type: 'relier', consigne: 'Relie.', items: [{ libelle: 'voiture', bonnes: ['conduire'] }, { libelle: 'camion', bonnes: ['conduire'] }] }])).constats.some(c => /plusieurs fois/.test(c.message)));
t('item sans réponse bloqué', a(fiche([{ type: 'qcm', consigne: 'Entoure.', items: [{ libelle: 'x', bonnes: [] }] }])).verdict === 'bloquee');

// 6. Labyrinthe
t('labyrinthe sans issue bloqué', a(fiche([{ type: 'labyrinthe', consigne: 'Trace le chemin.', grille: ['#####', '#D#A#', '#####'] }])).constats.some(c => /sans chemin/.test(c.message)));
t('labyrinthe avec chemin : longueur 2', Q.cheminLabyrinthe(['#####', '#D A#', '#####']) === 2);

// 7. Fractions, durées, niveau
t('parts inégales bloquées', a(fiche([{ type: 'fraction', consigne: 'Colorie.', fractions: [{ numerateur: 2, parts: 3, partsEgales: false }] }], { niveau: 'CE2', collection: 'passerelle' })).constats.some(c => /inégales/.test(c.message)));
t('3/7 sur 6 parts impossible (numérateur > parts) bloqué', a(fiche([{ type: 'fraction', consigne: 'Colorie.', fractions: [{ numerateur: 7, parts: 6, partsEgales: true }] }], { niveau: 'CE2', collection: 'passerelle' })).verdict === 'bloquee');
t('fraction au CP : renvoyée vers la passerelle', a(fiche([{ type: 'fraction', consigne: 'Colorie.', fractions: [{ numerateur: 1, parts: 2, partsEgales: true }] }])).constats.some(c => /Passerelle CE1-CE2/.test(c.message)));
t('« 1 mois = 30 jours » : durée variable à vérifier', a(fiche([{ type: 'texte', consigne: 'Complète.', texte: '1 mois équivaut à … jours' }], { niveau: 'CE2', collection: 'passerelle' })).constats.some(c => /durée variable/.test(c.message)));

// 8. Écriture
t('police penchée en substitut bloquée', a(fiche([{ type: 'ecriture', consigne: 'Écris en cursive.' }], { police: { ecriture: 'Dancing Script' } })).constats.some(c => c.controle === 'ecriture' && c.gravite === 'bloquant'));
t('cursive demandée sans police vérifiée bloquée', a(fiche([{ type: 'ecriture', consigne: 'Écris le mot en lettres attachées.' }])).verdict === 'bloquee');
const pv = a(fiche([{ type: 'ecriture', consigne: 'Écris le mot en cursive.' }], { police: { ecriture: Q.POLICE_CURSIVE_VERIFIEE } }));
t('police liée vérifiée acceptée, contrôle visuel demandé', pv.constats.filter(c => c.controle === 'ecriture').every(c => c.gravite === 'a_verifier'));

// 9. Mise en page, impression
t('débordement mesuré bloqué', a(fiche([{ type: 'texte', consigne: 'Lis.' }], { mise_en_page: { marge_mm: 12, format: 'A4', blocs: [{ texte: 'Un titre beaucoup trop long pour une petite étiquette', taille_pt: 16, largeur_mm: 40 }] } })).constats.some(c => c.controle === 'mise_en_page'));
t('marge de 5 mm bloquée', a(fiche([{ type: 'texte', consigne: 'Lis.' }], { mise_en_page: { marge_mm: 5, format: 'A4' } })).constats.some(c => /Marge/.test(c.message)));
t('corps 10 pt au CP : à vérifier', a(fiche([{ type: 'texte', consigne: 'Lis.' }], { mise_en_page: { marge_mm: 12, format: 'A4', blocs: [{ texte: 'Lis', taille_pt: 10, largeur_mm: 100 }] } })).constats.some(c => /12 pt/.test(c.message)));

// 10. Originalité, produits exclus, laïcité, images
t('marque tierce bloquée', a(fiche([{ type: 'texte', consigne: 'Lis.' }], { texteLibre: 'liveworksheets' })).constats.some(c => c.controle === 'originalite'));
t('jambon (porc) bloqué', a(fiche([{ type: 'imagier', consigne: 'Dis le mot.', texte: 'ham / le jambon' }])).constats.some(c => /Produit exclu/.test(c.message)));
t('canard bloqué', a(fiche([{ type: 'qcm', consigne: 'Colorie.', items: [{ libelle: 'canard', bonnes: ['nage'] }] }])).constats.some(c => /Produit exclu/.test(c.message)));
t('Père Noël : laïcité à vérifier', a(fiche([{ type: 'texte', consigne: 'Aide le Père Noël.' }])).constats.some(c => /Laïcité/.test(c.message)));
t('image non validée : à vérifier', a(fiche([{ type: 'qcm', consigne: 'Entoure.', items: [{ libelle: 'mangue', image: 'mangue', bonnes: ['mangue'] }] }], { illustrations: [{ id: 'mangue', validee: false }] })).constats.some(c => c.controle === 'mot_image'));
t('illustration de source externe bloquée', a(fiche([{ type: 'texte', consigne: 'Lis.' }], { illustrations: [{ id: 'x', validee: true, source: 'banque web' }] })).verdict === 'bloquee');

// 11. Verdicts et statuts
const propre = a(fiche([{ type: 'addition', consigne: 'Calcule.', borne: 10, calculs: ['3 + 4'], reponses: [7] }]));
t('fiche propre : prête à valider, jamais « validée »', propre.verdict === 'prete_a_valider' && !/validée\b(?! automatiquement)/.test(propre.resume.replace('Prête à valider', '')));
t('statut a_valider + vérif. humaine → « À vérifier »', Q.statutAffiche('a_valider', 'verification_humaine') === 'a_verifier');
t('statut a_valider + bloquée → « À corriger »', Q.statutAffiche('a_valider', 'bloquee') === 'a_corriger');
t('pret_publier → « Prêt à commercialiser »', Q.libelleStatutV4(Q.statutAffiche('pret_publier')) === 'Prêt à commercialiser');
t('idee → « Importé »', Q.statutAffiche('idee') === 'importe');

// 12. Générateurs : chaque production passe le contrôle sans blocage
const add = G.additionsBornees({ borne: 20, nombre: 30, operation: 'mixte', graine: 7 });
t('additions bornées : 30 calculs, tous ≤ 20 et ≥ 0', add.calculs.length === 30 && add.calculs.every(k => { const v = Q.evaluer(k); return v >= 0 && v <= 20; }));
t('additions bornées : corrigé exact', add.calculs.every((k, i) => Q.evaluer(k) === add.reponses[i]));
t('additions bornées : contrôle sans blocage', a(fiche([add])).verdict !== 'bloquee');
t('même graine = même fiche', JSON.stringify(G.additionsBornees({ borne: 10, nombre: 5, graine: 3 })) === JSON.stringify(G.additionsBornees({ borne: 10, nombre: 5, graine: 3 })));
const cmp = G.comparer({ max: 99, nombre: 12, graine: 2 });
t('comparer : une seule réponse par paire et égalités présentes', cmp.items.every(i => i.bonnes.length === 1) && cmp.items.some(i => i.bonnes[0] === '='));
const dr = G.droiteNumerique({ debut: 0, fin: 20, manquants: 5, graine: 4 });
t('droite : 5 cases vides, extrémités visibles', dr.graduations.filter(x => x === null).length === 5 && dr.graduations[0] === 0 && dr.graduations[20] === 20);
const pb = G.probleme3Etapes({ nombre: 4, max: 10, graine: 5 });
t('problèmes : résultats dans la borne et corrigé exact', pb.problemes.every(p => p.resultat >= 0 && p.resultat <= 10) && a(fiche([pb])).verdict !== 'bloquee');
t('problèmes : aucun produit exclu dans les contextes', !G.CONTEXTES.some(c => Q.PRODUITS_EXCLUS.test(JSON.stringify(c))));
const mo = G.monnaie({ max: 30, nombre: 6, graine: 9 });
t('monnaie : valeurs réelles, total ≤ 30, corrigé exact', mo.lignes.every(l => l.valeurs.every(v => G.VALEURS_EUROS.includes(v)) && l.total <= 30) && a(fiche([mo])).constats.every(c => c.controle !== 'reponses'));
for (let s = 1; s <= 20; s++) { const lb = G.labyrinthe({ largeur: 6, hauteur: 8, graine: s }); if (Q.cheminLabyrinthe(lb.grille) < 0) { t('labyrinthe solvable graine ' + s, false); } }
t('labyrinthes générés : 20/20 solvables', true);
const lm = G.lettresMobiles({ mots: ['ANANAS', 'COLIBRI', 'PIROGUE'], graine: 1 });
t('lettres mobiles : mêmes lettres, ordre changé', lm.cartes.every(c => c.lettres.slice().sort().join('') === c.mot.split('').sort().join('') && c.lettres.join('') !== c.mot));
t('aiguilles : 3 h 30 → heures 105°, minutes 180°', G.angleAiguilles(3, 30).heures === 105 && G.angleAiguilles(3, 30).minutes === 180);
const hr = G.heure({ mode: 'quart', nombre: 9, graine: 2 });
t('heures : 9 horloges distinctes', new Set(hr.horloges.map(x => x.h + ':' + x.m)).size === 9);
const fr = G.fractions({ nombre: 15, graine: 3 });
t('fractions générées : parts égales, numérateur ≤ parts', fr.fractions.every(x => x.partsEgales && x.numerateur <= x.parts));
t('fractions générées : contrôle passerelle sans blocage', a(fiche([fr], { niveau: 'CE2', collection: 'passerelle' })).verdict !== 'bloquee');
const im = G.imagier({ theme: 'fruits', langue: 'gcr' });
t('imagier créole : chaque mot marqué « à vérifier »', im.mots.length === 6 && im.mots.every(m => m.aVerifier));
t('imagier anglais : green (pas grenge)', G.imagier({ theme: 'couleurs', langue: 'en' }).mots.some(m => m.cible === 'green'));
t('lexique sans produit exclu', !Q.PRODUITS_EXCLUS.test(JSON.stringify(G.LEXIQUE)));

console.log(`${ok}/${n}`); process.exit(ok === n ? 0 : 1);
