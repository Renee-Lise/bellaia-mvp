"use client";
// Aperçu de Bellaïa Documents — PRÉVISUALISATION (désactivé en production).
import React from "react";
import GardeApercu from "../../../modules/portails/GardeApercu";
import BellaiaDocuments from "../../../modules/documents/BellaiaDocuments";
export default function Apercu() {
  return <GardeApercu><div style={{ background: "#120c10", minHeight: "100vh", padding: 16 }}><BellaiaDocuments /></div></GardeApercu>;
}
