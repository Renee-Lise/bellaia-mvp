"use client";
// Bellaïa Academy — espace confidentiel de la fondatrice (22/12/2026). Lit les tables de 0179 quand elle est appliquée ; sinon, affiche honnêtement
// les programmes de référence (métadonnées du pack V11) et un planning PROPOSÉ, rien n'étant enregistré.
// Quiz : jamais de réponse côté navigateur (table serveur seul) ; évaluations « brouillon » jusqu'à validation fondatrice.
import React, { useEffect, useMemo, useState } from "react";
import { sbSelect, sbInsert } from "../events/eventsAtelierLib";
import { PROGRAMMES_REFERENCE, SEUILS_PROPOSES, progression, planifier, actionDepuisLecon, etatLecon, normaliserPreferences, PREFERENCES_DEFAUT, JOURS, SABBAT, type EvaluationLue, type PreferencesPlanning } from "./regles";

const CLE_PREFS = "bellaia_academy_planning_prefs"; // préférences enregistrées sur CET appareil seulement
const lirePrefs = (): PreferencesPlanning => { try { return normaliserPreferences(JSON.parse(localStorage.getItem(CLE_PREFS) || "null") || PREFERENCES_DEFAUT); } catch { return normaliserPreferences(PREFERENCES_DEFAUT); } };
const ecrirePrefs = (p: PreferencesPlanning) => { try { localStorage.setItem(CLE_PREFS, JSON.stringify(p)); return true; } catch { return false; } };

type Lecon = { id: string; programme_id: string; code: string; titre: string; ordre: number; duree_min: number | null };
const LIB_SOURCE = { declare: "Déclaré", support_manquant: "Support manquant", verifie: "Vérifié" } as const;
const LIB_ETAT = { a_faire: "À faire", en_cours: "En cours", a_valider: "À valider", acquise: "Acquise", a_reprendre: "À reprendre" } as const;

