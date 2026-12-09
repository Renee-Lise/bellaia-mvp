// Partage des documents (P0 du 09/12/2026 : le PDF n'arrivait pas dans WhatsApp).
// Usage : node tests/unit/t_partage_document.js
const path = require('path'); const { charger } = require('./charger_ts');
const P = charger(path.join(__dirname, '../../src/lib/partageDocument.ts'));
let ok = 0, n = 0; const t = (nom, v) => { n++; if (v) ok++; else console.log('ÉCHEC', nom); };
const PDF = new TextEncoder().encode('%PDF-1.4\n%contenu\n%%EOF');
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d]);

(async () => {
  // 1. Nom et type du fichier
  t('nom : accents et espaces retirés, .pdf final', P.nomFichierPdf('Devis D-2026-004 — Mme Éloïse') === 'Devis-D-2026-004-Mme-Eloise.pdf');
  t('nom : pas de double .pdf', P.nomFichierPdf('facture.pdf') === 'facture.pdf');
  t('nom vide : « document.pdf »', P.nomFichierPdf('') === 'document.pdf');
  t('nom : 80 caractères au plus avant .pdf', P.nomFichierPdf('a'.repeat(200)).length === 84);
  const f = P.fichierPdf(new Blob([PDF]), 'Facture F-1');
  t('fichier : véritable objet File', f instanceof File);
  t('fichier : type MIME application/pdf forcé (blob sans type)', f.type === 'application/pdf');
  t('fichier : nom sûr', f.name === 'Facture-F-1.pdf');
  t('signature PDF reconnue', P.estPdf(PDF));
  t('PNG refusé comme PDF', !P.estPdf(PNG));
  t('octets vides refusés', !P.estPdf(new Uint8Array()));

  // 2. Partage : uniquement un vrai fichier par navigator.share
  let recu = null;
  const navOk = { canShare: d => Array.isArray(d.files) && d.files.every(x => x instanceof File && x.type === 'application/pdf'), share: async d => { recu = d; } };
  t('partage possible si canShare({files}) répond oui', P.peutPartagerFichier(navOk, f));
  t('partage terminé', await P.partagerPdf(navOk, f, 'Facture F-1') === 'partage_termine');
  t('share() reçoit le fichier PDF lui-même', recu && recu.files.length === 1 && recu.files[0] === f);
  t('share() ne reçoit pas de texte (WhatsApp l\'ignorerait ou perdrait le fichier)', recu && !('text' in recu) && !('url' in recu));
  const navAnnule = { canShare: () => true, share: async () => { const e = new Error('annulé'); e.name = 'AbortError'; throw e; } };
  t('annulation reconnue', await P.partagerPdf(navAnnule, f, 'x') === 'annule');
  const navErreur = { canShare: () => true, share: async () => { throw new Error('NotAllowedError'); } };
  t('échec reconnu', await P.partagerPdf(navErreur, f, 'x') === 'erreur');
  t('sans canShare (ordinateur) : fichiers non pris en charge', await P.partagerPdf({ share: async () => {} }, f, 'x') === 'fichiers_non_pris_en_charge');
  t('canShare refuse les fichiers : non pris en charge', await P.partagerPdf({ canShare: () => false, share: async () => {} }, f, 'x') === 'fichiers_non_pris_en_charge');
  t('navigateur sans API : non pris en charge', await P.partagerPdf(null, f, 'x') === 'fichiers_non_pris_en_charge');
  let appele = false;
  t('faux PDF : refusé avant tout partage', await P.partagerPdf({ canShare: () => true, share: async () => { appele = true; } }, new File([PNG], 'x.pdf', { type: 'application/pdf' }), 'x') === 'pdf_invalide' && !appele);

  // 3. Messages honnêtes : jamais « envoyé »
  for (const r of ['partage_termine', 'annule', 'fichiers_non_pris_en_charge', 'pdf_invalide', 'erreur']) {
    t(`résultat « ${r} » : jamais « envoyé »`, !/\benvoy(é|ée|és|ées)(?![a-zà-ÿ])/i.test(P.libelleResultat(r).replace(/marqué « envoyé »/, '')));
  }
  t('partage terminé : invite à vérifier dans WhatsApp', /Vérifiez dans WhatsApp/.test(P.libelleResultat('partage_termine')));
  t('partage terminé : rappelle que le statut ne change pas seul', /pas marqué « envoyé » automatiquement/.test(P.libelleResultat('partage_termine')));

  // 4. Messages d'accompagnement adaptés, sans prétendre joindre un fichier
  const types = ['devis', 'facture', 'facture_acompte', 'avoir', 'recu', 'bon_commande', 'bon_livraison', 'contrat', 'courrier', 'administratif', 'editorial'];
  for (const ty of types) {
    const m = P.messageAccompagnement({ type: ty, numero: 'X-1', destinataire: 'Mme Test', montant: 85, entreprise: "Bella'Food" });
    t(`message ${ty} : ne prétend pas joindre de pièce`, !/ci-joint|pièce jointe|en pièce|joint à ce message/i.test(m));
    t(`message ${ty} : signé par l'entreprise`, m.endsWith("Bella'Food"));
  }
  t('devis : montant et validité', /devis n° D-1 d'un montant de 85,00 €, valable jusqu'au 31\/12\/2026/.test(P.messageAccompagnement({ type: 'devis', numero: 'D-1', montant: 85, validite: '31/12/2026' })));
  t('facture d\'acompte : libellé exact', /facture d'acompte n° A-2/.test(P.messageAccompagnement({ type: 'facture_acompte', numero: 'A-2', montant: 30 })));
  t('bon de livraison : sans montant', !/montant/.test(P.messageAccompagnement({ type: 'bon_livraison', numero: 'BL-3', montant: 40 })));
  t('milliers séparés', /1 250,50 €/.test(P.messageAccompagnement({ type: 'facture', montant: 1250.5 })));
  t('objet e-mail', P.objetEmail({ type: 'facture', numero: 'F-9', entreprise: "Bella'Events" }) === "Facture F-9 — Bella'Events");
  const mail = decodeURIComponent(P.lienEmail('client@exemple.fr', { type: 'devis', numero: 'D-1' }));
  t('e-mail : mailto ne prétend pas joindre le fichier', mail.startsWith('mailto:client@exemple.fr?subject=') && /PDF à joindre/.test(mail) && !/est joint/.test(mail));

  t('contrôle du test : « envoyé » serait bien détecté', /\benvoy(é|ée|és|ées)(?![a-zà-ÿ])/i.test('Document envoyé.') && !/\benvoy(é|ée|és|ées)(?![a-zà-ÿ])/i.test("avant d'envoyer"));

  // 5. Copie du message
  let copie = '';
  t('copie par le presse-papiers', await P.copierTexte({ clipboard: { writeText: async x => { copie = x; } } }, 'Bonjour') && copie === 'Bonjour');

  console.log(`RÉSULTAT : ${ok}/${n}`); process.exit(ok === n ? 0 : 1);
})();
