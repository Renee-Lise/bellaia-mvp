// Bellaïa Library — règles. Usage : node tests/unit/t_bibliotheque.js
const path = require('path'); const { charger } = require('./charger_ts');
const B = charger(path.join(__dirname, '../../src/modules/bibliotheque/regles.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
// Lignes au format réel de histoires_tomes (relevé du 30/11, valeurs fictives pour les textes)
const lion = B.depuisTome({ identifiant: 'nuit-des-etoiles', titre: 'Le P’tit Lion et la nuit des étoiles', collection: 'le-ptit-lion', collection_titre: 'Le P’tit Lion', serie: 'Mo Ti-Péyi', espace: 'jeunesse', numero: 1, etat_editorial: 'texte_fourni', publie: false, couverture_chemin: null, updated_at: '2026-11-20' }, { mots: 1231, nb: 4 });
const vide = B.depuisTome({ identifiant: 'fl-tome-1', titre: 'Titre à retrouver', collection: 'family-legacy', collection_titre: 'Family Legacy', espace: 'editions', numero: 1, etat_editorial: 'a_ecrire', publie: false, updated_at: '2026-11-18' });
const adulte = { ...lion, id: 'adulte-1', titre: 'Ouvrage adulte fictif', public: 'adulte', espace: 'after_dark', collection: 'after-dark', collection_titre: 'After Dark' };
t('statut depuis l\'état réel : texte fourni → en correction', lion.statut === 'correction');
t('à écrire sans texte → à commencer', vide.statut === 'a_commencer');
t('15 statuts éditoriaux', B.STATUTS.length === 15 && B.libelleStatut('pret') === 'Prêt à publier');
t('chantiers simultanés (texte + illustrations)', B.depuisTome({ identifiant: 'x', titre: 'X', espace: 'jeunesse', etat_editorial: 'brouillon', couverture_etat: 'en_cours', audio_etat: 'en_cours' }, { mots: 10, nb: 1 }).chantiers.join() === 'texte,illustrations,narration');
t('blocage détecté : titre définitif à retrouver', vide.blocages.length === 1);
t('avancement : texte fourni sans couverture ni audio = 50 %', B.avancement(lion) === 50);
t('avancement : ouvrage vide = 0 %', B.avancement(vide) === 0);
t('avancement : publié avec couverture et audio = 100 %', B.avancement({ ...lion, statut: 'publie', couverture: true, audio: true }) === 100);
// Séparation adultes / jeunesse
t('espace jeunesse : seulement la jeunesse', B.visible(lion, { espace: 'jeunesse', majeur_verifie: true }) && !B.visible(vide, { espace: 'jeunesse', majeur_verifie: true }) && !B.visible(adulte, { espace: 'jeunesse', majeur_verifie: true }));
t('contenu adulte : jamais sans majorité vérifiée, même pour la fondatrice', !B.visible(adulte, { espace: 'fondatrice', majeur_verifie: false }) && B.visible(adulte, { espace: 'fondatrice', majeur_verifie: true }));
t('espace After Dark : aucun ouvrage jeunesse', !B.visible(lion, { espace: 'after_dark', majeur_verifie: true }) && B.visible(adulte, { espace: 'after_dark', majeur_verifie: true }));
// Recherche, filtres, tri, tableau de bord
const L = [lion, vide];
t('recherche sans accents', B.filtrer(L, { q: 'etoiles' }).length === 1);
t('filtre statut et collection', B.filtrer(L, { statut: 'a_commencer' })[0].id === 'fl-tome-1' && B.filtrer(L, { collection: 'le-ptit-lion' }).length === 1);
t('accès direct aux ouvrages bloqués', B.filtrer(L, { bloques: true }).length === 1);
t('tri par avancement', B.filtrer(L, { tri: 'avancement' })[0].id === 'nuit-des-etoiles');
const tb = B.tableauDeBord(L); t('tableau de bord : total, mots, bloqués, statuts', tb.total === 2 && tb.mots === 1231 && tb.bloques === 1 && tb.parStatut.correction === 1);
// Synchronisation intelligente
t('information non contradictoire (champ vide) : appliquée', B.arbitrer(vide, { champ: 'resume', valeur: 'Résumé', source: 'x' }).action === 'appliquer');
t('titre « à retrouver » : complété automatiquement', B.arbitrer(vide, { champ: 'titre', valeur: 'Vrai titre', source: 'x' }).action === 'appliquer');
t('contradiction : soumise à validation', B.arbitrer(lion, { champ: 'titre', valeur: 'Autre titre', source: 'x' }).action === 'valider');
t('texte canonique : toujours soumis à validation', B.arbitrer(vide, { champ: 'texte_canonique', valeur: '…', source: 'x' }).action === 'valider');
t('ouvrage finalisé : toute modification soumise à validation', B.arbitrer({ ...lion, statut: 'finalise', resume: null }, { champ: 'resume', valeur: 'R', source: 'x' }).action === 'valider');
// Préférences
let p = B.lirePrefs(null); p = B.basculerFavori(p, 'a'); p = B.consulte(p, 'a'); p = B.consulte(p, 'b'); p = B.consulte(p, 'a'); p = B.ranger(p, 'À relire', 'a'); p = B.reprendre(p, 'a', 3);
t('favoris, récents (sans doublon), étagère, reprise de lecture', p.favoris.join() === 'a' && p.recents.join() === 'a,b' && p.etageres['À relire'].join() === 'a' && p.lecture.a === 3);
t('préférences illisibles ignorées', B.lirePrefs({ getItem: () => '{x' }).favoris.length === 0);
console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
