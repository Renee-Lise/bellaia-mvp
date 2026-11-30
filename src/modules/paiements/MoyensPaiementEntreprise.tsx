"use client";
// ═══════════════════════════════════════════════════════════
// Paramètres → Moyens de paiement → SumUp, et tableau de bord financier d'UNE entreprise (Vil'Dor Pâtisse…).
// • Données lues avec le compte connecté (RLS de 0149 : dirigeante ou permission explicite ; la fondatrice
//   générale ne voit que ce que l'entreprise partage).
// • Actions par les routes serveur /api/paiements/organisation/* (droits relus côté serveur).
// • Jamais de mot de passe SumUp ni de clé dans cet écran : la connexion se fait sur la page de SumUp.
// ═══════════════════════════════════════════════════════════
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { sbSelect, jeton } from "../events/eventsAtelierLib";
import { C, SA, btn, carte, euros } from "../equipe/equipeLib";
import { FONCTIONS_SUMUP, LIBELLES_STATUT, PORTEES_A_DEMANDER_A_SUMUP, assistantSumup, capacitesSumup, type StatutEtape, exportCsv, tableauDeBord, type StatutCommandePaiement } from "./multiEntreprises";

type Compte = { id: string; prestataire: string; mode: string; statut: string; merchant_code: string | null; nom_marchand: string | null; portees: string[]; encaissements_actifs: boolean; derniere_synchro: string | null; derniere_verification: string | null; derniere_erreur: string | null };
const STATUTS: Record<string, [string, string]> = {
  non_connecte: ["Non connecté", C.doux], connecte: ["Connecté", C.ok], expire: ["Autorisation expirée : reconnexion nécessaire", C.orange],
  erreur: ["Erreur de connexion", C.rouge], deconnecte: ["Déconnecté", C.doux],
};
const ETAPE: Record<StatutEtape, [string, string, string]> = {
  fait: ["✅", "Fait", C.ok], a_faire: ["👉", "À faire", C.bleu], bloque: ["⛔", "Bloqué", C.rouge],
  en_attente: ["⏳", "En attente", C.doux], a_verifier: ["🔎", "À vérifier", C.orange], desactive: ["🔒", "Désactivé volontairement", C.doux],
};
const ACTEURS: Record<string, string> = { fondatrice: "La fondatrice", dirigeante: "Vous", sumup: "SumUp" };
const MODES: Record<string, string> = { preparation: "Mode préparation (simulations uniquement)", sandbox: "Compte de test SumUp (bac à sable, aucun argent réel)", production: "Compte réel" };

