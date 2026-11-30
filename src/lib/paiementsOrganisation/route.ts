// Contexte commun des routes /api/paiements/organisation/* (serveur).
import { sbServeur, compteConnecte } from "@/lib/boutiqueServeur";
import { depotSupabase } from "./depotSupabase";
import type { Contexte } from "./service";

export function contexte(): Contexte | null {
  const sb = sbServeur(); if (!sb) return null;
  return { depot: depotSupabase(sb), fetch: (u, i) => fetch(u, i) as any, env: process.env };
}
export async function utilisateur(authorization: string | null): Promise<string | null> {
  return (await compteConnecte(authorization))?.id ?? null;
}
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const indisponible = () => Response.json({ code: "SERVEUR_NON_CONFIGURE", message: "Paiements indisponibles : configuration serveur incomplète." }, { status: 503 });
