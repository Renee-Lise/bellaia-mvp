// Bellaïa Import Studio : reconnaissance et aiguillage (règles pures). node tests/unit/t_import_studio.js
// Option : CATALOGUE=/chemin/catalogue.csv rejoue un catalogue réel (fichier privé, jamais versionné) et affiche le bilan.
const { charger } = require('./charger_ts');
const R = charger(__dirname + '/../../src/modules/core/importStudio/routage.ts');
let ok = 0, ko = 0; const t = (nom, c) => { if (c) ok++; else { ko++; console.log('ÉCHEC :', nom); } };
const A = (nom, opts = {}) => R.analyser({ nom, ...opts }, opts.regles || []);

// Formats : exploitables / conservation seule / refusés
t('pdf exploitable', R.formatDe('a.pdf').exploitable && R.formatDe('a.pdf').conservation);
t('xlsx : conservé, pas encore exploité', !R.formatDe('b.xlsx').exploitable && R.formatDe('b.xlsx').conservation);
t('audio : conservé', R.formatDe('note.m4a').conservation && !R.formatDe('note.m4a').exploitable);
t('exécutable refusé', !R.formatDe('x.exe').accepte && A('x.exe').confiance === 'indetermine');

// Pédagogie (Mo Ti-Péyi) : code explicite = certain, vers l'atelier pédagogique existant
let a = A('MTP-L01-GS-03.pdf');
t('MTP-L01-GS : Mo Ti-Péyi certain', a.pole === 'MOTIPY' && a.confiance === 'certain' && a.type === 'fiche_pedagogique');
t('MTP : niveau GS lu', a.niveau === 'GS');
t('MTP : destination = atelier pédagogique', a.destination.table === 'editions_ressources' && /Atelier pédagogique/.test(a.destination.chemin));
a = A('MTP-063.png', { chemin: 'Lot04/MTP-063.png' });
t('MTP-NNN sans niveau : certain mais niveau manquant signalé', a.pole === 'MOTIPY' && a.manquants.includes('niveau'));
a = A('fiche_addition_maternelle.pdf');
t('fiche maternelle sans code : jeunesse probable', a.confiance === 'probable' && ['EDITIONS', 'MOTIPY'].includes(a.pole));

// Recettes Bella'Food et extraction métier (seulement ce qui est écrit)
a = A('recette_colombo.docx', { texte: 'Recette du colombo\nPour 6 personnes\n- 800 g de poulet\n- 2 c. à s. de poudre à colombo\nCuisson : 45 min\nAllergènes : céleri, moutarde' });
t('recette : Bella\'Food probable', a.pole === 'FOOD' && a.type === 'recette' && a.confiance === 'probable');
t('recette : portions et cuisson extraites', a.extraction.portions === 6 && a.extraction.cuisson === '45 min');
t('recette : ingrédients avec quantités', a.extraction.ingredients.length === 2);
t('recette : allergènes relevés et marqués à vérifier', a.extraction.allergenesEcrits.includes('celeri') && a.extraction.aVerifier.some(x => /allerg/.test(x)));
a = A('recette_ragout.txt', { texte: 'Recette\nPour 4 personnes\n- 500 g de porc\n- 10 cl de rhum' });
t('recette : ingrédients exclus signalés (porc, rhum)', a.extraction.aVerifier.some(x => /exclu.*porc/.test(x)));
a = A('Vildor_recette_flan.pdf', { texte: 'Recette flan Vil\'Dor' });
t('Vil\'Dor reste dans son espace partenaire', a.pole === 'VILDOR' && /Vil'Dor/.test(a.destination.chemin) && /organisation Vil'Dor/.test(a.droits));

// Administratif
a = A('FAC-2026-0042.pdf', { texte: 'Facture N° FAC-2026-0042 du 03/12/2026\nTotal TTC : 1 240,50 €' });
t('facture : certaine, Administration', a.pole === 'ADMIN' && a.type === 'facture' && a.confiance === 'certain');
t('facture : référence, date et total extraits', a.extraction.reference === 'FAC-2026-0042' && a.extraction.dates[0] === '2026-12-03' && a.extraction.totalTTC === 1240.5);
t('facture : montants à vérifier', a.extraction.aVerifier.some(x => /montants/.test(x)));
a = A('devis_mariage_juin.pdf', { texte: 'Devis' });
t('devis de mariage : Administration (pièce) ou indéterminé, jamais rangé ailleurs à tort', ['ADMIN', null].includes(a.pole));

