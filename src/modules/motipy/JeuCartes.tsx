"use client";
// ═══════════════════════════════════════════════════════════
// Mo Ti-Péyi — jeu de cartes pédagogique (PROTOTYPE, espace fondatrice uniquement).
// L'enfant compose un programme avec des cartes puis le lance : Ti-Colibri se déplace sur le plateau.
// Moteur : src/lib/motipyJeu.ts. Visuels provisoires (emoji) en attendant les illustrations validées.
// Aucune donnée enregistrée ; rien n'est visible des familles.
// ═══════════════════════════════════════════════════════════
import React, { useEffect, useMemo, useRef, useState } from "react";
import { DEFIS, executer, compterCartes, premiereCarteFautive, etoiles, type Carte, type Defi, type Dir, type Niveau, type Etat } from "../../lib/motipyJeu";
import CarteMotipy, { PieceColibri, PieceCarbet, PieceTronc, PieceFruit, PieceEau, PieceAnimal } from "./CarteMotipy";
import { carteDe, CARTES } from "./cartesSerie1";
import GalerieCartes from "./GalerieCartes";

const SA = "system-ui, -apple-system, sans-serif";
const V = { fond: "#0b1505", carte: "rgba(34,197,94,0.08)", ligne: "rgba(34,197,94,0.25)", vert: "#22c55e", or: "#f59e0b", texte: "#f5f0e8", doux: "rgba(245,240,232,0.6)", rouge: "#ef4444" };
const FLECHE: Record<Dir, string> = { N: "⬆️", E: "➡️", S: "⬇️", O: "⬅️" };
const ROT: Record<Dir, number> = { N: -90, E: 0, S: 90, O: 180 };
const gros: React.CSSProperties = { minWidth: 56, minHeight: 56, borderRadius: 14, border: `2px solid ${V.ligne}`, background: V.carte, color: V.texte, fontSize: 24, fontFamily: SA, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", padding: "4px 10px", gap: 4 };

function rendreCarte(c: Carte): string {
  switch (c.t) {
    case "fleche": return FLECHE[c.d];
    case "avancer": return "🦶";
    case "gauche": return "↺";
    case "droite": return "↻";
    case "ramasser": return "🧺";
    case "repeter": return `🔁${c.n}×(${c.corps.map(rendreCarte).join(" ")})`;
    case "si_obstacle": return `🔀 si obstacle : ${c.alors.map(rendreCarte).join(" ")} sinon ${c.sinon.map(rendreCarte).join(" ")}`;
    case "reculer": return "⤺";
    case "demi_tour": return "↶";
    case "si_fruit": return `si fruit : ${c.alors.map(rendreCarte).join(" ")}`;
    case "jusqu_arrivee": return `jusqu'au carbet (${c.corps.map(rendreCarte).join(" ")})`;
    case "sauter": return "saute";
    case "attendre": return "attends";
    case "si_animal": return `si animal : ${c.alors.map(rendreCarte).join(" ")} sinon ${c.sinon.map(rendreCarte).join(" ")}`;
    case "si_eau": return `si crique : ${c.alors.map(rendreCarte).join(" ")} sinon ${c.sinon.map(rendreCarte).join(" ")}`;
  }
}

/** Vraie carte illustrée de la série 1 (pastille) ; repli texte si une commande n'a pas encore de carte. */
function Visuel({ c, t = 46 }: { c: Carte; t?: number }) {
  const v = carteDe(c);
  if (c.t === "repeter" || c.t === "jusqu_arrivee") return <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>{v && <CarteMotipy carte={v} mini largeur={t} />}<span style={{ fontSize: 18 }}>(</span>{c.corps.map((x, i) => <Visuel key={i} c={x} t={Math.round(t * 0.62)} />)}<span style={{ fontSize: 18 }}>)</span></span>;
  return v ? <CarteMotipy carte={v} mini largeur={t} /> : <span>{rendreCarte(c)}</span>;
}
const mini = (c: Carte, t = 50) => <CarteMotipy carte={carteDe(c)!} mini largeur={t} />;

export default function JeuCartes() {
  const [vue, setVue] = useState<"jouer" | "cartes">("jouer");
  const [niveau, setNiveau] = useState<Niveau>("PS");
  const [defi, setDefi] = useState<Defi>(DEFIS[0]);
  const [prog, setProg] = useState<Carte[]>([]);
  const [boucle, setBoucle] = useState<{ n: number; corps: Carte[] } | null>(null);
  const [anim, setAnim] = useState<Etat | null>(null);
  const [resultat, setResultat] = useState<{ statut: string; message: string; etoiles?: number } | null>(null);
  const [aRemplacer, setARemplacer] = useState<number | null>(null);
  const minuteur = useRef<any>(null);

  const choisir = (d: Defi) => { clearInterval(minuteur.current); setDefi(d); setProg(d.debogage ? [...d.debogage] : []); setBoucle(null); setAnim(null); setResultat(null); setARemplacer(null); };
  useEffect(() => () => clearInterval(minuteur.current), []);
  const defisNiveau = useMemo(() => DEFIS.filter(d => d.niveau === niveau), [niveau]);
  const total = compterCartes(prog) + (boucle ? 1 + compterCartes(boucle.corps) : 0);

  const ajouter = (c: Carte) => {
    setResultat(null); setAnim(null);
    if (aRemplacer !== null) { setProg(p => p.map((x, i) => i === aRemplacer ? c : x)); setARemplacer(null); return; }
    if (total + 1 > defi.maxCartes) { setResultat({ statut: "trop_long", message: `${defi.maxCartes} cartes au maximum pour ce défi.` }); return; }
    if (boucle) setBoucle({ ...boucle, corps: [...boucle.corps, c] }); else setProg(p => [...p, c]);
  };
  const fermerBoucle = () => { if (boucle && boucle.corps.length) setProg(p => [...p, boucle.n === 0 ? { t: "jusqu_arrivee", corps: boucle.corps } : { t: "repeter", n: boucle.n, corps: boucle.corps }]); setBoucle(null); };
  const lancer = () => {
    if (boucle) fermerBoucle();
    const programme = boucle && boucle.corps.length ? [...prog, (boucle.n === 0 ? { t: "jusqu_arrivee", corps: boucle.corps } : { t: "repeter", n: boucle.n, corps: boucle.corps }) as Carte] : prog;
    const r = executer(defi, programme); let i = 0; setResultat(null); clearInterval(minuteur.current);
    minuteur.current = setInterval(() => { setAnim(r.trace[i]); i++; if (i >= r.trace.length) { clearInterval(minuteur.current); setResultat({ statut: r.statut, message: r.message, etoiles: etoiles(defi, programme) }); } }, 420);
  };
  const etat = anim || { pos: defi.depart, dir: defi.dir, fruits: [], pas: 0 };
  const cle = (x: number, y: number) => `${x},${y}`;
  const obst = new Set((defi.obstacles || []).map(p => cle(p.x, p.y)));
  const fruits = new Set((defi.fruits || []).map(p => cle(p.x, p.y)));
  const eauCases = new Set((defi.eau || []).map(p => cle(p.x, p.y)));
  const animalIci = (x: number, y: number) => (defi.animaux || []).find(a => a.pos.x === x && a.pos.y === y && etat.pas < a.part);
  const cellule = Math.min(64, Math.floor(320 / Math.max(defi.taille.l, defi.taille.h)));

  const onglets = <div role="tablist" style={{ display: "flex", gap: 6, marginBottom: 10 }}>
    {([["jouer", "🎮 Défis"], ["cartes", `🃏 Les cartes (${CARTES.length})`]] as const).map(([k, l]) => <button key={k} role="tab" data-test={`motipy-vue-${k}`} aria-selected={vue === k} onClick={() => setVue(k)} style={{ ...gros, fontSize: 14, fontWeight: 800, background: vue === k ? V.vert : V.carte }}>{l}</button>)}
  </div>;
  if (vue === "cartes") return <div style={{ fontFamily: SA, color: V.texte }}>{onglets}<GalerieCartes /></div>;
  return (
    <div style={{ fontFamily: SA, color: V.texte }}>
      {onglets}
      <div style={{ background: "rgba(245,158,11,0.12)", border: `1px solid ${V.or}`, borderRadius: 12, padding: "8px 12px", fontSize: 12.5, marginBottom: 12 }}>
        Prototype : défis et consignes à valider ; cartes illustrées de la série 1 (dessins originaux). Non visible des familles ; aucune donnée enregistrée.
      </div>
      <div role="tablist" style={{ display: "flex", gap: 6, marginBottom: 10 }}>
        {(["PS", "MS", "GS", "CP"] as Niveau[]).map(n => <button key={n} role="tab" aria-selected={niveau === n} style={{ ...gros, fontSize: 16, fontWeight: 800, background: niveau === n ? V.vert : V.carte }} onClick={() => { setNiveau(n); choisir(DEFIS.find(d => d.niveau === n)!); }}>{n}</button>)}
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
        {defisNiveau.map((d, i) => <button key={d.id} style={{ ...gros, fontSize: 13, background: defi.id === d.id ? "rgba(34,197,94,0.3)" : V.carte }} onClick={() => choisir(d)}>{i + 1}. {d.titre}</button>)}
      </div>
      <div style={{ fontSize: 15, marginBottom: 8 }}>{defi.consigne}</div>

      <div aria-label="Plateau" style={{ display: "grid", gridTemplateColumns: `repeat(${defi.taille.l}, ${cellule}px)`, gap: 3, marginBottom: 12, justifyContent: "center" }}>
        {Array.from({ length: defi.taille.h }).flatMap((_, y) => Array.from({ length: defi.taille.l }).map((__, x) => {
          const ici = etat.pos.x === x && etat.pos.y === y; const k = cle(x, y);
          const fruitPris = etat.fruits.includes(k);
          return <div key={k} data-case={k} style={{ width: cellule, height: cellule, borderRadius: 10, background: obst.has(k) ? "rgba(120,72,30,0.55)" : eauCases.has(k) ? "rgba(95,179,224,0.35)" : "rgba(34,197,94,0.14)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: cellule * 0.5, position: "relative" }}>
            {obst.has(k) ? <PieceTronc taille={cellule - 8} /> : eauCases.has(k) ? <PieceEau taille={cellule - 4} /> : animalIci(x, y) && !ici ? <PieceAnimal taille={cellule - 8} nom={animalIci(x, y)!.nom} /> : ici ? <span data-colibri style={{ display: "inline-block", transform: defi.niveau === "CP" ? `rotate(${ROT[etat.dir]}deg)` : undefined, transition: "transform .2s" }}><PieceColibri taille={cellule - 6} /></span>
              : defi.arrivee.x === x && defi.arrivee.y === y ? <PieceCarbet taille={cellule - 8} /> : fruits.has(k) && !fruitPris ? <PieceFruit taille={cellule - 14} /> : ""}
          </div>;
        }))}
      </div>

      <div style={{ fontSize: 12.5, color: V.doux, marginBottom: 4 }}>Mon programme ({total}/{defi.maxCartes} cartes){defi.debogage ? " — touche la carte fausse, puis sa remplaçante" : " — touche une carte pour la retirer"}</div>
      <div aria-label="Programme" style={{ display: "flex", flexWrap: "wrap", gap: 6, minHeight: 64, padding: 6, borderRadius: 12, border: `1px dashed ${V.ligne}`, marginBottom: 10 }}>
        {prog.map((c, i) => <button key={i} data-carte-programme={i} style={{ ...gros, borderColor: aRemplacer === i ? V.or : V.ligne, fontSize: c.t === "repeter" || c.t === "si_obstacle" ? 14 : 24 }}
          onClick={() => { setResultat(null); setAnim(null); if (defi.debogage) setARemplacer(aRemplacer === i ? null : i); else setProg(p => p.filter((_, j) => j !== i)); }}><Visuel c={c} /></button>)}
        {boucle && <span data-boucle-ouverte style={{ ...gros, borderColor: "#a855f7", fontSize: 14 }}>{mini(boucle.n === 0 ? { t: "jusqu_arrivee", corps: [] } : { t: "repeter", n: boucle.n, corps: [] }, 40)} ( {boucle.corps.map((x, i) => <Visuel key={i} c={x} t={30} />)} … )</span>}
      </div>

      <div aria-label="Cartes disponibles" style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
        {defi.cartes.includes("fleche") && (["N", "E", "S", "O"] as Dir[]).map(d => <button key={d} aria-label={`Flèche ${d}`} style={gros} onClick={() => ajouter({ t: "fleche", d })}>{mini({ t: "fleche", d })}</button>)}
        {defi.cartes.includes("avancer") && <button aria-label="Avancer" style={gros} onClick={() => ajouter({ t: "avancer" })}>{mini({ t: "avancer" })}</button>}
        {defi.cartes.includes("gauche") && <button aria-label="Tourner à gauche" style={gros} onClick={() => ajouter({ t: "gauche" })}>{mini({ t: "gauche" })}</button>}
        {defi.cartes.includes("droite") && <button aria-label="Tourner à droite" style={gros} onClick={() => ajouter({ t: "droite" })}>{mini({ t: "droite" })}</button>}
        {defi.cartes.includes("ramasser") && <button aria-label="Ramasser" style={gros} onClick={() => ajouter({ t: "ramasser" })}>{mini({ t: "ramasser" })}</button>}
        {defi.cartes.includes("repeter") && !boucle && aRemplacer === null && [2, 3, 4, 7].map(n => <button key={n} aria-label={`Répéter ${n} fois`} style={{ ...gros, fontSize: 15, borderColor: "#a855f7" }} onClick={() => { if (total + 1 > defi.maxCartes) return; setBoucle({ n, corps: [] }); }}>{mini({ t: "repeter", n, corps: [] })}</button>)}
        {boucle && <button style={{ ...gros, fontSize: 14, borderColor: "#a855f7" }} onClick={fermerBoucle}>Fermer la boucle</button>}
        {defi.cartes.includes("si_obstacle") && <button aria-label="Si obstacle tourner à droite sinon avancer" style={{ ...gros, fontSize: 13, borderColor: "#60a5fa" }} onClick={() => { if (total + 3 > defi.maxCartes) return; const c: Carte = { t: "si_obstacle", alors: [{ t: "droite" }], sinon: [{ t: "avancer" }] }; if (boucle) setBoucle({ ...boucle, corps: [...boucle.corps, c] }); else setProg(p => [...p, c]); }}>{mini({ t: "si_obstacle", alors: [], sinon: [] })}</button>}
        {defi.cartes.includes("reculer") && <button aria-label="Reculer" style={gros} onClick={() => ajouter({ t: "reculer" })}>{mini({ t: "reculer" })}</button>}
        {defi.cartes.includes("demi_tour") && <button aria-label="Demi-tour" style={gros} onClick={() => ajouter({ t: "demi_tour" })}>{mini({ t: "demi_tour" })}</button>}
        {defi.cartes.includes("si_fruit") && <button aria-label="Si fruit ramasser" style={{ ...gros, borderColor: "#60a5fa" }} onClick={() => { if (total + 2 > defi.maxCartes) { setResultat({ statut: "trop_long", message: `${defi.maxCartes} cartes au maximum pour ce défi.` }); return; } const c: Carte = { t: "si_fruit", alors: [{ t: "ramasser" }] }; if (boucle) setBoucle({ ...boucle, corps: [...boucle.corps, c] }); else setProg(p => [...p, c]); }}>{mini({ t: "si_fruit", alors: [] })}</button>}
        {defi.cartes.includes("sauter") && <button aria-label="Sauter la crique" style={gros} onClick={() => ajouter({ t: "sauter" })}>{mini({ t: "sauter" })}</button>}
        {defi.cartes.includes("attendre") && <button aria-label="Attendre" style={gros} onClick={() => ajouter({ t: "attendre" })}>{mini({ t: "attendre" })}</button>}
        {defi.cartes.includes("si_animal") && <button aria-label="Si un animal attendre sinon avancer" style={{ ...gros, borderColor: "#60a5fa" }} onClick={() => { if (total + 3 > defi.maxCartes) { setResultat({ statut: "trop_long", message: `${defi.maxCartes} cartes au maximum pour ce défi.` }); return; } const c: Carte = { t: "si_animal", alors: [{ t: "attendre" }], sinon: [{ t: "avancer" }] }; if (boucle) setBoucle({ ...boucle, corps: [...boucle.corps, c] }); else setProg(p => [...p, c]); }}>{mini({ t: "si_animal", alors: [], sinon: [] })}</button>}
        {defi.cartes.includes("si_eau") && <button aria-label="Si la crique sauter sinon avancer" style={{ ...gros, borderColor: "#60a5fa" }} onClick={() => { if (total + 3 > defi.maxCartes) { setResultat({ statut: "trop_long", message: `${defi.maxCartes} cartes au maximum pour ce défi.` }); return; } const c: Carte = { t: "si_eau", alors: [{ t: "sauter" }], sinon: [{ t: "avancer" }] }; if (boucle) setBoucle({ ...boucle, corps: [...boucle.corps, c] }); else setProg(p => [...p, c]); }}>{mini({ t: "si_eau", alors: [], sinon: [] })}</button>}
        {defi.cartes.includes("jusqu_arrivee") && !boucle && aRemplacer === null && <button aria-label="Répéter jusqu'au carbet" style={{ ...gros, borderColor: "#a855f7" }} onClick={() => { if (total + 1 > defi.maxCartes) return; setBoucle({ n: 0, corps: [] }); }}>{mini({ t: "jusqu_arrivee", corps: [] })}</button>}
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button style={{ ...gros, background: V.vert, fontSize: 16, fontWeight: 800, padding: "4px 20px" }} onClick={lancer}>▶ Jouer</button>
        <button style={{ ...gros, fontSize: 15 }} onClick={() => choisir(defi)}>Recommencer</button>
        {defi.debogage && <button style={{ ...gros, fontSize: 13 }} onClick={() => { const i = premiereCarteFautive(defi, prog); setResultat({ statut: "aide", message: i === null ? "Le programme fonctionne." : `Indice pour l'adulte : regardez la carte n° ${i + 1}.` }); }}>Indice</button>}
      </div>
      {resultat && <div role="status" style={{ marginTop: 12, padding: 12, borderRadius: 12, fontSize: 16, background: resultat.statut === "reussi" ? "rgba(34,197,94,0.2)" : "rgba(245,158,11,0.15)", color: resultat.statut === "reussi" ? "#4ade80" : V.texte }}>{resultat.statut === "reussi" && resultat.etoiles ? <span data-etoiles={resultat.etoiles} aria-label={`${resultat.etoiles} étoiles sur 3`} style={{ display: "inline-flex", gap: 3, marginRight: 8, verticalAlign: "middle" }}>{[1, 2, 3].map(i => <svg key={i} width="20" height="20" viewBox="0 0 24 24"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z" fill={i <= resultat.etoiles! ? "#f5c542" : "none"} stroke="#f5c542" strokeWidth="1.5" /></svg>)}</span> : null}{resultat.message}{resultat.statut === "reussi" && resultat.etoiles === 2 ? " Essaie avec moins de cartes pour la troisième étoile." : ""}</div>}
    </div>
  );
}
