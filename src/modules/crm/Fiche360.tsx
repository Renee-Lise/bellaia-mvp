// CRM : onglet « 360° » d'une fiche personne (lecture seule). Règles : ./fiche360.ts — tests : tests/unit/t_fiche360.js, tests/iphone/t_crm_360.js
"use client";
import React, { useEffect, useState } from "react";
import { lecteurSupabase } from "../../lib/moteurInterne";
import { lire360, vue360, LIBELLE_NIVEAU, type PersonneCRM, type Vue360, type Trouve } from "./fiche360";
import ActionsFiche from "./ActionsFiche";
import type { DemandeFiche } from "./voixFiche";

const SA = "system-ui, -apple-system, sans-serif";
const euros = (n: number) => n.toFixed(2).replace(".", ",") + " €";
const dateFr = (v: any) => { if (!v) return "date non renseignée"; const d = new Date(v); return isNaN(+d) ? String(v) : d.toLocaleDateString("fr-FR", { timeZone: "America/Cayenne" }); };
const LIB_TYPE: Record<string, string> = { facture: "Facture", facture_acompte: "Facture d'acompte", avoir: "Avoir", devis: "Devis", recu: "Reçu", bon_commande: "Bon de commande", bon_livraison: "Bon de livraison" };
const COUL: Record<string, string> = { lien: "#22c55e", contact: "#60a5fa", nom: "#fb923c" };

function Badge({ n }: { n: Trouve<any>["niveau"] }) {
  return <span data-test="crm360-niveau" data-niveau={n} style={{ fontSize: 9.5, fontWeight: 700, color: COUL[n], border: `1px solid ${COUL[n]}55`, borderRadius: 6, padding: "1px 6px", whiteSpace: "nowrap" }}>{LIBELLE_NIVEAU[n]}</span>;
}
function Bloc({ titre, etat, vide, test, children }: { titre: string; etat: "ok" | "indisponible"; vide: boolean; test: string; children?: React.ReactNode }) {
  return (
    <section data-test={test} data-etat={etat} style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, padding: 12 }}>
      <div style={{ fontSize: 12.5, fontWeight: 700, color: "#c9a96e", marginBottom: 8 }}>{titre}</div>
      {etat === "indisponible" ? <div style={{ fontSize: 12, color: "#fb923c" }}>Lecture impossible pour le moment (réseau ou droits). Ce n'est pas « aucun ».</div>
        : vide ? <div style={{ fontSize: 12, color: "rgba(255,255,255,0.5)" }}>Aucun élément retrouvé.</div> : children}
    </section>
  );
}
const ligneStyle: React.CSSProperties = { display: "flex", gap: 8, alignItems: "center", justifyContent: "space-between", padding: "7px 0", borderTop: "1px solid rgba(255,255,255,0.06)", fontSize: 12 };

