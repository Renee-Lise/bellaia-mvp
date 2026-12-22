"use client";
// Bellaïa Academy — espace (22/12/2026). Lit les tables de 0179 quand elle est appliquée ; sinon, affiche honnêtement
// les programmes de référence (métadonnées du pack V11) et un planning PROPOSÉ, rien n'étant enregistré.
// Quiz : jamais de réponse côté navigateur (table serveur seul) ; évaluations « brouillon » jusqu'à validation fondatrice.
import React, { useEffect, useMemo, useState } from "react";
import { sbSelect, sbInsert } from "../events/eventsAtelierLib";
import { PROGRAMMES_REFERENCE, SEUILS_PROPOSES, progression, planifier, actionDepuisLecon, etatLecon, type EvaluationLue } from "./regles";

type Lecon = { id: string; programme_id: string; code: string; titre: string; ordre: number; duree_min: number | null };
const LIB_SOURCE = { declare: "Déclaré", support_manquant: "Support manquant", verifie: "Vérifié" } as const;
const LIB_ETAT = { a_faire: "À faire", en_cours: "En cours", a_valider: "À valider", acquise: "Acquise", a_reprendre: "À reprendre" } as const;

export default function AcademyEspace() {
  const [etat, setEtat] = useState<"chargement" | "absente" | "ok" | "erreur">("chargement");
  const [lecons, setLecons] = useState<Lecon[]>([]); const [evals, setEvals] = useState<EvaluationLue[]>([]);
  const [msg, setMsg] = useState("");
  useEffect(() => { let fin = false; (async () => {
    try {
      const [l, e] = await Promise.all([sbSelect<Lecon>("academy_lecons", "select=id,programme_id,code,titre,ordre,duree_min&order=programme_id,ordre"), sbSelect<EvaluationLue>("academy_evaluations", "select=lecon_id,nature,score,sur,statut")]);
      if (!fin) { setLecons(l); setEvals(e); setEtat("ok"); }
    } catch (x: any) { if (!fin) setEtat(/does not exist|42P01|404|schema cache/i.test(String(x?.message || x)) ? "absente" : "erreur"); }
  })(); return () => { fin = true; }; }, []);

  const prog = useMemo(() => progression(lecons, evals), [lecons, evals]);
  const plan = useMemo(() => planifier((etat === "ok" ? lecons : []).filter(l => etatLecon(l.id, evals) !== "acquise").slice(0, 6), new Date(), { minutesParJour: 30 }), [lecons, evals, etat]);
  const proposer = async (l: Lecon) => {
    try { await sbInsert("academy_actions", [actionDepuisLecon(l)], "return=minimal"); setMsg(`Action proposée pour « ${l.titre} » (à accepter dans votre liste).`); }
    catch { setMsg("Action non enregistrée (droits ou réseau). Rien n'a été créé."); }
  };

  const carte: React.CSSProperties = { border: "1px solid rgba(201,162,39,.35)", borderRadius: 16, padding: 14, marginTop: 10 };
  return <div data-test="academy" style={{ maxWidth: 760, margin: "0 auto", padding: "4px 0 40px", overflowX: "hidden" }}>
    <div style={{ fontSize: 22, fontWeight: 700, color: "#c9a227" }}>Bellaïa Academy</div>
    <div style={{ fontSize: 13, opacity: .75 }}>Formations, leçons, quiz, évaluations, compétences, planning et actions</div>
    {etat === "absente" && <div data-test="academy-absente" role="status" style={{ ...carte }}>Academy en préparation : la migration 0179 n'est pas appliquée. Les programmes ci-dessous sont des références (aucun progrès enregistré).</div>}
    {etat === "erreur" && <div data-test="academy-erreur" role="alert" style={{ ...carte }}>Lecture impossible pour le moment (réseau ou droits). Aucune donnée n'est inventée.</div>}
    {msg && <div data-test="academy-message" role="status" style={carte}>{msg}</div>}
    <h3 style={{ marginTop: 18 }}>Programmes</h3>
    {PROGRAMMES_REFERENCE.map(p => <div key={p.id} data-test={`academy-programme-${p.id}`} style={carte}>
      <div style={{ fontWeight: 700 }}>{p.titre}</div>
      <div style={{ fontSize: 13, opacity: .8 }}>{p.modules ? `${p.modules} modules · ` : ""}{p.lecons} leçon(s){p.quiz ? ` · ${p.quiz} quiz` : ""} · Source : {LIB_SOURCE[p.statutSource]}</div>
      <div style={{ fontSize: 12.5, opacity: .7, marginTop: 4 }}>{p.note}</div>
    </div>)}
    {etat === "ok" && <>
      <h3 style={{ marginTop: 18 }}>Progression</h3>
      <div data-test="academy-progression" style={carte}>{prog.acquises} leçon(s) acquise(s) sur {prog.total} ({prog.pourcentage} %). Une leçon n'est acquise qu'après validation de la fondatrice.</div>
      {lecons.map(l => <div key={l.id} data-test={`academy-lecon-${l.code}`} style={{ ...carte, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 200px" }}><b>{l.code}</b> · {l.titre} <span style={{ fontSize: 12, opacity: .75 }}>({LIB_ETAT[etatLecon(l.id, evals)]})</span></div>
        {etatLecon(l.id, evals) === "acquise" && <button data-test={`academy-action-${l.code}`} onClick={() => proposer(l)} style={{ minHeight: 44, borderRadius: 999, padding: "0 14px" }}>Proposer une action professionnelle</button>}
      </div>)}
      <h3 style={{ marginTop: 18 }}>Planning proposé</h3>
      <div data-test="academy-planning" style={carte}>{plan.length ? plan.map(s => <div key={s.lecon_id}>{s.prevu_le} · {s.titre} · {s.duree_min} min</div>) : "Aucune leçon à planifier."}<div style={{ fontSize: 12, opacity: .7, marginTop: 6 }}>Sessions de 30 min au plus par jour, dimanche libre ; rien n'est ajouté à l'agenda sans votre accord.</div></div>
    </>}
    <div data-test="academy-seuils" style={{ ...carte, fontSize: 12.5 }}>Seuils de réussite proposés (à valider) : quiz {SEUILS_PROPOSES.quiz.score}/{SEUILS_PROPOSES.quiz.sur}, pratique {SEUILS_PROPOSES.pratique.score}/{SEUILS_PROPOSES.pratique.sur}.</div>
  </div>;
}
