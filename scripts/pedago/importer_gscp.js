#!/usr/bin/env node
// Import « Mon grand cahier GS-CP » (Bella'Studio Éditions) — 14/12/2026.
// Usage : node scripts/pedago/importer_gscp.js <dossier privé> <dossier de sortie>
//   <dossier privé> : contient BellaStudio_GS_CP_activites.json et BellaStudio_Mon_grand_cahier_GS_CP.pdf (JAMAIS dans le dépôt).
// Produit dans <dossier de sortie> (hors dépôt) :
//   • fiches/GSCP-001.pdf … GSCP-117.pdf : une fiche A4 par fichier (page extraite du PDF complet, sans modification) ;
//   • import.sql : import IDEMPOTENT (collection, fiches, exercices publics, corrigés privés), en brouillon ;
//     une seconde exécution ne crée aucun doublon et ne modifie pas une fiche déjà sortie du brouillon ;
//   • public.json : uniquement les champs publics (liste blanche) — sert à l'aperçu et aux tests de fuite ;
//   • rapport.json : contrôles (117 identifiants, pages, consignes), empreintes SHA-256, répartition des modes.
// Aucun envoi réseau : le dépôt des fichiers et l'exécution du SQL se font ensuite, sur la base choisie.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { PDFDocument } = require('pdf-lib');
const { charger } = require('../../tests/unit/charger_ts');
const R = charger(path.join(__dirname, '../../src/modules/editions/gscp/regles.ts'));

const [dossier, sortie] = process.argv.slice(2);
if (!dossier || !sortie) { console.error('Usage : importer_gscp.js <dossier privé> <dossier de sortie>'); process.exit(2); }
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const q = v => v == null ? 'null' : `'${String(v).replace(/'/g, "''")}'`;
const qj = v => v === undefined || v === null ? 'null' : `${q(JSON.stringify(v))}::jsonb`;

