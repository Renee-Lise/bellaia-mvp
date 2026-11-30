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
t('catalogue fusionné : 53 modèles (10 + 15 + 28), aucun doublon ni variante orpheline', K.CATALOGUE.length === 53 && K.controlerCatalogue().length === 0);
t('les modèles BSH proches deviennent des variantes du modèle de référence', K.CATALOGUE.find(m => m.id === 'PACK-07').variante_de === 'DOC-007' && K.CATALOGUE.filter(m => m.variante_de).length === 5);
t('un doublon serait détecté', K.controlerCatalogue([...K.CATALOGUE, { ...K.CATALOGUE[0], id: 'X-1' }]).some(e => /doublon de titre/.test(e)));
const cv2 = D.couverture(K.CATALOGUE); t('familles attendues : 41 couvertes sur 41', cv2.length === 41 && cv2.every(x => x.present));
t('sans les rédactions du 30/11 : 13 sur 41 (couverture calculée, jamais déclarée)', D.couverture(K.CATALOGUE.filter(m => !m.id.startsWith('BEL'))).filter(x => x.present).length === 13);
const doc1 = K.CATALOGUE.find(m => m.id === 'DOC-001');
t('variables {{…}} détectées', D.extraireChamps(doc1.contenu).includes('prestataire_siret'));
const rd = D.preremplir(doc1.contenu, ctx);
t('variables préremplies depuis les données (identité, SIRET, client, montant)', rd.texte.includes('Bella Studio (fictif), 00000000000000') && rd.texte.includes('Client Fictif') && /450,00\s€/.test(rd.texte));
t('TVA absente : variable laissée à compléter, jamais inventée', rd.texte.includes('[À COMPLÉTER : tva]'));
t('signatures jamais préremplies, aucun marqueur retraité', rd.texte.includes('[SIGNATURES]') && !rd.texte.includes('À COMPLÉTER : À COMPLÉTER'));
const ml = D.preremplir(K.CATALOGUE.find(m => m.id === 'DOC-006').contenu, { emetteur: { raison_sociale: 'X' } });
t('mentions légales : SIRET, forme juridique et hébergeur manquants listés', ml.manquants.some(m => m.champ === 'siret') && ml.libres.includes('hebergeur_nom'));

