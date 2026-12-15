// CRM : actions depuis la fiche cliente (actions en attente, message, rendez-vous, fidélité). Règles : ./actionsFiche.ts
// Tests : tests/unit/t_actions_fiche.js, tests/iphone/t_crm_360.js
"use client";
import React, { useEffect, useRef, useState } from "react";
import type { DemandeFiche } from "./voixFiche";
import { sbInsert } from "../events/eventsAtelierLib";
import type { Vue360 } from "./fiche360";
import { actionsEnAttente, modelesDisponibles, texteMessage, lienWhatsApp, lienMail, brouillonRdv, nomComplet, LIBELLE_MODELE, type CleModele, type FicheMin } from "./actionsFiche";

const SA = "system-ui, -apple-system, sans-serif";
const champ: React.CSSProperties = { background: "#1f1b27", border: "1px solid rgba(255,255,255,0.24)", borderRadius: 10, padding: "10px 12px", color: "#fff", fontSize: 16, fontFamily: SA, width: "100%", minWidth: 0, boxSizing: "border-box", minHeight: 44, colorScheme: "dark" } as React.CSSProperties;
const bouton = (fort = false): React.CSSProperties => ({ minHeight: 44, padding: "8px 12px", borderRadius: 10, border: `1px solid ${fort ? "rgba(201,169,110,0.6)" : "rgba(255,255,255,0.18)"}`, background: fort ? "rgba(201,169,110,0.16)" : "transparent", color: "#f5f0e8", fontSize: 13.5, fontWeight: 700, fontFamily: SA, cursor: "pointer" });
const bloc: React.CSSProperties = { background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, padding: 12, display: "flex", flexDirection: "column", gap: 8 };
const POLES = [["", "Pôle (facultatif)"], ["FOOD", "Bella'Food"], ["EVENTS", "Événements"], ["BSH", "BSH"], ["ODYSSEE", "Odyssée"], ["GENERAL", "Général"]];

type Props = { fiche: FicheMin; vue: Vue360 | null; onOnglet?: (o: string) => void; onDocuments?: () => void; onRdvCree?: () => void; initial?: DemandeFiche | null };

