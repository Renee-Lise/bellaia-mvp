"use client";
// Aperçu de l'espace Vil'Dor Pâtisse — PRÉVISUALISATION (désactivé en production).
import React from "react";
import GardeApercu from "../../../modules/portails/GardeApercu";
import EspaceVildor from "../../../modules/equipe/EspaceVildor";
export default function Apercu() {
  const prenom = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("prenom") || "Elsa" : "Elsa";
  return <GardeApercu><div style={{ background: "#120c10", minHeight: "100vh", padding: 12 }}><EspaceVildor user={{ prenom }} mode="partenaire" /></div></GardeApercu>;
}
