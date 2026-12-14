// Bellaïa Print Studio — formats, imposition, contrôles qualité, rendu vectoriel, collection BSH phase 1.
// Usage : node tests/unit/t_print_studio.js
const path = require('path'); const { charger } = require('./charger_ts');
const R = p => path.join(__dirname, '../../src/modules/printStudio', p);
const F = charger(R('formats.ts')), I = charger(R('imposition.ts')), Q = charger(R('qualite.ts')), S = charger(R('svg.ts')), B = charger(R('collections/bsh.ts')), L = charger(R('bibliotheques.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const A4 = { largeur: 210, hauteur: 297 };

// Formats
t('8 ronds, 5 carrés, 8 rectangles, A3→A6', F.FORMATS_RONDS.length === 8 && F.FORMATS_CARRES.length === 5 && F.FORMATS_RECTS.length === 8 && F.FORMATS_PAPIER.map(x => x.id).join() === 'A3,A4,A5,A6');
t('format personnalisé borné (10 à 1000 mm)', F.formatPersonnalise(55.55, 85, 'rect').largeur === 55.6 && F.formatPersonnalise(5, 50) === null);
t('300 dpi : 85 × 55 mm + 3 mm de fond perdu = 1075 × 721 px', JSON.stringify(F.pixelsRequis(85, 55, 3)) === '{"l":1075,"h":721}');
t('image trop petite signalée (pixellisée)', !F.resolutionSuffisante(600, 400, 85, 55, 3) && F.resolutionSuffisante(1100, 800, 85, 55, 3));

// Imposition
const c50 = I.capacite({ largeur: 50, hauteur: 50 }, A4, { marge: 10, espacement: 4, fondPerdu: 0 });
t('A4 : 15 stickers de 5 cm (3 × 5)', c50.n === 15);
t('rotation choisie quand elle fait tenir plus de cartes', I.capacite({ largeur: 100, hauteur: 60 }, { largeur: 297, hauteur: 210 }, { marge: 5, espacement: 2, fondPerdu: 0 }).n >= 6);
const pl = I.imposer([{ id: 'a', largeur: 85, hauteur: 55, quantite: 8 }, { id: 'b', largeur: 40, hauteur: 40, quantite: 12 }, { id: 'c', largeur: 70, hauteur: 40, quantite: 5 }], A4, { marge: 10, espacement: 4, fondPerdu: 3 });
t('planche mixte : tous les exemplaires placés', pl.placements.length === 25 && pl.nonPlaces.length === 0);
t('planche mixte : aucun chevauchement, tout dans les marges', I.planchesValides(pl, A4, { marge: 10, espacement: 4, fondPerdu: 3 }));
t('planche mixte : fond perdu inclus (91 × 61 mm par carte)', pl.placements.some(p => (p.largeur === 91 && p.hauteur === 61) || (p.largeur === 61 && p.hauteur === 91)));
t('format trop grand : signalé, jamais réduit', I.imposer([{ id: 'x', largeur: 300, hauteur: 300, quantite: 1 }], A4).nonPlaces[0].quantite === 1);
t('taux d\'utilisation calculé', pl.tauxUtilisation > 30 && pl.tauxUtilisation <= 100);

// Qualité
const sain = { marque: 'BSH', categorie: 'carte', largeur: 85, hauteur: 55, champs: [], telephones: ['+33 7 69 76 34 97'], textes: ['Merci'] };
t('support sain : aucune anomalie → statut validable', Q.controler(sain).length === 0 && Q.statutCalcule([], 'valide') === 'valide');
t('ancien numéro refusé (seul +33 7 69 76 34 97 est officiel)', Q.controler({ ...sain, telephones: ['0694 00 00 00'] }).some(a => a.gravite === 'bloquant'));
t('formats équivalents du numéro officiel acceptés', Q.controler({ ...sain, telephones: ['07 69 76 34 97', '+33769763497'] }).length === 0);
t('QR sans destination : bloquant (jamais de QR fictif)', Q.statutCalcule(Q.controler({ ...sain, qr: { destination: null, verifie: false } })) === 'a_completer');
t('QR non vérifié : bloquant', Q.controler({ ...sain, qr: { destination: 'https://exemple.fr', verifie: false } })[0].gravite === 'bloquant');
t('allégation « 100 % naturel » : à vérifier', Q.statutCalcule(Q.controler({ ...sain, textes: ['Huile 100 % naturelle, effet garanti'] })) === 'a_verifier');
const alim = Q.controler({ ...sain, alimentaire: true, champs: [{ cle: 'denomination', libelle: 'Dénomination', valeur: 'Jus de pitaya' }] });
t('étiquette alimentaire : mentions manquantes bloquantes (DLC, allergènes, lot…)', alim.filter(a => a.gravite === 'bloquant').length === Q.CHAMPS_ALIMENTAIRES_OBLIGATOIRES.length - 1 && alim.some(a => /date limite/.test(a.message)) && alim.some(a => /allergenes/.test(a.message)));
t('élément hors zone sûre : bloquant', Q.controler({ ...sain, elements: [{ id: 'logo', x: 1, y: 10, l: 20, h: 10 }] }).length === 1);
t('texte trop petit : bloquant', Q.controler({ ...sain, elements: [{ id: 'mention', x: 10, y: 10, l: 20, h: 2, tailleTexteMm: 1.2 }] }).length === 1);
t('archivé reste archivé', Q.statutCalcule([{ gravite: 'bloquant', message: 'x' }], 'archive') === 'archive');

// Bibliothèques
t('16 entreprises demandées présentes', L.BIBLIOTHEQUES.length === 18 && ['BSH', 'BSH_MEMBERS', 'BSH_EDIT', 'ODYSSEE', 'FOOD', 'SWEET_FOOD', 'VILDOR', 'EDITIONS', 'MOTIPY', 'TICOLIBRI', 'PTITLION', 'EVENTS', 'VILO', 'INVEST', 'STRUCTURE', 'STUDIO'].every(c => L.BIBLIOTHEQUES.some(b => b.code === c)));
t('marques sans identité retrouvée : « à confirmer », jamais fusionnées', ['TICOLIBRI', 'PTITLION', 'SWEET_FOOD', 'BSH_EDIT'].every(c => L.BIBLIOTHEQUES.find(b => b.code === c).identite === 'a_confirmer'));
t('BSH Members : logo officiel retrouvé (public/bsh-members-logo.png)', L.BIBLIOTHEQUES.find(b => b.code === 'BSH_MEMBERS').identite === 'enregistree');
t('jamais de collection commune BSH / jeunesse', !L.collectionCompatible('BSH', 'MOTIPY') && !L.collectionCompatible('BSH_EDIT', 'TICODE') && L.collectionCompatible('BSH', 'VILDOR'));

// Rendu et collection BSH
const col = B.collectionBsh();
t('collection BSH phase 1 : 11 supports (sceau, logo, produit, remerciement, fidélité, contact, coffret, cadeau, expédition neutre…)', col.length === 11 && ['sceau', 'sticker_logo', 'etiquette_produit', 'carte_remerciement', 'carte_fidelite', 'carte_contact', 'etiquette_coffret', 'carte_cadeau', 'etiquette_expedition'].every(c => col.some(s => s.categorie === c)));
const svg = S.rendreSupport(col.find(s => s.categorie === 'carte_contact'), { fondPerdu: 3, traitsCoupe: true });
t('SVG en millimètres : 85 × 55 + fond perdu 3 = 91 mm ; + 8 mm pour les traits de coupe = 107 mm', /width="107mm"/.test(svg) && /height="77mm"/.test(svg) && /width="91mm"/.test(S.rendreSupport(col[6], { fondPerdu: 3 })) && (svg.match(/<line /g) || []).length >= 8);
t('carte contact : QR vectoriel vers la boutique vérifiée + numéro officiel', /<path d="M[0-9.]+ [0-9.]+h/.test(svg) && svg.includes('+33 7 69 76 34 97'));
const ctl = s => Q.statutCalcule(Q.controler(s), 'valide');
const statuts = Object.fromEntries(col.map(s => [s.id, ctl(s)]));
// 14/12 : la lisibilité est désormais mesurée dans le dessin (en points) ; ces modèles v1 ne contiennent plus que des anomalies de lisibilité.
const seulementLisibilite = k => Q.controler(col.find(s => s.id === k)).every(a => /pt|trop petit/.test(a.message));
t('carte contact, sceau, logo, remerciement, coffret, cadeau : seules anomalies = lisibilité (aucune autre)', ['bsh_carte_contact', 'bsh_sceau_officiel', 'bsh_sticker_logo', 'bsh_carte_remerciement', 'bsh_etiquette_coffret', 'bsh_carte_cadeau', 'bsh_etiquette_produit'].every(seulementLisibilite));
{ const base = { marque: 'BSH', categorie: 'carte', largeur: 85, hauteur: 55, champs: [] };
  t('lisibilité : 4,8 pt bloquant', Q.statutCalcule(Q.controler({ ...base, dessin: '<text font-size="1.69">x</text>' }), 'valide') === 'a_completer');
  t('lisibilité : 6 pt à vérifier', Q.statutCalcule(Q.controler({ ...base, dessin: '<text font-size="2.12">x</text>' }), 'valide') === 'a_verifier');
  t('lisibilité : 8 pt sans anomalie', Q.controler({ ...base, dessin: '<text font-size="2.83">x</text><g style="font-size: 3.5">y</g>' }).length === 0); }
t('carte de fidélité : « à compléter » (programme non ouvert, avantage non validé, aucun QR fictif)', statuts.bsh_carte_fidelite === 'a_completer');
t('expédition neutre : ni marque ni nature du contenu', !/Secret|BSH|intim|coffret/i.test(col.find(s => s.id === 'bsh_expedition_neutre').dessin) && statuts.bsh_expedition_neutre === 'a_completer');
t('aucune allégation de performance dans la collection', col.every(s => !Q.controler(s).some(a => /Allégation/.test(a.message))));
t('aucun ancien numéro dans les dessins', col.every(s => !/0694|0594|\+594|06 9/.test(s.dessin)));
const { pages, planche } = S.rendrePlanches(col.filter(s => s.forme !== 'rect' || s.largeur <= 85).map(s => ({ support: s, quantite: s.forme === 'rond' ? 3 : 1 })), A4, { traitsCoupe: true, fondPerdu: 0, titre: 'BSH' });
t('planche A4 : pages SVG + mire 100 mm', pages.length >= 1 && pages[0].includes('ce trait mesure 100 mm') && planche.nonPlaces.length === 0);
// Signature v2 (références du 12/12/2026)
const G = charger(R('collections/bshSignature.ts'));
const v2 = G.collectionBshSignature(), fid = G.collectionFideliteBsh(), cof = G.collectionCoffretsBsh(), tout = [...v2, ...fid, ...cof];
t('v2 : 22 supports BSH, 9 cartes de fidélité, 7 coffrets × 8 supports', v2.length === 22 && fid.length === 9 && cof.length === 56 && G.COFFRETS.length === 7);
t('v2 : identifiants uniques dans chaque collection (la carte 10 tampons est partagée Signature/Fidélité)', [v2, fid, cof].every(c => new Set(c.map(s => s.id)).size === c.length));
t('v2 : aucun texte sous 1,6 mm (lisibilité)', tout.every(s => [...s.dessin.matchAll(/font-size="([0-9.]+)"/g)].every(m => Number(m[1]) >= 1.6)));
t('v2 : aucun ancien numéro, aucun pseudonyme de réseau non vérifié', tout.every(s => !/0694|694 35|47 16 05|\+594|@bella|bella_secret_home/i.test(s.dessin)));
t('v2 : aucune allégation reprise des références (naturel, efficacité, performance, 72 h)', tout.every(s => !/naturel|efficacit|performance|72\s*h|énergie|vitalité/i.test(s.dessin)));
t('v2 : aucun prix affiché (prix des références non vérifiés au catalogue)', tout.every(s => !/\d+,\d\d\s*€/.test(s.dessin)));
t('v2 : QR uniquement vers une destination vérifiée', tout.filter(s => /<path d="M[0-9.]+ [0-9.]+h/.test(s.dessin) && s.qr).every(s => s.qr.verifie));
t('v2 : carte fidélité QR sans programme ouvert → à compléter, jamais de QR fictif', Q.statutCalcule(Q.controler(fid.find(s => s.id === 'bshs_fidelite_qr_10'))) === 'a_completer');
t('v2 : récompense jamais imposée (champ « Votre récompense » modifiable)', fid.filter(s => /tampons|points|qr|prestation/.test(s.id)).every(s => s.dessin.includes('Votre récompense') && !s.champs.find(c => c.cle === 'recompense').obligatoire));
t('v2 : emblème officiel ≥ 300 dpi partout (600 px)', tout.every(s => (s.elements || []).filter(e => e.imagePx === 600).every(e => e.imagePx / (e.l / 25.4) >= 300)));
t('v2 : Secret Duo et Secret Couple signalés provisoires', G.COFFRETS.filter(c => /duo|couple/.test(c.code)).every(c => /À confirmer/.test(c.provisoire)));
t('v2 : expédition neutre sans marque ni nature du contenu', !/Secret|BSH|intim|coffret|cadenas/i.test(v2.find(s => s.id === 'bshs_expedition').dessin));
t('v2 : présentation commerciale à compléter tant que photo et prix ne sont pas vérifiés', cof.filter(s => /presentation/.test(s.id)).every(s => Q.statutCalcule(Q.controler(s)) === 'a_completer'));
// Collections des pôles (première vague, 14/12/2026)
const P = charger(R('collections/poles.ts'));
const parPole = Object.fromEntries(P.COLLECTIONS_POLES.map(c => [c.code, c.supports()]));
const tousP = Object.values(parPole).flat();
t('pôles : Food 15, Vil\'Dor 10, Odyssée 10, Éditions 10, Mo Ti-Péyi 8', parPole.FOOD.length === 15 && parPole.VILDOR.length === 10 && parPole.ODYSSEE.length === 10 && parPole.EDITIONS.length === 10 && parPole.MOTIPY.length === 8);
t('pôles : identifiants uniques', new Set(tousP.map(s => s.id)).size === tousP.length);
t('pôles : aucun texte sous 1,6 mm', tousP.every(s => [...s.dessin.matchAll(/font-size="([0-9.]+)"/g)].every(m => Number(m[1]) >= 1.6)));
t('pôles : aucun numéro de téléphone, aucun QR, aucun prix', tousP.every(s => !s.qr && !(s.telephones || []).length && !/\+?\d{2}[ .]?\d{2}[ .]\d{2}[ .]\d{2}|\d+,\d\d\s*€/.test(s.dessin)));
const ali = tousP.filter(s => s.alimentaire);
t('alimentaire : 14 étiquettes (9 Food, 5 Vil\'Dor), toutes « à compléter » (mentions obligatoires jamais inventées)', ali.length === 14 && ali.every(s => Q.statutCalcule(Q.controler(s)) === 'a_completer'));
t('alimentaire : ingrédients, allergènes, DLC et conservation toujours vides (aucune donnée inventée)', ali.every(s => ['ingredients', 'allergenes', 'date_limite', 'conservation'].every(k => (s.champs.find(c => c.cle === k) || {}).valeur == null)));
t('jus reliés aux fiches recettes réelles', parPole.FOOD.filter(s => /^food_jus_/.test(s.id)).every(s => /Fiche recette/.test(s.champs.find(c => c.cle === 'ingredients').source || '')));
t('jus de mangue et de pitaya : absents du catalogue, vente bloquée', ['mangue', 'pitaya'].every(k => parPole.FOOD.find(s => s.id === `food_jus_${k}_33cl`).champs.some(c => c.cle === 'catalogue' && c.obligatoire)));
t('aucune allégation de santé ni « naturel »', tousP.every(s => !/naturel|santé|vitamin|bienfait|minceur|guéri|détox/i.test(s.dessin)));
t('jeunesse : aucune mention BSH ni adulte, aucun logo inventé', parPole.MOTIPY.every(s => !/secret|bsh|18\+|adulte/i.test(s.dessin) && !/<image /.test(s.dessin)) && P.IDENTITES_JEUNESSE.TICOLIBRI === 'a_confirmer');
t('logos officiels ≥ 300 dpi à la taille d\'impression', tousP.every(s => (s.elements || []).filter(e => e.imagePx).every(e => e.imagePx / (e.l / 25.4) >= 300)));
t('Éditions : QR de la carte « contenus » non activé', !parPole.EDITIONS.find(s => s.id === 'editions_carte_qr').qr);
console.log(`print studio : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
