"use client";
// Aperçu du centre de direction de la fondatrice — PRÉVISUALISATION (désactivé en production).
import React from "react";
import GardeApercu from "../../../modules/portails/GardeApercu";
import PortailFondatrice from "../../../modules/portails/PortailFondatrice";
const OUVRABLES = ["commandes", "finances", "clientes", "stocks", "administratif", "food", "bsh", "events", "actions", "equipe", "agenda", "documents", "library", "core", "vildor"];
export default function Apercu() {
  return <GardeApercu><PortailFondatrice prenom="Renée-Lise" ouvrables={OUVRABLES} onOuvrir={k => { (window as any).__ouvert = k; }} /></GardeApercu>;
}
