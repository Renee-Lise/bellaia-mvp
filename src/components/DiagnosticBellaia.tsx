"use client";
// ═══════════════════════════════════════════════════════════
// « Diagnostic de Bellaïa » (04/12/2026) : rubrique des paramètres, aussi ouverte depuis le lien « Diagnostic »
// en bas de chaque écran et depuis l'écran de connexion (utile justement quand on ne peut pas se connecter).
// Affiche : version installée, dernière mise à jour, environnement et base, mode d'ouverture, état de la connexion.
// Actions : vérifier les mises à jour, actualiser, réinitialiser le cache (confirmation ; brouillons et session conservés).
// Aucune donnée personnelle affichée ni transmise. Règles : src/lib/pwa.ts ; actions : src/lib/pwaClient.ts.
// ═══════════════════════════════════════════════════════════
import { useEffect, useState } from "react";
import { VERSION_APP, VERSION_DATE, journal, resumeAppareil, versionServeur } from "@/lib/versionApp";
import { ENVIRONNEMENT, BRANCHE } from "@/lib/environnement";
import { URL_PRODUCTION, baseDe, etatVersion, libelleBase, libelleEnv, modeAffichage, nbBrouillons, type EtatVersion } from "@/lib/pwa";
import { actualiser, apercuReinitialisation, noterVersionVue, reinitialiserCache } from "@/lib/pwaClient";
import { journalErreurs } from "./SurveillanceErreurs";

const LIB_CAT: Record<string, string> = { externe_opaque: "Erreur extérieure masquée par le navigateur (sans effet sur Bellaïa)", externe_script: "Script extérieur (extension, Safari)", version_obsolete: "Version obsolète", reseau: "Réseau", sans_gravite: "Sans gravité", application: "Erreur de Bellaïa" };

