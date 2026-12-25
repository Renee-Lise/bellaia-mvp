"use client";
// ═══════════════════════════════════════════════════════════
// Atelier pédagogique — onglet « Gabarits et contrôle » (25/12/2026)
// Gabarits originaux V4 par collection et chapitre, génération d'un exemple (sans réseau,
// sans IA), contrôle qualité mesuré en 10 points et vérification d'un texte saisi ou dicté.
// Rien n'est enregistré ni publié depuis cet onglet : il prépare et contrôle.
// ═══════════════════════════════════════════════════════════
import React, { useMemo, useState } from "react";
import { GABARITS_V4, REFERENCES_NON_CONVERTIES, additionsBornees, comparer, droiteNumerique, probleme3Etapes, monnaie, labyrinthe, lettresMobiles, heure, fractions, imagier, ficheDepuis, type Gabarit, type Collection } from "./gabaritsV4";
import { controler, libelleControle, STATUTS_V4, type Exercice, type Fiche } from "./controleQualite";

const T = { carte: "#fff", texte: "#1c2246", doux: "rgba(28,34,70,0.64)", ligne: "rgba(28,34,70,0.13)", rouge: "#b4523f", vert: "#3f7d5b", or: "#a8843f" };
const carte: React.CSSProperties = { background: T.carte, border: `1px solid ${T.ligne}`, borderRadius: 16, padding: 14, marginBottom: 12 };
const bouton = (plein = true): React.CSSProperties => ({ minHeight: 46, padding: "10px 15px", borderRadius: 23, border: plein ? "none" : `1px solid ${T.ligne}`, background: plein ? T.texte : "#fff", color: plein ? "#fff" : T.texte, fontSize: 15, fontWeight: 650, cursor: "pointer" });
const COLLECTIONS: [Collection, string][] = [["gscp", "Grand Cahier GS-CP"], ["passerelle", "Passerelle CE1-CE2"], ["langues", "Langues"]];

