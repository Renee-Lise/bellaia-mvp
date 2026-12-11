// Texte du courrier de confirmation (caisse et TVA) — fonction pure, testée (tests/unit/t_courrier_fiscal.js).
// Rien n'est inventé : toute donnée absente reste entre crochets.
export function texteCourrier(c: { nom: string | null; adresse: string | null; ville: string | null; email: string | null; tel: string | null; siret: string; signataire: string; destinataire: "sie" | "comptable" }, date = new Date()): string {
  const b = (x: string | null, quoi: string) => x || `[${quoi} à compléter]`;
  const d = new Intl.DateTimeFormat("fr-FR", { timeZone: "America/Cayenne", dateStyle: "long" }).format(date);
  return [
    `${b(c.nom, "raison sociale")}`, `${b(c.adresse, "adresse")}${c.ville ? `, ${c.ville}` : ""}`, `SIRET : ${c.siret.trim() || "[SIRET à compléter]"}`, `${c.email || ""}${c.email && c.tel ? " · " : ""}${c.tel || ""}`.trim(),
    "", c.destinataire === "sie" ? "Service des impôts des entreprises compétent" : "À l'attention de mon expert-comptable", "",
    `${c.ville || "[ville]"}, le ${d}`, "",
    "Objet : demande de confirmation écrite — obligation de logiciel de caisse sécurisé et mentions de TVA pour une entreprise établie en Guyane", "",
    "Madame, Monsieur,", "",
    `J'exploite l'entreprise ${b(c.nom, "raison sociale")}, établie en Guyane, dont les activités sont la restauration, la vente de produits, les événements et les prestations. Nous préparons un logiciel de caisse développé en interne, qui n'est pas encore utilisé pour des encaissements réels. Avant toute mise en service, je souhaite obtenir votre confirmation écrite sur les points suivants.`, "",
    "1. La TVA n'étant provisoirement pas applicable en Guyane (article 294 du CGI), mon entreprise est-elle tenue d'utiliser un logiciel ou système de caisse sécurisé, au sens du BOFiP BOI-TVA-DECLA-30-10-30 du 25 mars 2026 ?",
    "2. Quelle mention dois-je faire figurer sur les tickets et factures (par exemple « TVA non applicable — art. 294 du CGI ») ?",
    "3. Si l'obligation s'applique, quel justificatif est admis depuis l'article 125 de la loi de finances pour 2026, qui rétablit l'attestation individuelle de l'éditeur ? Une entreprise qui développe son propre logiciel peut-elle établir cette attestation, et sous quelle forme ?",
    "4. Le logiciel prévoit déjà : enregistrement des ventes en ajout seul, annulations par écriture inverse justifiée, chaînage des enregistrements par empreinte numérique, sessions avec fonds de caisse, clôtures avec calcul d'écart et numérotation continue. Quelles exigences restent à satisfaire (conservation, archivage, clôtures périodiques) ?",
    "5. Quelles sanctions s'appliqueraient en cas de manquement (BOFiP BOI-CF-COM-20-60 du 25 mars 2026) ?",
    "6. Quelle conduite recommandez-vous pour les encaissements d'ici votre réponse ?", "",
    "Je vous remercie de bien vouloir me répondre par écrit, afin de conserver votre réponse dans mon dossier de conformité.", "",
    "Je vous prie d'agréer, Madame, Monsieur, l'expression de mes salutations distinguées.", "",
    c.signataire.trim() || "[Prénom Nom, fonction]",
  ].join("\n");
}

