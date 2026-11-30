"use client";
// Aperçu de Core › Rapports et tâches — PRÉVISUALISATION (désactivé en production).
import React from "react";
import GardeApercu from "../../../modules/portails/GardeApercu";
import ValidationRapports from "../../../modules/core/ValidationRapports";
export default function Apercu() {
  return <GardeApercu><div style={{ background: "#120c10", minHeight: "100vh", padding: 16 }}><ValidationRapports userId="00000000-0000-0000-0000-0000000000f1" /></div></GardeApercu>;
}
