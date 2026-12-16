"use client";
// Pilotage → Bellaïa → Finalisation et mise en service (fondatrice).
// Registre unique (registreFinalisation.ts) + décisions lues EN DIRECT dans le centre des actions (aucun doublon).
// Avancement = étapes prouvées sur 6, jamais un pourcentage. Erreur réseau ≠ 0 : dernières données connues, datées.
import React, { useEffect, useMemo, useState } from "react";
import { sbSelect } from "../events/eventsAtelierLib";
import { REQUETE_ACTIONS, vuesCentre, estOuverte } from "../../lib/actionsRequises";
import {
  PROJETS, LOTS, MIGRATIONS, ETAPES, LIBELLES_ETAPE, CRITERES_ETAPE, LIBELLES_POLE, LIBELLES_STATUT,
  etapesAtteintes, incoherences, statut, avancement, etapeSuivante, synthese, etatMigrations, autorisationsManquantes, vueSynthese, MAJ_REGISTRE,
  type Version, type Statut,
} from "./registreFinalisation";

const C = { carte: "#151a36", ligne: "rgba(222,199,150,0.2)", or: "#dec796", texte: "#f8f3ea", doux: "rgba(248,243,234,0.66)", vert: "#7fd6a0", rouge: "#f3a1a1" };
const carte: React.CSSProperties = { background: C.carte, border: `1px solid ${C.ligne}`, borderRadius: 16, padding: 14, marginTop: 12, overflowWrap: "anywhere" };
const h2: React.CSSProperties = { margin: "0 0 8px", font: "500 19px Georgia, serif" };
const puce = (actif: boolean): React.CSSProperties => ({ minHeight: 44, padding: "0 14px", borderRadius: 999, border: `1px solid ${actif ? C.or : C.ligne}`, background: actif ? "rgba(222,199,150,0.16)" : "transparent", color: C.texte, font: "500 14px system-ui", cursor: "pointer" });
const CLE_CACHE = "bellaia_finalisation_actions";

type ActionLigne = { id?: string; cle?: string | null; titre?: string | null; univers?: string | null; statut?: string | null; decision?: string | null; bloque?: string | null };
type Lecture = { etat: "chargement" } | { etat: "ok"; actions: ActionLigne[]; le: string } | { etat: "erreur"; actions: ActionLigne[] | null; le: string | null };

function lireCache(): { actions: ActionLigne[]; le: string } | null {
  try { const v = JSON.parse(localStorage.getItem(CLE_CACHE) || "null"); return v && Array.isArray(v.actions) ? v : null; } catch { return null; }
}

