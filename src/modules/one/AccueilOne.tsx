"use client";
// Bellaïa One — accueil simplifié (APERÇU PRIVÉ, /apercu/one ; non branché sur l'application en production).
// Quatre entrées (Créer, Gérer, Organiser, Développer), trois modes d'AFFICHAGE, demande écrite, recherche
// universelle dans les fonctions, bouton « Reprendre », briefing du jour lisible à voix haute.
// Les droits ne changent jamais ici : chaque écran ouvert applique ses propres contrôles (base + mes_acces).
import React, { useEffect, useMemo, useState } from "react";
import { IconeSignature } from "../signature/IconeSignature";
import { ENTREES, MODES, CLE_MODE, modeValide, raccourcisVisibles, chercher, aReprendre, salutationOne, espacesOne, type Mode, type EntreeId } from "./one";
import { interpreter, type Reponse } from "./interpreter";
import { composerBrief, lireBrief, texteBrief } from "../autopilot/brief";
import { lecteurSupabase } from "@/lib/moteurInterne";
import { ecranMemorise, memoriserEcran } from "@/lib/versionApp";
import { direBellaia } from "@/lib/voix/syntheseVocale";

type Theme = "clair" | "sombre";
const CLE_THEME = "bellaia-one-theme";
const CLE_BRIEF = "bellaia-one-brief"; // dernier résumé connu (texte agrégé, sans donnée nominative), daté

const PALETTES: Record<Theme, Record<string, string>> = {
  sombre: { fond: "#0e1229", fond2: "#151a36", carte: "rgba(29,36,70,0.72)", ligne: "rgba(222,199,150,0.20)", ligneForte: "rgba(222,199,150,0.45)", texte: "#f8f3ea", doux: "rgba(248,243,234,0.66)", tresDoux: "rgba(248,243,234,0.45)", or: "#dec796", rose: "#e9c6cb", surOr: "#0e1229", ombre: "0 14px 34px rgba(0,0,0,0.32)" },
  clair: { fond: "#f8f3ea", fond2: "#f2e9dc", carte: "rgba(255,253,248,0.92)", ligne: "rgba(14,18,41,0.10)", ligneForte: "rgba(184,154,94,0.55)", texte: "#0e1229", doux: "rgba(14,18,41,0.66)", tresDoux: "rgba(14,18,41,0.48)", or: "#8a6d34", rose: "#b9727d", surOr: "#f8f3ea", ombre: "0 10px 28px rgba(14,18,41,0.10)" },
};
const SERIF = "'Cormorant Garamond', 'Playfair Display', Georgia, 'Times New Roman', serif";
const SANS = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

function lireLocal(cle: string): string | null { try { return localStorage.getItem(cle); } catch { return null; } }
function ecrireLocal(cle: string, v: string) { try { localStorage.setItem(cle, v); } catch { /* stockage indisponible */ } }
/** Voix unique de Bellaïa (service central) : aucun choix de voix local. */
function parler(texte: string) { if (typeof window === "undefined") return false; void direBellaia(texte, { ton: "salutation" }); return true; }

/** Ouvre un écran existant de l'application (mémorisé pour la fondatrice, puis retour à l'application). */
function ouvrirDansApplication(page: string, brouillon?: { cle: string; valeur: unknown }) {
  memoriserEcran("f:fondatrice", page);
  if (brouillon) { try { sessionStorage.setItem(brouillon.cle, JSON.stringify(brouillon.valeur)); } catch { /* sans brouillon */ } }
  window.location.href = "/";
}

