// Génère docs/pilotage/INVENTAIRE_FINALISATION.md depuis le registre unique (aucune saisie en double).
// Usage : node scripts/pilotage/generer_inventaire.js [date]   (date par défaut : celle de la dernière mesure)
const path = require('path'); const fs = require('fs');
const { charger } = require('../../tests/unit/charger_ts');
const R = charger(path.join(__dirname, '../../src/modules/pilotage/registreFinalisation.ts'));
const date = process.argv[2] || R.MAJ_REGISTRE;
const sortie = path.join(__dirname, '../../docs/pilotage/INVENTAIRE_FINALISATION.md');
fs.writeFileSync(sortie, R.inventaireMarkdown(date));
console.log('écrit :', path.relative(process.cwd(), sortie));