(async () => {
  const cat = JSON.parse(fs.readFileSync(path.join(dossier, 'BellaStudio_GS_CP_activites.json'), 'utf8'));
  const pdfOctets = fs.readFileSync(path.join(dossier, cat.pdf || 'BellaStudio_Mon_grand_cahier_GS_CP.pdf'));
  const complet = await PDFDocument.load(pdfOctets);
  const nbPages = complet.getPageCount();
  const controle = R.controlerCatalogue(cat, nbPages);
  if (!controle.ok) { console.error('Catalogue refusé :', controle.erreurs.join(' ; ')); process.exit(1); }
  fs.mkdirSync(path.join(sortie, 'fiches'), { recursive: true });

  const col = R.COLLECTION_ID, version = cat.version, lignes = [], publics = [], empreintes = {}, modes = {};
  lignes.push('-- Import idempotent « ' + cat.titre + ' » ' + version + ' (généré, privé : contient des corrigés). Ne jamais publier ce fichier.');
  lignes.push('begin;');
  lignes.push(`insert into public.pedago_collections (id, titre, version, langue, statut, nb_fiches) values (${q(col)}, ${q(cat.titre)}, ${q(version)}, ${q(cat.langue || 'fr-FR')}, 'brouillon', ${cat.fiches.length})
  on conflict (id) do update set titre = excluded.titre, version = excluded.version, nb_fiches = excluded.nb_fiches, updated_at = now() where public.pedago_collections.statut = 'brouillon';`);

  for (const [i, f] of cat.fiches.entries()) {
    const doc = await PDFDocument.create();
    const [page] = await doc.copyPages(complet, [f.page_pdf - 1]); doc.addPage(page);
    doc.setTitle(`${cat.titre} — fiche ${f.id} — ${f.titre}`); doc.setProducer("Bella'Studio Éditions");
    const octets = Buffer.from(await doc.save({ useObjectStreams: false }));
    const nom = `GSCP-${f.id}.pdf`; fs.writeFileSync(path.join(sortie, 'fiches', nom), octets);
    const empreinte = sha(octets); empreintes[nom] = empreinte;
    const domaines = R.domainesFiche(f.domaine, f.exercices.map(e => e.type));
    const chemin = `${col}/${version}/fiches/${nom}`;
    lignes.push(`insert into public.pedago_fiches (collection_id, id_fiche, niveau, titre, domaine_editorial, domaines, ordre, pdf_page, fichier_pdf, sha256)
  values (${q(col)}, ${q(f.id)}, ${q(f.niveau)}, ${q(f.titre)}, ${q(f.domaine)}, ${q('{' + domaines.join(',') + '}')}::text[], ${i + 1}, ${f.page_pdf}, ${q(chemin)}, ${q(empreinte)})
  on conflict (collection_id, id_fiche) do update set niveau = excluded.niveau, titre = excluded.titre, domaine_editorial = excluded.domaine_editorial, domaines = excluded.domaines,
    ordre = excluded.ordre, pdf_page = excluded.pdf_page, fichier_pdf = excluded.fichier_pdf, sha256 = excluded.sha256 where public.pedago_fiches.statut = 'brouillon';`);
    const fichePub = { id: f.id, collection_id: col, niveau: f.niveau, titre: f.titre, domaine_editorial: f.domaine, domaines, ordre: i + 1, pdf_page: f.page_pdf, statut: 'brouillon', version: 1, exercices: [] };
    for (const e of f.exercices) {
      const s = R.separerExercice(e); modes[s.public.mode] = (modes[s.public.mode] || 0) + 1;
      fichePub.exercices.push(s.public);
      const fid = `(select id from public.pedago_fiches where collection_id = ${q(col)} and id_fiche = ${q(f.id)})`;
      lignes.push(`insert into public.pedago_exercices (fiche_id, numero, type, consigne, mode, donnees_publiques) values (${fid}, ${e.numero}, ${q(e.type)}, ${q(e.consigne)}, ${q(s.public.mode)}, ${qj(s.public.donnees)})
  on conflict (fiche_id, numero) do update set type = excluded.type, consigne = excluded.consigne, mode = excluded.mode, donnees_publiques = excluded.donnees_publiques
  where (select statut from public.pedago_fiches where id = public.pedago_exercices.fiche_id) = 'brouillon';`);
      lignes.push(`insert into public.pedago_corriges (exercice_id, corrige, donnees_adulte) values ((select id from public.pedago_exercices where fiche_id = ${fid} and numero = ${e.numero}), ${qj(s.prive.corrige)}, ${qj(s.prive.donnees_adulte)})
  on conflict (exercice_id) do update set corrige = excluded.corrige, donnees_adulte = excluded.donnees_adulte;`);
    }
    // Liste blanche : seuls les champs autorisés sortent dans public.json.
    publics.push(Object.fromEntries([...R.CHAMPS_FICHE_PUBLICS, 'exercices'].filter(k => k in fichePub).map(k => [k, fichePub[k]])));
  }
  lignes.push('commit;');
  fs.writeFileSync(path.join(sortie, 'import.sql'), lignes.join('\n') + '\n');
  fs.writeFileSync(path.join(sortie, 'public.json'), JSON.stringify({ collection_id: col, titre: cat.titre, version, fiches: publics }));
  const rapport = { collection_id: col, version, pdf_complet: { pages: nbPages, sha256: sha(pdfOctets) }, fiches: cat.fiches.length,
    exercices: cat.fiches.reduce((a, f) => a + f.exercices.length, 0), modes, consignes_a_revoir: controle.constats, empreintes };
  fs.writeFileSync(path.join(sortie, 'rapport.json'), JSON.stringify(rapport, null, 1));
  console.log(`Import préparé : ${rapport.fiches} fiches, ${rapport.exercices} exercices, modes ${JSON.stringify(modes)} ; ${controle.constats.length} consigne(s) à revoir.`);
})().catch(e => { console.error(e); process.exit(1); });
