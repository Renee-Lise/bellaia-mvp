"use client";
// Bellaïa Guardian — tableau de bord de sécurité et de continuité (fondatrice). Lecture seule.
// Données réelles et datées (route /api/guardian) ; en cas d'erreur réseau : dernier état connu, daté, jamais « 0 ».
import React, { useCallback, useEffect, useState } from "react";
import { IconeSignature, SIG } from "../signature/IconeSignature";
import { LIBELLE_STATUT, dateFr, solutions, type Statut, type Indicateur } from "../../lib/guardian/evaluation";
import { lireRapportGuardian, type Lecture } from "../../lib/guardian/client";
import { SURVEILLANCE, LIBELLE_CONFORMITE, STATUTS_BLOQUANTS, syntheseConformite } from "../../lib/guardian/conformiteProduits";
import { PREUVES_SECURITE } from "../../lib/guardian/preuves";

const COULEUR: Record<Statut, string> = {
  conforme: "#9fd4ad", anomalie: "#e8c27a", echec: "#ee8e8e", controle_impossible: "#c9a8e6", non_verifie: "rgba(248,243,234,0.55)", intervention_requise: "#f0a35e",
};
const DOC = "https://github.com/Renee-Lise/bellaia-mvp/blob/claude/session-sdcuy0/docs/guardian/BELLAIA_GUARDIAN.md";
const PROCEDURES = [
  { libelle: "Procédure de restauration (pas à pas)", url: `${DOC}#procédure-de-restauration` },
  { libelle: "Erreurs attendues et inattendues : tableau d'audit", url: `${DOC}#audit-des-erreurs-de-restauration` },
  { libelle: "Retour arrière d'un déploiement Vercel", url: `${DOC}#retour-arrière-dun-déploiement` },
];

function Puce({ s }: { s: Statut }) {
  return <span data-test={`guardian-statut-${s}`} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "3px 10px", borderRadius: 999, fontSize: 12, fontFamily: SIG.sans, color: COULEUR[s], border: `1px solid ${COULEUR[s]}55`, background: `${COULEUR[s]}14`, whiteSpace: "nowrap" }}>
    <span aria-hidden style={{ width: 7, height: 7, borderRadius: 7, background: COULEUR[s] }} />{LIBELLE_STATUT[s]}</span>;
}

