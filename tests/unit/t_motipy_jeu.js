// Moteur du jeu de cartes Mo Ti-Péyi. Usage : node tests/unit/t_motipy_jeu.js
const ts = require('typescript'), fs = require('fs'), path = require('path'), M = require('module');
const js = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../../src/lib/motipyJeu.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const m = new M('j'); m._compile(js, 'j.js'); const { DEFIS, executer, solutionMinimale, compterCartes, premiereCarteFautive, etoiles, MISSIONS, progressionMission } = m.exports;
const R = []; const ok = (n, v) => R.push(`${n} : ${v ? 'OK' : 'ÉCHEC'}`);
const D = id => DEFIS.find(d => d.id === id); const F = d => ({ t: 'fleche', d }); const A = { t: 'avancer' }, G = { t: 'gauche' }, Dr = { t: 'droite' };
ok('01 19 défis : 3 en PS, MS, GS ; 10 en CP (séries 2 et 3)', DEFIS.length === 19 && ['PS', 'MS', 'GS'].every(n => DEFIS.filter(d => d.niveau === n).length === 3) && DEFIS.filter(d => d.niveau === 'CP').length === 10);
for (const d of DEFIS.filter(d => !d.cartes.includes('repeter'))) {
  if (d.cartes.includes('jusqu_arrivee')) continue; // boucles conditionnelles : prouvées plus bas avec un programme explicite
  const s = solutionMinimale(d);
  ok(`02 ${d.id} faisable dans la limite (${s ? compterCartes(s) : '—'} ≤ ${d.maxCartes} cartes)`, !!s && compterCartes(s) <= d.maxCartes && executer(d, s).statut === 'reussi');
}
ok('03 cp-2 : la boucle fait le tour de la mare en 6 cartes', executer(D('cp-2'), [{ t: 'repeter', n: 2, corps: [{ t: 'repeter', n: 4, corps: [A] }, Dr] }, { t: 'repeter', n: 4, corps: [A] }]).statut === 'reussi');
ok('04 cp-2 : sans boucle, la limite de 9 cartes empêche de réussir', (() => { const s = solutionMinimale({ ...D('cp-2'), maxCartes: 99 }); return s && compterCartes(s) > 9; })());
ok('05 cp-3 : « répéter 7 × si obstacle → tourner, sinon avancer » réussit', executer(D('cp-3'), [{ t: 'repeter', n: 7, corps: [{ t: 'si_obstacle', alors: [Dr], sinon: [A] }] }]).statut === 'reussi');
const g3 = D('gs-3');
ok('06 débogage gs-3 : le programme donné échoue, carte fautive n° 2', executer(g3, g3.debogage).statut !== 'reussi' && premiereCarteFautive(g3, g3.debogage) === 1);
ok('07 débogage gs-3 : remplacer UNE carte suffit', executer(g3, g3.debogage.map((c, i) => i === 1 ? F('S') : c)).statut === 'reussi');
ok('08 sortie du plateau détectée', executer(D('ps-1'), [F('N')]).statut === 'hors_plateau');
ok('09 obstacle détecté (le tronc)', executer(D('ms-1'), [F('E')]).statut === 'obstacle');
ok('10 programme trop long refusé avant exécution', executer(D('ps-1'), [F('E'), F('E'), F('E'), F('O'), F('E')]).statut === 'trop_long');
ok('11 fruit oublié : « fruits manquants »', executer(D('ms-2'), [F('E'), F('E'), F('E'), F('S'), F('S'), F('S')]).statut === 'fruits_manquants');
ok('12 un fruit ramassé deux fois ne compte qu\'une fois', executer({ ...D('ms-2'), fruits: [{ x: 2, y: 0 }, { x: 3, y: 0 }], maxCartes: 20 }, [F('E'), F('E'), { t: 'ramasser' }, { t: 'ramasser' }, F('E'), F('S'), F('S'), F('S')]).statut === 'fruits_manquants');
ok('13 boucle sans fin arrêtée (garde-fou)', executer({ ...D('cp-1'), maxCartes: 99 }, [{ t: 'repeter', n: 10, corps: [{ t: 'repeter', n: 10, corps: [{ t: 'repeter', n: 10, corps: [G] }] }] }]).statut === 'trop_long');
ok('14 trace : une étape par mouvement (animation)', executer(D('ps-1'), [F('E'), F('E'), F('E')]).trace.length === 4);
console.log(R.join('\n')); // Série 2 : chaque nouvelle carte est nécessaire et fonctionne
{ const D = id => DEFIS.find(d => d.id === id);
  ok('20 cp-4 : « recule » ×3 réussit ; Ti-Colibri regarde toujours le mur', (() => { const r = executer(D('cp-4'), [{ t: 'reculer' }, { t: 'reculer' }, { t: 'reculer' }]); return r.statut === 'reussi' && r.trace[r.trace.length - 1].dir === 'E'; })());
  ok('21 cp-4 : sans « reculer », impossible dans la limite (demi-tour + 3 avancer = 4 cartes)', (() => { const s = solutionMinimale({ ...D('cp-4'), cartes: ['avancer', 'gauche', 'droite', 'demi_tour'], maxCartes: 99 }); return s && compterCartes(s) > 3; })());
  ok('22 demi-tour : change la direction sans bouger', (() => { const r = executer({ ...D('cp-4'), arrivee: { x: 3, y: 0 } }, [{ t: 'demi_tour' }]); const e = r.trace[r.trace.length - 1]; return r.statut === 'reussi' && e.dir === 'O' && e.pos.x === 3; })());
  ok('23 cp-5 : « répète jusqu\'au carbet (avance) » = 2 cartes, réussi', (() => { const p = [{ t: 'jusqu_arrivee', corps: [{ t: 'avancer' }] }]; return compterCartes(p) === 2 && executer(D('cp-5'), p).statut === 'reussi'; })());
  ok('24 boucle sans mouvement : arrêtée proprement, pas de blocage', executer(D('cp-5'), [{ t: 'jusqu_arrivee', corps: [{ t: 'gauche' }, { t: 'droite' }] }]).statut === 'trop_long' || executer(D('cp-5'), [{ t: 'jusqu_arrivee', corps: [{ t: 'ramasser' }] }]).statut === 'trop_long');
  ok('25 cp-6 : « jusqu\'au carbet (si fruit → ramasse ; avance) » = 4 cartes, 3 fruits', (() => { const p = [{ t: 'jusqu_arrivee', corps: [{ t: 'si_fruit', alors: [{ t: 'ramasser' }] }, { t: 'avancer' }] }]; const r = executer(D('cp-6'), p); return compterCartes(p) === 4 && r.statut === 'reussi' && r.trace[r.trace.length - 1].fruits.length === 3; })());
  ok('26 cp-6 : avancer sans ramasser → « fruits manquants »', (() => { const r = executer(D('cp-6'), [{ t: 'jusqu_arrivee', corps: [{ t: 'avancer' }] }]); return r.statut === 'fruits_manquants'; })());
}

