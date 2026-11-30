"use client";
// Retour du navigateur après un paiement SumUp d'une entreprise partenaire.
// Ce retour ne confirme RIEN : le statut affiché est celui relu chez SumUp par le serveur.
import React, { useEffect, useState } from "react";

const LIB: Record<string, string> = { paye: "Paiement confirmé par SumUp", en_attente: "Paiement en cours de vérification", echoue: "Paiement échoué", annule: "Paiement annulé", expire: "Lien de paiement expiré" };

export default function RetourPaiementOrganisation() {
  const [statut, setStatut] = useState<string | null>(null);
  useEffect(() => {
    const op = new URLSearchParams(window.location.search).get("op") || "";
    let jeton = ""; try { jeton = localStorage.getItem("bellaia_token") || ""; } catch { /* stockage indisponible */ }
    let essais = 0;
    const verifier = async () => {
      try {
        const r = await fetch("/api/paiements/organisation/statut", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${jeton}` }, body: JSON.stringify({ operation_id: op }) });
        const j = await r.json(); setStatut(r.ok ? String(j.statut || "en_attente") : "inconnu");
        if (r.ok && j.statut === "en_attente" && ++essais < 6) setTimeout(verifier, 4000);
      } catch { setStatut("inconnu"); }
    };
    verifier();
  }, []);
  return (
    <main style={{ fontFamily: "system-ui", maxWidth: 520, margin: "40px auto", padding: "0 16px", lineHeight: 1.5 }}>
      <h1 style={{ fontSize: 22 }}>Paiement</h1>
      <p data-test="statut-retour">{statut === null ? "Vérification auprès de SumUp…" : LIB[statut] || "Statut indisponible : consultez votre espace."}</p>
      <p style={{ fontSize: 13, color: "#666" }}>Le statut affiché provient de SumUp, vérifié par le serveur. Vous pouvez fermer cette page.</p>
    </main>
  );
}
