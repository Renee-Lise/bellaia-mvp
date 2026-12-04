'use client';

import dynamic from "next/dynamic";
import AlerteVersion from "./AlerteVersion";
import { signalerEchecModule, ecranMemorise } from "@/lib/versionApp";
import SurveillanceErreurs from "./SurveillanceErreurs";
import { ecarterSessionAutreBase } from "@/lib/pwaClient";

// Avant tout rendu de l'application : une session enregistrée pour une autre base Supabase est écartée
// (ancienne configuration ou icône réinstallée), pour ne jamais envoyer un jeton que la base actuelle refuserait.
if (typeof window !== "undefined") ecarterSessionAutreBase();

const BellaiaApp = dynamic(
  () => import("./BellaiaApp"),
  {
    ssr: false,
    loading: () => (
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        height: "100vh",
        background: "#0d0b12",
        color: "#c9a84c",
        fontFamily: "Georgia, serif",
        fontSize: 28,
      }}>
        ◎
      </div>
    ),
  }
);

// ═══════════════════════════════════════════════════════════
// Erreurs du navigateur (P0 du 04/12/2026) : l'ancien écran plein « Erreur capturée » remplaçait toute
// l'application pour n'importe quelle erreur, y compris « Script error. » (erreur opaque injectée par Safari
// à l'ouverture du menu Partager). Désormais : SurveillanceErreurs classe chaque erreur, l'anonymise et la note ;
// seules les erreurs du code de Bellaïa affichent un bandeau discret, et l'application reste utilisable.
// Les erreurs d'affichage React restent gérées par error.tsx et global-error.tsx.
// ═══════════════════════════════════════════════════════════
const surVersionObsolete = (r: unknown) => { signalerEchecModule(r); };
const ecranCourant = () => ecranMemorise("dernier");

export default function ClientWrapper() {
  return <><BellaiaApp /><AlerteVersion /><SurveillanceErreurs surVersionObsolete={surVersionObsolete} ecran={ecranCourant} /></>;
}
