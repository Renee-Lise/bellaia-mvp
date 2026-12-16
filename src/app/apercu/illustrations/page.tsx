"use client";
// Aperçu de la bibliothèque d'illustrations — réservé à la fondatrice, désactivé en production.
// ?base=1 : même écran branché sur la base (recette sur simulateur ou base de test).
import React, { useEffect, useState } from "react";
import GardeApercu from "../../../modules/portails/GardeApercu";
import BibliothequeIllustrations from "../../../modules/illustrations/BibliothequeIllustrations";
export default function ApercuIllustrations() {
  const [mode, setMode] = useState<"apercu" | "base" | null>(null);
  useEffect(() => { setMode(new URLSearchParams(location.search).get("base") === "1" ? "base" : "apercu"); }, []);
  return <GardeApercu>{mode && <BibliothequeIllustrations mode={mode} />}</GardeApercu>;
}
