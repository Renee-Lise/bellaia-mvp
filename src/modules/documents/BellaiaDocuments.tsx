"use client";
// ═══════════════════════════════════════════════════════════
// Bellaïa Documents — bibliothèque documentaire et générateur (espace fondatrice).
// Modèles : catalogue fusionné (lot 1 du 30/11 + pack du 23/11, sans doublon) ; règles : moteur.ts.
// Données de préremplissage lues en base avec le compte connecté (RLS) : bellaia_emetteurs (pôles de Bella'Studio),
// bellaia_organisations (entreprises partenaires, ex. Vil'Dor Pâtisse), clients.
// Enregistrement : bellaia_documents + bellaia_document_versions (tables existantes en production) ;
// devis, factures et bons restent dans le module Administratif.
// ═══════════════════════════════════════════════════════════
import React, { useEffect, useMemo, useState } from "react";
import { sbSelect, sbInsert } from "../events/eventsAtelierLib";
import { CATALOGUE, type ModeleCatalogue } from "./catalogue";
import { LIBELLES_STATUT, SOURCES_NON_LISIBLES, type StatutConformite } from "./conformite";
import { versDocx } from "./docx";
import { FAMILLES, SIGNATURES, couverture, emetteurPour, peutFinaliser, preremplir, rechercher, versHtml, empreinte, type Modele, type Contexte } from "./moteur";

const C = { fond: "#120c10", carte: "rgba(255,255,255,0.05)", ligne: "rgba(255,255,255,0.12)", texte: "#f1ece0", doux: "rgba(241,236,224,0.65)", or: "#c9a96e", ok: "#4ade80", rouge: "#f87171", orange: "#fb923c" };
const SA = "system-ui, -apple-system, sans-serif";
const btn = (actif = false, c = C.or): React.CSSProperties => ({ minHeight: 44, padding: "8px 12px", borderRadius: 10, border: `1px solid ${actif ? c : C.ligne}`, background: actif ? `${c}22` : C.carte, color: actif ? c : C.texte, fontWeight: 700, fontSize: 13, fontFamily: SA, cursor: "pointer" });
const champ: React.CSSProperties = { background: "rgba(255,255,255,0.07)", border: `1px solid ${C.ligne}`, borderRadius: 10, padding: "9px 10px", color: "#fff", fontSize: 16, fontFamily: SA, width: "100%", boxSizing: "border-box" };
const carte: React.CSSProperties = { background: C.carte, border: `1px solid ${C.ligne}`, borderRadius: 14, padding: 14 };
const CONF: Record<StatutConformite, { court: string; couleur: string }> = {
  references_verifiees: { court: "Références vérifiées", couleur: C.ok },
  a_completer: { court: "Références à compléter", couleur: C.orange },
  hors_champ_verifiable: { court: "Hors champ (opérationnel)", couleur: C.doux },
};
const POLES: [string, string][] = [["", "Tous les pôles"], ["COMMUN", "Commun"], ["BSH", "Bella'Secret Home"], ["EVENTS", "Bella'Events"], ["FOOD", "Bella'Food"], ["ODYSSEE", "Bella'Odyssée"], ["VILO", "Vilo'Assistance"], ["STUDIO", "Bella'Studio"]];

