"use client";
// ═══════════════════════════════════════════════════════════
// Bellaïa Identity — écran de complétion du profil (14/12/2026).
// Affiché à la connexion quand le prénom ou le nom manque. L'identifiant du compte reste le même :
// commandes, factures, favoris, rendez-vous, fidélité et autorisations sont conservés (simple mise à jour de SA ligne
// de profil, autorisée par la règle d'accès « modifier_son_profil » ; rôle, statut et âge vérifié restent verrouillés en base).
// Aucune case commerciale, aucun genre demandé ; la date de naissance reste facultative (offres d'anniversaire).
// ═══════════════════════════════════════════════════════════
import React, { useState } from "react";
import { validerCompletion, idCourt } from "../lib/identite";

const C = { fond: "rgba(10,6,10,0.82)", carte: "#1a1118", ligne: "rgba(255,255,255,0.14)", texte: "#f3ece6", doux: "rgba(243,236,230,0.66)", or: "#d6b46a", rouge: "#f08a8a" };

type Props = {
  user: { id: string; prenom?: string; nom?: string; telephone?: string; date_naissance?: string };
  sbUrl: string; anonKey: string; jeton: string;
  onComplete: (maj: Record<string, string>) => void; onDeconnexion: () => void;
};

export default function CompletionProfil({ user, sbUrl, anonKey, jeton, onComplete, onDeconnexion }: Props) {
  const [v, setV] = useState({ prenom: user.prenom || "", nom: user.nom || "", telephone: user.telephone || "", date_naissance: user.date_naissance || "" });
  const [erreurs, setErreurs] = useState<string[]>([]); const [envoi, setEnvoi] = useState(false);
  const champ: React.CSSProperties = { width: "100%", boxSizing: "border-box", minHeight: 46, padding: "10px 12px", borderRadius: 12, border: `1px solid ${C.ligne}`, background: "rgba(255,255,255,0.05)", color: C.texte, fontSize: 16 };
  const lib: React.CSSProperties = { fontSize: 12, color: C.doux, margin: "12px 0 5px", display: "block" };

  const enregistrer = async () => {
    const r = validerCompletion(v, "compte"); setErreurs(r.erreurs); if (!r.ok) return;
    setEnvoi(true);
    try {
      const res = await fetch(`${sbUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}`, {
        method: "PATCH", headers: { apikey: anonKey, Authorization: `Bearer ${jeton}`, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify(r.valeurs),
      });
      if (!res.ok) { setErreurs([`Enregistrement impossible (erreur ${res.status}). Vos informations n'ont pas été modifiées ; réessayez.`]); setEnvoi(false); return; }
      onComplete(r.valeurs as Record<string, string>);
    } catch { setErreurs(["Connexion impossible : rien n'a été enregistré. Réessayez quand le réseau revient."]); setEnvoi(false); }
  };

  return <div role="dialog" aria-modal="true" aria-labelledby="cp-titre" data-test="completion-profil"
    style={{ position: "fixed", inset: 0, zIndex: 9000, background: C.fond, display: "flex", alignItems: "flex-end", justifyContent: "center", padding: "16px 16px max(16px, env(safe-area-inset-bottom))", overflowY: "auto" }}>
    <div style={{ width: "100%", maxWidth: 460, background: C.carte, border: `1px solid ${C.ligne}`, borderRadius: 20, padding: 20, color: C.texte, fontFamily: "Montserrat, Inter, system-ui, sans-serif", margin: "auto 0" }}>
      <div id="cp-titre" style={{ fontSize: 20, fontWeight: 700, color: C.or }}>Complétez votre profil</div>
      <p style={{ fontSize: 13.5, lineHeight: 1.5, color: C.doux, margin: "8px 0 4px" }}>
        Votre compte ({idCourt(user.id)}) est conservé tel quel : commandes, rendez-vous, fidélité et historique restent attachés. Il nous manque seulement votre nom pour vous identifier.
      </p>
      <label style={lib} htmlFor="cp-prenom">Prénom *</label>
      <input id="cp-prenom" data-test="cp-prenom" style={champ} autoComplete="given-name" value={v.prenom} onChange={e => setV({ ...v, prenom: e.target.value })} />
      <label style={lib} htmlFor="cp-nom">Nom *</label>
      <input id="cp-nom" data-test="cp-nom" style={champ} autoComplete="family-name" value={v.nom} onChange={e => setV({ ...v, nom: e.target.value })} />
      <label style={lib} htmlFor="cp-tel">Téléphone (nécessaire pour les commandes et rendez-vous)</label>
      <input id="cp-tel" data-test="cp-tel" style={champ} type="tel" autoComplete="tel" inputMode="tel" placeholder="+594 694 …" value={v.telephone} onChange={e => setV({ ...v, telephone: e.target.value })} />
      <label style={lib} htmlFor="cp-naissance">Date de naissance (facultative : offres d'anniversaire)</label>
      <input id="cp-naissance" data-test="cp-naissance" style={champ} type="date" value={v.date_naissance} onChange={e => setV({ ...v, date_naissance: e.target.value })} />
      <p style={{ fontSize: 11.5, color: C.doux, margin: "8px 0 0" }}>Une date de naissance déclarée ne remplace pas la vérification de majorité exigée pour certains espaces.</p>
      {!!erreurs.length && <div data-test="cp-erreurs" role="alert" style={{ marginTop: 12, color: C.rouge, fontSize: 13 }}>{erreurs.map(e => <div key={e}>{e}</div>)}</div>}
      <button data-test="cp-enregistrer" disabled={envoi} onClick={enregistrer} style={{ marginTop: 16, width: "100%", minHeight: 48, borderRadius: 999, border: "none", background: C.or, color: "#1a1118", fontWeight: 700, fontSize: 15, opacity: envoi ? 0.6 : 1 }}>{envoi ? "Enregistrement…" : "Enregistrer"}</button>
      <button data-test="cp-deconnexion" onClick={onDeconnexion} style={{ marginTop: 8, width: "100%", minHeight: 44, borderRadius: 999, border: `1px solid ${C.ligne}`, background: "transparent", color: C.doux, fontSize: 13 }}>Se déconnecter</button>
    </div>
  </div>;
}
