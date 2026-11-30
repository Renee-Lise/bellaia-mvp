// Chargeur minimal de modules TypeScript pour les tests unitaires (transpilation à la volée, imports relatifs).
const path = require('path'); const fs = require('fs'); const ts = require('typescript');
const cache = new Map();
function charger(fichier) {
  const abs = path.resolve(fichier);
  if (cache.has(abs)) return cache.get(abs).exports;
  const js = ts.transpileModule(fs.readFileSync(abs, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
  const m = { exports: {} }; cache.set(abs, m);
  const req = (spec) => {
    if (spec.startsWith('.')) { const base = path.resolve(path.dirname(abs), spec); for (const c of [base + '.ts', base + '.tsx', path.join(base, 'index.ts')]) if (fs.existsSync(c)) return charger(c); }
    return require(spec);
  };
  new Function('module', 'exports', 'require', js)(m, m.exports, req);
  return m.exports;
}
module.exports = { charger };
