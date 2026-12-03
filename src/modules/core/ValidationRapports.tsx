"use client";
// ═══════════════════════════════════════════════════════════
// Bellaïa Core — validation des rapprochements « rapport de développement → actions » (espace fondatrice).
// 1. La fondatrice colle un rapport ; 2. Core propose (déterministe, rapprochement.ts) ; 3. elle accepte, rejette
// ou clôture chaque proposition. RIEN n'est modifié sans son geste. Les compteurs sont recalculés après chaque décision
// et le badge du menu est prévenu (événement « bellaia:actions-maj »).
// Avant la migration 0150 : les décisions sont inscrites dans l'historique de l'action (étape de livraison absente).
// Coupure réseau : dernières actions connues affichées, datées ; jamais « 0 ».
// ═══════════════════════════════════════════════════════════
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { sbSelect, sbUpdate, sbInsert } from "../events/eventsAtelierLib";
import { compterActions } from "../../lib/actionsRequises";
import { correctif, extraire, rapprocher, rapprocherAuto, regrouper, lienPreuve, acceptable, type Decision, type Proposition, type RapportBranche } from "./rapprochement";

const C = { carte: "rgba(255,255,255,0.05)", ligne: "rgba(255,255,255,0.12)", texte: "#f1ece0", doux: "rgba(241,236,224,0.65)", or: "#c9a96e", ok: "#4ade80", orange: "#fb923c", rouge: "#f87171", bleu: "#60a5fa" };
const SA = "system-ui, -apple-system, sans-serif";
const btn = (a = false, c = C.or): React.CSSProperties => ({ minHeight: 44, padding: "8px 12px", borderRadius: 10, border: `1px solid ${a ? c : C.ligne}`, background: a ? `${c}22` : C.carte, color: a ? c : C.texte, fontWeight: 700, fontSize: 13, fontFamily: SA, cursor: "pointer" });
const carte: React.CSSProperties = { background: C.carte, border: `1px solid ${C.ligne}`, borderRadius: 14, padding: 14 };
const CONFIANCE: Record<string, [string, string]> = { su: ["Su (preuve dans le rapport)", C.ok], suppose: ["Supposé (mots communs)", C.orange], a_verifier: ["À vérifier (contradiction)", C.rouge] };
const ETAPES: Record<string, string> = { cahier_des_charges: "Cahier des charges", developpe: "Développé", teste: "Testé", valide: "Validé", deploye: "Déployé", operationnel: "Opérationnel" };
const CLE_CACHE = "bellaia_core_actions_cache";

type Action = { id: string; cle: string | null; titre: string; statut: string; priorite?: number | null; date_limite?: string | null; identifiant?: string | null; etape_livraison?: any; preuves?: any[]; historique?: any[] };

