"use client";
// Aperçu de Bellaïa Voice Studio — PRÉVISUALISATION (désactivé en production, réservé à la fondatrice).
import React from "react";
import GardeApercu from "../../../modules/portails/GardeApercu";
import VoiceStudio from "../../../modules/voix/VoiceStudio";
export default function Apercu() {
  return <GardeApercu><div style={{ background: "#120c18", minHeight: "100vh" }}><VoiceStudio utilisateur={{ id: "apercu" }} /></div></GardeApercu>;
}
