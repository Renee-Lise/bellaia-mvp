"use client";
// Route dédiée de l'assistante vocale : https://…/voix ouvre Bellaïa directement en mode vocal.
// Utilisée par le raccourci iOS « Dis Bellaïa » (Raccourcis + Siri, ou Raccourcis vocaux d'accessibilité).
import { useEffect } from "react";
export default function OuvrirVoix() {
  useEffect(() => { window.location.replace("/?ouvrir=voix"); }, []);
  return <div style={{ minHeight: "100dvh", background: "#0e1229", color: "#dec796", display: "grid", placeItems: "center", fontFamily: "Georgia, serif", fontSize: 22 }}>Bellaïa…</div>;
}