export default function ValidationRapports({ userId = null }: { userId?: string | null }) {
  const [actions, setActions] = useState<Action[] | null>(null);
  const [horsLigne, setHorsLigne] = useState<string | null>(null);
  const [texte, setTexte] = useState("");
  const [props, setProps] = useState<Proposition[] | null>(null);
  const [decides, setDecides] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState(""); const [occupe, setOccupe] = useState("");
  const [branche] = useState<RapportBranche | null>(null);
  // L'ancien relevé statique et public (30/11) est retiré : la synchronisation sécurisée le remplacera (lecture après connexion).

  const charger = useCallback(async () => {
    try {
      const a = await sbSelect<Action>("bellaia_actions", "select=*&order=priorite.asc");
      setActions(a); setHorsLigne(null);
      try { localStorage.setItem(CLE_CACHE, JSON.stringify({ le: new Date().toISOString(), a })); } catch { /* stockage indisponible */ }
    } catch {
      let cache: any = null; try { cache = JSON.parse(localStorage.getItem(CLE_CACHE) || "null"); } catch { /* rien */ }
      if (cache?.a) { setActions(cache.a); setHorsLigne(cache.le); } else { setActions(null); setHorsLigne("jamais"); }
    }
  }, []);
  useEffect(() => { charger(); }, [charger]);

  const schema0150 = !!actions?.length && "etape_livraison" in (actions[0] as any);
  const comptes = useMemo(() => actions ? compterActions(actions as any) : null, [actions]);
  const ref = (a: Action) => a.identifiant || a.cle || a.id;

  const analyser = () => {
    if (!actions) return;
    const p = rapprocher(texte, actions.map(a => ({ identifiant: ref(a), titre: a.titre, cle: a.cle, etape_livraison: a.etape_livraison || null, statut: a.statut })));
    setProps(p); setDecides({}); setMsg(p.length ? "" : "Aucune action concernée par ce rapport.");
  };

  const analyserAuto = () => {
    if (!actions || !branche) return;
    const p = rapprocherAuto(branche, actions.map(a => ({ identifiant: ref(a), titre: a.titre, cle: a.cle, etape_livraison: a.etape_livraison || null, statut: a.statut })));
    setProps(p); setDecides({}); setMsg(p.length ? "" : "Aucune action concernée par les commits non déployés.");
  };
  const groupes = useMemo(() => props ? regrouper(props.filter(p => !decides[p.action])) : null, [props, decides]);
  const accepterSures = async () => {
    if (!groupes?.sures.length) return;
    if (typeof window !== "undefined" && !window.confirm(`Accepter les ${groupes.sures.length} proposition(s) sûre(s) ? Aucune action ne sera clôturée.`)) return;
    for (const p of groupes.sures) await decider(p, "accepter", true);
  };
  const decider = async (p: Proposition, d: Decision, sansQuestion = false) => {
    const a = actions?.find(x => ref(x) === p.action); if (!a) return;
    if (d === "cloturer" && !sansQuestion && typeof window !== "undefined" && !window.confirm(`Clôturer « ${a.titre} » ? L'action passera à « fait ».`)) return;
    const c = correctif(p, d, { schema0150, par: userId, maintenant: new Date().toISOString(), historique: a.historique || [], preuves: a.preuves || [], statut: a.statut });
    if (c.ok === false) { setMsg(`❌ ${c.raison}`); return; }
    setOccupe(p.action); setMsg("");
    try {
      await sbUpdate("bellaia_actions", a.id, c.patch);
      setDecides(x => ({ ...x, [p.action]: d }));
      setMsg(`✅ ${d === "rejeter" ? "Proposition rejetée (notée dans l'historique)" : d === "cloturer" ? "Action clôturée" : schema0150 ? "Étape mise à jour" : "Décision notée dans l'historique (étape à reporter après 0150)"}`);
      await charger();
      if (c.changeCompteur) try { window.dispatchEvent(new Event("bellaia:actions-maj")); } catch { /* sans fenêtre */ }
    } catch (e: any) { setMsg(`❌ Enregistrement impossible : ${e?.message || "réseau"}`); }
    setOccupe("");
  };

  const enregistrerRapport = async () => {
    if (!props) return;
    try {
      await sbInsert("bellaia_rapports", { titre: texte.split("\n")[0].slice(0, 120), texte, extraction: extraire(texte), rapprochements: props.map(p => ({ action: p.action, proposition: p.etape_proposee, confiance: p.confiance, decision: decides[p.action] || null })), statut: "analyse" }, "return=minimal");
      setMsg("✅ Rapport conservé dans Core.");
    } catch { setMsg("ℹ️ Conservation du rapport disponible après la migration 0150."); }
  };

  return (
    <div data-test="core-rapports" style={{ fontFamily: SA, color: C.texte, display: "flex", flexDirection: "column", gap: 10, maxWidth: 900 }}>
      <div style={{ fontSize: 12, color: C.doux }}>Bellaïa Core › <b style={{ color: C.texte }}>Rapports et tâches</b></div>
      <div style={{ ...carte, display: "flex", gap: 8, flexWrap: "wrap" }} data-test="core-compteurs">
        {comptes ? ([["À traiter", comptes.aTraiter], ["En cours", comptes.enCours], ["Urgentes", comptes.urgentes], ["Échues", comptes.echues]] as [string, number][]).map(([l, v]) =>
          <div key={l} style={{ flex: "1 1 120px", minWidth: 0 }}><div style={{ fontSize: 11, color: C.doux, textTransform: "uppercase" }}>{l}</div><div style={{ fontSize: 22, fontWeight: 900 }}>{v}</div></div>)
          : <div style={{ color: C.doux, fontSize: 13 }}>{horsLigne === "jamais" ? "Actions indisponibles (réseau) : aucun chiffre affiché." : "Chargement…"}</div>}
        {horsLigne && horsLigne !== "jamais" && <div data-test="core-hors-ligne" style={{ width: "100%", fontSize: 12, color: C.orange }}>Hors ligne : dernières données connues du {new Date(horsLigne).toLocaleString("fr-FR")}.</div>}
        {actions && !schema0150 && <div style={{ width: "100%", fontSize: 12, color: C.doux }}>Étape de livraison et preuves : disponibles après la migration 0150. En attendant, chaque décision est notée dans l'historique de l'action.</div>}
      </div>
      <div style={{ ...carte, display: "flex", flexDirection: "column", gap: 8 }}>
        <b>Rapport de développement</b>
        <textarea data-test="core-texte" value={texte} onChange={e => setTexte(e.target.value)} rows={7} placeholder="Collez ici un rapport (FAIT / TESTS / COMMITS…)" style={{ background: "rgba(255,255,255,0.07)", border: `1px solid ${C.ligne}`, borderRadius: 10, padding: 10, color: "#fff", fontSize: 16, fontFamily: SA, width: "100%", boxSizing: "border-box" }} />
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button data-test="core-analyser" style={btn(true)} disabled={!texte.trim() || !actions} onClick={analyser}>🧭 Analyser le rapport</button>
          {props && props.length > 0 && <button data-test="core-conserver" style={btn()} onClick={enregistrerRapport}>💾 Conserver le rapport</button>}
        </div>
        {!branche && <div data-test="core-auto-indisponible" style={{ fontSize: 12, color: C.doux, borderTop: `1px solid ${C.ligne}`, paddingTop: 8 }}>Relevé automatique des développements : non synchronisé (l'ancien relevé du 30/11 était figé). Collez un rapport ci-dessus pour le rapprocher des actions.</div>}
        {branche && <div data-test="core-auto" style={{ borderTop: `1px solid ${C.ligne}`, paddingTop: 8, display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ fontSize: 13 }}>Rapprochement automatique : <b>{branche.commits.length}</b> commit(s) de développement non déployé(s) (production {branche.production}), relevé du {new Date(branche.genere_le).toLocaleString("fr-FR")}.</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button data-test="core-analyser-auto" style={btn(true, C.bleu)} disabled={!actions} onClick={analyserAuto}>⚙ Analyser automatiquement</button>
            {groupes && groupes.sures.length > 0 && <button data-test="core-accepter-sures" style={btn(true, C.ok)} disabled={!!occupe} onClick={accepterSures}>✔ Accepter les {groupes.sures.length} proposition(s) sûre(s)</button>}
          </div>
          {groupes && <div data-test="core-groupes" style={{ fontSize: 12, color: C.doux }}>{groupes.sures.length} sûre(s) · {groupes.aConfirmer.length} à confirmer une par une · {groupes.aVerifier.length} à vérifier (dont tout « déployé » non prouvé en production)</div>}
        </div>}
        <div style={{ fontSize: 12, color: C.doux }}>Aucune intelligence artificielle ni dépense : correspondances par identifiant, mots communs, commits et résultats de tests. « Déployé » n'est jamais retenu sans commit.</div>
      </div>
      {msg && <div role="status" style={{ fontSize: 13, color: msg.startsWith("❌") ? C.rouge : msg.startsWith("ℹ️") ? C.doux : C.ok, overflowWrap: "anywhere" }}>{msg}</div>}
      {props?.map(p => {
        const conf = CONFIANCE[p.confiance]; const rec = acceptable(p); const fait = decides[p.action];
        return (
          <div key={p.action} data-test={`core-prop-${p.action}`} style={{ ...carte, display: "flex", flexDirection: "column", gap: 6, opacity: fait ? 0.6 : 1 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              <b style={{ minWidth: 0, overflowWrap: "anywhere" }}>{p.action} · {p.titre}</b>
              <span style={{ fontSize: 12, fontWeight: 800, color: conf[1] }}>{conf[0]}</span>
            </div>
            <div style={{ fontSize: 13 }}>{ETAPES[p.etape_actuelle]} → <b>{ETAPES[p.etape_proposee]}</b></div>
            <div style={{ fontSize: 12, color: C.doux, overflowWrap: "anywhere" }}>Preuves : {p.preuves.map((x, i) => { const u = branche ? lienPreuve(branche.depot, x) : null; const l = `${x.type === "commit" ? "commit" : x.type === "test" ? "tests" : "déclaration"} ${x.ref}`; return <span key={i}>{i > 0 ? " · " : ""}{u ? <a href={u} target="_blank" rel="noreferrer" style={{ color: C.bleu }}>{l}</a> : l}</span>; })} — {p.raison}</div>
            <div style={{ fontSize: 12, color: C.doux, fontStyle: "italic", overflowWrap: "anywhere" }}>« {p.passage} »</div>
            {fait ? <div style={{ fontSize: 12, fontWeight: 800 }}>Décision : {fait === "accepter" ? "acceptée" : fait === "rejeter" ? "rejetée" : "clôturée"}</div> :
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <button data-test={`core-accepter-${p.action}`} style={btn(rec.ok, C.ok)} disabled={!rec.ok || !!occupe} title={rec.raison} onClick={() => decider(p, "accepter")}>✔ Accepter</button>
                <button data-test={`core-rejeter-${p.action}`} style={btn(false)} disabled={!!occupe} onClick={() => decider(p, "rejeter")}>✕ Rejeter</button>
                {rec.ok && ["deploye", "operationnel"].includes(p.etape_proposee) && <button data-test={`core-cloturer-${p.action}`} style={btn(true, C.bleu)} disabled={!!occupe} onClick={() => decider(p, "cloturer")}>✅ Clôturer l'action</button>}
                {!rec.ok && <span style={{ fontSize: 12, color: C.rouge, alignSelf: "center" }}>{rec.raison}</span>}
              </div>}
          </div>);
      })}
    </div>
  );
}