// Série 3 : crique, animaux de passage, conditions multiples, étoiles, missions
{ const D = id => DEFIS.find(d => d.id === id); const A = { t: 'avancer' }, S = { t: 'sauter' }, W = { t: 'attendre' };
  ok('27 cp-7 : sans « sauter », impossible même sans limite', solutionMinimale({ ...D('cp-7'), cartes: ['avancer', 'gauche', 'droite'], maxCartes: 99 }) === null);
  ok('28 cp-7 : avancer dans la crique = chute (statut eau)', executer(D('cp-7'), [A, A, A]).statut === 'eau');
  ok('29 cp-7 : avancer, sauter, avancer = réussi', executer(D('cp-7'), [A, S, A]).statut === 'reussi');
  ok('30 cp-8 : sans attendre, on dérange l\'agouti', executer(D('cp-8'), [A, A, A]).statut === 'animal');
  ok('31 cp-8 : solution minimale avec 2 attentes (5 cartes)', (() => { const s = solutionMinimale(D('cp-8')); return s && s.length === 5 && s.filter(c => c.t === 'attendre').length === 2; })());
  const p9 = [{ t: 'jusqu_arrivee', corps: [{ t: 'si_animal', alors: [W], sinon: [A] }] }];
  ok('32 cp-9 : « jusqu\'au carbet { si animal → attendre ; sinon avancer } » réussit en 4 cartes', compterCartes(p9) === 4 && executer(D('cp-9'), p9).statut === 'reussi');
  ok('33 cp-9 : sans condition, la tortue est dérangée', executer(D('cp-9'), [{ t: 'jusqu_arrivee', corps: [A] }]).statut === 'animal');
  const p10 = [{ t: 'jusqu_arrivee', corps: [{ t: 'si_eau', alors: [S], sinon: [A] }] }];
  ok('34 cp-10 : « si crique → sauter ; sinon avancer » franchit les deux criques', executer(D('cp-10'), p10).statut === 'reussi');
  ok('35 sauter sans crique devant = saut impossible', executer(D('cp-10'), [S]).statut === 'saut_impossible');
  ok('36 étoiles : 3 si parfait, 2 si plus long, 0 si échec', etoiles(D('cp-8'), [A, W, W, A, A]) === 3 && etoiles(D('cp-8'), [A, W, W, W, A, A]) === 2 && etoiles(D('cp-8'), [A, A, A]) === 0);
  ok('37 missions : défis existants, badge seulement quand tout est réussi', MISSIONS.every(m => m.defis.every(id => D(id))) && !progressionMission(MISSIONS[2], new Set(['cp-7', 'cp-8'])).badge && progressionMission(MISSIONS[2], new Set(['cp-7', 'cp-8', 'cp-9', 'cp-10'])).badge);
  ok('38 avec « avancer » seul, cp-7 et cp-8 sont impossibles (la nouvelle carte est nécessaire)', ['cp-7', 'cp-8'].every(id => solutionMinimale({ ...D(id), cartes: ['avancer'], maxCartes: 99 }) === null));
  ok('39 boucle « jusqu\'au carbet » : l\'erreur réelle (obstacle, animal) n\'est plus masquée', executer(D('cp-9'), [{ t: 'jusqu_arrivee', corps: [A] }]).message.includes('tortue'));
}
R.filter(x => x.endsWith('ÉCHEC')).forEach(x => console.log(x));
console.log(`${R.filter(x => x.endsWith('OK')).length}/${R.length}`);
