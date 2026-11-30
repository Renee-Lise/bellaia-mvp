// Library ↔ Writing Studio ↔ Secret Stories (données et textes FICTIFS). Usage : node tests/unit/t_synchro_library.js
const path = require('path'); const { charger } = require('./charger_ts');
const S = charger(path.join(__dirname, '../../src/modules/bibliotheque/synchro.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const tomes = [
  { id: 'u1', identifiant: 'lion-1', titre: 'Le Lion fictif', collection: 'le-ptit-lion', collection_titre: 'Le P’tit Lion', espace: 'jeunesse', etat_editorial: 'brouillon', publie: false },
  { id: 'u2', identifiant: null, titre: 'Lion fictif', collection: 'le-ptit-lion', collection_titre: 'Le P’tit Lion', espace: 'jeunesse', etat_editorial: 'a_ecrire', publie: false },
  { id: 'u3', identifiant: 'ad-1', titre: 'Nuit fictive', collection: 'after-dark', espace: 'after_dark', etat_editorial: 'brouillon', publie: false },
];
const oeuvres = [
  { id: 'o1', titre: 'Secret fictif', statut: 'ecriture', parametres: { longueur: 'court' }, couverture_chemin: null, duree_audio_s: 0, updated_at: '2026-11-30' },
  { id: 'o2', titre: 'Nuit fictive (studio)', statut: 'brouillon', parametres: { tome_identifiant: 'ad-1' } },
  { id: 'o3', titre: 'Tentative de lien jeunesse', statut: 'brouillon', parametres: { tome_identifiant: 'lion-1' } },
];
const { fiches, signalements } = S.rapprocher(tomes, oeuvres, { oeuvres: new Map([['o1', { mots: 12000, nb: 3 }]]) });
t('une fiche par œuvre : 3 tomes + 2 œuvres non liées (o2 rattachée au tome adulte)', fiches.length === 5 && fiches.filter(f => f.source === 'studio_adulte').map(f => f.source_id).join() === 'o1,o3');
t('lien explicite : le tome adulte ouvre l’atelier du studio, sans doublon', fiches.find(f => f.id === 'ad-1').atelier === 'studio:o2' && !fiches.some(f => f.id === 'ss:o2'));
t('lien vers un volume jeunesse refusé (séparation)', signalements.some(s => s.fiche === 'ss:o3' && /lien refusé/.test(s.motif)) && fiches.find(f => f.id === 'lion-1').atelier === 'histoires:u1');
t('doublon probable (titre normalisé + collection) : signalé, les deux volumes conservés', signalements.some(s => /doublon probable/.test(s.motif)) && fiches.filter(f => f.collection === 'le-ptit-lion').length === 2);
t('origine non vérifiée : signalée, jamais supprimée', signalements.some(s => s.fiche === 'u2' && /origine non vérifiée/.test(s.motif)) && fiches.some(f => f.source_id === 'u2'));
const o1 = fiches.find(f => f.id === 'ss:o1');
t('œuvre du studio : public adulte, espace After Dark, statut et objectif dérivés', o1.public === 'adulte' && o1.espace === 'after_dark' && o1.statut === 'redaction' && o1.objectif_mots === 40000 && o1.mots === 12000);
let sec = S.sections(fiches, { studio: true, majeur: false });
t('adulte jamais sans majorité vérifiée, même pour le studio', sec.adulte.length === 0 && sec.generale.every(f => f.public !== 'adulte'));
sec = S.sections(fiches, { studio: false, majeur: true });
t('adulte jamais sans accès studio', sec.adulte.length === 0);
sec = S.sections(fiches, { studio: true, majeur: true });
t('studio + majeur : section adulte distincte, jamais mêlée à la générale', sec.adulte.length === 3 && sec.generale.length === 2 && sec.generale.every(f => f.public !== 'adulte'));
// Versions
const h = S.historique({ version: 3, texte: 'v3', updated_at: 'T3' }, [{ version: 1, texte: 'v1' }, { version: 2, texte: 'v2' }]);
t('historique : courante puis anciennes, de la plus récente à la plus ancienne', h.map(v => v.version).join() === '3,2,1' && h[0].courante && !h[1].courante);
const cv = S.comparerVersions({ version: 1, texte: 'Elle ouvre la porte.' }, { version: 2, texte: 'Elle ouvre la grande porte.' });
t('comparaison de versions : ajout repéré', cv.segments.some(s => s.type === 'ajoute' && s.texte.includes('grande')) && cv.stats.ajoutes === 1);
t('restauration = nouvelle version (patch du texte), jamais la courante', S.restauration({ version: 1, texte: 'v1' }, { version: 3, texte: 'v3' }).ok && S.restauration({ version: 1, texte: 'v1' }, { version: 3, texte: 'v3' }).patch.texte === 'v1' && !S.restauration({ version: 3, texte: 'v3' }, { version: 3, texte: 'v3' }).ok && !S.restauration({ version: 2, texte: 'v3' }, { version: 3, texte: 'v3' }).ok);
// Continuité
const chapitres = [{ id: 'c1', ordre: 1, texte: 'Le matin, Nora retrouve Malo au port. Ensuite Nora parle à Malo puis Ilan arrive. Plus tard Ilan repart.' }, { id: 'c2', ordre: 2, texte: 'Le soir tombe.' }];
const personnages = [{ id: 'p1', nom: 'Nora', description: 'Née en 1990.' }, { id: 'p2', nom: 'Malo' }];
const chronologie = [{ id: 'e1', ordre: 1, evenement: 'Départ', chapitre_id: 'c2', moment: 'été 1995', lieu: 'Port fictif', personnages: ['p2'] }, { id: 'e2', ordre: 2, evenement: 'Arrivée', chapitre_id: 'c1', moment: 'été 1985', personnages: ['p1', 'p9'] }];
const al = S.controlerContinuite({ chapitres, personnages, chronologie, lieux: ['Port'] });
const ty = k => al.filter(a => a.type === k);
t('personnage cité sans fiche (Ilan, 2 fois) ; personnages connus ignorés', ty('personnage_inconnu').length === 1 && ty('personnage_inconnu')[0].message.includes('Ilan'));
t('chronologie inversée (événement suivant rattaché à un chapitre antérieur)', ty('chronologie_inversee').length === 1);
t('personnage supprimé référencé par la chronologie', ty('reference_inconnue').length === 1);
t('lieu inconnu de la liste des lieux', ty('lieu_inconnu').length === 1 && ty('lieu_inconnu')[0].message.includes('Port fictif'));
t('événement daté avant la naissance d’un personnage cité', ty('avant_naissance').length === 1 && ty('avant_naissance')[0].message.includes('1985'));
t('chaque alerte propose un arbitrage à deux versions', al.every(a => a.arbitrage.sujet && a.arbitrage.options.length === 2));
t('texte cohérent : aucune alerte', S.controlerContinuite({ chapitres: [{ id: 'c', ordre: 1, texte: 'Le matin, Nora retrouve Malo. Puis Nora rit avec Malo.' }], personnages, chronologie: [] }).length === 0);
// Avancement réel
const vide = S.avancementReel({ mots: 0, chapitres: [] });
t('sans preuve : 0 %, chaque étape explique l’absence de preuve', vide.pourcent === 0 && vide.etapes.length === 7 && vide.etapes.every(e => e.valeur === 0 && e.preuve));
const r = S.avancementReel({ mots: 20000, objectif: 40000, chapitres: [{ statut: 'valide' }, { statut: 'a_relire' }, { statut: 'brouillon' }, { statut: 'brouillon' }], couverture: true, fichiers: [{ type_fichier: 'audio_chapitre', statut: 'brouillon' }] });
t('avancement calculé : écriture 50 %, relecture 2/4, corrections 1/4, couverture non validée 50 %, audio brouillon non compté', r.etapes[0].valeur === 0.5 && r.etapes[1].valeur === 0.5 && r.etapes[2].valeur === 0.25 && r.etapes[4].valeur === 0.5 && r.etapes[5].valeur === 0 && r.pourcent === 33);
const plein = S.avancementReel({ mots: 50000, objectif: 40000, chapitres: [{ statut: 'valide' }], couverture_validee: true, fichiers: [{ type_fichier: 'pdf', statut: 'valide' }], duree_audio_s: 3600, publie: true });
t('tout prouvé : 100 %', plein.pourcent === 100);
t('sans objectif de longueur : écriture non mesurable (0), jamais supposée', S.avancementReel({ mots: 99999, chapitres: [] }).etapes[0].valeur === 0);
// Arbitrages ouverts
const ar = S.arbitragesOuverts([{ id: 'a', oeuvre_id: 'o1', sujet: 'x', statut: 'ouvert', priorite: 2 }, { id: 'b', oeuvre_id: 'o1', sujet: 'y', statut: 'ouvert', priorite: 1 }, { id: 'c', oeuvre_id: 'o1', sujet: 'z', statut: 'tranche' }]);
t('arbitrages ouverts par ouvrage, triés par priorité, tranchés exclus', ar.get('o1').map(x => x.id).join() === 'b,a');
console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
