// Bellaïa — mémoire structurée et voix. Usage : node tests/unit/t_assistant_memoire.js
const path = require('path'); const { charger } = require('./charger_ts');
const M = charger(path.join(__dirname, '../../src/modules/assistant/memoire.ts'));
const V = charger(path.join(__dirname, '../../src/lib/voix/syntheseVocale.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const d = new Date('2026-12-10T10:00:00Z');
let l = []; const a = M.nouveau('je préfère les rendez-vous le matin', 'preference', 'voix', d);
l = M.ajouter(l, a); l = M.ajouter(l, M.nouveau('Je préfère les rendez-vous le matin', 'preference', 'voix', d));
t('pas de doublon', l.length === 1 && l[0].texte.startsWith('Je'));
l = M.ajouter(l, M.nouveau('on pourrait ouvrir le dimanche', 'proposition', 'voix', d));
t('proposition jamais restituée comme décision', /Proposition \(non validée\)/.test(M.resumer(l)) && !/Décision validée/.test(M.resumer(l)));
t('confirmation d\'une proposition : « pas une décision »', /ne le traiterai pas comme une décision/.test(M.confirmationAjout(l[0])));
l = M.corriger(l, a.id, { nature: 'consigne' }, d); t('correction', l.find(x => x.id === a.id).nature === 'consigne' && !!l.find(x => x.id === a.id).modifie_le);
t('oubli ciblé', M.correspondants(l, 'rendez-vous matin').length === 1 && M.correspondants(l, 'a').length === 0);
l = M.supprimer(l, a.id); t('suppression', l.length === 1);
t('pôle déduit du texte', M.nouveau('nouveau tome de Ti-Colibri en janvier', 'projet').pole === 'EDITIONS' && M.nouveau('BSH Edit : chapitre 12', 'fait').pole === 'BSH');
t('mémoire vide : rien d\'inventé', /n'ai encore rien retenu/.test(M.resumer([])));
const stock = (() => { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; })();
(async () => {
  const dep = M.depotLocal(stock); await dep.ecrire(M.nouveau('test', 'fait')); t('dépôt local : écriture et lecture', (await dep.lire()).length === 1 && dep.distant === false);
  const absent = await M.depotDistant('http://x', 'k', 'j', async () => ({ ok: false, status: 404 })); t('table distante absente : repli sur l\'appareil', absent === null);
  const voix = [{ name: 'Thomas', lang: 'fr-FR' }, { name: 'Amélie', lang: 'fr-CA' }, { name: 'Audrey (Enhanced)', lang: 'fr-FR' }, { name: 'Samantha', lang: 'en-US' }];
  t('voix : féminine française améliorée choisie', V.choisirVoix(voix).name === 'Audrey (Enhanced)');
  t('voix : préférence respectée', V.choisirVoix(voix, 'Amélie').name === 'Amélie');
  t('voix : aucune voix française → null', V.choisirVoix([{ name: 'Samantha', lang: 'en-US' }]) === null);
  t('texte oral : puces et symboles', V.texteOral('• Food › Import\n12 €') === ', Food , puis Import. 12 euros');
  console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})();