const date = (iso?: string | null) => { if (!iso) return "inconnue"; const d = new Date(iso); return isNaN(+d) ? "inconnue" : d.toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" }); };

export default function DiagnosticBellaia({ sombre = true, surFermer }: { sombre?: boolean; surFermer?: () => void }) {
  const C = sombre
    ? { fond: "transparent", texte: "#f4f0e8", doux: "rgba(244,240,232,0.65)", acc: "#f5c76a", bord: "rgba(255,255,255,0.18)", carte: "rgba(255,255,255,0.04)" }
    : { fond: "transparent", texte: "#1c2246", doux: "rgba(28,34,70,0.65)", acc: "#8a6a1f", bord: "rgba(28,34,70,0.18)", carte: "rgba(28,34,70,0.04)" };
  const base = baseDe(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const [enLigne, setEnLigne] = useState<boolean | null>(null);
  const [serveur, setServeur] = useState<{ etat: EtatVersion; version: string | null; quand: string } | null>(null);
  const [verif, setVerif] = useState(false);
  const [vue, setVue] = useState<{ version: string; depuis: string } | null>(null);
  const [confirmer, setConfirmer] = useState(false);
  const [message, setMessage] = useState("");
  const [copie, setCopie] = useState("");

  const session = (() => {
    try {
      const t = localStorage.getItem("bellaia_token"); const exp = Number(localStorage.getItem("bellaia_expiry") || 0);
      if (!t) return "Non connectée sur cet appareil";
      return exp && exp * (exp < 1e12 ? 1000 : 1) < Date.now() ? "Session expirée : elle sera renouvelée ou une reconnexion sera demandée" : "Connectée";
    } catch { return "Stockage local indisponible (navigation privée ?)"; }
  })();
  const mode = typeof window === "undefined" ? "navigateur" : modeAffichage({ standalone: (navigator as any).standalone, displayModeStandalone: window.matchMedia?.("(display-mode: standalone)").matches });

  const verifier = async () => {
    setVerif(true);
    const v = await versionServeur();
    setServeur({ etat: etatVersion(VERSION_APP, v), version: v, quand: new Date().toISOString() });
    setVerif(false);
  };

  useEffect(() => {
    setVue(noterVersionVue(VERSION_APP));
    const maj = () => setEnLigne(navigator.onLine);
    maj(); window.addEventListener("online", maj); window.addEventListener("offline", maj);
    verifier();
    return () => { window.removeEventListener("online", maj); window.removeEventListener("offline", maj); };
  }, []);

  const ligne = (t: string, v: React.ReactNode, test?: string) => (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "7px 0", borderBottom: `1px solid ${C.bord}`, fontSize: 13 }}>
      <span style={{ color: C.doux }}>{t}</span><span data-testid={test} style={{ textAlign: "right", fontWeight: 600 }}>{v}</span>
    </div>
  );
  const bouton = (principal: boolean): React.CSSProperties => ({ minHeight: 48, padding: "10px 14px", borderRadius: 12, border: `1px solid ${principal ? C.acc : C.bord}`, background: principal ? "rgba(201,168,76,0.18)" : "transparent", color: principal ? C.acc : C.texte, fontWeight: 700, fontSize: 14, cursor: "pointer", flex: "1 1 160px" });

  const apercu = confirmer ? apercuReinitialisation() : null;
  const etatServeur = verif ? "Vérification…"
    : !serveur ? "—"
    : serveur.etat === "a_jour" ? "Vous avez la dernière version"
    : serveur.etat === "mise_a_jour_disponible" ? `Nouvelle version disponible (${serveur.version})`
    : enLigne === false ? "Hors ligne : vérification impossible" : "Serveur injoignable ou version locale : état inconnu";

  return (
    <div data-testid="diagnostic-bellaia" style={{ color: C.texte, fontFamily: "-apple-system,system-ui,sans-serif" }}>
      <div style={{ fontWeight: 800, fontSize: 17, color: C.acc, marginBottom: 4 }}>Diagnostic de Bellaïa</div>
      <div style={{ fontSize: 12, color: C.doux, marginBottom: 10 }}>Informations techniques de cet appareil. Aucun nom, courriel ni contenu n'est affiché ou transmis.</div>

      {ENVIRONNEMENT !== "production" && (
        <div role="note" data-testid="diag-avertissement-test" style={{ background: "rgba(29,74,122,0.35)", border: "1px solid #3b7bc4", borderRadius: 12, padding: "10px 12px", fontSize: 13, lineHeight: 1.5, marginBottom: 10 }}>
          Vous êtes sur une version de <b>test</b>{base === "test" ? " (base de test isolée, comptes fictifs uniquement)" : ""}. Vos identifiants habituels ne fonctionnent que sur l'application officielle : <a href={URL_PRODUCTION} style={{ color: "#9cc8ff", fontWeight: 700 }}>{URL_PRODUCTION.replace(/^https:\/\//, "")}</a>.
          {mode === "application_installee" && <> Cette icône d'écran d'accueil ouvre la version de test : supprimez-la, ouvrez l'adresse officielle dans Safari, puis « Partager » → « Sur l'écran d'accueil ».</>}
        </div>
      )}

      <div style={{ background: C.carte, borderRadius: 12, padding: "4px 12px", marginBottom: 12 }}>
        {ligne("Version installée", <>{VERSION_APP}{VERSION_DATE ? <span style={{ color: C.doux, fontWeight: 400 }}> · publiée le {date(VERSION_DATE)}</span> : null}</>, "diag-version")}
        {ligne("Dernière mise à jour sur cet appareil", vue ? date(vue.depuis) : "inconnue", "diag-maj")}
        {ligne("Environnement", libelleEnv(ENVIRONNEMENT, base) + (BRANCHE && ENVIRONNEMENT !== "production" ? ` · ${BRANCHE}` : ""), "diag-env")}
        {ligne("Base de données", libelleBase(base), "diag-base")}
        {ligne("Ouverture", mode === "application_installee" ? "Application installée (écran d'accueil)" : "Navigateur", "diag-mode")}
        {ligne("Adresse", typeof window !== "undefined" ? window.location.host : "", "diag-adresse")}
        {ligne("Réseau", enLigne === null ? "—" : enLigne ? "En ligne" : "Hors ligne", "diag-reseau")}
        {ligne("Session", session, "diag-session")}
        {ligne("Mises à jour", <>{etatServeur}{serveur && !verif ? <span style={{ color: C.doux, fontWeight: 400 }}> · vérifié le {date(serveur.quand)}</span> : null}</>, "diag-etat-version")}
        {ligne("Appareil", resumeAppareil())}
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
        <button data-testid="diag-verifier" style={bouton(false)} onClick={verifier} disabled={verif}>Vérifier les mises à jour</button>
        <button data-testid="diag-actualiser" style={bouton(serveur?.etat === "mise_a_jour_disponible")} onClick={actualiser}>{serveur?.etat === "mise_a_jour_disponible" ? "Installer la mise à jour" : "Actualiser l'application"}</button>
        <button data-testid="diag-reinitialiser" style={bouton(false)} onClick={() => { setConfirmer(true); setMessage(""); }}>Réinitialiser le cache</button>
      </div>

      {confirmer && apercu && (
        <div role="alertdialog" aria-label="Confirmer la réinitialisation du cache" data-testid="diag-confirmation" style={{ border: `1px solid ${C.acc}`, borderRadius: 12, padding: 12, marginBottom: 10, fontSize: 13, lineHeight: 1.5 }}>
          <b>Réinitialiser le cache ?</b><br />
          Seront effacés : les copies temporaires ({apercu.supprimer.length} élément{apercu.supprimer.length > 1 ? "s" : ""}{apercu.sessionsAutreBase.length ? `, dont ${apercu.sessionsAutreBase.length} ancienne(s) session(s) d'une autre base` : ""}) et les caches du navigateur.<br />
          Seront <b>conservés</b> : vos brouillons ({nbBrouillons(apercu.cles)}), votre session, votre panier, vos parties et lectures en cours, vos préférences.
          L'application sera ensuite rechargée.
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
            <button data-testid="diag-confirmer" style={bouton(true)} onClick={async () => {
              const r = await reinitialiserCache();
              setConfirmer(false);
              setMessage(`Cache réinitialisé (${r.clesSupprimees} copie(s) temporaire(s), ${r.cachesNavigateur} cache(s) du navigateur). Rechargement…`);
              setTimeout(actualiser, 900);
            }}>Oui, réinitialiser</button>
            <button style={bouton(false)} onClick={() => setConfirmer(false)}>Annuler</button>
          </div>
        </div>
      )}
      {message && <div role="status" data-testid="diag-message" style={{ fontSize: 13, marginBottom: 10 }}>{message}</div>}

      <div style={{ fontSize: 13, fontWeight: 700, margin: "10px 0 4px" }}>Derniers incidents (sur cet appareil)</div>
      {journal().length === 0 ? <div style={{ fontSize: 12, color: C.doux }}>Aucun incident enregistré.</div> :
        <ul style={{ fontSize: 11, paddingLeft: 16, margin: "4px 0", color: C.doux }}>{journal().slice(-10).reverse().map((i, k) => <li key={k}>{new Date(i.quand).toLocaleString("fr-FR")} — {i.type}{i.module ? ` (${i.module})` : ""} · v{i.version}{i.detail ? ` — ${i.detail}` : ""}</li>)}</ul>}

      <div style={{ fontSize: 13, fontWeight: 700, margin: "10px 0 4px" }}>Erreurs récentes (anonymisées)</div>
      {journalErreurs().length === 0 ? <div data-testid="diag-erreurs-vide" style={{ fontSize: 12, color: C.doux }}>Aucune erreur enregistrée sur cet appareil.</div> :
        <ul data-testid="diag-erreurs" style={{ fontSize: 11, paddingLeft: 16, margin: "4px 0", color: C.doux }}>{journalErreurs().slice(-10).reverse().map((e, k) => <li key={k}>{new Date(e.quand).toLocaleString("fr-FR")} — {LIB_CAT[e.categorie] || e.categorie}{e.autourDuPartage ? " · autour d'un partage ou d'un changement d'application" : ""}{e.fichier && e.fichier !== "?" ? ` · ${e.fichier}${e.ligne ? `:${e.ligne}` : ""}` : ""}{e.message ? ` — ${e.message}` : ""} · v{e.version}</li>)}</ul>}

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
        <button style={bouton(false)} onClick={async () => {
          const texte = [`Bellaïa ${VERSION_APP}`, libelleEnv(ENVIRONNEMENT, base), libelleBase(base), resumeAppareil(), ...journal().map(i => `${i.quand} ${i.type} ${i.module || ""} v${i.version} ${i.detail || ""}`), ...journalErreurs().map(e => `${e.quand} erreur ${e.categorie}${e.autourDuPartage ? " partage" : ""} ${e.fichier}:${e.ligne ?? "?"} v${e.version} ${e.message}`)].join("\n");
          try { await navigator.clipboard.writeText(texte); setCopie("Copié."); } catch { setCopie("Copie impossible sur cet appareil."); }
        }}>Copier le diagnostic</button>
        {surFermer && <button style={bouton(false)} onClick={surFermer}>Fermer</button>}
      </div>
      {copie && <div style={{ fontSize: 12, marginTop: 6 }}>{copie}</div>}
    </div>
  );
}
