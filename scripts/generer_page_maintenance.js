// Génère public/maintenance.html : page de secours statique, servie même si la base ou l'application sont indisponibles.
// Usage : node scripts/generer_page_maintenance.js
const path = require('path'); const fs = require('fs');
const { charger } = require(path.join(__dirname, '../tests/unit/charger_ts'));
const D = charger(path.join(__dirname, '../src/lib/disponibiliteService.ts'));
const R = charger(path.join(__dirname, '../src/lib/disponibiliteRoutes.ts'));
const d = D.decider({ ...D.CONFIG_OUVERTE, general: { mode: 'ferme' } }, { profil: 'visiteur', lecture: true, maintenant: new Date() });
fs.writeFileSync(path.join(__dirname, '../public/maintenance.html'), R.pageMaintenanceHTML(d));
console.log('public/maintenance.html généré');
