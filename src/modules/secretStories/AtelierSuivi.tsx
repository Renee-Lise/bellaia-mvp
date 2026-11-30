"use client";
// ═══════════════════════════════════════════════════════════
// Writing Studio — suivi d'un ouvrage : continuité (alertes → arbitrages), avancement réel (preuves), versions de chapitre.
// Règles : bibliotheque/synchro.ts (testées). Aucune IA, aucune dépense, aucun texte privé dans le code.
// ═══════════════════════════════════════════════════════════
import React, { useEffect, useMemo, useState } from "react";
import { MARQUES } from "../../design/marques";
import { Surface, Titre, Puce, Bouton } from "../../design/composants";
import { sbSelect, sbInsert } from "../events/eventsAtelierLib";
import { controlerContinuite, avancementReel, historique, comparerVersions, restauration, type Alerte, type Version } from "../bibliotheque/synchro";
import { ajouterArbitrageLocal } from "./ArbitragesStudio";
import { studio, type Chapitre } from "./secretStoriesLib";

const m = MARQUES.BSH;
const uid = () => (globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`);
export const lieuxDe = (memoire: any): string[] => String(memoire?.lieux || "").split(/[\n,;]+/).map(s => s.trim()).filter(Boolean);

export function ContinuiteStudio({ oeuvre, chapitres, pers, chrono, simul, onArbitrage }: { oeuvre: any; chapitres: Chapitre[]; pers: any[]; chrono: any[]; simul: boolean; onArbitrage: () => void }) {
  const alertes = useMemo(() => controlerContinuite({ chapitres: chapitres.map(c => ({ id: c.id, ordre: c.ordre, texte: c.texte })), personnages: pers, chronologie: chrono, lieux: lieuxDe(oeuvre.memoire) }), [chapitres, pers, chrono, oeuvre.memoire]);
  const [msg, setMsg] = useState("");
  const ouvrir = async (a: Alerte) => {
    const arb = { id: uid(), oeuvre_id: oeuvre.id, sujet: a.arbitrage.sujet, contexte: a.message, statut: "ouvert" as const, options: a.arbitrage.options, historique: [], priorite: a.gravite === "attention" ? 1 : 2 };
    if (simul) { ajouterArbitrageLocal(arb); onArbitrage(); return; }
    try { const { historique: _h, ...sans } = arb; await sbInsert("ss_arbitrages", sans); onArbitrage(); }
    catch { ajouterArbitrageLocal(arb); setMsg("Base des arbitrages indisponible (0152) : arbitrage gardé sur cet appareil."); onArbitrage(); }
  };
  return <div data-test="ss-continuite" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    <Surface m={m}>
      <Titre m={m} sur="Cohérence" niveau={3}>Contrôles de continuité</Titre>
      <div data-test="ss-cont-resume" style={{ fontSize: 13, color: m.doux }}>{alertes.length ? `${alertes.length} point(s) à vérifier` : "Aucune incohérence détectée."} · {chapitres.length} chapitre(s), {pers.length} personnage(s), {chrono.length} événement(s), {lieuxDe(oeuvre.memoire).length} lieu(x).</div>
      <div style={{ fontSize: 11.5, color: m.doux, marginTop: 6 }}>Contrôles automatiques sans IA : noms propres répétés sans fiche, ordre de la chronologie, références supprimées, lieux inconnus, dates avant naissance. Rien n'est corrigé automatiquement.</div>
    </Surface>
    {alertes.map((a, i) => <Surface key={i} m={m}>
      <div data-test="ss-alerte" data-type={a.type} style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start" }}>
        <div style={{ fontSize: 13.5, lineHeight: 1.4, minWidth: 0, overflowWrap: "anywhere" }}>{a.message}</div>
        <Puce m={m} ton={a.gravite === "attention" ? "alerte" : "neutre"}>{a.gravite === "attention" ? "Attention" : "À vérifier"}</Puce>
      </div>
      <Bouton m={m} variante="contour" style={{ marginTop: 8 }} onClick={() => ouvrir(a)}><span data-test="ss-alerte-arbitrer">Ouvrir un arbitrage</span></Bouton>
    </Surface>)}
    {msg && <div role="status" style={{ fontSize: 13, color: m.accent }}>{msg}</div>}
  </div>;
}

export function AvancementStudio({ oeuvre, chapitres, cible, simul }: { oeuvre: any; chapitres: Chapitre[]; cible: number; simul: boolean }) {
  const [fichiers, setFichiers] = useState<any[]>([]);
  useEffect(() => { if (!simul) sbSelect<any>("ss_fichiers", `oeuvre_id=eq.${oeuvre.id}&select=type_fichier,statut`).then(setFichiers).catch(() => setFichiers([])); }, [oeuvre.id, simul]);
  const mots = chapitres.reduce((s, c) => s + ((c.texte || "").trim().match(/\S+/g) || []).length, 0);
  const r = avancementReel({ mots, objectif: cible, chapitres, fichiers, couverture: !!oeuvre.couverture_chemin, couverture_validee: !!oeuvre.couverture_validee, duree_audio_s: oeuvre.duree_audio_s, publie: oeuvre.statut === "publie" });
  return <div data-test="ss-avancement"><Surface m={m}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}><Titre m={m} sur="Avancement réel" niveau={3}>{r.pourcent} %</Titre><span style={{ fontSize: 11.5, color: m.doux }}>calculé, jamais déclaré</span></div>
    {r.etapes.map(e => <div key={e.cle} style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 48px", gap: 8, padding: "6px 0", borderTop: `1px solid ${m.ligne}`, fontSize: 13 }}>
      <div style={{ minWidth: 0 }}><b>{e.libelle}</b><div style={{ fontSize: 11.5, color: m.doux, overflowWrap: "anywhere" }}>{e.preuve}</div></div>
      <div style={{ textAlign: "right", fontWeight: 800, color: e.valeur >= 1 ? m.accent : m.texte }}>{Math.round(e.valeur * 100)} %</div>
    </div>)}
  </Surface></div>;
}

export function VersionsChapitre({ c, simul, onRestaurer }: { c: Chapitre; simul: boolean; onRestaurer: (p: { texte: string; titre?: string | null }) => Promise<boolean> }) {
  const [anciennes, setAnciennes] = useState<Version[] | null>(null);
  const [choix, setChoix] = useState<number | null>(null); const [msg, setMsg] = useState("");
  useEffect(() => {
    if (simul) { setAnciennes([]); return; }
    sbSelect<Version>("ss_chapitres_versions", `chapitre_id=eq.${c.id}&select=id,version,titre,texte,source,created_at&order=version.desc`).then(setAnciennes).catch(() => setAnciennes(null));
  }, [c.id, c.version, simul]);
  const h = anciennes ? historique({ version: c.version, titre: c.titre, texte: c.texte, updated_at: (c as any).updated_at }, anciennes) : [];
  const sel = h.find(v => v.version === choix) || null;
  const cmp = sel ? comparerVersions(sel, { version: c.version, texte: c.texte }) : null;
  return <Surface m={m}>
    <Titre m={m} sur="Historique" niveau={3}>Versions du chapitre</Titre>
    {simul ? <div data-test="ss-versions-simul" style={{ fontSize: 12.5, color: m.doux }}>Simulation : les versions sont conservées par la base (chaque modification archive la précédente) une fois Secret Stories activé.</div>
      : anciennes === null ? <div style={{ fontSize: 12.5, color: m.doux }}>Historique indisponible pour le moment (réseau ou base non activée) : aucune version n'est perdue.</div>
      : <div data-test="ss-versions" style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {h.map(v => <button key={v.version} data-test={`ss-version-${v.version}`} onClick={() => setChoix(v.courante ? null : v.version)} style={{ minHeight: 44, padding: "6px 10px", borderRadius: 10, border: `1px solid ${choix === v.version ? m.accent : m.ligne}`, background: "transparent", color: m.texte, fontFamily: m.sans, fontSize: 12.5 }}>v{v.version}{v.courante ? " (actuelle)" : ""}{v.source ? ` · ${v.source}` : ""}</button>)}
      </div>}
    {sel && cmp && <>
      <div data-test="ss-version-stats" style={{ fontSize: 12, color: m.doux, marginTop: 8 }}>v{sel.version} → actuelle : {cmp.stats.similarite} % de texte commun · {cmp.stats.retires} mot(s) retiré(s) · {cmp.stats.ajoutes} ajouté(s)</div>
      <div style={{ fontFamily: m.serif, fontSize: 14.5, lineHeight: 1.6, whiteSpace: "pre-wrap", overflowWrap: "anywhere", maxHeight: 260, overflowY: "auto", padding: 10, borderRadius: 10, background: m.surface2, marginTop: 6 }}>
        {cmp.segments.map((s, i) => <span key={i} style={s.type === "retire" ? { background: "rgba(248,113,113,0.25)", textDecoration: "line-through" } : s.type === "ajoute" ? { background: "rgba(74,222,128,0.25)" } : undefined}>{s.texte}</span>)}
      </div>
      <Bouton m={m} variante="contour" style={{ marginTop: 8 }} onClick={async () => {
        const r = restauration(sel, { version: c.version, texte: c.texte }); if (r.ok === false) { setMsg(r.raison); return; }
        if (!window.confirm(`Restaurer la version ${sel.version} ? Le texte actuel est conservé comme version ${c.version}.`)) return;
        setMsg((await onRestaurer(r.patch)) ? `Version ${sel.version} restaurée comme nouvelle version ; l'ancienne reste dans l'historique.` : "Restauration refusée (réseau ou droits).");
        setChoix(null);
      }}><span data-test="ss-version-restaurer">Restaurer cette version</span></Bouton>
    </>}
    {msg && <div role="status" style={{ fontSize: 12.5, color: m.accent, marginTop: 6 }}>{msg}</div>}
  </Surface>;
}
export { studio };
