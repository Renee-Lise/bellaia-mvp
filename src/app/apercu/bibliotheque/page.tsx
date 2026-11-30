"use client";
// Aperçu de Bellaïa Library — PRÉVISUALISATION (désactivé en production).
import React from "react";
import GardeApercu from "../../../modules/portails/GardeApercu";
import BellaiaLibrary from "../../../modules/bibliotheque/BellaiaLibrary";
export default function Apercu() {
  return <GardeApercu><div style={{ background: "#120c10", minHeight: "100vh", padding: 16 }}><BellaiaLibrary /></div></GardeApercu>;
}
