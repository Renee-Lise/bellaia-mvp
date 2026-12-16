"use client";
// Aperçu « Pilotage → Bellaïa → Finalisation et mise en service » — réservé à la fondatrice, désactivé en production.
// Lit le centre des actions comme l'écran de l'application (base simulée sur simulateur).
import React from "react";
import GardeApercu from "../../../modules/portails/GardeApercu";
import FinalisationMiseEnService from "../../../modules/pilotage/FinalisationMiseEnService";
export default function ApercuFinalisation() {
  return <GardeApercu><FinalisationMiseEnService /></GardeApercu>;
}
