// Bellaïa Play — catalogue des jeux : état réel, séparation jeunesse / adultes. Usage : node tests/unit/t_jeux_catalogue.js
const path = require('path'); const { charger } = require('./charger_ts');
const C = charger(path.join(__dirname, '../../src/modules/jeux/catalogue.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const J = id => C.JEUX.find(j => j.id === id);
t('7 jeux inventoriés', C.JEUX.length === 7);
t('jeunesse et adultes séparés, sans recouvrement', C.jeuxDe('jeunesse').every(j => j.public === 'jeunesse') && C.jeuxDe('adulte').every(j => j.public === 'adulte') && C.jeuxDe('jeunesse').length + C.jeuxDe('adulte').length === C.JEUX.length);
t('Ti-Code Guyane V3 et L\'Odyssée guyanaise retrouvés, jouables, en jeunesse', ['ticode_guyane', 'odyssee_guyanaise'].every(i => J(i).etat === 'jouable' && J(i).public === 'jeunesse' && J(i).lancement.type === 'externe'));
t('L\'Odyssée : 54 cartes et 80 cases mentionnées', /54 cartes/.test(J('odyssee_guyanaise').accroche) && /80 cases/.test(J('odyssee_guyanaise').accroche));
t('« Jouer » seulement pour un jeu jouable', C.JEUX.every(j => C.actionsDe(j).find(a => a.cle === 'jouer').disponible === (j.etat === 'jouable' && (!!j.lancement || !!j.integre))));
t('Ti-Code Guyane et Odyssée : jouables DANS Bellaïa (plus de renvoi vers claude.ai)', ['ticode_guyane', 'odyssee_guyanaise'].every(i => C.actionsDe(J(i)).find(a => a.cle === 'jouer').cible === 'jeu:' + i));
t('Moovii : non retrouvé, aucun bouton jouer ni prévisualiser', J('moovii').etat === 'a_retrouver' && !C.actionsDe(J('moovii')).some(a => a.disponible && ['jouer', 'previsualiser'].includes(a.cle)));
t('Secret World (prototype) : prévisualiser, pas jouer', (() => { const a = C.actionsDe(J('secret_world')); return !a.find(x => x.cle === 'jouer').disponible && a.find(x => x.cle === 'previsualiser').disponible; })());
t('Mo Ti-Péyi cartes : prototype, administration vers l\'écran existant', J('motipy_cartes').etat === 'prototype' && C.actionsDe(J('motipy_cartes')).find(a => a.cle === 'administrer').cible === 'motipy');
t('aucune route adulte dans un jeu jeunesse', C.jeuxDe('jeunesse').every(j => !j.lancement || !/\/bsh\//.test(j.lancement.url)));
t('chaque action disponible a une cible', C.JEUX.every(j => C.actionsDe(j).filter(a => a.disponible && a.cle !== 'etat').every(a => !!a.cible)));
t('compteurs : 4 jouables, 2 prototypes, 1 non retrouvé', JSON.stringify(C.compter()) === JSON.stringify({ total: 7, jouables: 4, prototypes: 2, introuvables: 1 }));
console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
