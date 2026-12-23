// Pilotage → Bellaïa → Finalisation et mise en service : registre unique, avancement mesurable, cohérence avec le dépôt.
const path = require('path'); const fs = require('fs'); const { charger } = require('./charger_ts');
const R = charger(path.join(__dirname, '../../src/modules/pilotage/registreFinalisation.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const racine = path.join(__dirname, '../..');

// Règles d'avancement
t('01 six étapes dans l\'ordre demandé', R.ETAPES.join(',') === 'developpe,teste,deploye,verifie_prod,iphone,commercialisable');
t('02 aucune preuve → 0 étape, non commencé', R.etapesAtteintes({ preuves: {} }) === 0 && R.statut({ preuves: {} }) === 'non_commence');
t('03 étapes consécutives seulement', R.etapesAtteintes({ preuves: { developpe: 'x', teste: 'y', verifie_prod: 'z' } }) === 2);
t('04 preuve isolée signalée, jamais comptée', JSON.stringify(R.incoherences({ preuves: { developpe: 'x', deploye: 'z' } })) === '["deploye"]');
t('05 preuve vide ou blanche = non atteinte', R.etapesAtteintes({ preuves: { developpe: '  ' } }) === 0);
t('06 six preuves → terminé', R.statut({ preuves: Object.fromEntries(R.ETAPES.map(e => [e, 'p'])) }) === 'termine');
t('07 libellé « n étapes sur 6 », jamais de pourcentage', R.avancement({ preuves: { developpe: 'a', teste: 'b' } }) === '2 étapes sur 6 · Testé' && R.avancement({ preuves: {} }) === '0 étape sur 6');
t('08 étape suivante', R.etapeSuivante({ preuves: { developpe: 'a' } }) === 'teste' && R.etapeSuivante({ preuves: Object.fromEntries(R.ETAPES.map(e => [e, 'p'])) }) === null);

// Registre
const ids = R.PROJETS.map(p => p.id);
t('09 identifiants de projets uniques', new Set(ids).size === ids.length && ids.length >= 30);
t('10 les 4 pôles prioritaires sont présents', ['BSH', 'ODYSSEE', 'FOOD', 'EDITIONS'].every(p => R.PROJETS.some(x => x.pole === p && x.version === 'V1')));
t('11 chaque projet a une prochaine action', R.PROJETS.every(p => (p.prochaine || '').trim().length > 3));
t('12 aucune étape « Prêt à commercialiser » sans parcours payant confirmé (aucun à ce jour)', R.PROJETS.every(p => !p.preuves.commercialisable));
t('13 « iPhone physique » seulement sur recette de la fondatrice', R.PROJETS.every(p => !p.preuves.iphone || /fondatrice/i.test(p.preuves.iphone)));
const s = R.synthese(R.PROJETS);
t('14 synthèse : somme des statuts = total', s.parStatut.termine + s.parStatut.en_cours + s.parStatut.non_commence === s.total);
t('15 synthèse : étapes décroissantes (une étape implique les précédentes)', R.ETAPES.every((e, i) => i === 0 || s.parEtape[e] <= s.parEtape[R.ETAPES[i - 1]]));

// Migrations : cohérence avec le dépôt
const fichiers = fs.readdirSync(path.join(racine, 'supabase/migrations')).filter(f => /^\d{4}a?_.*\.sql$/.test(f)).map(f => f.slice(0, 4));
const reg = new Set(R.MIGRATIONS.map(m => m.num));
t('16 chaque migration préparée existe dans le dépôt (sauf privée)', R.MIGRATIONS.filter(m => m.etat === 'preparee').every(m => fichiers.includes(m.num)));
t('17 chaque migration du dépôt ≥ 0125 est dans le registre', fichiers.filter(f => f >= '0125').every(f => reg.has(f)));
t('18 0176, 0177, 0178 (16/12) puis 0172, 0140, 0131, 0139 (21/12) appliquées ; 0143 et 0149 en attente', ['0172', '0140', '0131', '0139'].every(x => R.MIGRATIONS.find(m => m.num === x).etat === 'appliquee') && ['0143', '0149'].every(x => R.MIGRATIONS.find(m => m.num === x).etat !== 'appliquee') && ['0176', '0177', '0178'].every(x => R.MIGRATIONS.find(m => m.num === x).etat === 'appliquee'));
t('19 chaque migration en attente a un retour arrière dans le dépôt (sauf retour privé déclaré)', R.MIGRATIONS.filter(m => m.etat === 'preparee' && !m.retourPrive).every(m => fs.readdirSync(path.join(racine, 'supabase/migrations/rollback')).some(f => f.startsWith(m.num + '_'))));
t('20 lots non livrés : migrations connues, rattachées au lot (une migration appliquée ne laisse pas le lot « livré » tant que son code ou ses autres migrations manquent)', R.LOTS.filter(l => !l.livre).every(l => l.migrations.every(x => { const m = R.MIGRATIONS.find(y => y.num === x); return m && m.lot === l.id; })));
t('21 chaque migration en attente appartient à un lot existant', R.MIGRATIONS.filter(m => m.etat !== 'appliquee').every(m => R.LOTS.some(l => l.id === m.lot && l.migrations.includes(m.num))));
t('22 projets : lot référencé existant ou lot déjà déployé (B1)', R.PROJETS.every(p => !p.lot || p.lot === 'B1' || R.LOTS.some(l => l.id === p.lot)));

// Pages ouvertes depuis le tableau : existent dans l'application
const app = fs.readFileSync(path.join(racine, 'src/components/BellaiaApp.tsx'), 'utf8');
const pages = R.PROJETS.filter(p => p.page).map(p => p.page);
t('23 chaque page ouverte existe dans l\'application', pages.every(pg => new RegExp(`\\b${pg}:\\s*<|["']${pg}["']`).test(app)));

// Décisions : aucune copie du centre des actions
const auts = R.autorisationsManquantes(R.PROJETS, R.LOTS, [{ cle: 'go_c1', titre: 'GO lot C1', statut: 'a_faire' }]);
t('24 autorisations dédoublonnées', new Set(auts.map(a => a.texte.toLowerCase())).size === auts.length);
t('25 autorisation reliée à une action ouverte = « suivie dans le centre »', auts.find(a => a.texte === 'GO 0140 et 0149').suiviCentre === true && auts.find(a => a.texte === 'Code E1 (écrans) en lot séparé').suiviCentre === false);

// Inventaire généré
const md = R.inventaireMarkdown('16/12/2026');
t('26 inventaire : aucun pourcentage', !/%/.test(md));
t('27 inventaire : V1, V2, V3, lots, migrations', ['## V1', '## V2', '## V3', '## Lots', '## Migrations préparées'].every(x => md.includes(x)));
const surDisque = path.join(racine, 'docs/pilotage/INVENTAIRE_FINALISATION.md');
t('28 inventaire sur disque à jour avec le registre', fs.existsSync(surDisque) && fs.readFileSync(surDisque, 'utf8') === R.inventaireMarkdown(R.MAJ_REGISTRE));
t('29 aucun pourcentage dans l\'écran', !/%/.test(fs.readFileSync(path.join(racine, 'src/modules/pilotage/FinalisationMiseEnService.tsx'), 'utf8').replace(/\d+%\s*(?:auto|,)|"100%"|width:\s*"100%"/g, '')));

// Synthèse « en bref »
const vs = R.vueSynthese();
t('30 synthèse : rien de commercialisable sans les 6 étapes', vs.commercialisables.length === 0);
t('31 synthèse : prêts à déployer = testés non déployés', vs.pretsADeployer.every(p => R.etapesAtteintes(p) === 2) && vs.pretsADeployer.length > 0);
t('32 synthèse : blocages = projets avec un blocage écrit', vs.blocages.length > 0 && vs.blocages.every(p => p.blocage.trim().length > 5));
t('33 synthèse : prochaines livraisons non livrées, M2 livré', vs.prochainesLivraisons.every(l => !l.livre) && vs.livres.some(l => l.id === 'M2'));
t('34 synthèse : terminé + reste = total', vs.termines.length + vs.resteATerminer.length === R.PROJETS.length);
t('35 date de mise à jour du registre affichée', /^\d{2}\/\d{2}\/\d{4}$/.test(R.MAJ_REGISTRE) && md.includes('## En bref'));
console.log(`${ok}/${n}`); process.exit(ok === n ? 0 : 1);