// Manuscrits : adulte → BSH Edit uniquement ; jeunesse → registre éditorial
a = A('Entre_deux_hommes_saison2_episode4.docx');
t('manuscrit adulte → BSH Edit, fondatrice seule', a.pole === 'BSH_EDIT' && a.type === 'manuscrit' && /fondatrice uniquement/.test(a.droits));
t('manuscrit : saison et épisode extraits du texte', R.extraire('manuscrit', 'Saison 2 — Épisode 4').saison === 2);
a = A('Ti-Colibri_tome2_chapitre3.docx');
t('manuscrit jeunesse → Éditions', a.pole === 'EDITIONS' && a.type === 'manuscrit');

// Séparation stricte jeunesse / adulte
a = A('coloriage_maternelle_bsh.pdf');
t('indices adulte ET jeunesse : jamais classé automatiquement', a.confiance === 'indetermine' && a.alerte === 'séparation jeunesse / adulte' && a.pole === null);
t('… et envoyé dans « À classer »', /À classer/.test(a.destination.chemin));

// Indéterminé : rien d'inventé
a = A('IMG_4821.jpg');
t('photo sans indice : indéterminée', a.confiance === 'indetermine' && a.pole === null);
a = A('document_bella_food_et_odyssee_soin.pdf');
t('plusieurs pôles : indéterminé', a.confiance === 'indetermine' && /plusieurs pôles/.test(a.raisons.join(' ')));

// Règles apprises : une correction validée devient automatique
const regle = R.regleDepuisCorrection('IMG_4821.jpg', 'Recettes_Mamie/IMG_4821.jpg', 'FOOD', 'recette');
t('règle mémorisée sur le dossier', regle.motif === 'dossier:recettes_mamie' && regle.validee);
a = A('IMG_5000.jpg', { chemin: 'Recettes_Mamie/IMG_5000.jpg', regles: [regle] });
t('règle validée appliquée : certain', a.pole === 'FOOD' && a.confiance === 'certain');
const regleBsh = { motif: 'prefixe:mtp', pole: 'BSH', type: 'manuscrit', validee: true };
a = A('MTP-L01-GS-01.pdf', { regles: [regleBsh] });
t('une règle ne peut pas envoyer de la jeunesse vers l\'adulte', a.pole === 'MOTIPY');
t('règle non validée ignorée', A('IMG_6.jpg', { chemin: 'Recettes_Mamie/IMG_6.jpg', regles: [{ ...regle, validee: false }] }).confiance === 'indetermine');

// Récapitulatif d'un lot
const rec = R.recapituler([{ ...A('MTP-L01-GS-01.pdf'), sha256: 'x' }, { ...A('MTP-L01-GS-01 (1).pdf'), sha256: 'x' }, A('IMG_1.jpg')]);
t('récapitulatif : doublon par empreinte', rec.doublons.length === 1 && rec.total === 3);
t('récapitulatif : comptes par confiance', rec.parConfiance.certain === 2 && rec.parConfiance.indetermine === 1);

// Rejeu d'un catalogue réel (fichier privé hors dépôt)
if (process.env.CATALOGUE) {
  const lignes = require('fs').readFileSync(process.env.CATALOGUE, 'utf8').trim().split(/\r?\n/).slice(1);
  const champs = l => { const o = []; let c = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === ',' && !q) { o.push(c); c = ''; } else c += ch; } o.push(c); return o; };
  const res = lignes.map(l => { const [id, lot, titre, , source] = champs(l); return { id, lot, analyse: R.analyser({ nom: `${id} ${titre}.pdf`, chemin: `Lot${lot}/${id} ${titre}.pdf` }) }; });
  const r = R.recapituler(res.map(x => x.analyse));
  console.log(`\nCatalogue réel : ${r.total} fiches ; par confiance ${JSON.stringify(r.parConfiance)} ; par pôle ${JSON.stringify(r.parPole)}`);
  console.log(`  niveau manquant : ${res.filter(x => x.analyse.manquants.includes('niveau')).length} ; adultes : ${res.filter(x => R.POLES_ADULTES.includes(x.analyse.pole)).length}`);
  t('catalogue réel : 100 % Mo Ti-Péyi, 0 adulte', res.every(x => x.analyse.pole === 'MOTIPY'));
}
console.log(`RÉSULTAT : ${ok}/${ok + ko}`); process.exit(ko ? 1 : 0);