export default function BellaiaDocuments() {
  const [vue, setVue] = useState<"bibliotheque" | "couverture" | "generateur">("bibliotheque");
  const [q, setQ] = useState(""); const [famille, setFamille] = useState(""); const [pole, setPole] = useState(""); const [conf, setConf] = useState("");
  const [modele, setModele] = useState<ModeleCatalogue | null>(null);
  const liste = useMemo(() => (rechercher(CATALOGUE, q, { famille: famille || undefined, pole: pole || undefined }) as ModeleCatalogue[])
    .filter(m => !conf || m.conformite?.statut === conf), [q, famille, pole, conf]);
  const ouvrir = (m: ModeleCatalogue) => { setModele(m); setVue("generateur"); };
  return (
    <div data-test="bellaia-documents" style={{ fontFamily: SA, color: C.texte, display: "flex", flexDirection: "column", gap: 12, maxWidth: 900, margin: "0 auto" }}>
      <div style={{ ...carte, background: "linear-gradient(135deg, rgba(201,169,110,0.2), rgba(107,26,43,0.25))" }}>
        <div style={{ fontSize: 21, fontWeight: 900 }}>📚 Bellaïa Documents</div>
        <div style={{ fontSize: 13, color: C.doux, marginTop: 4 }}>Modèles professionnels préremplis avec les données réelles de Bellaïa. Les modèles juridiques restent « brouillon à vérifier » jusqu'à leur validation.</div>
      </div>
      <div style={{ display: "flex", gap: 6, overflowX: "auto" }}>
        {([["bibliotheque", `Bibliothèque · ${CATALOGUE.length}`], ["couverture", "Familles attendues"], ["generateur", "Générateur"]] as const).map(([k, l]) =>
          <button key={k} data-test={`doc-vue-${k}`} style={{ ...btn(vue === k), flexShrink: 0 }} onClick={() => setVue(k)}>{l}</button>)}
      </div>
      {vue === "bibliotheque" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <input data-test="doc-recherche" style={champ} placeholder="Rechercher un modèle (titre, contenu…)" value={q} onChange={e => setQ(e.target.value)} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
            <select data-test="doc-famille" style={champ} value={famille} onChange={e => setFamille(e.target.value)}><option value="">Toutes les familles</option>{FAMILLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
            <select data-test="doc-pole" style={champ} value={pole} onChange={e => setPole(e.target.value)}>{POLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
            <select data-test="doc-conformite" aria-label="Statut de vérification des sources" style={{ ...champ, gridColumn: "1 / -1" }} value={conf} onChange={e => setConf(e.target.value)}>
              <option value="">Tous les statuts de vérification</option>
              {(Object.keys(CONF) as StatutConformite[]).map(k => <option key={k} value={k}>{CONF[k].court} ({CATALOGUE.filter(m => m.conformite?.statut === k).length})</option>)}
            </select>
          </div>
          <div data-test="doc-nb" style={{ fontSize: 12, color: C.doux }}>{liste.length} modèle(s)</div>
          {liste.map(m => (
            <button key={m.id} data-test={`doc-modele-${m.id}`} onClick={() => ouvrir(m)} style={{ ...carte, textAlign: "left", color: C.texte, cursor: "pointer", display: "flex", flexDirection: "column", gap: 4 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}><b>{m.titre}</b><span style={{ fontSize: 11, color: m.statut === "verifie" ? C.ok : C.orange, fontWeight: 800 }}>{m.statut === "verifie" ? "Vérifié" : "Brouillon à vérifier"}</span></div>
              {m.conformite && <span data-test={`doc-conf-${m.id}`} style={{ fontSize: 11, fontWeight: 800, color: CONF[m.conformite.statut].couleur }}>Sources : {CONF[m.conformite.statut].court} · {m.conformite.sources.length} source(s) officielle(s)</span>}
              <div style={{ fontSize: 12, color: C.doux }}>{POLES.find(p => p[0] === m.pole)?.[1] || (m.pole === "COMMUN" ? "Commun à toutes les activités" : m.pole)} · {FAMILLES.find(f => f[0] === m.famille)?.[1]} · version {m.version}{m.juridique ? " · juridique" : ""}{(m as any).variante_de ? ` · variante de ${(m as any).variante_de}` : ""}</div>
            </button>))}
        </div>)}
      {vue === "couverture" && <Couverture onOuvrir={id => { const m = CATALOGUE.find(x => x.id === id); if (m) ouvrir(m); }} />}
      {vue === "generateur" && (modele ? <Generateur m={modele} /> : <div style={{ ...carte, color: C.doux }}>Choisissez un modèle dans la bibliothèque.</div>)}
    </div>
  );
}

function Couverture({ onOuvrir }: { onOuvrir: (id: string) => void }) {
  const cv = couverture(CATALOGUE);
  return (
    <div data-test="doc-couverture" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ fontSize: 13, color: C.doux }}>{cv.filter(x => x.present).length} familles couvertes sur {cv.length} attendues. Tous les modèles restent « brouillon à vérifier » jusqu'à leur vérification sur les sources officielles (Légifrance, Service-Public, CNIL, URSSAF, DGCCRF) ; les références incertaines sont signalées et bloquent la finalisation.</div>
      {FAMILLES.filter(([k]) => cv.some(x => x.famille === k)).map(([k, l]) => (
        <div key={k} style={{ ...carte, display: "flex", flexDirection: "column", gap: 6 }}>
          <b>{l}</b>
          {cv.filter(x => x.famille === k).map(x => (
            <div key={x.titre} style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 13, alignItems: "center" }}>
              <span>{x.present ? "✅" : "○"} {x.titre}</span>
              {x.present ? <button style={{ ...btn(), minHeight: 36 }} onClick={() => onOuvrir(x.modele!)}>Ouvrir</button> : <span style={{ fontSize: 11, color: C.doux }}>À rédiger</span>}
            </div>))}
        </div>))}
    </div>
  );
}