export default function Fiche360({ personne, lire, onOnglet, onDocuments, initial }: { personne: PersonneCRM; lire?: (t: string, q: string) => Promise<any[]>; onOnglet?: (o: string) => void; onDocuments?: () => void; initial?: DemandeFiche | null }) {
  const [v, setV] = useState<Vue360 | null>(null); const [lu, setLu] = useState<Date | null>(null);
  const charger = (discret?: any) => { if (discret !== true) setV(null); lire360(personne, lire || lecteurSupabase()).then(l => { setV(vue360(personne, l, new Date())); setLu(new Date()); }); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => charger(), [personne.id]);
  if (!v) return <div data-test="crm360-chargement" style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", padding: 12, fontFamily: SA }}>Lecture des documents, commandes et rendez-vous…</div>;
  const tuiles = [
    { l: "Émis", val: v.documents.etat === "ok" ? euros(v.documents.emis) : "—" },
    { l: "Réglé (confirmé)", val: v.documents.etat === "ok" ? euros(v.documents.regle) : "—" },
    { l: "Reste à régler", val: v.documents.etat === "ok" ? euros(v.documents.resteARegler) : "—", alerte: v.documents.resteARegler > 0 },
    { l: "Commandes en cours", val: v.commandes.etat === "ok" ? String(v.commandes.enCours) : "—" },
    { l: "Rendez-vous à venir", val: v.rendezVous.etat === "ok" ? String(v.rendezVous.aVenir) : "—" },
    { l: "Devis en attente", val: v.documents.etat === "ok" ? String(v.documents.devisEnAttente) : "—" },
  ];
  return (
    <div data-test="crm360" style={{ display: "flex", flexDirection: "column", gap: 10, fontFamily: SA, color: "#fff", paddingBottom: 110 /* micro flottant : la dernière ligne reste accessible */ }}>
      <div data-test="crm360-tuiles" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 6 }}>
        {tuiles.map(t => (
          <div key={t.l} style={{ background: "rgba(0,0,0,0.25)", borderRadius: 10, padding: "8px 6px", textAlign: "center", minHeight: 44 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: (t as any).alerte ? "#fb923c" : "#fff" }}>{t.val}</div>
            <div style={{ fontSize: 10, color: "rgba(255,255,255,0.5)", marginTop: 2 }}>{t.l}</div>
          </div>
        ))}
      </div>
      {v.documents.prepares !== 0 && v.documents.etat === "ok" && <div style={{ fontSize: 11.5, color: "rgba(255,255,255,0.6)" }}>Préparé, pas encore émis : {euros(v.documents.prepares)} (brouillons, non comptés dans « émis »).</div>}
      {v.aVerifier > 0 && <div data-test="crm360-a-verifier" style={{ fontSize: 11.5, color: "#fb923c" }}>{v.aVerifier} élément{v.aVerifier > 1 ? "s" : ""} retrouvé{v.aVerifier > 1 ? "s" : ""} seulement par le nom : à vérifier avant d'en tenir compte. Rien n'est fusionné automatiquement.</div>}

      <ActionsFiche fiche={personne as any} vue={v} initial={initial} onOnglet={onOnglet} onDocuments={onDocuments} onRdvCree={() => charger(true)} />

      <Bloc titre="Comptes et rôles liés" etat="ok" vide={!v.roles.length} test="crm360-roles">
        {v.roles.map(r => <div key={r.libelle} style={ligneStyle}><span>{r.libelle}</span><span style={{ color: r.etat === "indisponible" ? "#fb923c" : "rgba(255,255,255,0.7)" }}>{r.detail}</span></div>)}
        <div style={{ fontSize: 10.5, color: "rgba(255,255,255,0.45)", marginTop: 6 }}>Chaque rôle garde ses propres droits ; la fiche relie les identités sans les fusionner.</div>
      </Bloc>
      <Bloc titre={`Documents commerciaux (${v.documents.liste.length})`} etat={v.documents.etat} vide={!v.documents.liste.length} test="crm360-documents">
        {v.documents.liste.map((d, i) => (
          <div key={d.ligne.id || i} data-test="crm360-doc" style={ligneStyle}>
            <span style={{ minWidth: 0 }}>{LIB_TYPE[d.ligne.type] || d.ligne.type} {d.ligne.numero || <em style={{ color: "rgba(255,255,255,0.5)" }}>brouillon</em>} · {dateFr(d.ligne.date_document)}<br /><span style={{ color: "rgba(255,255,255,0.5)" }}>{d.ligne.statut === "paye" ? "réglé" : d.ligne.statut || "statut non renseigné"}</span></span>
            <span style={{ textAlign: "right" }}>{euros(Number(d.ligne.total_ttc) || 0)}<br /><Badge n={d.niveau} /></span>
          </div>))}
      </Bloc>
      <Bloc titre={`Commandes (${v.commandes.liste.length})`} etat={v.commandes.etat} vide={!v.commandes.liste.length} test="crm360-commandes">
        {v.commandes.liste.map((c, i) => (
          <div key={c.ligne.id || i} data-test="crm360-commande" style={ligneStyle}>
            <span>{c.ligne.reference || "Sans référence"} · {c.ligne.bu || "pôle ?"}<br /><span style={{ color: "rgba(255,255,255,0.5)" }}>{String(c.ligne.statut || "").toLowerCase().replace(/_/g, " ")} · {dateFr(c.ligne.date_commande)}</span></span>
            <span style={{ textAlign: "right" }}>{euros(Number(c.ligne.total) || 0)}<br /><Badge n={c.niveau} /></span>
          </div>))}
      </Bloc>
      <Bloc titre={`Rendez-vous (${v.rendezVous.liste.length})`} etat={v.rendezVous.etat} vide={!v.rendezVous.liste.length} test="crm360-rdv">
        {v.rendezVous.liste.map((r, i) => (
          <div key={r.ligne.id || i} data-test="crm360-rdv-ligne" style={ligneStyle}>
            <span>{r.ligne.prestation || "Prestation"} · {dateFr(r.ligne.date_rdv)}<br /><span style={{ color: "rgba(255,255,255,0.5)" }}>{r.ligne.statut || ""}</span></span>
            <Badge n={r.niveau} />
          </div>))}
      </Bloc>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 10.5, color: "rgba(255,255,255,0.45)" }}>
        <span data-test="crm360-lu">Lu à {lu?.toLocaleTimeString("fr-FR", { timeZone: "America/Cayenne", hour: "2-digit", minute: "2-digit" })} (heure de Cayenne), lecture seule.</span>
        <button data-test="crm360-actualiser" onClick={() => charger()} style={{ minHeight: 44, padding: "0 12px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.15)", background: "transparent", color: "#fff", fontSize: 12 }}>Actualiser</button>
      </div>
    </div>
  );
}
