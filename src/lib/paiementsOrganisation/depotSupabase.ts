// Dépôt Supabase du service de paiements par entreprise (rôle serveur ; tables de la migration 0149).
// Les droits ne viennent JAMAIS du navigateur : ils sont relus ici pour le compte authentifié.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Depot, CompteDb, OperationDb } from "./service";

const sauf = <T>(r: { data: T | null; error: any }): T => { if (r.error) throw new Error(r.error.message); return r.data as T; };

export function depotSupabase(sb: SupabaseClient): Depot {
  return {
    async acteur(u) {
      const [p, roles, perms, partages, susp] = await Promise.all([
        sb.from("profiles").select("role,statut").eq("id", u).maybeSingle(),
        sb.from("bellaia_roles").select("organisation_id").eq("user_id", u).eq("role", "fondatrice_pole").eq("statut", "actif"),
        sb.from("bellaia_permissions").select("permission,univers,expire_le").eq("user_id", u).eq("statut", "active").like("permission", "paiements.%").like("univers", "ORG:%"),
        sb.from("paiement_partages").select("organisation_id,perimetre,expire_le").eq("beneficiaire", u),
        sb.from("bellaia_suspensions").select("id").eq("user_id", u).eq("univers", "*").is("levee_le", null).lte("debut", new Date().toISOString()),
      ]);
      const prof: any = p.data;
      const suspendu = (!!prof && prof.role !== "fondatrice" && ["suspendu", "inactif"].includes(prof.statut)) || (!susp.error && (susp.data || []).length > 0);
      return {
        user_id: u, suspendu,
        dirigeante_de: (roles.data || []).map((x: any) => x.organisation_id).filter(Boolean),
        permissions: (perms.data || []).map((x: any) => ({ permission: x.permission, organisation_id: String(x.univers).slice(4), expire_le: x.expire_le })),
        partages: (partages.data || []).map((x: any) => ({ organisation_id: x.organisation_id, perimetre: x.perimetre, expire_le: x.expire_le })),
      };
    },
    async organisation(id) { const d: any = sauf(await sb.from("bellaia_organisations").select("id,type,ventes_actives,statut_admin").eq("id", id).maybeSingle()); return d; },
    async comptes(o) { return sauf(await sb.from("paiement_comptes").select("*").eq("organisation_id", o)) as CompteDb[]; },
    async compte(id) { return sauf(await sb.from("paiement_comptes").select("*").eq("id", id).maybeSingle()) as CompteDb | null; },
    async comptesParMarchand(code) { return sauf(await sb.from("paiement_comptes").select("*").eq("merchant_code", code)) as CompteDb[]; },
    async creerCompte(o, p) {
      const r = await sb.from("paiement_comptes").insert({ organisation_id: o, prestataire: p }).select("*").single();
      if (r.error) { const ex = await sb.from("paiement_comptes").select("*").eq("organisation_id", o).eq("prestataire", p).single(); return sauf(ex) as CompteDb; }
      return r.data as CompteDb;
    },
    async majCompte(id, ch) { sauf(await sb.from("paiement_comptes").update({ ...ch, updated_at: new Date().toISOString() }).eq("id", id)); },
    async secret(c) { return sauf(await sb.from("paiement_secrets").select("*").eq("compte_id", c).maybeSingle()) as any; },
    async ecrireSecret(s) { sauf(await sb.from("paiement_secrets").upsert({ ...s, updated_at: new Date().toISOString() })); },
    async effacerSecret(c) { sauf(await sb.from("paiement_secrets").delete().eq("compte_id", c)); },
    async creerEtat(e, c, u) { sauf(await sb.from("paiement_oauth_etats").insert({ empreinte_etat: e, compte_id: c, user_id: u })); },
    async consommerEtat(e) {
      // Mise à jour conditionnelle : un état ne sert qu'une fois, avant son expiration.
      const r = await sb.from("paiement_oauth_etats").update({ utilise: true }).eq("empreinte_etat", e).eq("utilise", false).gt("expire_le", new Date().toISOString()).select("compte_id,user_id");
      return (r.data && r.data[0]) || null;
    },
    async commande(id) { return sauf(await sb.from("paiement_commandes").select("id,organisation_id,reference,total_centimes,acompte_centimes,statut_paiement").eq("id", id).maybeSingle()) as any; },
    async operations(c) { return sauf(await sb.from("paiement_operations").select("*").eq("commande_id", c).order("created_at")) as OperationDb[]; },
    async operationParCheckout(c, chk) { return sauf(await sb.from("paiement_operations").select("*").eq("compte_id", c).eq("checkout_id", chk).maybeSingle()) as OperationDb | null; },
    async operation(id) { return sauf(await sb.from("paiement_operations").select("*").eq("id", id).maybeSingle()) as OperationDb | null; },
    async creerOperation(o) {
      const r = await sb.from("paiement_operations").insert(o).select("id").single();
      if (r.error) { if (r.error.code === "23505") return { ok: false, doublon: true }; throw new Error(r.error.message); }
      return { ok: true, id: (r.data as any).id };
    },
    async majOperation(id, ch) { sauf(await sb.from("paiement_operations").update({ ...ch, updated_at: new Date().toISOString() }).eq("id", id)); },
    async majStatutCommande(id, s) { sauf(await sb.from("paiement_commandes").update({ statut_paiement: s }).eq("id", id)); },
    async noterTransition(c, ty, o, e) {
      const r = await sb.from("paiement_notifications").insert({ compte_id: c, type_evenement: ty, objet_id: o, empreinte_transition: e, resultat: "appliquee" });
      if (r.error) { if (r.error.code === "23505") return false; throw new Error(r.error.message); }
      return true;
    },
    async enregistrerTransactions(c, o, l) {
      const lignes = l.filter(x => x?.id).map(x => ({ compte_id: c, organisation_id: o, id_prestataire: String(x.id), transaction_code: x.transaction_code ?? null,
        montant_centimes: Math.round(Number(x.amount) * 100), devise: x.currency || "EUR", statut: String(x.status || ""), type: x.type ?? null, moyen: x.payment_type ?? null,
        montant_rembourse_centimes: Math.round(Number(x.refunded_amount || 0) * 100), horodatage: x.timestamp, date_versement: x.payout_date ?? null, synchronise_le: new Date().toISOString() }));
      if (lignes.length) sauf(await sb.from("paiement_transactions").upsert(lignes, { onConflict: "compte_id,id_prestataire" }));
      return lignes.length;
    },
    async enregistrerVersements(c, o, l) {
      const lignes = l.filter(x => x?.id != null).map(x => ({ compte_id: c, organisation_id: o, id_prestataire: String(x.id), type: String(x.type || "PAYOUT"),
        montant_centimes: Math.round(Number(x.amount) * 100), frais_centimes: Math.round(Number(x.fee || 0) * 100), devise: x.currency || "EUR",
        date_versement: x.date, statut: String(x.status || ""), reference: x.reference ?? null, transaction_code: x.transaction_code ?? null, synchronise_le: new Date().toISOString() }));
      if (lignes.length) sauf(await sb.from("paiement_versements").upsert(lignes, { onConflict: "compte_id,id_prestataire" }));
      return lignes.length;
    },
    async creerDemande(d) {
      const r = await sb.from("paiement_remboursements").insert(d).select("id").single();
      if (r.error) { if (r.error.code === "23505") return { ok: false, doublon: true }; throw new Error(r.error.message); }
      return { ok: true, id: (r.data as any).id };
    },
    async demande(id) { return sauf(await sb.from("paiement_remboursements").select("*").eq("id", id).maybeSingle()) as any; },
    async majDemande(id, ch) {
      let q = sb.from("paiement_remboursements").update(ch).eq("id", id);
      if ((ch as any).statut === "confirme") q = q.eq("statut", "demande");
      const r = await q.select("id"); return !r.error && (r.data || []).length > 0;
    },
    async journal(o, c, u, action, niveau, details) { await sb.from("paiement_journal").insert({ organisation_id: o, compte_id: c, user_id: u, action, niveau, details }); },
  };
}