// Rédactions du 30/11 (BEL-01 à BEL-28) : aucune donnée juridique ou d'entreprise inventée
const { MODELES_BELLAIA } = charger(path.join(__dirname, '../../src/modules/documents/modelesBellaia.ts'));
t('28 modèles rédigés, identifiants uniques, chacun couvre une famille attendue', MODELES_BELLAIA.length === 28 && new Set(MODELES_BELLAIA.map(m => m.id)).size === 28 && MODELES_BELLAIA.every(m => D.ATTENDUS.some(a => a.titre === m.titre && a.famille === m.famille)));
t('tous « brouillon à vérifier », avertissement de conformité, source datée, aucune vérification déclarée', MODELES_BELLAIA.every(m => m.statut === 'brouillon_a_verifier' && m.contenu.includes('CONFORMITÉ À VÉRIFIER SUR SOURCES OFFICIELLES') && /30\/11\/2026/.test(m.source) && m.verifications.length === 0));
const tout = MODELES_BELLAIA.map(m => m.contenu).join('\n');
t('aucun numéro ressemblant à un SIRET, un SIREN ou une TVA intracommunautaire', !/\b\d{3}\s?\d{3}\s?\d{3}(\s?\d{5})?\b/.test(tout) && !/\bFR\s?[0-9A-Z]{2}\s?\d{9}\b/.test(tout));
t('aucun montant, pourcentage ni délai chiffré imposé (tout est à compléter)', !/\d+([,.]\d+)?\s?(€|euros?|%)/i.test(tout) && !/\b\d+\s+(jours?|mois|ans?|heures?)\b/i.test(tout));
t('références légales : seulement celles vérifiées sur sources officielles (RGPD 6, 7, 9, 12, 15 à 21, 28, 30 ; loi Informatique et Libertés 82 ; CPI L131-3 ; Code du travail L6315-1), le reste signalé à vérifier', (tout.replace(/^## Article \d+ — .*$/gm, '').match(/article[s]? \d+|L\d{3,4}-\d+/gi) || []).every(x => /^(articles? (6|7|9|12|15|21|28|30|82)|L131-3|L6315-1)$/i.test(x)) && /RÉFÉRENCE À VÉRIFIER SUR LÉGIFRANCE/.test(tout));
t('chaque modèle a sa zone [SIGNATURES] ou de validation, jamais préremplie', MODELES_BELLAIA.filter(m => !['Politique de confidentialité', 'Politique de cookies', 'Registre des traitements de données', 'Charte de modération', 'Règlement des espaces communautaires', "Conditions générales d'utilisation", 'Conditions générales de vente', "Politique d'annulation et de remboursement", 'Fiche de suivi des compétences'].includes(m.titre)).every(m => m.contenu.includes('[SIGNATURES]')));
t('contrats : identité de l\'entreprise reprise des données (jamais inventée)', MODELES_BELLAIA.filter(m => m.famille === 'contrats').every(m => /\[ENTITÉ \/ NOM LÉGAL \/ SIRET \/ ADRESSE\]/.test(m.contenu)));
const rc = D.preremplir(MODELES_BELLAIA.find(m => m.titre === 'Contrat de fourniture').contenu, ctx);
t('préremplissage d\'un nouveau modèle : données réelles reprises, TVA et références laissées à compléter', rc.texte.includes('Bella Studio (fictif), SIRET 00000000000000') && rc.texte.includes('[À COMPLÉTER : À VÉRIFIER SELON OPÉRATION ET TERRITOIRE]') && rc.texte.includes('[À COMPLÉTER : RÉFÉRENCE À VÉRIFIER SUR LÉGIFRANCE]'));
t('finalisation bloquée tant qu\'une référence légale n\'est pas vérifiée', D.peutFinaliser(MODELES_BELLAIA[0], D.preremplir(MODELES_BELLAIA[0].contenu, ctx)).ok === false);
t('jeunesse et adultes séparés dans les modèles concernés', ['Contrat d\'auteur', 'Contrat d\'illustration', 'Charte de modération', 'Règlement des espaces communautaires', "Conditions générales d'utilisation", 'Fiche de préparation événementielle'].every(ti => /séparé|jamais réunies|font l'objet de commandes séparées|n'accueille aucun mineur|sans aucun lien depuis les espaces jeunesse/i.test(MODELES_BELLAIA.find(m => m.titre === ti).contenu)));
t('recherche : un nouveau modèle se trouve sans accents', D.rechercher(K.CATALOGUE, 'retractation').some(m => m.id === 'BEL-23'));
// Export Word (.docx)
const X = charger(path.join(__dirname, '../../src/modules/documents/docx.ts'));
t('CRC32 de référence', X.crc32(new TextEncoder().encode('123456789')) === 0xcbf43926);
const os = require('os'); const fs = require('fs'); const cp = require('child_process');
const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'docx-')); const f = path.join(dossier, 'essai.docx');
const md = D.preremplir(MODELES_BELLAIA.find(m => m.titre === "Politique d'annulation et de remboursement").contenu, ctx).texte + '\n\n[SIGNATURES]\n';
fs.writeFileSync(f, X.versDocx(md, { titre: 'Essai', entreprise: 'Bella Studio (fictif)', reference: 'RES-1' }));
let integre = ''; try { integre = cp.execFileSync('python3', ['-I', '-c', 'import sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); print(z.testzip(), len(z.namelist()))', f]).toString().trim(); } catch (e) { integre = 'erreur ' + e.message; }
t('DOCX : archive intègre (zipfile), 7 parties', integre === 'None 7');
let texte = ''; try { texte = cp.execFileSync('pandoc', ['-f', 'docx', '-t', 'plain', '--wrap=none', f]).toString(); } catch (e) { texte = ''; }
const plat = s => s.replace(/\*\*|^#+ /gm, '').replace(/\s+/g, ' ').trim();
const paragraphes = md.split(/\n{2,}/).map(b => b.trim()).filter(b => b && !/^\|/.test(b) && !/^\[SIGNATURES\]$/.test(b));
t('DOCX relu par pandoc : chaque paragraphe du modèle prérempli présent à l\'identique', texte.length > 0 && paragraphes.every(b => plat(texte).includes(plat(b))));
t('DOCX : tableau Markdown converti, champs à compléter conservés, tableau de signature', /Délai avant la date prévue/.test(texte) && texte.includes('[À COMPLÉTER : DÉLAI 1]') && /Nom et qualité/.test(texte) && /Partie A/.test(texte));
const xmlDoc = X.corpsDocx(md); t('DOCX : champs à compléter surlignés, titres stylés, caractères échappés', xmlDoc.includes('w:highlight w:val="yellow"') && xmlDoc.includes('w:val="Titre2"') && X.corpsDocx('A & B < C').includes('A &amp; B &lt; C'));
t('DOCX : archive reproductible (même contenu → mêmes octets)', Buffer.compare(Buffer.from(X.versDocx('x', { titre: 't' })), Buffer.from(X.versDocx('x', { titre: 't' }))) === 0);
t('DOCX : entreprise absente signalée dans l\'en-tête, jamais inventée', Buffer.from(X.versDocx('x', { titre: 't' })).toString('utf8').includes('[À COMPLÉTER : entreprise émettrice]'));
fs.rmSync(dossier, { recursive: true, force: true });
// Isolation renforcée : modèles personnalisés et émetteurs entre entreprises
const perso2 = D.dupliquer(MODELES_BELLAIA[1], 'b-1', 'org-b');
const visA = D.modelesVisibles([...K.CATALOGUE, perso, perso2], 'org-vd');
t("isolation : l'entreprise A voit ses modèles et les communs, jamais ceux de B", visA.some(m => m.id === 'vd-1') && !visA.some(m => m.id === 'b-1') && visA.length === K.CATALOGUE.length + 1);
t('isolation : sans entreprise (fondatrice, pôles internes), aucun modèle personnalisé d\'entreprise visible', D.modelesVisibles([...K.CATALOGUE, perso, perso2], null).length === K.CATALOGUE.length);
t("isolation : la recherche ne fait pas remonter le modèle d'une autre entreprise", !D.rechercher(D.modelesVisibles([...K.CATALOGUE, perso2], 'org-vd'), 'copie').some(m => m.id === 'b-1'));
t('isolation : un émetteur d\'entreprise ne retombe jamais sur un pôle interne', D.emetteurPour({ organisation_id: 'org-b', pole: 'FOOD' }, [{ bu: 'FOOD', ...bella }], [vd]) === null);
// ── Vérification documentaire du 30/11/2026 : métadonnées de conformité (conformite.ts) ──
const Q = charger(path.join(__dirname, '../../src/modules/documents/conformite.ts'));
t('53 modèles : chacun a ses métadonnées de conformité, contrôle sans erreur', K.CATALOGUE.length === 53 && K.CATALOGUE.every(m => m.conformite && m.conformite === Q.CONFORMITE[m.id]) && Q.controlerConformite(K.CATALOGUE).length === 0 && Object.keys(Q.CONFORMITE).length === 53);
const toutesSources = K.CATALOGUE.flatMap(m => m.conformite.sources);
t('aucune source hors liste autorisée (eur-lex, CNIL, service-public, entreprendre.service-public, economie.gouv, Légifrance)', toutesSources.length > 0 && toutesSources.every(s => Q.DOMAINES_AUTORISES.includes(new URL(s.url).hostname) && s.url.startsWith('https://')));
t('chaque source : libellé, date de consultation 30/11/2026, version affichée et extrait cité', toutesSources.every(s => s.consulte_le === '30/11/2026' && s.libelle && s.version && s.extrait.length >= 20));
const statuts = K.CATALOGUE.map(m => m.conformite.statut);
t('aucun statut « validé » ni « conforme » : trois statuts seulement, modèles juridiques jamais « verifie »', statuts.every(x => ['references_verifiees', 'a_completer', 'hors_champ_verifiable'].includes(x)) && !K.CATALOGUE.some(m => m.statut === 'verifie') && !JSON.stringify(Q.CONFORMITE).match(/valid[ée]e?s? juridiquement|\bconforme\b/i));
t('statut le plus haut : relecture par un professionnel du droit recommandée', /relecture par un professionnel du droit recommandée avant usage/.test(Q.LIBELLES_STATUT.references_verifiees));
const nb = k => statuts.filter(x => x === k).length;
t(`répartition : ${nb('references_verifiees')} vérifiées, ${nb('a_completer')} à compléter, ${nb('hors_champ_verifiable')} hors champ (total 53)`, nb('references_verifiees') + nb('a_completer') + nb('hors_champ_verifiable') === 53 && nb('references_verifiees') > 0 && nb('a_completer') > 0 && nb('hors_champ_verifiable') > 0);
t('cohérence : un modèle portant « [RÉFÉRENCE À VÉRIFIER SUR LÉGIFRANCE] » est toujours « à compléter »', K.CATALOGUE.filter(m => /VÉRIFIER SUR LÉGIFRANCE/.test(m.contenu)).every(m => m.conformite.statut === 'a_completer'));
t('applicabilité et points à adapter renseignés partout ; « références vérifiées » : au moins une source lue', K.CATALOGUE.every(m => m.conformite.applicabilite.length > 20 && m.conformite.points_a_adapter.length > 0) && K.CATALOGUE.filter(m => m.conformite.statut === 'references_verifiees').every(m => m.conformite.sources.length > 0));
t('textes non lus signalés (Légifrance, EUR-Lex, economie.gouv), jamais présentés comme lus', Q.SOURCES_NON_LISIBLES.map(x => x.domaine).join() === 'www.legifrance.gouv.fr,eur-lex.europa.eu,www.economie.gouv.fr' && K.CATALOGUE.flatMap(m => m.conformite.references_non_lues).every(r => /non lu|aucune source officielle lue/.test(r)) && !toutesSources.some(s => /legifrance|eur-lex|economie\.gouv/.test(s.url)));
t('contrôle : une source hors liste, un statut incohérent ou une mention « validé juridiquement » sont détectés', (() => { const faux = { ...Q.CONFORMITE, 'BEL-19': { ...Q.CONFORMITE['BEL-19'], statut: 'references_verifiees' }, 'DOC-001': { ...Q.CONFORMITE['DOC-001'], sources: [{ ...Q.S.cgv, url: 'https://blog.exemple.invalid/cgv' }] }, 'DOC-003': { ...Q.CONFORMITE['DOC-003'], applicabilite: 'Modèle validé juridiquement pour tous' } }; const e = Q.controlerConformite(K.CATALOGUE, faux); return e.some(x => /BEL-19/.test(x)) && e.some(x => /hors liste/.test(x)) && e.some(x => /DOC-003/.test(x)); })());
t('références corrigées : entretien de parcours professionnel (BEL-12), article 12 §3 et article 7 §3 (BEL-26, BEL-21)', (() => { const g = id => K.CATALOGUE.find(m => m.id === id).contenu; return /entretien de parcours professionnel, qui remplace l'entretien professionnel/.test(g('BEL-12')) && !/entretien professionnel notamment/.test(g('BEL-12')) && /article 12, paragraphe 3, du RGPD : un mois .* prolongeable de deux mois/.test(g('BEL-26')) && /retrait du consentement : article 7, paragraphe 3/.test(g('BEL-26')) && /article 7, paragraphe 3, du RGPD/.test(g('BEL-21')); })());
t('rétractation : délai minimum de 14 jours calendaires cité dans la source officielle, jamais imposé dans le modèle', K.CATALOGUE.find(m => m.id === 'BEL-23').conformite.sources.some(s => /délai minimum de 14 jours calendaires/.test(s.extrait)) && !/\b14 jours\b/.test(K.CATALOGUE.find(m => m.id === 'BEL-23').contenu));
// ── Signature, verrou, journal ──
const dd = { id: 'd10', modele_id: 'BEL-01', organisation_id: 'org-vd', pole: 'COMMUN', titre: 'Contrat', statut: 'finalise', version: 2, contenu: 'Texte complet', empreinte: D.empreinte('Texte complet'), historique: [] };
const sg = D.signer(dd, 'dessinee', 'client-1', '2026-11-30T10:00:00.000Z');
t('journal de signature : qui, quand, empreinte et version consignés', sg.ok && sg.doc.journal_signatures.length === 1 && sg.doc.journal_signatures[0].par === 'client-1' && sg.doc.journal_signatures[0].le === '2026-11-30T10:00:00.000Z' && sg.doc.journal_signatures[0].empreinte === D.empreinte('Texte complet') && sg.doc.journal_signatures[0].version === 2);
t('journal : concordance avec le contenu, altération détectée', D.journalSignature(sg.doc)[0].concorde && !D.journalSignature({ ...sg.doc, contenu: 'Texte modifié' })[0].concorde);
const ma = D.modifierOuAvenant(sg.doc, 'Texte complet\n\nClause ajoutée', 'fondatrice', 'd11', '2026-12-01T09:00:00.000Z');
t('verrou : modifier un document signé crée un AVENANT lié, l\'original reste intact', ma.ok && ma.avenant === true && ma.doc.id === 'd11' && ma.doc.avenant_de === 'd10' && ma.doc.statut === 'brouillon' && !ma.doc.signature && ma.doc.journal_signatures.length === 0 && ma.original.contenu === 'Texte complet' && D.intact(ma.original) && ma.doc.organisation_id === 'org-vd');
t('verrou : un document non signé reçoit une nouvelle version (pas d\'avenant)', (() => { const r = D.modifierOuAvenant({ ...dd, statut: 'brouillon' }, 'Autre', 'x', 'd12'); return r.ok && r.avenant === false && r.doc.version === 3; })());
t('verrou : la modification directe d\'un document signé reste refusée', D.modifier(sg.doc, 'X', 'fondatrice').code === 'DOCUMENT_SIGNE');
// ── Isolation et partage ──
const A_VD = { organisations: ['org-vd'], staff: false }, A_B = { organisations: ['org-b'], staff: false }, FOND = { organisations: [], staff: true };
t('isolation : document d\'une entreprise accessible à cette entreprise seulement ; fondatrice générale sans accès automatique', D.peutAccederDocument(dd, A_VD) && !D.peutAccederDocument(dd, A_B) && !D.peutAccederDocument(dd, FOND) && D.peutAccederDocument({ organisation_id: null }, FOND) && !D.peutAccederDocument({ organisation_id: null }, A_VD));
const J = 'jeton-secret-de-test-0123456789-abcdef';
const opt = (o) => ({ id: 'p', par: 'x', jeton: J, expire_le: '2026-12-07T00:00:00.000Z', maintenant: '2026-11-30T12:00:00.000Z', ...o });
const pa = D.creerPartage(dd, A_VD, opt({ id: 'p1', par: 'dirigeante', destinataire_email: 'Client@Exemple.invalid' }));
t('partage : créé par l\'entreprise émettrice, lié à elle, jeton jamais stocké en clair', pa.ok && pa.partage.organisation_id === 'org-vd' && pa.partage.jeton_empreinte !== J && pa.partage.destinataire_email === 'client@exemple.invalid');
t('partage : refusé à une autre entreprise et à la fondatrice générale', D.creerPartage(dd, A_B, opt({})).code === 'ACCES_REFUSE' && D.creerPartage(dd, FOND, opt({})).code === 'ACCES_REFUSE');
t('partage : date d\'expiration future et bornée ; jeton court refusé', D.creerPartage(dd, A_VD, opt({ expire_le: '2026-11-29T00:00:00.000Z' })).code === 'EXPIRATION_INVALIDE' && D.creerPartage(dd, A_VD, opt({ expire_le: '2028-01-01T00:00:00.000Z' })).code === 'EXPIRATION_INVALIDE' && D.creerPartage(dd, A_VD, opt({ jeton: 'court' })).code === 'JETON_TROP_COURT');
t('partage : consultation acceptée avec le bon jeton et le bon destinataire', D.verifierPartage(pa.partage, { jeton: J, email: 'client@exemple.invalid', maintenant: '2026-12-01T00:00:00.000Z' }).ok);
t('partage EXPIRÉ refusé', D.verifierPartage(pa.partage, { jeton: J, email: 'client@exemple.invalid', maintenant: '2026-12-07T00:00:00.000Z' }).code === 'EXPIRE');
const rv = D.revoquerPartage(pa.partage, dd, A_VD, 'dirigeante', '2026-12-02T00:00:00.000Z');
t('partage RÉVOQUÉ refusé ; révocation tracée (qui, quand)', rv.ok && rv.partage.revoque_par === 'dirigeante' && D.verifierPartage(rv.partage, { jeton: J, email: 'client@exemple.invalid', maintenant: '2026-12-03T00:00:00.000Z' }).code === 'REVOQUE');
t('partage : mauvais jeton ou autre destinataire refusés', D.verifierPartage(pa.partage, { jeton: J + 'x', email: 'client@exemple.invalid', maintenant: '2026-12-01T00:00:00.000Z' }).code === 'JETON_INVALIDE' && D.verifierPartage(pa.partage, { jeton: J, email: 'autre@exemple.invalid', maintenant: '2026-12-01T00:00:00.000Z' }).code === 'DESTINATAIRE_INVALIDE');
t('partage : seule l\'entreprise émettrice révoque', D.revoquerPartage(pa.partage, dd, A_B, 'x').code === 'ACCES_REFUSE' && D.revoquerPartage(pa.partage, dd, FOND, 'f').code === 'ACCES_REFUSE');
console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