export default function FinalisationMiseEnService({ onPage, actionsInitiales }: { onPage?: (p: string) => void; actionsInitiales?: ActionLigne[] }) {
  const [lecture, setLecture] = useState<Lecture>(actionsInitiales ? { etat: "ok", actions: actionsInitiales, le: new Date().toISOString() } : { etat: "chargement" });
  const [version, setVersion] = useState<Version | "toutes">("V1");
  const [filtre, setFiltre] = useState<Statut | "tous">("tous");
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [servie, setServie] = useState<string | null>(null);
  useEffect(() => { fetch("/api/version", { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(v => setServie(v?.version || null)).catch(() => setServie(null)); }, []);
  const vs = useMemo(() => vueSynthese(), []);
  /** Lien direct : ouvre le module s'il existe, sinon la fiche du projet dans ce tableau. */
  const allerProjet = (id: string) => {
    const p = PROJETS.find(x => x.id === id);
    if (p?.page && onPage) { onPage(p.page); return; }
    setVersion("toutes"); setFiltre("tous"); setOuvert(id);
    setTimeout(() => { try { document.querySelector(`[data-testid="fin-projet-${id}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" }); } catch { /* sans défilement */ } }, 50);
  };
  const lien = (rubrique: string) => (p: { id: string; nom: string }, suffixe?: string) => (
    <li key={p.id} style={{ marginTop: 4 }}><button onClick={() => allerProjet(p.id)} data-testid={`fin-lien-${rubrique}-${p.id}`} style={{ all: "unset", cursor: "pointer", color: C.or, textDecoration: "underline", minHeight: 32 }}>{p.nom}</button>{suffixe ? <span style={{ color: C.doux }}> · {suffixe}</span> : null}</li>
  );

  useEffect(() => {
    if (actionsInitiales) return;
    let vivant = true;
    sbSelect<ActionLigne>("bellaia_actions", REQUETE_ACTIONS)
      .then(actions => { if (!vivant) return; const le = new Date().toISOString(); setLecture({ etat: "ok", actions, le }); try { localStorage.setItem(CLE_CACHE, JSON.stringify({ actions, le })); } catch { /* stockage indisponible */ } })
      .catch(() => { if (!vivant) return; const c = lireCache(); setLecture({ etat: "erreur", actions: c?.actions || null, le: c?.le || null }); });
    return () => { vivant = false; };
  }, [actionsInitiales]);

  const actions = lecture.etat === "chargement" ? null : lecture.actions;
  const decisions = useMemo(() => (actions ? vuesCentre(actions as any).mes_decisions.filter((a: any) => estOuverte(a)) : null), [actions]);
  const autorisations = useMemo(() => autorisationsManquantes(PROJETS, LOTS, (actions || []).filter(a => estOuverte(a as any))), [actions]);
  const s = useMemo(() => synthese(PROJETS), []);
  const em = useMemo(() => etatMigrations(), []);
  const visibles = PROJETS.filter(p => (version === "toutes" || p.version === version) && (filtre === "tous" || statut(p) === filtre));

  return (
    <div style={{ color: C.texte, font: "15px system-ui", maxWidth: 760, margin: "0 auto", padding: "8px 16px 40px", boxSizing: "border-box" }} data-testid="finalisation">
      <div style={{ color: C.doux, fontSize: 13 }}>Pilotage · Bellaïa</div>
      <h1 style={{ margin: "4px 0 6px", font: "500 26px Georgia, serif" }}>Finalisation et mise en service</h1>
      <p style={{ margin: 0, color: C.doux }}>L'avancement compte les étapes <b>prouvées</b>, dans l'ordre, sur 6. Aucun pourcentage. Une preuve isolée est signalée, jamais comptée.</p>

      <div style={{ color: C.doux, fontSize: 13, marginTop: 6 }} data-testid="fin-maj">Registre mis à jour le {MAJ_REGISTRE} · version servie : {servie || "non lue"}</div>

      <section style={carte} data-testid="fin-en-bref">
        <h2 style={h2}>En bref</h2>
        <details open><summary style={{ cursor: "pointer", minHeight: 32 }}><b>Terminé</b> : {vs.termines.length} projet{vs.termines.length > 1 ? "s" : ""} aux 6 étapes · <b>{vs.enService.length}</b> en service (vérifiés en production)</summary>
          <ul style={{ margin: "4px 0", paddingLeft: 18 }}>{vs.enService.map(p => lien("service")(p, avancement(p)))}</ul></details>
        <details><summary style={{ cursor: "pointer", minHeight: 32 }}><b>Reste à terminer</b> : {vs.resteATerminer.length} projets</summary>
          <ul style={{ margin: "4px 0", paddingLeft: 18 }}>{vs.resteATerminer.map(p => lien("reste")(p, `${p.version} · ${avancement(p)}`))}</ul></details>
        <details open><summary style={{ cursor: "pointer", minHeight: 32 }}><b>Prêt à déployer</b> (testé, non déployé) : {vs.pretsADeployer.length}</summary>
          <ul style={{ margin: "4px 0", paddingLeft: 18 }} data-testid="fin-prets">{vs.pretsADeployer.map(p => lien("prets")(p, p.lot ? `lot ${p.lot}` : undefined))}</ul></details>
        <details open><summary style={{ cursor: "pointer", minHeight: 32 }}><b>Blocages</b> : {vs.blocages.length}</summary>
          <ul style={{ margin: "4px 0", paddingLeft: 18 }} data-testid="fin-blocages">{vs.blocages.map(p => lien("blocages")(p, p.blocage))}</ul></details>
        <div style={{ marginTop: 6 }}><b>Mes décisions en attente</b> : {decisions ? decisions.length : lecture.etat === "chargement" ? "lecture…" : "non lues (centre injoignable)"} · {autorisations.length} autorisation{autorisations.length > 1 ? "s" : ""} de mise en service</div>
        <div style={{ marginTop: 6 }} data-testid="fin-prochaines"><b>Prochaines livraisons</b> : {vs.prochainesLivraisons.map(l => `${l.id} ${l.nom}`).join(" · ")}</div>
        <div style={{ marginTop: 6 }} data-testid="fin-commercialisables"><b>Commercialisable</b> : {vs.commercialisables.length ? vs.commercialisables.map(p => p.nom).join(", ") : "aucune fonctionnalité à ce jour (critère : parcours payant confirmé de bout en bout et votre accord écrit)"}</div>
      </section>

      <section style={carte} data-testid="fin-synthese">
        <h2 style={h2}>Où en est Bellaïa</h2>
        <div>{s.total} projets : <b>{s.parStatut.termine}</b> terminés · <b>{s.parStatut.en_cours}</b> en cours · <b>{s.parStatut.non_commence}</b> non commencés</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 8, marginTop: 10 }}>
          {ETAPES.map(e => (
            <div key={e} title={CRITERES_ETAPE[e]} style={{ border: `1px solid ${C.ligne}`, borderRadius: 12, padding: "8px 10px" }}>
              <div style={{ font: "600 20px system-ui" }}>{s.parEtape[e]}</div><div style={{ fontSize: 13, color: C.doux }}>{LIBELLES_ETAPE[e]}</div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 10, color: C.doux, fontSize: 14 }}>Anomalies ouvertes : {s.anomalies} · Migrations : {em.appliquee} appliquées, {em.preparee + em.privee} en attente de GO (mesuré en production le 16/12)</div>
      </section>

      <section style={carte} data-testid="fin-decisions">
        <h2 style={h2}>Mes décisions</h2>
        {lecture.etat === "chargement" && <div style={{ color: C.doux }}>Lecture du centre des actions…</div>}
        {lecture.etat === "erreur" && (
          <div role="alert" data-testid="fin-erreur" style={{ color: C.rouge, marginBottom: 8 }}>
            Centre des actions injoignable. {lecture.le ? `Dernières données connues du ${new Date(lecture.le).toLocaleString("fr-FR")}.` : "Aucune donnée connue : le nombre n'est pas affiché."}
          </div>
        )}
        {decisions && (
          <>
            <div data-testid="fin-decisions-nombre">{decisions.length} décision{decisions.length > 1 ? "s" : ""} en attente dans le centre des actions</div>
            <ul style={{ margin: "8px 0 0", paddingLeft: 18 }}>
              {decisions.slice(0, 8).map((a: any) => <li key={a.id || a.cle || a.titre} style={{ marginTop: 4 }}>{a.titre}{a.univers ? <span style={{ color: C.doux }}> · {a.univers}</span> : null}</li>)}
            </ul>
            {decisions.length > 8 && <div style={{ color: C.doux, marginTop: 4 }}>et {decisions.length - 8} autre(s)</div>}
          </>
        )}
        <button style={{ ...puce(true), marginTop: 10 }} onClick={() => onPage?.("actions")} data-testid="fin-ouvrir-centre">Ouvrir le centre des actions</button>
      </section>

      <section style={carte} data-testid="fin-autorisations">
        <h2 style={h2}>Autorisations de mise en service à donner</h2>
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          {autorisations.map(a => (
            <li key={a.texte} style={{ marginTop: 6 }}>
              <b>{a.texte}</b> <span style={{ color: C.doux }}>· {a.projets.join(", ")}</span>
              {a.suiviCentre && <span style={{ color: C.vert }}> · suivie dans le centre des actions</span>}
            </li>
          ))}
        </ul>
      </section>

      <section style={carte}>
        <h2 style={h2}>Projets et modules</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {(["V1", "V2", "V3", "toutes"] as const).map(v => <button key={v} style={puce(version === v)} onClick={() => setVersion(v)} data-testid={`fin-filtre-${v}`}>{v === "toutes" ? "Toutes" : v}</button>)}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
          {(["tous", "en_cours", "non_commence", "termine"] as const).map(f => <button key={f} style={puce(filtre === f)} onClick={() => setFiltre(f)} data-testid={`fin-statut-${f}`}>{f === "tous" ? "Tous" : LIBELLES_STATUT[f]}</button>)}
        </div>
        <div data-testid="fin-nombre-projets" style={{ color: C.doux, marginTop: 8 }}>{visibles.length} projet{visibles.length > 1 ? "s" : ""}</div>
        {visibles.map(p => {
          const n = etapesAtteintes(p), inc = incoherences(p), suiv = etapeSuivante(p), ouv = ouvert === p.id;
          return (
            <div key={p.id} data-testid={`fin-projet-${p.id}`} style={{ borderTop: `1px solid ${C.ligne}`, paddingTop: 10, marginTop: 10 }}>
              <button onClick={() => setOuvert(ouv ? null : p.id)} aria-expanded={ouv} style={{ all: "unset", cursor: "pointer", display: "block", width: "100%" }}>
                <div style={{ font: "500 16px system-ui" }}>{p.nom}</div>
                <div style={{ color: C.doux, fontSize: 13 }}>{LIBELLES_POLE[p.pole]} · {p.version}{p.lot ? ` · lot ${p.lot}` : ""}</div>
                <div aria-label={avancement(p)} style={{ display: "flex", gap: 4, marginTop: 6 }}>
                  {ETAPES.map((e, i) => <span key={e} title={LIBELLES_ETAPE[e]} data-atteinte={i < n ? "1" : "0"} style={{ flex: 1, height: 6, borderRadius: 3, background: i < n ? C.or : "rgba(248,243,234,0.14)" }} />)}
                </div>
                <div style={{ fontSize: 14, marginTop: 4 }} data-testid={`fin-avancement-${p.id}`}>{avancement(p)}</div>
              </button>
              {ouv && (
                <div style={{ marginTop: 8, fontSize: 14 }}>
                  <div style={{ color: C.doux }}>{p.objectif}</div>
                  <ul style={{ margin: "6px 0", paddingLeft: 0, listStyle: "none" }}>
                    {ETAPES.map((e, i) => <li key={e}>{i < n ? "✓" : "○"} {LIBELLES_ETAPE[e]}{p.preuves[e] ? <span style={{ color: C.doux }}> : {p.preuves[e]}</span> : null}</li>)}
                  </ul>
                  {p.migrations?.length ? <div>Migrations : {p.migrations.join(", ")}</div> : null}
                  {p.tests ? <div>Tests : {p.tests}</div> : null}
                  {[...(p.anomalies || []), ...inc.map(e => `Preuve « ${LIBELLES_ETAPE[e]} » isolée, non comptée`)].map(a => <div key={a} style={{ color: C.rouge }}>⚠ {a}</div>)}
                  {p.accordees?.length ? <div style={{ color: C.vert }}>Accordé : {p.accordees.join(" ; ")}</div> : null}
                  {p.manquantes?.length ? <div>À autoriser : {p.manquantes.join(" ; ")}</div> : null}
                  {suiv && <div>Étape suivante : {LIBELLES_ETAPE[suiv]} ({CRITERES_ETAPE[suiv]})</div>}
                  <div style={{ marginTop: 4 }}><b>Prochaine action :</b> {p.prochaine}</div>
                  {p.page && onPage && <button style={{ ...puce(false), marginTop: 8 }} onClick={() => onPage(p.page!)}>Ouvrir</button>}
                </div>
              )}
            </div>
          );
        })}
      </section>

      <section style={carte} data-testid="fin-lots">
        <h2 style={h2}>Lots de mise en production</h2>
        {LOTS.map(l => (
          <div key={l.id} style={{ borderTop: `1px solid ${C.ligne}`, paddingTop: 8, marginTop: 8 }}>
            <div style={{ font: "500 15px system-ui" }}>{l.id} · {l.nom}</div>
            <div style={{ color: C.doux, fontSize: 13 }}>{l.contenu}</div>
            <div style={{ fontSize: 14 }}>Migrations : {l.migrations.join(", ") || "aucune"} · {l.etat}</div>
            <div style={{ fontSize: 14 }}>Décision : {l.decision}</div>
          </div>
        ))}
      </section>

      <section style={carte} data-testid="fin-migrations">
        <h2 style={h2}>Migrations en attente</h2>
        <div style={{ color: C.doux, fontSize: 14 }}>Aucune n'est appliquée sans GO spécifique, sauvegarde COMPLET avant et après.</div>
        <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
          {MIGRATIONS.filter(m => m.etat !== "appliquee").map(m => <li key={m.num}>{m.num} · {m.objet}{m.lot ? <span style={{ color: C.doux }}> · lot {m.lot}</span> : null}</li>)}
        </ul>
      </section>
    </div>
  );
}
