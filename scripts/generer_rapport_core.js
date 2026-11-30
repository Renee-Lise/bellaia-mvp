// Génère public/core/rapport-branche.json : historique des commits de la branche de travail (non déployés),
// lu par Bellaïa Core pour le rapprochement automatique rapports → tâches → preuves. Déterministe, sans IA.
// Usage : node scripts/generer_rapport_core.js [référence_de_production=origin/main]
const { execFileSync } = require('child_process'); const fs = require('fs'); const path = require('path');
const base = process.argv[2] || 'origin/main';
const brut = execFileSync('git', ['log', `${base}..HEAD`, '--no-merges', '--date=iso-strict', '--pretty=format:%H%x1f%ad%x1f%s%x1f%b%x1e'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const commits = brut.split('\x1e').map(x => x.trim()).filter(Boolean).map(l => { const [hash, date, sujet, corps] = l.split('\x1f'); return { hash: hash.slice(0, 7), date, sujet, corps: (corps || '').replace(/^(Co-Authored-By|Claude-Session):.*$/gim, '').trim() }; });
const production = execFileSync('git', ['rev-parse', '--short=7', base], { encoding: 'utf8' }).trim();
const sortie = { genere_le: new Date().toISOString(), production, depot: 'https://github.com/Renee-Lise/bellaia-mvp', commits };
fs.mkdirSync(path.join(__dirname, '../public/core'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '../public/core/rapport-branche.json'), JSON.stringify(sortie, null, 1));
console.log(`${commits.length} commit(s) non déployé(s) depuis ${production}`);