export default function ActionsFiche({ fiche, vue, onOnglet, onDocuments, onRdvCree, initial }: Props) {
  const maintenant = new Date();
  const actions = actionsEnAttente(fiche, vue, maintenant);
  const modeles = modelesDisponibles(vue, maintenant);
  // Préparation demandée à la voix : préremplie ici, jamais envoyée ni enregistrée sans un geste de la fondatrice.
  const modeleVoix = initial?.action === "message" ? initial.modele || null : null;
  const [modele, setModele] = useState<CleModele | null>(modeleVoix);
  const [texte, setTexte] = useState(() => modeleVoix ? texteMessage(modeleVoix, fiche, vue, maintenant) : "");
  const [msg, setMsg] = useState("");
  const [rdv, setRdv] = useState<{ date: string; heure: string; duree_min: number; objet: string; lieu: string; pole: string } | null>(initial?.action === "rdv" && initial.rdv ? { ...initial.rdv } : null);
  const [voix, setVoix] = useState(!!initial && initial.action !== "fiche");
  const refMsg = useRef<HTMLElement>(null), refRdv = useRef<HTMLElement>(null);
  useEffect(() => { const el = initial?.action === "message" ? refMsg.current : initial?.action === "rdv" ? refRdv.current : null; try { el?.scrollIntoView({ block: "start" }); } catch { /* rien */ } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [erreursRdv, setErreursRdv] = useState<string[]>([]);
  const choisir = (m: CleModele) => { setModele(m); setTexte(texteMessage(m, fiche, vue, maintenant)); setMsg(""); };
  const copier = async () => { try { await navigator.clipboard.writeText(texte); setMsg("✅ Message copié : collez-le dans WhatsApp, SMS ou Mail."); } catch { setMsg("⚠️ Copie impossible ici : sélectionnez le texte ci-dessus."); } };
  const wa = lienWhatsApp(fiche.whatsapp || fiche.telephone, texte); const mail = lienMail(fiche.email, modele ? LIBELLE_MODELE[modele] : "Bella’Studio", texte);
  const enregistrerRdv = async () => {
    if (!rdv) return;
    let fondatrice = ""; try { fondatrice = JSON.parse(localStorage.getItem("bellaia_user") || "{}").id || ""; } catch { /* rien */ }
    const b = brouillonRdv(fiche, rdv, new Date(), fondatrice);
    if (b.ok === false) { setErreursRdv((b as any).erreurs); return; }
    const ligne = (b as any).ligne;
    // Création effective : confirmation explicite obligatoire (GO du 15/12/2026). Refus = rien n'est écrit.
    const quand = new Date(ligne.date_debut).toLocaleString("fr-FR", { timeZone: "America/Cayenne", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
    if (!window.confirm(`Créer ce rendez-vous dans le calendrier ?\n\n${ligne.titre}\n${quand} (heure de Cayenne)${ligne.lieu ? `\n${ligne.lieu}` : ""}\n\nAucun message ne sera envoyé.`)) { setMsg("Rendez-vous non créé : rien n'a été enregistré."); return; }
    try { await sbInsert("calendar_events", ligne); setRdv(null); setErreursRdv([]); setMsg(`✅ Rendez-vous enregistré dans le calendrier : ${ligne.titre}.`); onRdvCree?.(); }
    catch (e: any) { setErreursRdv([`Enregistrement impossible (${e?.message || e}). Rien n'a été créé.`]); }
  };
  const agir = (a: (typeof actions)[number]) => {
    if (a.cible.type === "message") choisir(a.cible.modele);
    else if (a.cible.type === "onglet") onOnglet?.(a.cible.onglet);
    else onDocuments?.();
  };
  return (
    <div data-test="actions-fiche" style={{ display: "flex", flexDirection: "column", gap: 10, fontFamily: SA, color: "#f5f0e8" }}>
      {voix && <div data-test="voix-prepare" style={{ ...bloc, borderColor: "rgba(201,169,110,0.5)", background: "rgba(201,169,110,0.1)", fontSize: 13 }}>
        🎙 Préparé à la voix pour {nomComplet(fiche) || "cette fiche"} : {initial?.action === "message" ? (modeleVoix ? "relisez le message ci-dessous, puis copiez-le ou ouvrez WhatsApp ou Mail." : "choisissez le modèle de message.") : `vérifiez le rendez-vous${initial?.manquants?.length ? ` (à compléter : ${initial.manquants.join(", ")})` : ""}, puis enregistrez-le.`} Rien n'a été envoyé ni enregistré.
        <button onClick={() => setVoix(false)} style={{ ...bouton(), alignSelf: "flex-start" }}>Compris</button>
      </div>}
      <section data-test="actions-en-attente" style={bloc}>
        <div style={{ fontSize: 12.5, fontWeight: 700, color: "#c9a96e" }}>Actions en attente ({actions.length})</div>
        {actions.length === 0 && <div style={{ fontSize: 13, color: "rgba(245,240,232,0.7)" }}>Rien en attente pour {nomComplet(fiche) || "cette fiche"} dans les données lues.</div>}
        {actions.map(a => (
          <button key={a.cle} data-test="action-attente" data-cle={a.cle} onClick={() => agir(a)} style={{ ...bouton(a.priorite === "haute"), textAlign: "left", display: "flex", flexDirection: "column", gap: 2 }}>
            <span>{a.priorite === "haute" ? "⚠️ " : ""}{a.libelle}</span><span style={{ fontWeight: 400, fontSize: 12, color: "rgba(245,240,232,0.7)" }}>{a.detail}</span>
          </button>))}
      </section>

      <section ref={refMsg as any} data-test="message-fiche" style={bloc}>
        <div style={{ fontSize: 12.5, fontWeight: 700, color: "#c9a96e" }}>Préparer un message</div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{modeles.map(m => <button key={m} data-test={`modele-${m}`} onClick={() => choisir(m)} style={bouton(modele === m)}>{LIBELLE_MODELE[m]}</button>)}</div>
        {modele && <>
          <textarea data-test="message-texte" value={texte} onChange={e => setTexte(e.target.value)} style={{ ...champ, minHeight: 150, lineHeight: 1.45 }} />
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button data-test="message-copier" onClick={copier} style={bouton(true)}>📋 Copier</button>
            {wa ? <a data-test="message-whatsapp" href={wa} target="_blank" rel="noopener" style={{ ...bouton(), textDecoration: "none", display: "inline-flex", alignItems: "center" }}>💬 WhatsApp (texte)</a> : <span style={{ fontSize: 12, color: "rgba(245,240,232,0.6)", alignSelf: "center" }}>WhatsApp : numéro absent ou invalide</span>}
            {mail ? <a data-test="message-mail" href={mail} style={{ ...bouton(), textDecoration: "none", display: "inline-flex", alignItems: "center" }}>✉️ Mail</a> : <span style={{ fontSize: 12, color: "rgba(245,240,232,0.6)", alignSelf: "center" }}>Mail : adresse absente</span>}
          </div>
          <div style={{ fontSize: 11.5, color: "rgba(245,240,232,0.6)" }}>Rien n'est envoyé automatiquement : l'envoi se fait depuis WhatsApp ou Mail. Messages commerciaux : après le registre des consentements (0175).</div>
        </>}
      </section>

      <section ref={refRdv as any} data-test="rdv-fiche" style={bloc}>
        <div style={{ fontSize: 12.5, fontWeight: 700, color: "#c9a96e" }}>Rendez-vous</div>
        {!rdv ? <button data-test="rdv-programmer" onClick={() => setRdv({ date: "", heure: "", duree_min: 60, objet: "", lieu: "", pole: "" })} style={{ ...bouton(true), alignSelf: "flex-start" }}>📅 Programmer un rendez-vous</button> : <>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 8 }}>
            <input data-test="rdv-date" type="date" style={champ} value={rdv.date} onChange={e => setRdv({ ...rdv, date: e.target.value })} aria-label="Date" />
            <input data-test="rdv-heure" type="time" style={champ} value={rdv.heure} onChange={e => setRdv({ ...rdv, heure: e.target.value })} aria-label="Heure" />
          </div>
          <input data-test="rdv-objet" style={champ} placeholder="Objet (ex. essayage, dégustation, atelier)" value={rdv.objet} onChange={e => setRdv({ ...rdv, objet: e.target.value })} />
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 8 }}>
            <input data-test="rdv-lieu" style={champ} placeholder="Lieu" value={rdv.lieu} onChange={e => setRdv({ ...rdv, lieu: e.target.value })} />
            <select data-test="rdv-duree" style={champ} value={rdv.duree_min} onChange={e => setRdv({ ...rdv, duree_min: Number(e.target.value) })}>{[30, 45, 60, 90, 120, 180].map(d => <option key={d} value={d}>{d} min</option>)}</select>
          </div>
          <select data-test="rdv-pole" style={champ} value={rdv.pole} onChange={e => setRdv({ ...rdv, pole: e.target.value })}>{POLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          {erreursRdv.length > 0 && <div data-test="rdv-erreurs" style={{ fontSize: 12.5, color: "#f87171" }}>{erreursRdv.join(" ")}</div>}
          <div style={{ display: "flex", gap: 6 }}><button data-test="rdv-enregistrer" onClick={enregistrerRdv} style={bouton(true)}>Enregistrer dans le calendrier</button><button onClick={() => { setRdv(null); setErreursRdv([]); }} style={bouton()}>Annuler</button></div>
          <div style={{ fontSize: 11.5, color: "rgba(245,240,232,0.6)" }}>Heure de Cayenne. Aucun message n'est envoyé ; utilisez « Confirmation de rendez-vous » ensuite.</div>
        </>}
      </section>

      <section data-test="fidelite-fiche" style={bloc}>
        <div style={{ fontSize: 12.5, fontWeight: 700, color: "#c9a96e" }}>Fidélité</div>
        <div style={{ fontSize: 13, color: "rgba(245,240,232,0.75)" }}>Programme de fidélité pas encore activé en base : aucun point n'est enregistré. Rien n'est affiché plutôt qu'un solde inventé.</div>
      </section>
      {msg && <div data-test="actions-message" style={{ fontSize: 13, color: msg.startsWith("⚠️") ? "#f87171" : "#4ade80" }}>{msg}</div>}
    </div>
  );
}