async function appeler(action: string, corps: Record<string, unknown>) {
  const t = await jeton();
  const r = await fetch(`/api/paiements/organisation/${action}`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${t}` }, body: JSON.stringify(corps) });
  let j: any = {}; try { j = await r.json(); } catch { /* réponse vide */ }
  return { ok: r.ok, status: r.status, ...j };
}

export default function MoyensPaiementEntreprise({ organisationId, nomEntreprise, vueFondatrice = false }: { organisationId: string; nomEntreprise: string; vueFondatrice?: boolean }) {
  const [vue, setVue] = useState<"assistant" | "sumup" | "finances" | "fonctions">("assistant");
  const [dernierCode, setDernierCode] = useState<string | null>(null);
  const [etat, setEtat] = useState<"chargement" | "pret" | "base_absente">("chargement");
  const [compte, setCompte] = useState<Compte | null>(null);
  const [donnees, setDonnees] = useState<{ tx: any[]; vers: any[]; cmd: any[]; ops: any[]; journal: any[] }>({ tx: [], vers: [], cmd: [], ops: [], journal: [] });
  const [msg, setMsg] = useState(""); const [occupe, setOccupe] = useState("");

  const charger = useCallback(async () => {
    try {
      const c = await sbSelect<Compte>("paiement_comptes", `organisation_id=eq.${organisationId}&prestataire=eq.sumup&select=*`);
      setCompte(c[0] || null);
      const [tx, vers, cmd, ops, journal] = await Promise.all([
        sbSelect("paiement_transactions", `organisation_id=eq.${organisationId}&order=horodatage.desc&limit=500`),
        sbSelect("paiement_versements", `organisation_id=eq.${organisationId}&order=date_versement.desc&limit=200`),
        sbSelect("paiement_commandes", `organisation_id=eq.${organisationId}&order=created_at.desc&limit=200`),
        sbSelect("paiement_operations", `organisation_id=eq.${organisationId}&order=created_at.desc&limit=500`),
        sbSelect("paiement_journal", `organisation_id=eq.${organisationId}&niveau=in.(alerte,erreur)&order=created_at.desc&limit=20`),
      ]);
      setDonnees({ tx, vers, cmd, ops, journal }); setEtat("pret");
    } catch (e: any) {
      // Tables absentes tant que la migration 0149 n'est pas appliquée (ou accès refusé) : écran en préparation.
      setEtat(/does not exist|42P01|PGRST20/i.test(String(e?.message)) ? "base_absente" : "pret");
    }
  }, [organisationId]);
  useEffect(() => { charger(); }, [charger]);

  const action = async (nom: string, extra: Record<string, unknown> = {}) => {
    setOccupe(nom); setMsg("");
    const r = await appeler(nom, { organisation_id: organisationId, ...extra });
    setOccupe(""); setDernierCode(r.ok ? null : (r.code || null));
    if (nom === "sumup-connecter" && r.ok && r.url) { window.location.href = r.url; return; }
    setMsg(r.ok ? (nom === "sumup-synchroniser" ? `✅ ${r.transactions ?? 0} transaction(s) et ${r.versements ?? 0} versement(s) synchronisés${r.erreurs?.length ? ` — ${r.erreurs.join(" ; ")}` : ""}` : nom === "sumup-deconnecter" ? `✅ Compte déconnecté. ${r.rappel || ""}` : `✅ ${STATUTS[r.statut]?.[0] || "Vérification faite"}`) : `❌ ${r.message || r.code || `Erreur ${r.status}`}`);
    charger();
  };

  const tb = useMemo(() => tableauDeBord(
    donnees.tx.map(x => ({ id: x.id, montant_centimes: x.montant_centimes, statut: x.statut, horodatage: x.horodatage, montant_rembourse_centimes: x.montant_rembourse_centimes })),
    donnees.vers.map(v => ({ id: v.id, type: v.type, montant_centimes: v.montant_centimes, frais_centimes: v.frais_centimes, date: v.date_versement, statut: v.statut })),
    donnees.cmd.map(c => ({ total_centimes: c.total_centimes, cout_production_centimes: c.cout_production_centimes, ops: donnees.ops.filter(o => o.commande_id === c.id) })),
  ), [donnees]);
  const cap = capacitesSumup(compte?.portees || []);
  const st = STATUTS[compte?.statut || "non_connecte"];
  const guide = useMemo(() => assistantSumup({ baseActive: etat === "pret", dernierCode, compte: compte ? { statut: compte.statut as any, mode: compte.mode as any, portees: compte.portees || [], encaissements_actifs: compte.encaissements_actifs, derniere_synchro: compte.derniere_synchro } : null }), [etat, dernierCode, compte]);
  const lancer = (a?: string) => a === "connecter" || a === "reconnecter" ? action("sumup-connecter", { encaissement: true }) : a === "synchroniser" ? action("sumup-synchroniser") : a === "verifier" ? action("sumup-verifier") : undefined;

  const exporter = () => {
    const csv = exportCsv(donnees.tx.map(x => ({ id: x.transaction_code || x.id_prestataire, montant_centimes: x.montant_centimes, statut: x.statut, horodatage: x.horodatage, montant_rembourse_centimes: x.montant_rembourse_centimes })));
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = `transactions-${nomEntreprise.replace(/\W+/g, "-")}.csv`; a.click();
  };

  if (vueFondatrice) return (
    <div data-test="paiements-vue-fondatrice" style={{ ...carte, fontFamily: SA, color: C.texte, fontSize: 13, lineHeight: 1.5 }}>
      🔒 <b>Données financières privées de {nomEntreprise}.</b> Le compte SumUp, les transactions et les versements de l'entreprise ne sont visibles que par sa dirigeante et les personnes qu'elle autorise.
      Seules les informations qu'elle choisit de partager (commandes de collaboration, chiffre d'affaires agrégé, état de la connexion) apparaissent dans votre espace.
    </div>);

  return (
    <div data-test="moyens-paiement" style={{ fontFamily: SA, color: C.texte, display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ fontSize: 12, color: C.doux }}>Paramètres › Moyens de paiement › <b style={{ color: C.texte }}>SumUp</b></div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {([["assistant", "Configuration guidée"], ["sumup", "Connexion SumUp"], ["finances", "Tableau de bord financier"], ["fonctions", "Ce que permet SumUp"]] as const).map(([k, l]) =>
          <button key={k} data-test={`pmt-${k}`} style={btn(vue === k)} onClick={() => setVue(k)}>{l}</button>)}
      </div>
      {msg && <div role="status" style={{ fontSize: 13, color: msg.startsWith("❌") ? C.rouge : C.ok, overflowWrap: "anywhere" }}>{msg}</div>}
      {etat === "chargement" && <div style={{ color: C.doux }}>Chargement…</div>}
      {etat === "base_absente" && (
        <div data-test="pmt-preparation" style={{ ...carte, borderColor: `${C.orange}66`, fontSize: 13, lineHeight: 1.5 }}>
          🛠 <b>Préparation.</b> Le module de paiement propre à {nomEntreprise} est prêt dans l'application mais pas encore activé dans la base (migration 0149, après sauvegarde vérifiée et accord de la fondatrice).
          Vous pouvez continuer à préparer recettes, tarifs, catalogue et devis prévisionnels.
        </div>)}

      {etat !== "chargement" && vue === "assistant" && (
        <div data-test="pmt-assistant" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ ...carte, display: "flex", flexDirection: "column", gap: 6 }}>
            <b style={{ fontSize: 16 }}>Configurer SumUp pour {nomEntreprise}</b>
            <div style={{ fontSize: 13, color: C.doux, lineHeight: 1.5 }}>Étape par étape, sans mot de passe ni clé : la connexion se fait sur la page officielle de SumUp. Aucun paiement réel n'est possible tant que les encaissements réels ne sont pas activés.</div>
            <div aria-label={`${guide.faites} étapes faites sur ${guide.total}`} style={{ height: 8, borderRadius: 4, background: `${C.doux}33`, overflow: "hidden" }}><div style={{ width: `${Math.round(guide.faites / guide.total * 100)}%`, height: "100%", background: C.ok }} /></div>
            <div data-test="pmt-assistant-avancement" style={{ fontSize: 12, color: C.doux }}>{guide.faites} étape(s) faite(s) sur {guide.total}{guide.prochaine ? <> · prochaine : <b style={{ color: C.texte }}>{guide.prochaine.titre}</b> ({ACTEURS[guide.prochaine.acteur]})</> : " · configuration terminée en test"}</div>
          </div>
          {guide.etapes.map((e, i) => (
            <div key={e.cle} data-test={`pmt-etape-${e.cle}`} data-statut={e.statut} style={{ ...carte, padding: 10, borderColor: guide.prochaine?.cle === e.cle ? `${C.bleu}99` : undefined }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                <b style={{ fontSize: 14, minWidth: 0, overflowWrap: "anywhere" }}>{i + 1}. {e.titre}</b>
                <span style={{ fontSize: 12, fontWeight: 800, color: ETAPE[e.statut][2] }}>{ETAPE[e.statut][0]} {ETAPE[e.statut][1]}</span>
              </div>
              <div style={{ fontSize: 12, color: C.doux, marginTop: 4, lineHeight: 1.5 }}>Qui agit : <b>{ACTEURS[e.acteur]}</b> · {e.explication}</div>
              {e.action && etat === "pret" && e.statut !== "en_attente" && (e.statut !== "fait" || e.action === "verifier") &&
                <button data-test={`pmt-etape-action-${e.cle}`} disabled={!!occupe} style={{ ...btn(e.statut !== "fait"), marginTop: 6 }} onClick={() => lancer(e.action)}>
                  {e.action === "connecter" ? "🔗 Connecter mon compte SumUp" : e.action === "reconnecter" ? "🔄 Reconnecter mon compte" : e.action === "synchroniser" ? "⟳ Synchroniser maintenant" : "✔ Vérifier ma connexion"}</button>}
            </div>))}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 8 }}>
            <div data-test="pmt-dispo" style={{ ...carte, padding: 10, fontSize: 12 }}><b style={{ color: C.ok }}>Disponible maintenant</b>{guide.fonctionsDisponibles.length ? <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>{guide.fonctionsDisponibles.map(f => <li key={f}>{f}</li>)}</ul> : <div style={{ color: C.doux, marginTop: 4 }}>Rien tant que le compte n'est pas connecté.</div>}</div>
            <div data-test="pmt-non-actives" style={{ ...carte, padding: 10, fontSize: 12 }}><b style={{ color: C.orange }}>Pas encore activé</b><ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>{guide.fonctionsNonActivees.map(f => <li key={f}>{f}</li>)}</ul></div>
            <div data-test="pmt-manquantes" style={{ ...carte, padding: 10, fontSize: 12 }}><b>Autorisations SumUp manquantes</b><div style={{ color: C.doux, marginTop: 4, overflowWrap: "anywhere" }}>{guide.autorisationsManquantes.length ? guide.autorisationsManquantes.join(", ") : compte?.statut === "connecte" ? "Aucune." : "Connu après la connexion."}</div>
              <div style={{ color: C.doux, marginTop: 6 }}>Toujours dans SumUp : {guide.dansSumup.join(" ; ")}.</div></div>
          </div>
        </div>)}

      {etat === "pret" && vue === "sumup" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ ...carte, display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <b style={{ fontSize: 16 }}>Compte SumUp de {nomEntreprise}</b>
              <span data-test="pmt-statut" style={{ ...btn(true, st[1]), cursor: "default", fontSize: 12 }}>{st[0]}</span>
            </div>
            <div style={{ fontSize: 13, color: C.doux, lineHeight: 1.5 }}>
              Compte indépendant de celui de Bella'Studio : ses identifiants, transactions, encaissements, remboursements et versements restent séparés.
              La connexion se fait sur la page officielle de SumUp ; Bellaïa ne demande jamais votre mot de passe.
            </div>
            {compte?.merchant_code && <div style={{ fontSize: 13 }}>Compte marchand : <b>{compte.nom_marchand || "—"}</b> · code {compte.merchant_code}</div>}
            {compte && <div style={{ fontSize: 13 }}>{MODES[compte.mode] || compte.mode}{compte.mode === "production" ? (compte.encaissements_actifs ? " · encaissements activés" : " · encaissements réels désactivés") : ""}</div>}
            {compte?.derniere_synchro && <div style={{ fontSize: 12, color: C.doux }}>Dernière synchronisation : {new Date(compte.derniere_synchro).toLocaleString("fr-FR")}</div>}
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {(!compte || ["non_connecte", "deconnecte"].includes(compte.statut)) && <button data-test="pmt-connecter" disabled={!!occupe} style={btn(true)} onClick={() => action("sumup-connecter", { encaissement: true })}>🔗 Connecter mon compte SumUp</button>}
              {compte && ["expire", "erreur"].includes(compte.statut) && <button data-test="pmt-reconnecter" disabled={!!occupe} style={btn(true, C.orange)} onClick={() => action("sumup-connecter", { encaissement: true })}>🔄 Reconnecter mon compte</button>}
              {compte?.statut === "connecte" && <>
                <button data-test="pmt-verifier" disabled={!!occupe} style={btn()} onClick={() => action("sumup-verifier")}>✔ Vérifier ma connexion</button>
                <button data-test="pmt-synchroniser" disabled={!!occupe} style={btn()} onClick={() => action("sumup-synchroniser")}>⟳ Synchroniser mes transactions</button>
              </>}
              {compte && !["non_connecte", "deconnecte"].includes(compte.statut) && <button data-test="pmt-deconnecter" disabled={!!occupe} style={btn(false, C.rouge)} onClick={() => { if (confirm("Déconnecter le compte SumUp de l'entreprise ? Les encaissements depuis Bellaïa seront coupés.")) action("sumup-deconnecter"); }}>Déconnecter mon compte</button>}
            </div>
            {occupe && <div style={{ fontSize: 12, color: C.doux }}>Traitement en cours…</div>}
          </div>
          {compte?.statut === "connecte" && !cap.creerPaiements && (
            <div style={{ ...carte, borderColor: `${C.bleu}66`, fontSize: 13, lineHeight: 1.5 }}>
              ℹ️ Connexion en lecture : transactions, profil et versements. Pour encaisser depuis Bellaïa, SumUp doit accorder l'autorisation « {PORTEES_A_DEMANDER_A_SUMUP[0]} » à l'application (vérification manuelle par SumUp).
            </div>)}
          <div style={{ ...carte, display: "flex", flexDirection: "column", gap: 6 }}>
            <b>Erreurs de synchronisation et alertes</b>
            {compte?.derniere_erreur && <div style={{ fontSize: 13, color: C.rouge, overflowWrap: "anywhere" }}>{compte.derniere_erreur}</div>}
            {donnees.journal.length === 0 && !compte?.derniere_erreur && <div data-test="pmt-aucune-erreur" style={{ fontSize: 13, color: C.doux }}>Aucune erreur enregistrée.</div>}
            {donnees.journal.map(j => <div key={j.id} style={{ fontSize: 12, color: j.niveau === "erreur" ? C.rouge : C.orange }}>{new Date(j.created_at).toLocaleString("fr-FR")} · {j.action}</div>)}
          </div>
        </div>)}

      {etat === "pret" && vue === "finances" && (
        <div data-test="pmt-finances" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ fontSize: 12, color: C.doux, lineHeight: 1.5 }}>Chiffre d'affaires = transactions réussies chez SumUp ; montants encaissés nets = versements bancaires. Les factures et commandes servent au restant dû : aucun montant n'est compté deux fois.</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 8 }}>
            {([["Aujourd'hui", tb.ca_jour], ["Cette semaine", tb.ca_semaine], ["Ce mois", tb.ca_mois], ["Cette année", tb.ca_annee], ["Acomptes reçus", tb.acomptes], ["Restant dû", tb.restant_du],
               ["En attente de paiement", tb.en_attente], ["Remboursements", tb.rembourse], ["Frais SumUp", tb.frais], ["Versé sur le compte bancaire", tb.verse_net],
               ["Coûts de production", tb.cout_production], ["Marge réelle", tb.marge_reelle]] as [string, number | null][]).map(([l, v]) => (
              <div key={l} style={{ ...carte, padding: 10 }}><div style={{ fontSize: 11, color: C.doux, textTransform: "uppercase", letterSpacing: 0.3 }}>{l}</div><div style={{ fontSize: 18, fontWeight: 900 }}>{v == null ? "Non renseigné" : euros(v)}</div></div>))}
          </div>
          {tb.commandes_sans_cout > 0 && <div style={{ fontSize: 12, color: C.orange }}>{tb.commandes_sans_cout} commande(s) sans coût de production : marge non calculée pour celles-ci.</div>}
          <div style={{ ...carte, display: "flex", flexDirection: "column", gap: 6 }}>
            <b>Commandes et statuts de paiement</b>
            {donnees.cmd.length === 0 && <div style={{ fontSize: 13, color: C.doux }}>Aucune commande enregistrée.</div>}
            {donnees.cmd.slice(0, 30).map(c => <div key={c.id} style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", fontSize: 13 }}>
              <span>{c.reference} · {c.nature === "vente_directe" ? "Vente directe" : c.nature === "commande_bella_studio" ? "Pour Bella'Studio" : "Collaboration"}</span>
              <span>{euros(c.total_centimes)} · <b>{LIBELLES_STATUT[c.statut_paiement as StatutCommandePaiement] || c.statut_paiement}</b></span></div>)}
          </div>
          <div><button data-test="pmt-export" style={btn()} disabled={!donnees.tx.length} onClick={exporter}>⬇ Export comptable (CSV)</button></div>
        </div>)}

      {vue === "fonctions" && (
        <div data-test="pmt-fonctions" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {FONCTIONS_SUMUP.map(f => (
            <div key={f.fonction} style={{ ...carte, padding: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}><b style={{ fontSize: 14 }}>{f.fonction}</b>
                <span style={{ fontSize: 12, fontWeight: 800, color: f.dispo === "automatisable" ? C.ok : f.dispo === "manuel" ? C.doux : C.orange }}>{f.dispo === "automatisable" ? "Depuis Bellaïa" : f.dispo === "manuel" ? "Dans SumUp" : "Sous condition"}</span></div>
              <div style={{ fontSize: 12, color: C.doux, marginTop: 4, overflowWrap: "anywhere" }}>{f.detail}</div>
            </div>))}
          <div style={{ fontSize: 12, color: C.doux }}>Source : documentation officielle SumUp pour les développeurs (consultée le 30/11/2026). Les frais de transaction sont ceux du contrat SumUp de l'entreprise ; ils sont relus dans les versements.</div>
        </div>)}
    </div>
  );
}
