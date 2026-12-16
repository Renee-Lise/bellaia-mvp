"use client";
// Aperçu du panneau « Disponibilité et maintenance » — réservé à la fondatrice, désactivé en production.
// ?base=1 : même panneau branché sur la base (recette sur simulateur ou base de test).
import React, { useEffect, useState } from "react";
import GardeApercu from "../../../modules/portails/GardeApercu";
import PanneauDisponibilite from "../../../modules/disponibilite/PanneauDisponibilite";
export default function ApercuDisponibilite() {
  const [mode, setMode] = useState<"apercu" | "base" | null>(null);
  useEffect(() => { setMode(new URLSearchParams(location.search).get("base") === "1" ? "base" : "apercu"); }, []);
  return <GardeApercu>{mode && <PanneauDisponibilite mode={mode} />}</GardeApercu>;
}
