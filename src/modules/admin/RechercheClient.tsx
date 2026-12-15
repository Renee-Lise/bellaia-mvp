// Recherche de clientes avec autocomplétion (fiches CRM et comptes clients) pour les documents administratifs.
// Route serveur : /api/admin/clients (fondatrice). Tests : tests/iphone/t_documents_clients.js
"use client";
import React, { useEffect, useRef, useState } from "react";
import { jeton } from "../events/eventsAtelierLib";
import type { Candidat, Coordonnees } from "./coordonneesClient";

export async function appelClients(corps: any): Promise<any> {
  const r = await fetch("/api/admin/clients", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${await jeton()}` }, body: JSON.stringify(corps) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `erreur ${r.status}`);
  return j;
}
export async function lireCoordonnees(client_crm?: string | null, profil_id?: string | null): Promise<{ coordonnees: Coordonnees; illisibles: string[] }> {
  return appelClients({ action: "coordonnees", client_crm: client_crm || undefined, profil_id: profil_id || undefined });
}

type Props = { valeur: string; desactive?: boolean; style: React.CSSProperties; onSaisie: (v: string) => void; onChoix: (c: Candidat) => void };
export default function RechercheClient({ valeur, desactive, style, onSaisie, onChoix }: Props) {
  const [cands, setCands] = useState<Candidat[]>([]); const [ouvert, setOuvert] = useState(false); const [etat, setEtat] = useState("");
  const minuterie = useRef<any>(null); const dernier = useRef("");
  useEffect(() => () => clearTimeout(minuterie.current), []);
  const chercher = (q: string) => {
    clearTimeout(minuterie.current); dernier.current = q;
    if (q.trim().length < 2) { setCands([]); setOuvert(false); setEtat(""); return; }
    minuterie.current = setTimeout(async () => {
      try { const j = await appelClients({ action: "chercher", q }); if (dernier.current !== q) return; setCands(j.candidats || []); setOuvert(true); setEtat(j.partiel ? "Recherche partielle (une source illisible)." : ""); }
      catch (e: any) { setCands([]); setOuvert(true); setEtat(`Recherche impossible pour le moment (${e.message}). Vous pouvez saisir les coordonnées à la main.`); }
    }, 250);
  };
  return (
    <div style={{ position: "relative" }}>
      <input data-testid="dest-recherche" style={style} disabled={desactive} placeholder="Nom de la cliente ou du client (recherche CRM et comptes)" autoComplete="off" value={valeur}
        role="combobox" aria-expanded={ouvert} aria-autocomplete="list"
        onChange={e => { onSaisie(e.target.value); chercher(e.target.value); }} onFocus={() => cands.length && setOuvert(true)} onBlur={() => setTimeout(() => setOuvert(false), 200)} />
      {ouvert && !desactive && (
        <div role="listbox" data-testid="dest-suggestions" style={{ position: "absolute", zIndex: 30, left: 0, right: 0, top: "calc(100% + 4px)", background: "#221e2a", border: "1px solid rgba(255,255,255,0.22)", borderRadius: 12, overflow: "hidden", boxShadow: "0 12px 30px rgba(0,0,0,0.45)" }}>
          {cands.map(c => (
            <button key={c.cle} role="option" data-testid="dest-suggestion" type="button" onMouseDown={e => e.preventDefault()} onClick={() => { setOuvert(false); onChoix(c); }}
              style={{ display: "block", width: "100%", textAlign: "left", minHeight: 48, padding: "8px 12px", background: "transparent", border: "none", borderBottom: "1px solid rgba(255,255,255,0.08)", color: "#f5f0e8", fontSize: 15, cursor: "pointer" }}>
              <span style={{ fontWeight: 700 }}>{c.libelle}</span><span style={{ display: "block", fontSize: 12, color: "rgba(245,240,232,0.7)" }}>{c.detail}</span>
            </button>))}
          {!cands.length && !etat && <div style={{ padding: "10px 12px", fontSize: 13, color: "rgba(245,240,232,0.75)" }}>Aucune fiche ni aucun compte trouvé : saisissez les coordonnées (aucune fiche n'est créée automatiquement).</div>}
          {etat && <div style={{ padding: "10px 12px", fontSize: 12.5, color: "#fbbf77" }}>{etat}</div>}
        </div>)}
    </div>
  );
}
