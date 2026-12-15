// Liaison Identity ↔ CRM ↔ Documents : coordonnées, préremplissage, statuts, recherche. Données fictives.
// Usage : node tests/unit/t_coordonnees_client.js
const path = require('path'); const { charger } = require('./charger_ts');
const K = charger(path.join(__dirname, '../../src/modules/admin/coordonneesClient.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const M = new Date('2026-12-15T12:00:00Z');
// Cas « Audélise » (structure réelle, valeurs fictives) : fiche sans téléphone ni e-mail ni adresse, commune confirmée ; compte lié complet.
const crm = { id: 'c1', nom: 'MARTIN', prenom: 'Lise', societe: null, telephone: null, email: null, preferences: { commune: 'Cayenne', liens: { profil_cliente: 'u1', fiche_hote_bsh: 'h1' } } };
const c = K.coordonneesDepuis({ crm, adresses: [], profil: { id: 'u1', prenom: 'Lise', nom: 'MARTIN', telephone: '0694 00 00 01' }, emailCompte: 'lise@exemple.test' });
t('nom de la fiche CRM', c.valeurs.nom === 'Lise MARTIN' && c.origine.nom === 'fiche CRM');
t('téléphone et e-mail repris du compte client lié', c.valeurs.telephone === '0694 00 00 01' && c.origine.telephone === 'compte client' && c.valeurs.email === 'lise@exemple.test');
t('commune confirmée de la fiche', c.valeurs.ville === 'Cayenne' && c.origine.ville === 'fiche CRM');
t('adresse et code postal absents : à compléter (rien de déduit de la commune)', c.manquants.join() === 'adresse,code_postal' && !c.valeurs.code_postal);
t('particulier : ni société ni SIRET demandés', !c.manquants.includes('societe') && !c.manquants.includes('siret'));
t('fiche hôte BSH jamais utilisée comme source', !JSON.stringify(c).includes('h1'));
t('identifiants : fiche CRM et compte lié', c.client_crm === 'c1' && c.profil_id === 'u1');
// Priorités et adresse de facturation
const c2 = K.coordonneesDepuis({ crm: { id: 'c2', nom: 'Dupuis', prenom: 'Ana', societe: 'Atelier Ana', telephone: '0694 11 11 11', email: 'fiche@ex.test', preferences: { siret: '908 022 171 00023' } },
  adresses: [{ type: 'domicile', ligne1: '1 rue A', code_postal: '97300', commune: 'Cayenne', principale: true }, { type: 'facturation', ligne1: '2 rue B', ligne2: 'Bât. C', code_postal: '97310', commune: 'Kourou' }],
  profil: { id: 'u2', telephone: '0694 99 99 99' }, emailCompte: 'compte@ex.test' });
t('fiche CRM prioritaire sur le compte (téléphone, e-mail)', c2.valeurs.telephone === '0694 11 11 11' && c2.valeurs.email === 'fiche@ex.test');
t('adresse de type « facturation » préférée à la principale', c2.valeurs.adresse === '2 rue B, Bât. C' && c2.valeurs.code_postal === '97310' && c2.valeurs.ville === 'Kourou');
t('professionnel : société et SIRET (14 chiffres) repris', c2.valeurs.societe === 'Atelier Ana' && c2.valeurs.siret === '90802217100023' && c2.manquants.length === 0);
t('SIRET invalide ignoré puis demandé', (x => !x.valeurs.siret && x.manquants.includes('siret'))(K.coordonneesDepuis({ crm: { id: 'c3', nom: 'X', societe: 'S', preferences: { siret: '123' } } })));
// Préremplissage
const brouillon = { type: 'facture', numero: null, statut: 'brouillon', destinataire: { nom: 'Lise MARTIN', ville: 'Cayenne', client_crm: 'c1' } };
let r = K.preremplir(brouillon, c, M);
t('brouillon : seuls les champs vides sont complétés', r.remplis.join() === 'telephone,email' && r.destinataire.nom === 'Lise MARTIN');
t('brouillon : liens conservés (fiche + compte), aucune fusion de rôle', r.destinataire.client_crm === 'c1' && r.destinataire.profil_client === 'u1' && !('fiche_hote_bsh' in r.destinataire));
t('brouillon : reste à compléter adresse et code postal', r.manquants.join() === 'adresse,code_postal');
t('trace : origine de chaque champ rempli', r.trace.remplis.telephone === 'compte client' && r.trace.le === M.toISOString());
r = K.preremplir({ ...brouillon, destinataire: { nom: 'Lise MARTIN', telephone: '0694 22 22 22' } }, c, M);
t('valeur différente : signalée, jamais écrasée sans choix', r.destinataire.telephone === '0694 22 22 22' && r.differents[0].champ === 'telephone');
r = K.preremplir({ ...brouillon, destinataire: { nom: 'Lise MARTIN', telephone: '0694 22 22 22' } }, c, M, true);
t('choix explicite de la fiche : remplacée', r.destinataire.telephone === '0694 00 00 01');
t('même numéro avec espaces différents : pas de faux conflit', K.preremplir({ ...brouillon, destinataire: { telephone: '0694000001' } }, c, M).differents.length === 0);
const emise = { type: 'facture', numero: 'FAC-2026-0001', statut: 'valide', destinataire: { nom: 'Lise MARTIN', telephone: 'ancien' } };
r = K.preremplir(emise, c, M, true);
t('facture émise : coordonnées figées, même sur demande', r.destinataire.telephone === 'ancien' && r.remplis.length === 0 && r.trace === null);
t('devis envoyé : figé ; devis brouillon : complétable', K.estFige({ type: 'devis', statut: 'envoye' }) && !K.estFige({ type: 'devis', statut: 'brouillon' }));
t('tous les types administratifs gérés (reçu, BC, BL, acompte, avoir)', ['recu', 'bon_commande', 'bon_livraison', 'facture_acompte', 'avoir', 'devis'].every(ty => K.preremplir({ type: ty, statut: 'brouillon', destinataire: {} }, c, M).remplis.length === 4));
// Statuts
t('facture non numérotée : seulement brouillon ou annulé', K.statutsPermis({ type: 'facture' }).join() === 'brouillon,annule');
t('facture numérotée : plus de retour en brouillon', !K.statutsPermis({ type: 'facture', numero: 'FAC-2026-0001' }).includes('brouillon'));
t('« Validé » sans numéro : affiché brouillon + anomalie', (x => x.cle === 'brouillon' && x.anomalie)(K.statutAffiche({ type: 'facture', statut: 'valide' })));
t('enregistrement : « validé » sans numéro ramené à brouillon', K.statutAEnregistrer({ type: 'facture', statut: 'valide' }) === 'brouillon' && K.statutAEnregistrer({ type: 'facture', statut: 'paye' }) === 'brouillon');
t('devis : accepté permis', K.statutAEnregistrer({ type: 'devis', statut: 'accepte' }) === 'accepte');
// Recherche
const fiches = [crm, { id: 'c9', nom: 'Martineau', prenom: 'Paul', telephone: '0694 55 55 55', preferences: {} }];
const comptes = [{ id: 'u1', prenom: 'Lise', nom: 'MARTIN' }, { id: 'u7', prenom: 'Élodie', nom: 'Martin' }];
let q = K.chercherClients('mart', fiches, comptes);
t('recherche : fiches + comptes sans fiche ; compte lié non dupliqué', q.length === 3 && q.filter(x => x.profil_id === 'u1').length === 1 && q.some(x => x.cle === 'compte:u7'));
t('recherche sans accents ni casse', K.chercherClients('elodie', fiches, comptes)[0].cle === 'compte:u7');
t('recherche par téléphone (4 chiffres)', K.chercherClients('5555', fiches, comptes)[0].client_crm === 'c9');
t('saisie trop courte : rien', K.chercherClients('m', fiches, comptes).length === 0);
// Propagation d'une fiche CRM modifiée vers les brouillons liés
{
  const cAdr = K.coordonneesDepuis({ crm: { ...crm, telephone: null }, adresses: [{ type: 'facturation', ligne1: '5 rue Neuve', code_postal: '97300', commune: 'Cayenne' }], profil: { id: 'u1', prenom: 'Lise', nom: 'MARTIN', telephone: '0694 00 00 01' }, emailCompte: 'lise@exemple.test' });
  const pcs = [
    { id: 'p1', type: 'facture', numero: null, statut: 'brouillon', objet: 'Atelier', destinataire: { nom: 'Lise MARTIN', ville: 'Cayenne', client_crm: 'c1', telephone: '0694 00 00 01', email: 'lise@exemple.test' } },
    { id: 'p2', type: 'facture', numero: null, statut: 'brouillon', destinataire: { nom: 'Lise MARTIN', client_crm: 'c1', adresse: '9 ancienne rue' } },
    { id: 'p3', type: 'facture', numero: 'FAC-2026-0002', statut: 'valide', destinataire: { nom: 'Lise MARTIN', client_crm: 'c1' } },
    { id: 'p4', type: 'facture', numero: null, statut: 'brouillon', destinataire: { nom: 'Autre', client_crm: 'c2' } },
  ];
  const plan = K.planPropagation(pcs, cAdr, M);
  t('propagation : adresse et code postal ajoutés au brouillon vide', plan.aCompleter.find(x => x.id === 'p1').remplis.join() === 'adresse,code_postal' && plan.aCompleter.find(x => x.id === 'p1').destinataire.code_postal === '97300');
  t('propagation : adresse différente → divergence à confirmer, jamais remplacée', plan.divergences.length === 1 && plan.divergences[0].id === 'p2' && plan.divergences[0].differents[0].champ === 'adresse' && plan.aCompleter.find(x => x.id === 'p2').destinataire.adresse === '9 ancienne rue');
  t('propagation : facture émise jamais modifiée', plan.figes === 1 && !plan.aCompleter.some(x => x.id === 'p3'));
  t('propagation : brouillon d\'une autre cliente ignoré', !plan.aCompleter.some(x => x.id === 'p4') && !plan.divergences.some(x => x.id === 'p4'));
}
console.log(`${ok}/${n}`); process.exit(ok === n ? 0 : 1);