type Emet = { bu?: string; id?: string; raison_sociale?: string | null; nom_commercial?: string | null; siret?: string | null; adresse?: string | null; code_postal?: string | null; ville?: string | null; mention_tva?: string | null; telephone?: string | null; email?: string | null };

function Generateur({ m }: { m: ModeleCatalogue }) {
  const [emetteurs, setEmetteurs] = useState<Emet[]>([]); const [orgs, setOrgs] = useState<Emet[]>([]); const [clients, setClients] = useState<any[]>([]);
  const [cible, setCible] = useState<string>(m.pole === "STUDIO" ? "bu:GENERAL" : `bu:${m.pole}`);
  const [clientId, setClientId] = useState(""); const [saisies, setSaisies] = useState<Record<string, string>>({});
  const [reservation, setReservation] = useState({ date: "", lieu: "", reference: "" }); const [montant, setMontant] = useState("");
  const [msg, setMsg] = useState(""); const [hors, setHors] = useState(false);
  useEffect(() => { (async () => {
    const lire = (t: string, qy: string) => sbSelect<any>(t, qy).catch(() => { setHors(true); return []; });
    const [e, o, c] = await Promise.all([lire("bellaia_emetteurs", "select=*"), lire("bellaia_organisations", "select=id,nom_commercial,forme_juridique,siret,adresse&type=eq.partenaire"), lire("clients", "select=id,nom,prenom,email,tel,adresse,ville&order=nom.asc&limit=200")]);
    setEmetteurs(e); setOrgs(o.map((x: any) => ({ ...x, raison_sociale: x.nom_commercial }))); setClients(c);
  })(); }, []);
  const emetteur = useMemo(() => cible.startsWith("org:") ? emetteurPour({ organisation_id: cible.slice(4) }, emetteurs as any, orgs as any) : emetteurPour({ pole: cible.slice(3) }, emetteurs as any, orgs as any), [cible, emetteurs, orgs]);
  const client = clients.find(c => c.id === clientId);
  const ctx: Contexte = {
    emetteur, destinataire: client ? { nom: [client.prenom, client.nom].filter(Boolean).join(" "), adresse: [client.adresse, client.ville].filter(Boolean).join(" ") || null, email: client.email, telephone: client.tel } : null,
    reservation: { date: reservation.date || null, lieu: reservation.lieu || null, reference: reservation.reference || null },
    prestation: { montant_centimes: montant ? Math.round(Number(montant.replace(",", ".")) * 100) : null },
  };
  const r = preremplir(m.contenu, ctx, saisies);
  const fin = peutFinaliser(m, r);
  const exporter = (format: "html" | "md" | "docx") => {
    const blob = format === "docx"
      ? new Blob([versDocx(r.texte, { titre: m.titre, entreprise: emetteur?.raison_sociale || emetteur?.nom_commercial || null, reference: reservation.reference || null }) as BlobPart], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" })
      : format === "html" ? new Blob([versHtml(r.texte, m.titre)], { type: "text/html;charset=utf-8" }) : new Blob([r.texte], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${m.titre.replace(/\W+/g, "-")}.${format}`; a.click();
  };
  const imprimer = () => { const w = window.open("", "_blank"); if (w) { w.document.write(versHtml(r.texte, m.titre)); w.document.close(); w.focus(); w.print(); } };
  const enregistrer = async () => {
    try {
      const [doc] = await sbInsert("bellaia_documents", { titre: m.titre, module: "documents", categorie: m.famille, type_fichier: "markdown", contenu_html: versHtml(r.texte, m.titre), statut: "brouillon", version: 1, tags: [m.id, m.pole, `empreinte:${empreinte(r.texte)}`], notes: `Généré depuis le modèle ${m.id} (v${m.version}, ${m.statut}).` });
      await sbInsert("bellaia_document_versions", { document_id: doc.id, version: 1, contenu: r.texte, commentaire: "Création depuis Bellaïa Documents" }).catch(() => null);
      setMsg("✅ Brouillon enregistré dans vos documents (version 1).");
    } catch (e: any) { setMsg("❌ Enregistrement impossible : " + String(e?.message || e)); }
  };
  return (
    <div data-test="doc-generateur" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={carte}><b style={{ fontSize: 16 }}>{m.titre}</b><div style={{ fontSize: 12, color: C.doux, marginTop: 4 }}>{m.source} · version {m.version} · {m.statut === "verifie" ? "vérifié" : "brouillon à vérifier"}</div></div>
      <SourcesOfficielles m={m} />
      {hors && <div style={{ ...carte, borderColor: `${C.orange}66`, fontSize: 13 }}>⚠️ Certaines données n'ont pas pu être lues (réseau ou droits) : les champs correspondants restent à compléter.</div>}
      <div style={{ ...carte, display: "flex", flexDirection: "column", gap: 8 }}>
        <label style={{ fontSize: 12, color: C.doux }}>Entreprise émettrice</label>
        <select data-test="doc-cible" style={champ} value={cible} onChange={e => setCible(e.target.value)}>
          {emetteurs.map(e => <option key={e.bu} value={`bu:${e.bu}`}>Bella'Studio — {e.bu}</option>)}
          {orgs.map(o => <option key={o.id} value={`org:${o.id}`}>{o.raison_sociale} (entreprise partenaire)</option>)}
          {!emetteurs.length && <option value={cible}>Aucune fiche entreprise lisible</option>}
        </select>
        <label style={{ fontSize: 12, color: C.doux }}>Client</label>
        <select data-test="doc-client" style={champ} value={clientId} onChange={e => setClientId(e.target.value)}><option value="">— Aucun —</option>{clients.map(c => <option key={c.id} value={c.id}>{[c.prenom, c.nom].filter(Boolean).join(" ") || c.email}</option>)}</select>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
          <input data-test="doc-date" style={champ} type="date" value={reservation.date} onChange={e => setReservation({ ...reservation, date: e.target.value })} />
          <input data-test="doc-montant" style={champ} inputMode="decimal" placeholder="Montant €" value={montant} onChange={e => setMontant(e.target.value)} />
          <input style={champ} placeholder="Lieu" value={reservation.lieu} onChange={e => setReservation({ ...reservation, lieu: e.target.value })} />
          <input style={champ} placeholder="Référence" value={reservation.reference} onChange={e => setReservation({ ...reservation, reference: e.target.value })} />
        </div>
      </div>
      <div data-test="doc-manquants" style={{ ...carte, display: "flex", flexDirection: "column", gap: 6 }}>
        <b>À compléter ({r.manquants.length + r.libres.length})</b>
        {r.manquants.map(x => <div key={x.champ} style={{ fontSize: 13, color: C.orange }}>• {x.champ} — absent de Bellaïa : {x.detail.join(", ")}</div>)}
        {[...r.manquants.map(x => x.champ), ...r.libres].slice(0, 12).map(ch => (
          <input key={ch} data-test={`doc-saisie-${ch}`} style={champ} placeholder={ch} value={saisies[ch] || ""} onChange={e => setSaisies({ ...saisies, [ch]: e.target.value })} />))}
      </div>
      <div style={{ ...carte, fontSize: 13 }}>
        <b>Finalisation</b> : {fin.ok ? <span style={{ color: C.ok }}>possible</span> : <span data-test="doc-blocage" style={{ color: C.orange }}>bloquée — {fin.ok === false ? fin.raisons.join(" ; ") : ""}</span>}
        <div style={{ marginTop: 6, color: C.doux }}>Signature : {Object.values(SIGNATURES).map(s => `${s.libelle}${s.disponible ? "" : " (prestataire non connecté)"}`).join(" · ")}. Un document signé n'est jamais modifié : toute évolution passe par un avenant lié. Journal de signature (qui, quand, empreinte), partage par lien limité à l'entreprise émettrice avec expiration et révocation, isolation entre entreprises : règles testées dans le moteur ; en base, migration 0155 préparée, non appliquée.</div>
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <button data-test="doc-enregistrer" style={btn(true)} onClick={enregistrer}>💾 Enregistrer le brouillon</button>
        <button data-test="doc-export-docx" style={btn()} onClick={() => exporter("docx")}>⬇ Télécharger en Word (.docx)</button>
        <button data-test="doc-export-html" style={btn()} onClick={() => exporter("html")}>⬇ Export HTML</button>
        <button style={btn()} onClick={() => exporter("md")}>⬇ Export Markdown</button>
        <button style={btn()} onClick={imprimer}>🖨 Imprimer / PDF</button>
      </div>
      {msg && <div role="status" style={{ fontSize: 13, color: msg.startsWith("❌") ? C.rouge : C.ok, overflowWrap: "anywhere" }}>{msg}</div>}
      <div data-test="doc-apercu" style={{ background: "#fff", color: "#111", borderRadius: 12, padding: 16, fontFamily: "Georgia, serif", fontSize: 14, lineHeight: 1.5, whiteSpace: "pre-wrap", overflowWrap: "anywhere", maxHeight: 520, overflowY: "auto" }}>
        {r.texte.split(/(\[À COMPLÉTER : [^\]]+\])/g).map((p, i) => /^\[À COMPLÉTER/.test(p) ? <mark key={i}>{p}</mark> : <span key={i}>{p.replace(/\*\*/g, "").replace(/^#+ /gm, "")}</span>)}
      </div>
    </div>
  );
}

/** Encart « Sources officielles » : statut de vérification, applicabilité, sources lues (lien, date, version, extrait), points à adapter. */
function SourcesOfficielles({ m }: { m: ModeleCatalogue }) {
  const k = m.conformite;
  if (!k) return <div data-test="doc-sources" style={{ ...carte, fontSize: 13, color: C.orange }}>Sources officielles : métadonnées absentes pour ce modèle.</div>;
  const st = CONF[k.statut];
  const sous: React.CSSProperties = { minHeight: 44, display: "flex", alignItems: "center", cursor: "pointer", fontWeight: 800, fontSize: 13 };
  return (
    <section data-test="doc-sources" aria-label="Sources officielles" style={{ ...carte, display: "flex", flexDirection: "column", gap: 8, fontSize: 13, overflowWrap: "anywhere" }}>
      <b style={{ fontSize: 15 }}>📎 Sources officielles</b>
      <div data-test="doc-sources-statut" style={{ color: st.couleur, fontWeight: 800 }}>{LIBELLES_STATUT[k.statut]}</div>
      <div><span style={{ color: C.doux }}>Applicabilité : </span>{k.applicabilite}</div>
      <details data-test="doc-sources-liste">
        <summary style={sous}>Sources consultées ({k.sources.length})</summary>
        {k.sources.length === 0 && <div style={{ color: C.doux }}>Aucune référence légale propre à ce document opérationnel.</div>}
        <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 8 }}>
          {k.sources.map((s, i) => (
            <li key={i}>
              <a href={s.url} target="_blank" rel="noopener noreferrer" style={{ color: C.or, fontWeight: 700 }}>{s.libelle}</a>
              <div style={{ color: C.doux, fontSize: 12 }}>Consultée le {s.consulte_le} · {s.version}</div>
              <div style={{ fontStyle: "italic" }}>« {s.extrait} »</div>
            </li>))}
        </ul>
      </details>
      {k.references_non_lues.length > 0 && (
        <details data-test="doc-sources-non-lues">
          <summary style={sous}>Textes officiels non lus automatiquement ({k.references_non_lues.length})</summary>
          <ul style={{ margin: 0, paddingLeft: 18 }}>{k.references_non_lues.map((r, i) => <li key={i}>{r}</li>)}</ul>
          <div style={{ color: C.doux, fontSize: 12, marginTop: 4 }}>{SOURCES_NON_LISIBLES.map(x => `${x.domaine} : ${x.motif}`).join(" · ")}</div>
        </details>)}
      <div data-test="doc-points-adapter">
        <div style={{ color: C.doux }}>Points à adapter avant usage :</div>
        <ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>{k.points_a_adapter.map((p, i) => <li key={i}>{p}</li>)}</ul>
      </div>
      <div style={{ fontSize: 12, color: C.doux }}>Aucun modèle n'est déclaré validé juridiquement : relecture par un professionnel du droit recommandée avant usage.</div>
    </section>
  );
}