export default function AcademyEspace() {
  const [etat, setEtat] = useState<"chargement" | "absente" | "ok" | "erreur">("chargement");
  const [lecons, setLecons] = useState<Lecon[]>([]); const [evals, setEvals] = useState<EvaluationLue[]>([]);
  const [msg, setMsg] = useState("");
  const [prefs, setPrefs] = useState<PreferencesPlanning>(PREFERENCES_DEFAUT); const [reglages, setReglages] = useState(false);
  const [accepte, setAccepte] = useState<Record<string, boolean>>({});
  const [nouvelle, setNouvelle] = useState({ jour: 1, minutes: 30, libelle: "" }); const [dateIndispo, setDateIndispo] = useState("");
  useEffect(() => { setPrefs(lirePrefs()); }, []);
  const majPrefs = (p: Partial<PreferencesPlanning>) => { const n = normaliserPreferences({ ...prefs, ...p }); setPrefs(n); if (!ecrirePrefs(n)) setMsg("Préférences appliquées pour cette visite seulement (enregistrement impossible sur cet appareil)."); };
  useEffect(() => { let fin = false; (async () => {
    try {
      const [l, e] = await Promise.all([sbSelect<Lecon>("academy_lecons", "select=id,programme_id,code,titre,ordre,duree_min&order=programme_id,ordre"), sbSelect<EvaluationLue>("academy_evaluations", "select=lecon_id,nature,score,sur,statut")]);
      if (!fin) { setLecons(l); setEvals(e); setEtat("ok"); }
    } catch (x: any) { if (!fin) setEtat(/does not exist|42P01|404|schema cache/i.test(String(x?.message || x)) ? "absente" : "erreur"); }
  })(); return () => { fin = true; }; }, []);

  const prog = useMemo(() => progression(lecons, evals), [lecons, evals]);
  const plan = useMemo(() => planifier((etat === "ok" ? lecons : []).filter(l => etatLecon(l.id, evals) !== "acquise").slice(0, 6), new Date(), prefs), [lecons, evals, etat, prefs]);
  const proposer = async (l: Lecon) => {
    try { await sbInsert("academy_actions", [actionDepuisLecon(l)], "return=minimal"); setMsg(`Action proposée pour « ${l.titre} » (à accepter dans votre liste).`); }
    catch { setMsg("Action non enregistrée (droits ou réseau). Rien n'a été créé."); }
  };

  // Accord explicite, séance par séance : seule une pression sur « Ajouter à mon planning » enregistre (espace confidentiel).
  const accepter = async (sx: { lecon_id: string; titre: string; prevu_le: string; duree_min: number }) => {
    try { await sbInsert("academy_planning", [{ lecon_id: sx.lecon_id, titre: sx.titre, prevu_le: sx.prevu_le, duree_min: sx.duree_min }], "return=minimal"); setAccepte(a => ({ ...a, [sx.lecon_id]: true })); setMsg(`Séance du ${sx.prevu_le} ajoutée à votre planning Academy.`); }
    catch { setMsg("Séance non enregistrée (droits ou réseau). Rien n'a été ajouté."); }
  };
  const resumePrefs = `${prefs.minutesParJour} min au plus par jour · samedi (sabbat) libre${prefs.joursLibres.filter(j => j !== SABBAT).length ? " · libres aussi : " + prefs.joursLibres.filter(j => j !== SABBAT).map(j => JOURS[j]).join(", ") : ""}${prefs.obligations.length ? ` · ${prefs.obligations.length} obligation(s)` : ""}${prefs.datesIndisponibles.length ? ` · ${prefs.datesIndisponibles.length} date(s) indisponible(s)` : ""}`;
  const champ: React.CSSProperties = { minHeight: 40, borderRadius: 10, padding: "0 8px", fontSize: 16 };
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
      <div data-test="academy-planning" style={carte}>
        <div data-test="academy-planning-resume" style={{ fontSize: 12.5, opacity: .8, marginBottom: 8 }}>{resumePrefs}</div>
        {plan.length ? plan.map(sx => <div key={sx.lecon_id} data-test="academy-seance" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", padding: "4px 0" }}>
          <span style={{ flex: "1 1 180px" }}>{sx.prevu_le} ({JOURS[new Date(sx.prevu_le + "T00:00:00Z").getUTCDay()]}) · {sx.titre} · {sx.duree_min} min</span>
          {accepte[sx.lecon_id] ? <span data-test="academy-seance-ajoutee" style={{ fontSize: 12.5 }}>Ajoutée</span> : <button data-test="academy-seance-ajouter" onClick={() => accepter(sx)} style={{ minHeight: 40, borderRadius: 999, padding: "0 12px" }}>Ajouter à mon planning</button>}
        </div>) : <div data-test="academy-planning-vide">Aucune séance proposée (aucune leçon à planifier ou aucun jour disponible).</div>}
        <div style={{ fontSize: 12, opacity: .7, marginTop: 6 }}>Propositions seulement : rien n'est ajouté à votre agenda sans votre accord, séance par séance. Le samedi (sabbat) n'est jamais proposé.</div>
        <button data-test="academy-reglages-ouvrir" onClick={() => setReglages(v => !v)} aria-expanded={reglages} style={{ minHeight: 44, borderRadius: 999, padding: "0 14px", marginTop: 8 }}>{reglages ? "Fermer mes disponibilités" : "Mes disponibilités"}</button>
        {reglages && <div data-test="academy-reglages" style={{ marginTop: 10, display: "grid", gap: 10 }}>
          <label>Minutes d'étude au plus par jour{" "}
            <select data-test="academy-pref-minutes" value={prefs.minutesParJour} onChange={e => majPrefs({ minutesParJour: +e.target.value })} style={champ}>{[10, 15, 20, 30, 45, 60, 90, 120].map(m => <option key={m} value={m}>{m} min</option>)}</select></label>
          <div><div style={{ fontSize: 13, marginBottom: 4 }}>Jours sans étude</div><div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {JOURS.map((j, i) => <label key={j} style={{ display: "flex", gap: 4, alignItems: "center", minHeight: 36 }}><input type="checkbox" data-test={`academy-pref-jour-${i}`} checked={prefs.joursLibres.includes(i)} disabled={i === SABBAT} onChange={e => majPrefs({ joursLibres: e.target.checked ? [...prefs.joursLibres, i] : prefs.joursLibres.filter(x => x !== i) })} />{j}{i === SABBAT ? " (sabbat)" : ""}</label>)}
          </div></div>
          <div><div style={{ fontSize: 13, marginBottom: 4 }}>Obligations familiales et professionnelles (chaque semaine)</div>
            {prefs.obligations.map((o, k) => <div key={k} data-test="academy-pref-obligation" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", fontSize: 13 }}>{JOURS[o.jour]} · {o.libelle} · {o.minutes} min retirées<button onClick={() => majPrefs({ obligations: prefs.obligations.filter((_, x) => x !== k) })} style={{ minHeight: 36, borderRadius: 999 }}>Retirer</button></div>)}
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 4 }}>
              <select data-test="academy-obl-jour" value={nouvelle.jour} onChange={e => setNouvelle({ ...nouvelle, jour: +e.target.value })} style={champ}>{JOURS.map((j, i) => <option key={j} value={i}>{j}</option>)}</select>
              <input data-test="academy-obl-libelle" placeholder="Ex. école des enfants" value={nouvelle.libelle} onChange={e => setNouvelle({ ...nouvelle, libelle: e.target.value })} style={{ ...champ, flex: "1 1 140px" }} />
              <select data-test="academy-obl-minutes" value={nouvelle.minutes} onChange={e => setNouvelle({ ...nouvelle, minutes: +e.target.value })} style={champ}>{[15, 30, 60, 120, 1440].map(m => <option key={m} value={m}>{m === 1440 ? "toute la journée" : `${m} min`}</option>)}</select>
              <button data-test="academy-obl-ajouter" disabled={!nouvelle.libelle.trim()} onClick={() => { majPrefs({ obligations: [...prefs.obligations, nouvelle] }); setNouvelle({ ...nouvelle, libelle: "" }); }} style={{ minHeight: 40, borderRadius: 999, padding: "0 12px" }}>Ajouter</button>
            </div></div>
          <div><div style={{ fontSize: 13, marginBottom: 4 }}>Dates indisponibles</div>
            {prefs.datesIndisponibles.map(d => <span key={d} style={{ display: "inline-flex", gap: 4, alignItems: "center", marginRight: 8, fontSize: 13 }}>{d}<button aria-label={`Retirer ${d}`} onClick={() => majPrefs({ datesIndisponibles: prefs.datesIndisponibles.filter(x => x !== d) })} style={{ minHeight: 32, borderRadius: 999 }}>×</button></span>)}
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 4 }}><input type="date" data-test="academy-date-indispo" value={dateIndispo} onChange={e => setDateIndispo(e.target.value)} style={champ} /><button data-test="academy-date-ajouter" disabled={!dateIndispo} onClick={() => { majPrefs({ datesIndisponibles: [...prefs.datesIndisponibles, dateIndispo] }); setDateIndispo(""); }} style={{ minHeight: 40, borderRadius: 999, padding: "0 12px" }}>Ajouter</button></div></div>
          <div style={{ fontSize: 12, opacity: .7 }}>Enregistré sur cet appareil uniquement. Ces réglages servent seulement à proposer des séances.</div>
        </div>}
      </div>
    </>}
    <div data-test="academy-seuils" style={{ ...carte, fontSize: 12.5 }}>Seuils de réussite proposés (à valider) : quiz {SEUILS_PROPOSES.quiz.score}/{SEUILS_PROPOSES.quiz.sur}, pratique {SEUILS_PROPOSES.pratique.score}/{SEUILS_PROPOSES.pratique.sur}.</div>
  </div>;
}