function Ligne({ i }: { i: Indicateur }) {
  return <div data-test={`guardian-${i.cle}`} style={{ padding: "14px 16px", borderTop: `1px solid ${SIG.ligne}` }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
      <div style={{ fontFamily: SIG.sans, fontSize: 14.5, color: SIG.ivoire, fontWeight: 600 }}>{i.libelle}</div><Puce s={i.statut} />
    </div>
    <div style={{ fontFamily: SIG.sans, fontSize: 13.5, color: SIG.doux, marginTop: 6, lineHeight: 1.45, overflowWrap: "anywhere" }}>{i.valeur}</div>
    {i.detail && <div style={{ fontFamily: SIG.sans, fontSize: 12, color: SIG.tresDoux, marginTop: 4 }}>{i.detail}</div>}
    {i.preuve && <a href={i.preuve} target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", marginTop: 8, fontFamily: SIG.sans, fontSize: 12.5, color: SIG.or }}>Voir la preuve ↗</a>}
  </div>;
}

export default function TableauGuardian({ onPage }: { onPage?: (p: string) => void }) {
  const [l, setL] = useState<Lecture | null>(null);
  const [charge, setCharge] = useState(false);
  const actualiser = useCallback(async () => { setCharge(true); try { setL(await lireRapportGuardian()); } finally { setCharge(false); } }, []);
  useEffect(() => { actualiser(); }, [actualiser]);
  const r = l?.rapport;
  const groupes: [string, string[]][] = [
    ["Sauvegardes et restauration", ["derniere_sauvegarde", "derniere_complete", "restauration", "tables", "integrite", "erreurs"]],
    ["Automatisations et accès", ["automatisations", "permissions", "alertes"]],
    ["Services et production", ["github", "supabase", "version", "vercel"]],
  ];
  return <div style={{ minHeight: "100%", background: SIG.nuit, color: SIG.ivoire, padding: "18px 16px 40px" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <IconeSignature nom="verrou" taille={26} />
      <div style={{ flex: 1 }}>
        <div style={{ fontFamily: SIG.serif, fontSize: 26, lineHeight: 1.1 }}>Bellaïa Guardian</div>
        <div style={{ fontFamily: SIG.sans, fontSize: 12.5, color: SIG.tresDoux }}>Sauvegardes, sécurité et continuité — lecture seule</div>
      </div>
      <button data-test="guardian-actualiser" onClick={actualiser} disabled={charge} style={{ minHeight: 40, padding: "0 14px", borderRadius: 12, border: `1px solid ${SIG.ligneForte}`, background: "transparent", color: SIG.or, fontFamily: SIG.sans, fontSize: 13 }}>{charge ? "Lecture…" : "Actualiser"}</button>
    </div>

    {!l && <div style={{ marginTop: 24, fontFamily: SIG.sans, color: SIG.doux }}>Lecture de l'état…</div>}
    {l && !r && <div data-test="guardian-indisponible" style={{ marginTop: 20, padding: 16, borderRadius: 16, border: `1px solid ${COULEUR.controle_impossible}55`, fontFamily: SIG.sans, fontSize: 14, color: SIG.doux }}>
      <Puce s="controle_impossible" /><div style={{ marginTop: 8 }}>État illisible ({l.erreur}). Aucun état antérieur n'est enregistré sur cet appareil. Cela ne signifie pas qu'il n'y a pas de sauvegarde.</div></div>}

    {r && <>
      {l!.source === "dernier_connu" && <div data-test="guardian-dernier-connu" style={{ marginTop: 16, padding: "10px 14px", borderRadius: 12, background: "rgba(232,194,122,0.10)", border: "1px solid rgba(232,194,122,0.35)", fontFamily: SIG.sans, fontSize: 13, color: "#e8c27a" }}>
        Lecture en direct impossible ({l!.erreur}). Dernier état connu, du {dateFr(r.date)}.</div>}
      <div data-test="guardian-synthese" style={{ marginTop: 16, padding: 16, borderRadius: 18, background: SIG.nuit2, border: `1px solid ${SIG.ligne}`, boxShadow: SIG.ombre }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div style={{ fontFamily: SIG.serif, fontSize: 20 }}>État global</div><Puce s={r.statut} />
        </div>
        <div style={{ fontFamily: SIG.sans, fontSize: 14, color: SIG.doux, marginTop: 8 }}>{r.resume}</div>
        <div style={{ fontFamily: SIG.sans, fontSize: 12, color: SIG.tresDoux, marginTop: 6 }}>Contrôlé le {dateFr(r.date)}</div>
      </div>

      <div data-test="guardian-interventions" style={{ marginTop: 16, borderRadius: 18, background: SIG.nuit2, border: `1px solid ${r.interventions.length ? COULEUR.intervention_requise + "66" : SIG.ligne}` }}>
        <div style={{ padding: "14px 16px 10px", fontFamily: SIG.serif, fontSize: 19 }}>Alertes nécessitant votre intervention</div>
        {r.interventions.length ? r.interventions.map(i => <Ligne key={i.cle} i={i} />)
          : <div style={{ padding: "0 16px 14px", fontFamily: SIG.sans, fontSize: 13.5, color: SIG.doux }}>Aucune : Bellaïa surveille et vous préviendra si votre action devient indispensable.</div>}
      </div>

      {(() => { const sol = solutions(r); return sol.length ? <div data-test="guardian-solutions" style={{ marginTop: 16, borderRadius: 18, background: SIG.nuit2, border: `1px solid ${SIG.ligne}` }}>
        <div style={{ padding: "14px 16px 4px", fontFamily: SIG.serif, fontSize: 19 }}>Solutions préparées</div>
        <div style={{ padding: "0 16px 8px", fontFamily: SIG.sans, fontSize: 12, color: SIG.tresDoux }}>Détectées et préparées : rien n'est corrigé tant qu'une nouvelle vérification n'est pas conforme.</div>
        {sol.map(x => <div key={x.cle} data-test={`guardian-solution-${x.cle}`} style={{ padding: "12px 16px", borderTop: `1px solid ${SIG.ligne}` }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}><div style={{ fontFamily: SIG.sans, fontSize: 14, fontWeight: 600 }}>{x.libelle}</div><Puce s={x.statut} /></div>
          <div style={{ fontFamily: SIG.sans, fontSize: 13, color: SIG.doux, marginTop: 6, lineHeight: 1.45 }}>{x.solution}</div>
          <div style={{ fontFamily: SIG.sans, fontSize: 12, color: SIG.tresDoux, marginTop: 4 }}>{x.qui === "fondatrice" ? "Votre intervention est nécessaire." : x.qui === "automatique" ? "Se rétablit automatiquement." : "Bellaïa peut le traiter."}</div>
          {onPage && x.qui !== "automatique" && <button data-test={`guardian-mission-${x.cle}`} onClick={() => { try { sessionStorage.setItem("bellaia_brouillon_mission", JSON.stringify({ titre: x.mission.titre, details: x.mission.details, origine: "Bellaïa Guardian" })); } catch { /* rien */ } onPage("equipe"); }}
            style={{ marginTop: 10, minHeight: 40, padding: "0 14px", borderRadius: 12, border: `1px solid ${SIG.ligneForte}`, background: "transparent", color: SIG.or, fontFamily: SIG.sans, fontSize: 13 }}>Préparer une mission de résolution</button>}
        </div>)}
      </div> : null; })()}

      {groupes.map(([titre, cles]) => {
        const lignes = cles.map(c => r.indicateurs.find(i => i.cle === c)).filter(Boolean) as Indicateur[];
        return lignes.length ? <div key={titre} style={{ marginTop: 16, borderRadius: 18, background: SIG.nuit2, border: `1px solid ${SIG.ligne}` }}>
          <div style={{ padding: "14px 16px 10px", fontFamily: SIG.serif, fontSize: 19 }}>{titre}</div>{lignes.map(i => <Ligne key={i.cle} i={i} />)}</div> : null;
      })}
    </>}


    <div data-test="guardian-conformite" style={{ marginTop: 16, borderRadius: 18, background: SIG.nuit2, border: `1px solid ${SIG.ligne}` }}>
      <div style={{ padding: "14px 16px 4px", fontFamily: SIG.serif, fontSize: 19 }}>Conformité des produits</div>
      <div style={{ padding: "0 16px 8px", fontFamily: SIG.sans, fontSize: 12, color: SIG.tresDoux, lineHeight: 1.45 }}>Veille réglementaire et sanitaire. L'absence de rappel retrouvé ne prouve pas la conformité ; un produit bloqué n'est jamais réactivé automatiquement.</div>
      {syntheseConformite(SURVEILLANCE, new Date().toISOString()).lignes.map(l => <div key={l.cle} data-test={`guardian-produit-${l.cle}`} style={{ padding: "12px 16px", borderTop: `1px solid ${SIG.ligne}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
          <div style={{ fontFamily: SIG.sans, fontSize: 14, fontWeight: 600 }}>{l.nom}</div>
          <span style={{ fontFamily: SIG.sans, fontSize: 12, padding: "3px 10px", borderRadius: 999, whiteSpace: "nowrap", color: STATUTS_BLOQUANTS.includes(l.statut) ? "#ee8e8e" : "#e8c27a", border: `1px solid ${STATUTS_BLOQUANTS.includes(l.statut) ? "#ee8e8e" : "#e8c27a"}55` }}>{LIBELLE_CONFORMITE[l.statut]}</span>
        </div>
        <div style={{ fontFamily: SIG.sans, fontSize: 12.5, color: SIG.doux, marginTop: 6 }}>Commercialisation bloquée. Informations à documenter : {l.manquants.join(", ")}.</div>
        {l.sources.map(src => <a key={src.url} href={src.url} target="_blank" rel="noopener noreferrer" style={{ display: "block", marginTop: 6, fontFamily: SIG.sans, fontSize: 12.5, color: SIG.or, overflowWrap: "anywhere" }}>{src.autorite} ({src.nature}){src.relue === false ? " — source transmise, non relue depuis Bellaïa" : ""} ↗</a>)}
      </div>)}
    </div>

    <div data-test="guardian-preuves" style={{ marginTop: 16, borderRadius: 18, background: SIG.nuit2, border: `1px solid ${SIG.ligne}` }}>
      <div style={{ padding: "14px 16px 4px", fontFamily: SIG.serif, fontSize: 19 }}>Preuves des interventions de sécurité</div>
      {PREUVES_SECURITE.map(p => <div key={p.cle} data-test={`guardian-preuve-${p.cle}`} style={{ padding: "12px 16px", borderTop: `1px solid ${SIG.ligne}`, fontFamily: SIG.sans, fontSize: 12.5, color: SIG.doux, lineHeight: 1.5 }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: SIG.ivoire }}>{p.titre} — {p.date.split("-").reverse().join("/")}</div>
        <div><b>Autorisation :</b> {p.autorisation}</div><div><b>Exécution :</b> {p.execution}</div><div><b>Contrôle :</b> {p.controle}</div>
        {p.liens.map(x => <a key={x.url} href={x.url} target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", marginTop: 6, marginRight: 14, color: SIG.or }}>{x.libelle} ↗</a>)}
      </div>)}
    </div>
    <div style={{ marginTop: 16, borderRadius: 18, background: SIG.nuit2, border: `1px solid ${SIG.ligne}`, padding: "14px 16px" }}>
      <div style={{ fontFamily: SIG.serif, fontSize: 19 }}>Procédures de restauration</div>
      {PROCEDURES.map(p => <a key={p.url} href={p.url} target="_blank" rel="noopener noreferrer" style={{ display: "block", marginTop: 10, fontFamily: SIG.sans, fontSize: 13.5, color: SIG.or }}>{p.libelle} ↗</a>)}
      <div style={{ marginTop: 10, fontFamily: SIG.sans, fontSize: 12, color: SIG.tresDoux }}>Les archives sont chiffrées dans le dépôt privé. La phrase de déchiffrement n'est jamais affichée ici.</div>
    </div>
    {onPage && <button onClick={() => onPage("voix")} style={{ marginTop: 16, width: "100%", minHeight: 46, borderRadius: 14, border: `1px solid ${SIG.ligneForte}`, background: "transparent", color: SIG.ivoire, fontFamily: SIG.sans, fontSize: 14 }}>Demander à Bellaïa</button>}
  </div>;
}