/** Exemple généré pour un gabarit (même graine = même exemple). null si le gabarit n'a pas encore de générateur V4. */
export function exemplePour(g: Gabarit, graine: number): { fiche: Fiche; apercu: string[] } | null {
  const niveau = g.niveaux[g.niveaux.length - 1];
  let ex: Exercice & Record<string, any>; let apercu: string[];
  switch (g.generateur) {
    case "additionsBornees": ex = additionsBornees({ borne: niveau === "CP" ? 20 : 10, nombre: 12, operation: "mixte", graine }); apercu = ex.calculs!.map(k => `${k} = …`); break;
    case "comparer": ex = comparer({ max: niveau === "GS" ? 10 : 99, nombre: 10, graine }); apercu = ex.items!.map(i => i.libelle); break;
    case "droiteNumerique": ex = droiteNumerique({ debut: 0, fin: 20, manquants: 6, graine }); apercu = [ex.graduations.map((x: any) => x ?? "□").join(" · ")]; break;
    case "probleme3Etapes": ex = probleme3Etapes({ nombre: 3, max: 10, graine }); apercu = ex.problemes.map((p: any) => p.texte); break;
    case "monnaie": ex = monnaie({ max: 30, nombre: 5, graine }); apercu = ex.lignes.map((l: any) => l.valeurs.map((v: number) => `${v} €`).join(" + ") + " = … €"); break;
    case "labyrinthe": ex = labyrinthe({ largeur: 6, hauteur: 7, graine }); apercu = ex.grille!.map(l => l.replace(/#/g, "█")); break;
    case "lettresMobiles": ex = lettresMobiles({ mots: ["COLIBRI", "ANANAS", "PIROGUE", "TORTUE"], graine }); apercu = ex.cartes.map((c: any) => c.lettres.join(" ")); break;
    case "heure": ex = heure({ mode: niveau === "CP" ? "demie" : "quart", nombre: 6, graine }); apercu = ex.horloges.map((h: any) => `horloge : aiguille des heures ${h.heures}°, des minutes ${h.minutes}°`); break;
    case "fractions": ex = fractions({ nombre: 6, graine }); apercu = ex.fractions!.map(f => `${f.numerateur}/${f.parts} — figure en ${f.parts} parts égales`); break;
    case "imagier": ex = imagier({ theme: "fruits", langue: "gcr" }); apercu = ex.mots.map((m: any) => `${m.fr} → ${m.cible}${m.aVerifier ? " (à vérifier)" : ""}`); break;
    default: return null;
  }
  const fiche = ficheDepuis(g, g.competence, niveau, [ex], g.generateur === "imagier" ? { langue: "gcr" } : {});
  return { fiche, apercu };
}

export default function OngletGabarits() {
  const [col, setCol] = useState<Collection>("gscp");
  const [choix, setChoix] = useState<string | null>(null);
  const [graine, setGraine] = useState(1);
  const [texte, setTexte] = useState("");
  const liste = useMemo(() => GABARITS_V4.filter(g => g.collection === col), [col]);
  const parChapitre = useMemo(() => liste.reduce((m: Record<string, Gabarit[]>, g) => { const k = `${g.domaine} › ${g.chapitre}`; (m[k] = m[k] || []).push(g); return m; }, {}), [liste]);
  const g = GABARITS_V4.find(x => x.id === choix) || null;
  const ex = g ? exemplePour(g, graine) : null;
  const qc = ex ? controler(ex.fiche) : null;
  const qcTexte = texte.trim() ? controler({ titre: "Texte saisi", niveau: "CP", exercices: [{ type: "texte", consigne: texte.split("\n")[0], texte }] }) : null;

  const Resultat = ({ r }: { r: ReturnType<typeof controler> }) => (
    <div data-testid="qc-resultat" style={{ marginTop: 10 }}>
      <div data-testid="qc-verdict" style={{ fontWeight: 750, color: r.verdict === "bloquee" ? T.rouge : r.verdict === "prete_a_valider" ? T.vert : T.or }}>{r.resume}</div>
      {r.constats.map((c, i) => <div key={i} style={{ fontSize: 13.5, marginTop: 5 }}>{c.gravite === "bloquant" ? "⛔" : "👁"} <b>{libelleControle(c.controle)}</b> — {c.message}</div>)}
    </div>
  );

  return (
    <div data-testid="onglet-gabarits-contenu">
      <div style={carte}>
        <div style={{ fontWeight: 750 }}>Gabarits originaux V4</div>
        <div style={{ fontSize: 13.5, color: T.doux, marginTop: 4 }}>{GABARITS_V4.length} gabarits déduits de l'analyse privée des 101 références (aucune page, image ni texte tiers repris). {REFERENCES_NON_CONVERTIES.reduce((s, r) => s + r.nombre, 0)} références restent sans gabarit, pour une raison notée. Toute fiche passe par le contrôle en 10 points ; aucune n'est validée automatiquement.</div>
        <div style={{ display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap" }}>
          {COLLECTIONS.map(([k, l]) => <button key={k} data-testid={`col-${k}`} aria-pressed={col === k} onClick={() => { setCol(k); setChoix(null); }} style={bouton(col === k)}>{l}</button>)}
        </div>
      </div>
      {Object.entries(parChapitre).map(([chap, gs]) => (
        <div key={chap} style={carte}>
          <div style={{ fontSize: 13, fontWeight: 750, color: T.doux }}>{chap}</div>
          {gs.map(x => (
            <button key={x.id} data-testid={`gabarit-${x.id}`} onClick={() => { setChoix(x.id); setGraine(1); }} style={{ display: "block", width: "100%", textAlign: "left", marginTop: 8, background: choix === x.id ? "#f2ede3" : "#fff", border: `1px solid ${T.ligne}`, borderRadius: 12, padding: 10, cursor: "pointer", color: T.texte }}>
              <div style={{ fontWeight: 650 }}>{x.competence}</div>
              <div style={{ fontSize: 12.5, color: T.doux }}>{x.niveaux.join("–")} · difficulté {x.difficulte}/5 · {x.generateur ? "générateur disponible" : "création guidée"}{x.vigilance ? ` · vigilance : ${x.vigilance}` : ""}</div>
            </button>
          ))}
        </div>
      ))}
      {g && (
        <div style={carte} data-testid="gabarit-detail">
          <div style={{ fontWeight: 750 }}>{g.competence}</div>
          <div style={{ fontSize: 13.5, color: T.doux, margin: "4px 0 8px" }}>Disposition : {g.disposition}</div>
          {!ex && <div style={{ fontSize: 14 }}>Pas encore de générateur V4 pour ce gabarit : création guidée dans l'atelier GS ou dans le cahier GS-CP.</div>}
          {ex && <>
            <div data-testid="gabarit-apercu" style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 13, whiteSpace: "pre-wrap", background: "#faf6ef", borderRadius: 10, padding: 10 }}>{ex.apercu.join("\n")}</div>
            <button data-testid="gabarit-variante" onClick={() => setGraine(s => s + 1)} style={{ ...bouton(false), marginTop: 8 }}>Nouvelle variante</button>
            {qc && <Resultat r={qc} />}
          </>}
        </div>
      )}
      <div style={carte}>
        <div style={{ fontWeight: 750 }}>Contrôler un texte</div>
        <div style={{ fontSize: 13.5, color: T.doux, margin: "4px 0 8px" }}>Collez ou dictez une consigne ou un texte de fiche : mots à éviter, orthographe connue, produits exclus, laïcité, sources tierces.</div>
        <textarea data-testid="qc-texte" value={texte} onChange={e => setTexte(e.target.value)} rows={4} style={{ width: "100%", boxSizing: "border-box", borderRadius: 12, border: `1px solid ${T.ligne}`, padding: 10, fontSize: 16 }} />
        {qcTexte && <Resultat r={qcTexte} />}
      </div>
      <div style={{ ...carte, fontSize: 13 }}>
        <div style={{ fontWeight: 750, marginBottom: 4 }}>Statuts du circuit</div>
        {STATUTS_V4.map(([, l]) => l).join(" → ")}. « À vérifier » = fiche à valider qui garde des points de vérification humaine. Validation, commercialisation et publication : fondatrice uniquement.
      </div>
    </div>
  );
}
