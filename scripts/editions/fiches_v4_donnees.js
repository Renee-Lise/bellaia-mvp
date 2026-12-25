// Mo Ti-Péyi V4 : données des fiches originales (générateurs + contrôle qualité). Aucune donnée tierce.
// Usage : node scripts/editions/fiches_v4_donnees.js <sortie.json>
// Une fiche « bloquée » par le contrôle n'est pas exportée (arrêt avec code 1).
const path = require('path'); const fs = require('fs');
const { charger } = require('../../tests/unit/charger_ts');
const R = p => path.join(__dirname, '../../src/modules/editions/atelier/', p);
const Q = charger(R('controleQualite.ts')), G = charger(R('gabaritsV4.ts'));
const gab = id => G.GABARITS_V4.find(g => g.id === id);
const F = [];
const ajoute = (id, gabarit, titre, niveau, exercices, extra = {}) => F.push({ id, gabarit, chapitre: `${gab(gabarit).domaine} › ${gab(gabarit).chapitre}`, collection: extra.collection || gab(gabarit).collection, titre, niveau, exercices, ...extra });

// Grand Cahier GS-CP (intégré par chapitre ; numérotation V4 distincte des fiches V3 001–137)
ajoute('V4-GS-01', 'e_lettre_cursive', 'J\'écris a et o en lettres attachées', 'GS', [{ type: 'ecriture', consigne: 'Trace les lettres en partant du point rouge.', lettres: ['a', 'o'], mots: ['ao', 'coco'] }], { police: { ecriture: Q.POLICE_CURSIVE_VERIFIEE } });
ajoute('V4-GS-02', 'e_lettre_cursive', 'J\'écris l et e en lettres attachées', 'GS', [{ type: 'ecriture', consigne: 'Trace les lettres en partant du point rouge.', lettres: ['l', 'e'], mots: ['le', 'elle'] }], { police: { ecriture: Q.POLICE_CURSIVE_VERIFIEE } });
ajoute('V4-GS-03', 'g_parcours_fleches', 'Le chemin de la tortue', 'GS', [G.labyrinthe({ largeur: 6, hauteur: 7, graine: 11 })]);
ajoute('V4-GS-04', 'm_comparer', 'Plus grand, plus petit', 'GS', [G.comparer({ max: 10, nombre: 12, graine: 4 })]);
ajoute('V4-GS-05', 'm_additions_bornees', 'Je calcule jusqu\'à 10', 'GS', [G.additionsBornees({ borne: 10, nombre: 16, operation: '+', graine: 21 })]);
ajoute('V4-CP-01', 'm_additions_bornees', 'J\'additionne et je soustrais jusqu\'à 20', 'CP', [G.additionsBornees({ borne: 20, nombre: 24, operation: 'mixte', graine: 8 })]);
ajoute('V4-CP-02', 'm_droite', 'La droite des nombres jusqu\'à 20', 'CP', [G.droiteNumerique({ debut: 0, fin: 20, manquants: 6, graine: 3 }), G.droiteNumerique({ debut: 0, fin: 20, manquants: 8, graine: 9 })]);
ajoute('V4-CP-03', 'm_probleme_3_etapes', 'Petits problèmes du marché', 'CP', [G.probleme3Etapes({ nombre: 3, max: 10, graine: 2 })]);
ajoute('V4-CP-04', 'm_probleme_3_etapes', 'Petits problèmes du fleuve', 'CP', [G.probleme3Etapes({ nombre: 3, max: 15, graine: 6 })]);
ajoute('V4-CP-05', 'm_monnaie', 'Je compte mes euros', 'CP', [G.monnaie({ max: 30, nombre: 5, graine: 5 })]);
ajoute('V4-CP-06', 'm_heure', 'Quelle heure est-il ?', 'CP', [G.heure({ mode: 'demie', nombre: 6, graine: 4 })]);
ajoute('V4-CP-07', 'm_comparer', 'Je compare les nombres jusqu\'à 99', 'CP', [G.comparer({ max: 99, nombre: 16, graine: 12 })]);
// Défis et perfectionnement – Passerelle CE1-CE2
ajoute('V4-PA-01', 'm_additions_bornees', 'Défi : additions et soustractions jusqu\'à 100', 'CE1', [G.additionsBornees({ borne: 100, nombre: 24, operation: 'mixte', graine: 31 })], { collection: 'passerelle' });
ajoute('V4-PA-02', 'm_heure', 'Défi : les quarts d\'heure', 'CE1', [G.heure({ mode: 'quart', nombre: 6, graine: 7 })], { collection: 'passerelle' });
ajoute('V4-PA-03', 'm_fractions', 'Défi : je colorie des fractions', 'CE2', [G.fractions({ nombre: 9, graine: 13 })]);
// Langues (modules séparés)
ajoute('V4-LG-EN', 'l_imagier', 'My fruits : imagier anglais', 'CP', [G.imagier({ theme: 'fruits', langue: 'en' })], { langue: 'en' });
ajoute('V4-LG-ES', 'l_imagier', 'La naturaleza : imagier espagnol', 'CP', [G.imagier({ theme: 'nature', langue: 'es' })], { langue: 'es' });
ajoute('V4-LG-GCR', 'l_imagier', 'Koulè : imagier créole (à vérifier)', 'CP', [G.imagier({ theme: 'couleurs', langue: 'gcr' })], { langue: 'gcr' });

let bloque = 0;
for (const f of F) {
  const qc = Q.controler({ ...f, mise_en_page: { marge_mm: 12, format: 'A4' } });
  f.controle = { verdict: qc.verdict, resume: qc.resume, constats: qc.constats };
  f.statut = qc.verdict === 'bloquee' ? 'a_corriger' : 'a_valider';
  if (qc.verdict === 'bloquee') { bloque++; console.error('BLOQUÉE', f.id, qc.constats.filter(c => c.gravite === 'bloquant').map(c => c.message)); }
}
fs.writeFileSync(process.argv[2] || 'fiches_v4.json', JSON.stringify({ version: 'V4-2026-12-25', fiches: F }, null, 1));
console.log(`${F.length} fiches, ${bloque} bloquée(s), ${F.filter(f => f.controle.verdict === 'verification_humaine').length} en vérification humaine`);
process.exit(bloque ? 1 : 0);
