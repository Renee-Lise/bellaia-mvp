"use client";
// Aperçu Bellaïa One — accueil simplifié. PRÉVISUALISATION réservée à la fondatrice (désactivée en production).
// Aucune modification de l'application existante : les raccourcis ouvrent les écrans actuels.
import React from "react";
import GardeApercu from "../../../modules/portails/GardeApercu";
import AccueilOne from "../../../modules/one/AccueilOne";
export default function ApercuOne() {
  return <GardeApercu><AccueilOne prenom="Renée-Lise" /></GardeApercu>;
}
