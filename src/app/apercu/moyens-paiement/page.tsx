"use client";
// Aperçu « Paramètres → Moyens de paiement → SumUp » d'une entreprise partenaire — PRÉVISUALISATION (désactivé en production).
import React from "react";
import GardeApercu from "../../../modules/portails/GardeApercu";
import MoyensPaiementEntreprise from "../../../modules/paiements/MoyensPaiementEntreprise";
export default function Apercu() {
  const q = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
  const org = q?.get("org") || "00000000-0000-0000-0000-0000000000c1";
  return <GardeApercu><div style={{ background: "#120c10", minHeight: "100vh", padding: 16 }}><MoyensPaiementEntreprise organisationId={org} nomEntreprise="Vil'Dor Pâtisse" vueFondatrice={q?.get("vue") === "fondatrice"} /></div></GardeApercu>;
}
