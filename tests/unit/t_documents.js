// Bellaïa Documents — moteur : import, préremplissage, recherche, versions, signature, isolation. Usage : node tests/unit/t_documents.js
const path = require('path'); const { charger } = require('./charger_ts');
const D = charger(path.join(__dirname, '../../src/modules/documents/moteur.ts'));
const { MODELES_PACK } = charger(path.join(__dirname, '../../src/modules/documents/modelesPack.generated.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
// Import
t('15 modèles importés (devis, bon de commande et facture laissés au module Administratif)', MODELES_PACK.length === 15 && !MODELES_PACK.some(m => /devis|facture|bon de commande/i.test(m.titre)));
t('identifiants uniques', new Set(MODELES_PACK.map(m => m.id)).size === 15);
t('modèles juridiques en « brouillon à vérifier »', MODELES_PACK.filter(m => m.juridique).every(m => m.statut === 'brouillon_a_verifier'));
t('source enregistrée pour chaque modèle', MODELES_PACK.every(m => /Pack Bellaïa du 23\/11\/2026/.test(m.source)));
t('crochets d\'origine rétablis (aucun échappement Markdown)', MODELES_PACK.every(m => !m.contenu.includes('\\[')));
const contrat = MODELES_PACK.find(m => m.id === 'PACK-01');
t('champs détectés', D.extraireChamps(contrat.contenu).includes('ENTITÉ / NOM LÉGAL / SIRET / ADRESSE'));
// Préremplissage sans invention
const bella = { raison_sociale: 'Bella Studio (fictif)', siret: '00000000000000', adresse: '1 rue Fictive', code_postal: '97300', ville: 'Cayenne', nom_commercial: "Bella'Studio" };
const ctx = { emetteur: bella, destinataire: { nom: 'Client Fictif', email: 'client@exemple.invalid' }, reservation: { date: '2026-12-12', lieu: 'Salle fictive', reference: 'RES-1' }, prestation: { montant_centimes: 45000, acompte_centimes: 13500 } };
const r = D.preremplir(contrat.contenu, ctx);
t('préremplissage : entité, SIRET et adresse issus des données', r.texte.includes('Bella Studio (fictif), SIRET 00000000000000, 1 rue Fictive 97300 Cayenne'));
t('préremplissage : client, date, montant', r.texte.includes('Client Fictif') && r.texte.includes('12/12/2026') && /450,00\s€/.test(r.texte));
t('mention TVA absente : jamais inventée, signalée', r.texte.includes('[À COMPLÉTER : À VÉRIFIER SELON OPÉRATION ET TERRITOIRE]') && r.manquants.some(m => m.detail.includes("mention TVA de l'entreprise")));
t('zone de signature jamais préremplie', !/\[À COMPLÉTER : SIGNATURE\]/.test(r.texte));
const r2 = D.preremplir(contrat.contenu, { emetteur: { raison_sociale: 'X' } });
t('SIRET manquant : champ entier laissé à compléter, détail des manques', r2.manquants.find(m => m.champ === 'ENTITÉ / NOM LÉGAL / SIRET / ADRESSE').detail.join() === 'SIRET,adresse');
const r3 = D.preremplir(contrat.contenu, ctx, { 'À VÉRIFIER SELON OPÉRATION ET TERRITOIRE': 'TVA non applicable, art. 293 B du CGI (saisie de la fondatrice)' });
t('saisie manuelle prioritaire', r3.texte.includes('art. 293 B'));
t('finalisation bloquée : champs à compléter + modèle juridique non vérifié', D.peutFinaliser(contrat, r).ok === false && D.peutFinaliser(contrat, r).raisons.length === 2);
t('finalisation possible pour un modèle vérifié entièrement rempli', D.peutFinaliser({ juridique: true, statut: 'verifie' }, { texte: 'Texte complet' }).ok);
// Isolation des entreprises
const vd = { id: 'org-vd', raison_sociale: "Vil'Dor (fictif)", siret: '11111111111111' };
t("Vil'Dor : ses propres informations, jamais celles de Bella'Studio", D.emetteurPour({ organisation_id: 'org-vd' }, [{ bu: 'FOOD', ...bella }], [vd]).siret === '11111111111111');
t("pôle de Bella'Studio : émetteur du pôle", D.emetteurPour({ pole: 'FOOD' }, [{ bu: 'FOOD', ...bella }], [vd]).raison_sociale === 'Bella Studio (fictif)');
t("entreprise sans fiche : aucun émetteur (pas de repli)", D.emetteurPour({ organisation_id: 'org-x' }, [{ bu: 'GENERAL', ...bella }], [vd]) === null);
const perso = D.dupliquer(contrat, 'vd-1', 'org-vd');
t('duplication : copie versionnée, rattachée, repassée en brouillon à vérifier', perso.version === 1 && perso.organisation_id === 'org-vd' && perso.statut === 'brouillon_a_verifier' && /copie/.test(perso.titre));
t("modèles d'une autre entreprise invisibles", D.modelesVisibles([...MODELES_PACK, perso], 'org-autre').every(m => m.id !== 'vd-1') && D.modelesVisibles([...MODELES_PACK, perso], 'org-vd').some(m => m.id === 'vd-1'));
// Recherche et classement
t('recherche sans accents', D.rechercher(MODELES_PACK, 'confidentialite').length >= 2);
t('filtre famille et pôle', D.rechercher(MODELES_PACK, '', { famille: 'recrutement', pole: 'BSH' }).length === 4);
// Versions, signature, immuabilité
let doc = { id: 'd1', modele_id: 'PACK-01', organisation_id: null, pole: 'BSH', titre: 'Contrat', statut: 'brouillon', version: 1, contenu: 'A\n\nB', empreinte: D.empreinte('A\n\nB'), historique: [] };
let m1 = D.modifier(doc, 'A\n\nB modifié', 'fondatrice'); t('modification : nouvelle version + historique + comparaison', m1.ok && m1.doc.version === 2 && m1.doc.historique[0].resume.includes('1 paragraphe'));
doc = { ...m1.doc, statut: 'finalise' };
t('signature électronique qualifiée refusée sans prestataire', D.signer(doc, 'signature_electronique_qualifiee', 'x').code === 'PRESTATAIRE_NON_CONNECTE');
const s = D.signer(doc, 'acceptation_electronique', 'client'); t('acceptation électronique horodatée', s.ok && s.doc.statut === 'signe' && !!s.doc.signature.le);
t('document signé : modification refusée (jamais silencieuse)', D.modifier(s.doc, 'autre', 'fondatrice').code === 'DOCUMENT_SIGNE');
t('altération détectée par empreinte', D.intact(s.doc) && !D.intact({ ...s.doc, contenu: s.doc.contenu + ' ' }));
const av = D.avenant(s.doc, 'd2', 'fondatrice'); t('évolution par avenant lié', av.avenant_de === 'd1' && av.statut === 'brouillon' && !av.signature);
const rs = D.restaurer(m1.doc, 1, 'fondatrice'); t('restauration de version', rs.ok && rs.doc.contenu === 'A\n\nB' && rs.doc.version === 3);
t('signature refusée si champs incomplets', D.signer({ ...doc, contenu: '[À COMPLÉTER : DATE]' }, 'dessinee', 'x').code === 'CHAMPS_INCOMPLETS');
// Export
const html = D.versHtml(r.texte, 'Contrat'); t('export HTML imprimable (PDF par l\'impression du navigateur), champs manquants surlignés', html.startsWith('<!doctype html>') && html.includes('<mark>') && !html.includes('<script'));
// Couverture des familles demandées
const cv = D.couverture(MODELES_PACK); t('couverture : présents et absents identifiés, sans contenu inventé', cv.filter(x => x.present).length === 4);
// Lot 1 du 30/11 (zip) et fusion
const { MODELES_DOC } = charger(path.join(__dirname, '../../src/modules/documents/modelesDoc.generated.ts'));
const K = charger(path.join(__dirname, '../../src/modules/documents/catalogue.ts'));
t('lot 1 : 10 modèles importés, tous en brouillon à vérifier, non publiés', MODELES_DOC.length === 10 && MODELES_DOC.every(m => m.statut === 'brouillon_a_verifier' && /non publié/.test(m.source)));
t('catalogue fusionné : 25 modèles, aucun doublon ni variante orpheline', K.CATALOGUE.length === 25 && K.controlerCatalogue().length === 0);
t('les modèles BSH proches deviennent des variantes du modèle de référence', K.CATALOGUE.find(m => m.id === 'PACK-07').variante_de === 'DOC-007' && K.CATALOGUE.filter(m => m.variante_de).length === 5);
t('un doublon serait détecté', K.controlerCatalogue([...K.CATALOGUE, { ...K.CATALOGUE[0], id: 'X-1' }]).some(e => /doublon de titre/.test(e)));
const cv2 = D.couverture(K.CATALOGUE); t('familles attendues : 13 modèles présents sur 41 après fusion', cv2.length === 41 && cv2.filter(x => x.present).length === 13);
const doc1 = K.CATALOGUE.find(m => m.id === 'DOC-001');
t('variables {{…}} détectées', D.extraireChamps(doc1.contenu).includes('prestataire_siret'));
const rd = D.preremplir(doc1.contenu, ctx);
t('variables préremplies depuis les données (identité, SIRET, client, montant)', rd.texte.includes('Bella Studio (fictif), 00000000000000') && rd.texte.includes('Client Fictif') && /450,00\s€/.test(rd.texte));
t('TVA absente : variable laissée à compléter, jamais inventée', rd.texte.includes('[À COMPLÉTER : tva]'));
t('signatures jamais préremplies, aucun marqueur retraité', rd.texte.includes('[SIGNATURES]') && !rd.texte.includes('À COMPLÉTER : À COMPLÉTER'));
const ml = D.preremplir(K.CATALOGUE.find(m => m.id === 'DOC-006').contenu, { emetteur: { raison_sociale: 'X' } });
t('mentions légales : SIRET, forme juridique et hébergeur manquants listés', ml.manquants.some(m => m.champ === 'siret') && ml.libres.includes('hebergeur_nom'));
console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
