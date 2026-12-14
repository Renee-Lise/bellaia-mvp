"use client";
// Registre des factures par année et par entreprise : facturé, encaissé (confirmé), reste à recevoir ; séries et trous.
import React, { useMemo } from "react";
import { registreParAnneeEtPole, controleSeries, csvRegistre } from "./registreFactures";
import { euros, dateFr } from "./piecesTypes";
import { telecharger } from "../events/eventsAtelierLib";

const SA = "system-ui, -apple-system, sans-serif";
const C = { card: "rgba(255,255,255,0.05)", ligne: "rgba(255,255,255,0.12)", texte: "#f1ece0", doux: "rgba(241,236,224,0.6)", or: "#c9a96e", ok: "#4ade80", rouge: "#f87171" };

export default function RegistreFactures({ pieces, noms }: { pieces: any[]; noms: Record<string, string> }) {
  const blocs = useMemo(() => registreParAnneeEtPole(pieces), [pieces]);
  const series = useMemo(() => controleSeries(pieces), [pieces]);
  const exporter = () => telecharger(new Blob(["﻿" + csvRegistre(pieces)], { type: "text/csv;charset=utf-8" }), `registre-factures-${new Date().toISOString().slice(0, 10)}.csv`);
  return (
    <div data-testid="registre-factures" style={{ display: "flex", flexDirection: "column", gap: 10, fontFamily: SA, color: C.texte }}>
      <div style={{ fontSize: 12, color: C.doux, lineHeight: 1.5 }}>Factures numérotées (Bellaïa et archives importées), par année et par entreprise. « Encaissé » ne compte que les règlements <b>confirmés</b> (statut « Payé ») ; un lien de paiement ou un mode prévu n'est jamais compté comme encaissé.</div>
      <button style={{ alignSelf: "flex-start", minHeight: 40, padding: "8px 12px", borderRadius: 10, border: `1px solid ${C.ligne}`, background: C.card, color: C.texte, fontWeight: 700, fontFamily: SA }} onClick={exporter}>⬇️ Exporter le registre (CSV)</button>
      {series.length > 0 && <div style={{ background: C.card, border: `1px solid ${C.ligne}`, borderRadius: 12, padding: 10, fontSize: 13, display: "flex", flexDirection: "column", gap: 4 }}>
        <b>Séries utilisées</b>
        {series.map(s => <div key={s.serie + s.annee}>{s.serie} ({s.annee}) : {s.nombre} facture(s), {s.premier} → {s.dernier}{s.archive ? " · archives importées" : ""}
          {s.manquants.length > 0 && <span style={{ color: C.or }}> · numéros absents du registre : {s.manquants.slice(0, 8).join(", ")}{s.manquants.length > 8 ? "…" : ""}</span>}
          {s.desordre.length > 0 && <span style={{ color: C.rouge }}> · ordre chronologique à vérifier : {s.desordre.join(", ")}</span>}</div>)}
      </div>}
      {blocs.length === 0 && <div style={{ fontSize: 13, color: C.doux }}>Aucune facture numérotée pour l'instant (les brouillons n'apparaissent pas au registre).</div>}
      {blocs.map(b => (
        <div key={b.annee + b.bu} style={{ background: C.card, border: `1px solid ${C.ligne}`, borderRadius: 12, padding: 10, display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>
          <b>{b.annee} · {noms[b.bu] || b.bu}</b>
          <span>Facturé {euros(b.facture)} · encaissé (confirmé) {euros(b.encaisse)} · <span style={{ color: b.reste > 0 ? C.or : C.ok }}>reste à recevoir {euros(b.reste)}</span></span>
          {b.lignes.map(l => <span key={l.id} style={{ color: C.doux }}>{dateFr(l.date)} · {l.numero} · {l.client || "—"} · {euros(l.montant)} · {l.regle ? "réglée" : "à recevoir"}{l.archive ? " · archive" : ""}</span>)}
        </div>
      ))}
    </div>
  );
}
