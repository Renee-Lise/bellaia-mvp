// Contrôle du lot A (branche de travail → production) — déterministe, sans écriture, sans déploiement.
// 1. objets de base appelés par le code modifié et absents de la production (liste relevée en lecture seule) ;
// 2. pour chacun, preuve d'un interrupteur ou d'une dégradation (motifs connus dans le fichier) ;
// 3. interrupteurs de production attendus fermés ; 4. tests unitaires ; 5. TypeScript.
// Usage : node scripts/controle_lot_A.js [fichier_objets_production] [référence=origin/main]
const { execFileSync, spawnSync } = require('child_process'); const fs = require('fs'); const path = require('path');
const racine = path.join(__dirname, '..'); process.chdir(racine);
const prod = new Set(fs.readFileSync(process.argv[2] || 'docs/deploiement/objets_production_2026-11-30.txt', 'utf8').trim().split(','));
const base = process.argv[3] || 'origin/main';
const modifies = execFileSync('git', ['diff', '--name-only', `${base}..HEAD`, '--', 'src'], { encoding: 'utf8' }).split('\n').filter(f => /\.(ts|tsx)$/.test(f) && fs.existsSync(f));
const motif = /(?:sbSelect|sbInsert|sbUpdate|sbDelete|sbRpc|sbUpdateIds|liste|ajouter)\s*(?:<[^>]*>)?\(\s*["'`]([a-z_][a-z0-9_]+)["'`]|\/rest\/v1\/(?:rpc\/)?([a-z_][a-z0-9_]+)|\.from\(\s*["']([a-z_][a-z0-9_]+)["']\)|\.rpc\(\s*["']([a-z_][a-z0-9_]+)["']/g;
const garde = /préparation|preparation|simul|base_absente|42P01|does not exist|catch\s*\(|\.catch\(|boutiqueOuverte|PAIEMENTS_ORGANISATION_ACTIF|STRIPE_ACTIF|503|indisponible|repli/i;
const resultats = []; let sansGarde = 0;
for (const f of modifies) {
  const t = fs.readFileSync(f, 'utf8'); const absents = new Set();
  for (const m of t.matchAll(motif)) { const n = m.slice(1).find(Boolean); if (n && n.includes('_') && n.length > 3 && !prod.has(n) && !/^(organisation_id|produit_id|user_id)$/.test(n)) absents.add(n); }
  if (!absents.size) continue;
  let ok = garde.test(t);
  if (!ok && f === 'src/lib/paiementsOrganisation/depotSupabase.ts') { // garde indirecte : appelé uniquement par service.ts
    const sv = fs.readFileSync('src/lib/paiementsOrganisation/service.ts', 'utf8'); const blocs = sv.split(/\nexport async function /).slice(1);
    ok = blocs.length > 0 && blocs.every(b => /serviceOuvert\(/.test(b.split(/\n}\n/)[0]));
    if (ok) absents.add(`(garde indirecte : ${blocs.length}/${blocs.length} points d'entrée de service.ts fermés par serviceOuvert)`);
  }
  if (!ok) sansGarde++;
  resultats.push({ fichier: f, absents: [...absents].sort(), garde: ok });
}
console.log(`Fichiers modifiés : ${modifies.length} ; appelant des objets absents de la production : ${resultats.length} ; sans garde détectée : ${sansGarde}`);
for (const r of resultats) console.log(`  ${r.garde ? 'garde ' : 'SANS GARDE'}  ${r.fichier} → ${r.absents.join(', ')}`);
// Interrupteurs : présents dans le code, à laisser NON définis en production
const inter = ['PAIEMENTS_ORGANISATION_ACTIF', 'BOUTIQUE_ACTIVE', 'STRIPE_ACTIF', 'NEXT_PUBLIC_TURNSTILE_SITE_KEY'];
for (const v of inter) { const n = spawnSync('grep', ['-rl', v, 'src'], { encoding: 'utf8' }).stdout.trim().split('\n').filter(Boolean).length; console.log(`Interrupteur ${v} : utilisé dans ${n} fichier(s) — à laisser non défini en production sauf décision`); }
const premium = fs.readFileSync('src/design/premium.ts', 'utf8').match(/PREMIUM_PRODUCTION = (true|false)/)?.[1];
console.log(`PREMIUM_PRODUCTION = ${premium} (visuels premium en production : ${premium === 'true' ? 'OUI' : 'non'})`);
// Tests unitaires
const unitaires = fs.readdirSync('tests/unit').filter(f => /^t_.*\.js$/.test(f)); let echecs = 0; const lignes = [];
for (const u of unitaires) { const r = spawnSync('node', [path.join('tests/unit', u)], { encoding: 'utf8', timeout: 120000 }); const res = (r.stdout.match(/(\d+)\s*\/\s*(\d+)\s*$/m) || r.stdout.match(/RÉSULTAT : (\d+)\/(\d+)/) || []); const bon = r.status === 0; if (!bon) echecs++; lignes.push(`${bon ? 'OK ' : 'ÉCHEC'} ${u} ${res[1] ? res[1] + '/' + res[2] : ''}`); }
console.log(`Tests unitaires : ${unitaires.length - echecs}/${unitaires.length} fichiers réussis`); lignes.filter(l => l.startsWith('ÉCHEC')).forEach(l => console.log('  ' + l));
const ts = spawnSync('npx', ['tsc', '--noEmit', '-p', '.'], { encoding: 'utf8', timeout: 600000 }); const nTs = (ts.stdout.match(/error TS/g) || []).length;
console.log(`TypeScript : ${nTs} erreur(s)`);
process.exit(sansGarde === 0 && echecs === 0 && nTs === 0 ? 0 : 1);
