// Garde permanente : aucun Hook React appelé après un retour anticipé ni dans une condition (cause de l’erreur #300 du 09/12). node tests/unit/t_ordre_hooks.js
// Détecte, dans chaque composant (fonction nommée en Majuscule), un appel de Hook (useXxx) placé APRÈS un « return » de premier niveau
// ou à l'intérieur d'une condition / boucle : cause exacte de l'erreur React #300/#310.
const ts = require(require.resolve('typescript', { paths: [process.cwd()] })); const fs = require('fs'); const path = require('path');
const racine = process.argv[2] || require('path').join(__dirname, '../../src'); const res = [];
const fichiers = []; (function marche(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) marche(p); else if (/\.tsx$/.test(f.name)) fichiers.push(p); } })(racine);
const estHook = n => ts.isCallExpression(n) && ts.isIdentifier(n.expression) && /^use[A-Z]/.test(n.expression.text) || (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && /^use[A-Z]/.test(n.expression.name.text) && ts.isIdentifier(n.expression.expression) && n.expression.expression.text === 'React');
for (const f of fichiers) {
  const sf = ts.createSourceFile(f, fs.readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const composant = (nom, corps) => {
    if (!corps || !ts.isBlock(corps)) return;
    let retourVu = null;
    const visite = (n, conditionnel) => {
      if (ts.isFunctionDeclaration(n) || ts.isFunctionExpression(n) || ts.isArrowFunction(n) || ts.isClassDeclaration(n)) return;   // fonctions internes : hors du rendu
      if (estHook(n)) { const l = sf.getLineAndCharacterOfPosition(n.getStart()).line + 1; if (retourVu) res.push(`${path.relative(racine, f)}:${l} ${nom} : ${n.expression.getText()} APRÈS un return (ligne ${retourVu})`); else if (conditionnel) res.push(`${path.relative(racine, f)}:${l} ${nom} : ${n.expression.getText()} dans une condition/boucle`); }
      const cond = conditionnel || ts.isIfStatement(n) || ts.isConditionalExpression(n) || ts.isForStatement(n) || ts.isForOfStatement(n) || ts.isWhileStatement(n) || (ts.isBinaryExpression(n) && ['&&', '||', '??'].includes(n.operatorToken.getText()));
      ts.forEachChild(n, c => visite(c, cond));
    };
    for (const st of corps.statements) {
      visite(st, false);
      const contientReturn = s => { let r = false; const v = n => { if (r || ts.isFunctionLike(n)) return; if (ts.isReturnStatement(n)) r = true; else ts.forEachChild(n, v); }; v(s); return r; };
      if (!retourVu && contientReturn(st)) retourVu = sf.getLineAndCharacterOfPosition(st.getStart()).line + 1;
    }
  };
  const parcours = n => {
    if (ts.isFunctionDeclaration(n) && n.name && /^[A-Z]/.test(n.name.text)) composant(n.name.text, n.body);
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && /^[A-Z]/.test(n.name.text) && n.initializer && (ts.isArrowFunction(n.initializer) || ts.isFunctionExpression(n.initializer))) composant(n.name.text, n.initializer.body);
    ts.forEachChild(n, parcours);
  };
  parcours(sf);
}
console.log(res.length ? res.join('\n') : 'aucun Hook conditionnel'); console.log(`RÉSULTAT : ${res.length ? 'ÉCHEC' : 'OK'} — ${res.length} anomalie(s) dans ${fichiers.length} fichiers`); process.exit(res.length ? 1 : 0);