export default function AccueilOne({ prenom = "", onOuvrir, maintenant }: { prenom?: string; onOuvrir?: (page: string) => void; maintenant?: Date }) {
  const [theme, setTheme] = useState<Theme>("sombre");
  const [mode, setMode] = useState<Mode>("essentiel");
  const [entree, setEntree] = useState<EntreeId | null>(null);
  const [demande, setDemande] = useState("");
  const [reponse, setReponse] = useState<Reponse | null>(null);
  const [reprise, setReprise] = useState<{ page: string; libelle: string } | null>(null);
  const [brief, setBrief] = useState<{ etat: "chargement" | "ok" | "ancien" | "indisponible"; texte: string; resume: string; le?: string }>({ etat: "chargement", texte: "", resume: "" });
  const now = useMemo(() => maintenant || new Date(), [maintenant]);

  useEffect(() => {
    const t = lireLocal(CLE_THEME);
    setTheme(t === "clair" || t === "sombre" ? t : (window.matchMedia?.("(prefers-color-scheme: light)").matches ? "clair" : "sombre"));
    setMode(modeValide(lireLocal(CLE_MODE)));
    setReprise(aReprendre(ecranMemorise("f:fondatrice")));
    let annule = false;
    (async () => {
      try {
        const lignes = await lireBrief(lecteurSupabase(), now);
        const b = composerBrief(lignes, now);
        if (annule) return;
        if (Object.values(lignes).every(v => v === null)) throw new Error("illisible"); // tout a échoué : réseau ou session
        const le = new Date().toISOString();
        ecrireLocal(CLE_BRIEF, JSON.stringify({ resume: b.resume, le }));
        setBrief({ etat: "ok", texte: texteBrief(b, 3), resume: b.resume, le });
      } catch {
        if (annule) return;
        // Règle réseau : une erreur n'est jamais « 0 ». On montre la dernière donnée connue, datée.
        try { const c = JSON.parse(lireLocal(CLE_BRIEF) || "null"); if (c?.resume) { setBrief({ etat: "ancien", texte: c.resume, resume: c.resume, le: c.le }); return; } } catch { /* rien */ }
        setBrief({ etat: "indisponible", texte: "", resume: "" });
      }
    })();
    return () => { annule = true; };
  }, [now]);

  const P = PALETTES[theme];
  const ouvrir = (page: string, brouillon?: { cle: string; valeur: unknown }) => { if (onOuvrir) onOuvrir(page); else ouvrirDansApplication(page, brouillon); };
  const ouvrirVoix = () => { if (onOuvrir) onOuvrir("voix"); else window.location.href = "/?ouvrir=voix"; };
  const choisirMode = (m: Mode) => { setMode(m); ecrireLocal(CLE_MODE, m); };
  const changerTheme = () => { const t: Theme = theme === "sombre" ? "clair" : "sombre"; setTheme(t); ecrireLocal(CLE_THEME, t); };
  const envoyer = () => { const r = interpreter(demande, prenom); setReponse(r); if (r.brief && brief.texte) parler(brief.texte); };
  const suggestions = demande.trim().length >= 2 && !reponse ? chercher(demande, undefined, 5) : [];
  const entreeOuverte = ENTREES.find(e => e.id === entree) || null;
  const dateLongue = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Cayenne" }).format(now);

  const carte: React.CSSProperties = { background: P.carte, border: `1px solid ${P.ligne}`, borderRadius: 20, boxShadow: P.ombre, backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)" };
  const bouton: React.CSSProperties = { display: "inline-flex", alignItems: "center", gap: 8, minHeight: 44, padding: "0 16px", borderRadius: 999, border: `1px solid ${P.ligneForte}`, background: "transparent", color: P.texte, font: `500 14px ${SANS}`, cursor: "pointer" };
  const boutonOr: React.CSSProperties = { ...bouton, background: P.or, color: P.surOr, border: "none" };

  return (
    <div data-testid="one-accueil" data-theme={theme} style={{ minHeight: "100dvh", background: `radial-gradient(120% 60% at 50% -10%, ${P.fond2} 0%, ${P.fond} 60%)`, color: P.texte, fontFamily: SANS,
      padding: "calc(env(safe-area-inset-top, 0px) + 18px) 16px calc(env(safe-area-inset-bottom, 0px) + 112px)", boxSizing: "border-box" }}>
      <div style={{ maxWidth: 560, margin: "0 auto" }}>
        {/* En-tête */}
        <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ width: 34, height: 34, borderRadius: 999, border: `1px solid ${P.ligneForte}`, display: "grid", placeItems: "center", color: P.or }}><IconeSignature nom="bellaia" taille={18} /></span>
            <div>
              <div style={{ font: `600 11px ${SANS}`, letterSpacing: "0.22em", color: P.or }}>BELLAÏA ONE</div>
              <div data-testid="one-badge-apercu" style={{ font: `400 11px ${SANS}`, color: P.tresDoux }}>Essai · à comparer avec l’accueil actuel</div>
            </div>
          </div>
          <button data-testid="one-theme" onClick={changerTheme} aria-label={theme === "sombre" ? "Passer en mode clair" : "Passer en mode sombre"} style={{ ...bouton, width: 44, padding: 0, justifyContent: "center" }}>
            <IconeSignature nom={theme === "sombre" ? "soleil" : "lune"} taille={18} />
          </button>
        </header>

        <section style={{ marginTop: 26 }}>
          <div style={{ font: `400 13px ${SANS}`, color: P.doux, textTransform: "capitalize" }}>{dateLongue}</div>
          <h1 data-testid="one-salutation" style={{ margin: "4px 0 0", font: `500 34px/1.1 ${SERIF}`, letterSpacing: "0.01em" }}>{salutationOne(now)}{prenom ? `, ${prenom}` : ""}</h1>
        </section>

        {/* Demande écrite + recherche universelle */}
        <section style={{ ...carte, marginTop: 18, padding: 14 }}>
          <label htmlFor="one-demande" style={{ font: `500 13px ${SANS}`, color: P.doux }}>Que souhaitez-vous faire ?</label>
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <div style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 8, border: `1px solid ${P.ligne}`, borderRadius: 14, padding: "0 12px", minHeight: 46, background: theme === "sombre" ? "rgba(14,18,41,0.55)" : "#fff" }}>
              <span style={{ color: P.tresDoux, display: "flex" }}><IconeSignature nom="recherche" taille={18} /></span>
              <input id="one-demande" data-testid="one-demande" value={demande} onChange={e => { setDemande(e.target.value); setReponse(null); }} onKeyDown={e => { if (e.key === "Enter") envoyer(); }}
                placeholder="Ex. : prépare un devis, ouvre l'agenda, factures…" autoComplete="off"
                style={{ flex: 1, minWidth: 0, border: "none", outline: "none", background: "transparent", color: P.texte, font: `400 16px ${SANS}` }} />
            </div>
            <button data-testid="one-envoyer" onClick={envoyer} aria-label="Envoyer la demande" style={{ ...boutonOr, width: 46, flexShrink: 0, padding: 0, justifyContent: "center", borderRadius: 14 }}><IconeSignature nom="envoyer" taille={18} /></button>
          </div>
          {suggestions.length > 0 && (
            <ul data-testid="one-suggestions" style={{ listStyle: "none", margin: "10px 0 0", padding: 0 }}>
              {suggestions.map(s => (
                <li key={s.page}><button data-testid={`one-sugg-${s.page}`} onClick={() => ouvrir(s.page)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, minHeight: 44, padding: "6px 4px", border: "none", borderBottom: `1px solid ${P.ligne}`, background: "transparent", color: P.texte, textAlign: "left", cursor: "pointer" }}>
                  <span style={{ color: P.or, display: "flex" }}><IconeSignature nom={s.icone} taille={18} /></span>
                  <span style={{ flex: 1 }}><span style={{ font: `500 14.5px ${SANS}` }}>{s.libelle}</span><span style={{ display: "block", font: `400 12.5px ${SANS}`, color: P.doux }}>{s.detail}</span></span>
                  <span style={{ color: P.tresDoux, display: "flex" }}><IconeSignature nom="chevron" taille={16} /></span>
                </button></li>
              ))}
            </ul>
          )}
          {reponse && (
            <div data-testid="one-reponse" role="status" style={{ marginTop: 12, paddingTop: 12, borderTop: `1px solid ${P.ligne}` }}>
              <p style={{ margin: 0, font: `400 14.5px/1.45 ${SANS}` }}>{reponse.texte}</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
                {reponse.page && <button data-testid="one-reponse-ouvrir" onClick={() => ouvrir(reponse.page!, reponse.brouillon)} style={boutonOr}>Ouvrir<IconeSignature nom="chevron" taille={16} /></button>}
                {reponse.voix && <button data-testid="one-reponse-voix" onClick={ouvrirVoix} style={bouton}><IconeSignature nom="micro" taille={16} />Continuer avec Bellaïa Voice</button>}
                {reponse.resultats?.map(r => <button key={r.page} data-testid={`one-res-${r.page}`} onClick={() => ouvrir(r.page)} style={bouton}><IconeSignature nom={r.icone} taille={16} />{r.libelle}</button>)}
              </div>
            </div>
          )}
          <p style={{ margin: "10px 0 0", font: `400 11.5px ${SANS}`, color: P.tresDoux }}>Moteur de règles : Bellaïa propose d'ouvrir un écran ; rien n'est exécuté sans votre confirmation.</p>
        </section>

        {/* Reprendre */}
        {reprise && (
          <button data-testid="one-reprendre" onClick={() => ouvrir(reprise.page)} style={{ ...carte, marginTop: 12, width: "100%", display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", color: P.texte, cursor: "pointer", textAlign: "left" }}>
            <span style={{ width: 38, height: 38, borderRadius: 999, background: P.or, color: P.surOr, display: "grid", placeItems: "center" }}><IconeSignature nom="jouer" taille={16} /></span>
            <span style={{ flex: 1 }}><span style={{ display: "block", font: `400 12px ${SANS}`, color: P.doux }}>Reprendre là où vous en étiez</span><span style={{ font: `500 15px ${SANS}` }}>{reprise.libelle}</span></span>
            <IconeSignature nom="chevron" taille={18} couleur={P.tresDoux} />
          </button>
        )}

        {/* Briefing */}
        <section data-testid="one-brief" data-etat={brief.etat} style={{ ...carte, marginTop: 12, padding: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: P.or }}><IconeSignature nom="bellaia" taille={16} /><span style={{ font: `600 11px ${SANS}`, letterSpacing: "0.16em" }}>VOTRE JOURNÉE</span></div>
          <p data-testid="one-brief-texte" style={{ margin: "8px 0 0", font: `400 16px/1.45 ${SERIF}`, fontSize: 18 }}>
            {brief.etat === "chargement" ? "Lecture des données…" : brief.etat === "indisponible" ? "Données indisponibles pour le moment (aucune valeur n'est supposée)." : brief.resume}
          </p>
          {brief.etat === "ancien" && brief.le && <p data-testid="one-brief-ancien" style={{ margin: "6px 0 0", font: `400 12px ${SANS}`, color: P.rose }}>Dernières données connues du {new Date(brief.le).toLocaleString("fr-FR", { timeZone: "America/Cayenne", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}.</p>}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
            <button data-testid="one-brief-ecouter" disabled={!brief.texte} onClick={() => parler(brief.texte)} style={{ ...bouton, opacity: brief.texte ? 1 : 0.5 }}><IconeSignature nom="audio" taille={16} />Écouter mon briefing</button>
            <button data-testid="one-brief-ouvrir" onClick={() => ouvrir("brief")} style={bouton}>Détail<IconeSignature nom="chevron" taille={16} /></button>
          </div>
        </section>

        {/* Quatre entrées */}
        <section style={{ marginTop: 22 }}>
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
            <h2 style={{ margin: 0, font: `500 22px ${SERIF}` }}>Votre espace</h2>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 10 }}>
            {ENTREES.map(e => {
              const actif = entree === e.id;
              return (
                <button key={e.id} data-testid={`one-entree-${e.id}`} aria-expanded={actif} onClick={() => setEntree(actif ? null : e.id)}
                  style={{ ...carte, minHeight: 118, padding: 14, textAlign: "left", color: P.texte, cursor: "pointer", borderColor: actif ? P.ligneForte : P.ligne, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                  <span style={{ width: 40, height: 40, borderRadius: 999, border: `1px solid ${P.ligneForte}`, display: "grid", placeItems: "center", color: P.or }}><IconeSignature nom={e.icone} taille={20} /></span>
                  <span><span style={{ display: "block", font: `500 21px ${SERIF}` }}>{e.libelle}</span><span style={{ display: "block", font: `400 12px/1.35 ${SANS}`, color: P.doux, marginTop: 2 }}>{e.accroche}</span></span>
                </button>
              );
            })}
          </div>
          {entreeOuverte && (
            <div data-testid="one-raccourcis" style={{ ...carte, marginTop: 10, padding: "6px 14px" }}>
              {raccourcisVisibles(entreeOuverte, mode).map(r => (
                <button key={r.page} data-testid={`one-lien-${r.page}`} onClick={() => ouvrir(r.page)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 12, minHeight: 52, padding: "8px 0", border: "none", borderBottom: `1px solid ${P.ligne}`, background: "transparent", color: P.texte, textAlign: "left", cursor: "pointer" }}>
                  <span style={{ color: P.or, display: "flex" }}><IconeSignature nom={r.icone} taille={20} /></span>
                  <span style={{ flex: 1 }}><span style={{ display: "block", font: `500 15px ${SANS}` }}>{r.libelle}</span><span style={{ display: "block", font: `400 12.5px ${SANS}`, color: P.doux }}>{r.detail}</span></span>
                  <IconeSignature nom="chevron" taille={16} couleur={P.tresDoux} />
                </button>
              ))}
              <p style={{ margin: "8px 0 6px", font: `400 11.5px ${SANS}`, color: P.tresDoux }}>Mode {MODES.find(m => m.id === mode)?.libelle} : d'autres outils apparaissent en mode {mode === "expert" ? "—" : mode === "essentiel" ? "Professionnel ou Expert" : "Expert"}.</p>
            </div>
          )}
        </section>

        {/* Phase 2 : neuf espaces (carte sur les écrans existants ; un espace sans écran est signalé, jamais simulé) */}
        <section data-testid="one-espaces" style={{ marginTop: 22 }}>
          <h2 style={{ margin: 0, font: `500 22px ${SERIF}` }}>Mes espaces</h2>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginTop: 10 }}>
            {espacesOne().map(e => (
              <button key={e.id} data-testid={`one-espace-${e.id}`} disabled={!e.liens.length} title={e.note || e.accroche}
                onClick={() => { if (e.liens[0]) ouvrir(e.liens[0].page); }}
                style={{ ...carte, minHeight: 84, padding: 10, textAlign: "left", color: P.texte, cursor: e.liens.length ? "pointer" : "default", opacity: e.liens.length ? 1 : 0.55 }}>
                <span style={{ display: "block", font: `500 15px ${SERIF}` }}>{e.libelle}</span>
                <span style={{ display: "block", font: `400 11px/1.3 ${SANS}`, color: P.doux, marginTop: 2 }}>{e.liens.length ? e.accroche : "À créer"}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Modes d'affichage */}
        <section style={{ marginTop: 22 }}>
          <h2 style={{ margin: 0, font: `500 18px ${SERIF}` }}>Affichage</h2>
          <div role="radiogroup" aria-label="Mode d'affichage" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, marginTop: 8, padding: 4, borderRadius: 16, border: `1px solid ${P.ligne}` }}>
            {MODES.map(m => (
              <button key={m.id} role="radio" aria-checked={mode === m.id} data-testid={`one-mode-${m.id}`} onClick={() => choisirMode(m.id)}
                style={{ minHeight: 44, borderRadius: 12, border: "none", background: mode === m.id ? P.or : "transparent", color: mode === m.id ? P.surOr : P.texte, font: `500 13.5px ${SANS}`, cursor: "pointer" }}>{m.libelle}</button>
            ))}
          </div>
          <p data-testid="one-mode-note" style={{ margin: "8px 0 0", font: `400 12px/1.4 ${SANS}`, color: P.doux }}>{MODES.find(m => m.id === mode)?.detail}. Préférence d'affichage uniquement : vos droits d'accès ne changent pas.</p>
        </section>
      </div>

      {/* Micro flottant : au-dessus de la zone sûre, la page réserve 112 px en bas pour ne masquer aucune commande */}
      <button data-testid="one-micro" onClick={ouvrirVoix} aria-label="Parler à Bellaïa"
        style={{ position: "fixed", right: "calc(env(safe-area-inset-right, 0px) + 18px)", bottom: "calc(env(safe-area-inset-bottom, 0px) + 22px)", width: 62, height: 62, borderRadius: 999, border: `1px solid ${P.ligneForte}`, background: `linear-gradient(145deg, ${P.or}, ${theme === "sombre" ? "#b89a5e" : "#6f5628"})`, color: P.surOr, display: "grid", placeItems: "center", boxShadow: "0 12px 30px rgba(0,0,0,0.35)", cursor: "pointer", zIndex: 20 }}>
        <IconeSignature nom="micro" taille={26} epaisseur={1.7} />
      </button>
    </div>
  );
}
