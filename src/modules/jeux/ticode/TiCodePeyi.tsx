"use client";
// ═══════════════════════════════════════════════════════════
// Ti-Code Péyi — première scène jouable (Bellaïa Play, univers jeunesse et pédagogique).
// Décor illustré original en SVG (aucune ressource externe, aucun coût), Ti-Colibri animé, commandes en icônes,
// exécution animée, erreur signalée visuellement et à voix haute (synthèse vocale de l'appareil, gratuite),
// étoiles, niveaux, sauvegarde locale de la progression. Aucune donnée personnelle, aucune IA.
// ═══════════════════════════════════════════════════════════
import React, { useEffect, useMemo, useRef, useState } from "react";
import { NIVEAUX, executer, lireGrille, caseEn, tailleProgramme, progressionVide, enregistrerReussite, niveauOuvert, totalEtoiles, type Instruction, type Direction, type Niveau, type Progression, type Resultat } from "./moteur";

const CLE = "bellaia_play_ticode_progression";
const T = 84; // taille d'une case (unités SVG)
const POLICE = "'Baloo 2','Nunito','Trebuchet MS',system-ui,sans-serif";
const DECORS: Record<Niveau["decor"], { ciel: [string, string]; canopee: string; sol: string; nom: string }> = {
  foret: { ciel: ["#bfe8d4", "#e9f7d9"], canopee: "#2f7a4b", sol: "#5f9d4a", nom: "Forêt amazonienne" },
  fleuve: { ciel: ["#b8e1f2", "#e6f6ee"], canopee: "#2e7650", sol: "#6aa556", nom: "Bord du fleuve" },
  village: { ciel: ["#ffe3bf", "#fff4dc"], canopee: "#3d8b55", sol: "#8cb25a", nom: "Village créole" },
  mangrove: { ciel: ["#c7e6e8", "#eef8f1"], canopee: "#2c6e57", sol: "#5c8f5a", nom: "Mangrove" },
  plage: { ciel: ["#bfe3ff", "#fff7e0"], canopee: "#3f8f5f", sol: "#e9d39a", nom: "Plage" },
  jardin: { ciel: ["#d9f0c8", "#fbf6e4"], canopee: "#3b8a4e", sol: "#7fb85a", nom: "Jardin tropical" },
};

function parler(texte: string) {
  try { const s = window.speechSynthesis; if (!s) return; s.cancel(); const u = new SpeechSynthesisUtterance(texte); u.lang = "fr-FR"; u.rate = 0.95; u.pitch = 1.1; s.speak(u); } catch { /* voix indisponible : le texte reste affiché */ }
}
function son(type: "pas" | "ok" | "ko") {
  try {
    const C = (window as any).AudioContext || (window as any).webkitAudioContext; if (!C) return;
    const ctx = new C(); const o = ctx.createOscillator(); const g = ctx.createGain(); o.connect(g); g.connect(ctx.destination);
    const f = type === "pas" ? [660] : type === "ok" ? [523, 659, 784, 1047] : [330, 247];
    f.forEach((hz, i) => o.frequency.setValueAtTime(hz, ctx.currentTime + i * 0.12));
    g.gain.setValueAtTime(0.06, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.12 * f.length + 0.15);
    o.start(); o.stop(ctx.currentTime + 0.12 * f.length + 0.2);
  } catch { /* audio indisponible */ }
}

// ── Pièces graphiques (SVG originaux) ──
function Colibri({ x, y, dir, etat }: { x: number; y: number; dir: Direction; etat: "repos" | "vol" | "joie" | "oups" }) {
  const sens = dir === "gauche" ? -1 : 1;
  return (
    <g style={{ transform: `translate(${x}px, ${y}px)`, transition: "transform 420ms cubic-bezier(.4,1.3,.5,1)" }}>
      <g className={etat === "joie" ? "tc-sautille" : etat === "oups" ? "tc-tremble" : "tc-plane"} transform={`scale(${sens},1)`}>
        <ellipse cx="0" cy="30" rx="18" ry="5" fill="#000" opacity=".12" />
        <g className="tc-aile"><path d="M-2 -6 C -26 -34, -40 -20, -30 -4 C -22 4, -10 0, -2 -6 Z" fill="#7fd3c4" stroke="#2c7f73" strokeWidth="1.5" /></g>
        <path d="M-22 4 C -34 10, -38 20, -30 22 C -24 18, -18 12, -14 8 Z" fill="#1f6f63" />
        <ellipse cx="0" cy="2" rx="17" ry="12" fill="#1fa58c" />
        <ellipse cx="4" cy="6" rx="10" ry="7" fill="#e8f6ee" />
        <path d="M6 -2 C 10 6, 16 8, 18 4 C 16 -2, 10 -4, 6 -2 Z" fill="#e2456b" />
        <circle cx="12" cy="-8" r="9" fill="#1fa58c" />
        <circle cx="15" cy="-10" r="2.6" fill="#132a26" /><circle cx="15.8" cy="-10.8" r=".9" fill="#fff" />
        <path d="M20 -8 L 40 -6 L 20 -5 Z" fill="#3b2b20" />
        {etat === "oups" && <text x="-6" y="-26" fontSize="18" fontFamily={POLICE} fill="#c0392b">?!</text>}
      </g>
    </g>
  );
}
function Fromager({ x, y }: { x: number; y: number }) {
  return (<g transform={`translate(${x},${y})`}>
    <path d="M-14 34 C -12 10, -10 -6, -6 -18 L 6 -18 C 10 -6, 12 10, 14 34 Z" fill="#8a6a4f" />
    <path d="M-30 34 C -22 26, -16 24, -12 22 M 30 34 C 22 26, 16 24, 12 22" stroke="#6e523c" strokeWidth="6" fill="none" strokeLinecap="round" />
    <circle cx="-14" cy="-26" r="18" fill="#2f7d4a" /><circle cx="12" cy="-30" r="20" fill="#3a9157" /><circle cx="0" cy="-42" r="18" fill="#45a463" />
  </g>);
}
function Fleur({ x, y }: { x: number; y: number }) {
  return (<g transform={`translate(${x},${y})`} className="tc-balance">
    <path d="M0 28 L 0 6" stroke="#3f8f4f" strokeWidth="3" />
    {[0, 72, 144, 216, 288].map(a => <ellipse key={a} cx="0" cy="-8" rx="7" ry="12" fill="#e8436b" transform={`rotate(${a})`} />)}
    <circle r="5" fill="#ffd166" /><path d="M0 0 L 0 -18" stroke="#ffd166" strokeWidth="2" />
  </g>);
}
function Nid({ x, y }: { x: number; y: number }) {
  return (<g transform={`translate(${x},${y})`}>
    <ellipse cx="0" cy="10" rx="30" ry="14" fill="#8b5e34" />
    {[-20, -8, 4, 16].map(d => <path key={d} d={`M${d - 8} 6 Q ${d} 18 ${d + 10} 4`} stroke="#5c3b1e" strokeWidth="2" fill="none" />)}
    <ellipse cx="0" cy="4" rx="20" ry="7" fill="#4a2f17" />
    <ellipse cx="-6" cy="2" rx="5" ry="4" fill="#f3efe4" /><ellipse cx="5" cy="2" rx="5" ry="4" fill="#efe9da" />
  </g>);
}
function Fleche({ dir, taille = 30 }: { dir: Direction; taille?: number }) {
  const r = { droite: 0, bas: 90, gauche: 180, haut: 270 }[dir];
  return (<svg width={taille} height={taille} viewBox="-16 -16 32 32" aria-hidden><g transform={`rotate(${r})`}>
    <path d="M-11 -4 L 3 -4 L 3 -11 L 13 0 L 3 11 L 3 4 L -11 4 Z" fill="currentColor" stroke="rgba(0,0,0,.25)" strokeWidth="1" strokeLinejoin="round" /></g></svg>);
}

function Scene({ n, pos, dir, etat, erreurCase, butinees }: { n: Niveau; pos: { x: number; y: number }; dir: Direction; etat: "repos" | "vol" | "joie" | "oups"; erreurCase: { x: number; y: number } | null; butinees: Set<string> }) {
  const g = lireGrille(n); const d = DECORS[n.decor];
  const W = Math.max(g.largeur, 4) * T + 80, H = g.hauteur * T + 150, ox = 40, oy = 110;
  const cases: React.ReactElement[] = [];
  n.grille.forEach((ligne, y) => [...ligne].forEach((c, x) => {
    const cx = ox + x * T, cy = oy + y * T;
    if (c === "~") cases.push(<g key={`e${x}${y}`}><rect x={cx + 2} y={cy + 2} width={T - 4} height={T - 4} rx="18" fill="#4fb3d9" /><path className="tc-vague" d={`M${cx + 10} ${cy + 34} q 12 -8 24 0 t 24 0 t 24 0`} stroke="#d8f3ff" strokeWidth="3" fill="none" /><path className="tc-vague tc-vague2" d={`M${cx + 6} ${cy + 56} q 12 -8 24 0 t 24 0 t 24 0`} stroke="#bfe9fb" strokeWidth="3" fill="none" /></g>);
    else if (c !== " ") cases.push(<g key={`c${x}${y}`}><rect x={cx + 3} y={cy + 3} width={T - 6} height={T - 6} rx="22" fill="#d8b47a" /><rect x={cx + 8} y={cy + 8} width={T - 16} height={T - 16} rx="18" fill="#e6c891" /><circle cx={cx + 22} cy={cy + 60} r="4" fill="#b8925e" /><circle cx={cx + 58} cy={cy + 26} r="3" fill="#b8925e" /></g>);
  }));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block", borderRadius: 24 }} role="img" aria-label={`${d.nom} : ${n.titre}`}>
      <defs><linearGradient id="tc-ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={d.ciel[0]} /><stop offset="1" stopColor={d.ciel[1]} /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#tc-ciel)" />
      <circle cx={W - 70} cy="48" r="26" fill="#fff4c2" opacity=".9" />
      <path d={`M0 96 C ${W * .15} 50, ${W * .3} 90, ${W * .45} 62 S ${W * .8} 40, ${W} 80 L ${W} 130 L 0 130 Z`} fill={d.canopee} opacity=".55" />
      <path d={`M0 116 C ${W * .2} 84, ${W * .4} 118, ${W * .6} 92 S ${W * .9} 96, ${W} 108 L ${W} ${H} L 0 ${H} Z`} fill={d.sol} />
      {n.decor === "village" && <g transform={`translate(${W - 120},40)`} opacity=".9"><rect x="0" y="30" width="70" height="44" fill="#f6e2c2" stroke="#b9895b" /><path d="M-8 32 L 35 2 L 78 32 Z" fill="#c0563f" /><rect x="28" y="48" width="14" height="26" fill="#6d4c33" /><rect x="8" y="42" width="12" height="12" fill="#7cc0d8" /></g>}
      {[[16, H - 30], [W - 30, H - 26], [W / 2, H - 14]].map(([fx, fy], i) => <g key={i} transform={`translate(${fx},${fy})`} className="tc-balance">{[-30, -10, 10, 30].map(a => <path key={a} d="M0 0 Q 6 -22 0 -40" stroke="#2f7d4a" strokeWidth="5" fill="none" transform={`rotate(${a})`} strokeLinecap="round" />)}</g>)}
      {cases}
      {erreurCase && <rect x={ox + erreurCase.x * T + 3} y={oy + erreurCase.y * T + 3} width={T - 6} height={T - 6} rx="22" fill="none" stroke="#e74c3c" strokeWidth="5" className="tc-pulse" />}
      {n.grille.map((ligne, y) => [...ligne].map((c, x) => {
        const cx = ox + x * T + T / 2, cy = oy + y * T + T / 2;
        if (c === "#") return <Fromager key={`f${x}${y}`} x={cx} y={cy - 6} />;
        if (c === "*" && !butinees.has(`${x},${y}`)) return <Fleur key={`fl${x}${y}`} x={cx} y={cy - 6} />;
        if (c === "N") return <Nid key="nid" x={cx} y={cy} />;
        return null;
      }))}
      <Colibri x={ox + pos.x * T + T / 2} y={oy + pos.y * T + T / 2 - 14} dir={dir} etat={etat} />
    </svg>
  );
}

export default function TiCodePeyi() {
  const [prog, setProg] = useState<Progression>(progressionVide());
  const [indice, setIndice] = useState<number | null>(null);
  useEffect(() => { try { const s = localStorage.getItem(CLE); if (s) setProg(JSON.parse(s)); } catch { /* stockage indisponible */ } }, []);
  const sauver = (p: Progression) => { setProg(p); try { localStorage.setItem(CLE, JSON.stringify(p)); } catch { /* mode privé */ } };
  return (
    <div style={{ minHeight: "100dvh", background: "linear-gradient(180deg,#0f3b2e,#16533e 40%,#1d6b4c)", fontFamily: POLICE, color: "#fffaf0", paddingBottom: "calc(env(safe-area-inset-bottom,0px) + 24px)" }}>
      <style>{CSS}</style>
      {indice === null
        ? <Accueil prog={prog} onChoisir={setIndice} />
        : <Partie key={indice} n={NIVEAUX[indice]} index={indice} onQuitter={() => setIndice(null)} onSuivant={() => setIndice(i => (i! + 1 < NIVEAUX.length ? i! + 1 : null))}
            onReussite={(e) => sauver(enregistrerReussite(prog, NIVEAUX[indice].id, e))} />}
    </div>
  );
}

function Accueil({ prog, onChoisir }: { prog: Progression; onChoisir: (i: number) => void }) {
  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: "calc(env(safe-area-inset-top,0px) + 18px) 16px 0" }}>
      <div style={{ position: "relative", borderRadius: 28, overflow: "hidden", boxShadow: "0 18px 40px rgba(0,0,0,.35)" }}>
        <Scene n={{ ...NIVEAUX[0], grille: ["D..*.N"] }} pos={{ x: 0, y: 0 }} dir="droite" etat="vol" erreurCase={null} butinees={new Set()} />
        <div style={{ position: "absolute", left: 18, top: 14 }}>
          <div style={{ fontSize: 13, letterSpacing: 2, textTransform: "uppercase", color: "#1e5a43", fontWeight: 800 }}>Bellaïa Play · Mo Ti-Péyi</div>
          <h1 style={{ margin: 0, fontSize: 38, lineHeight: 1.05, color: "#0f3b2e", fontWeight: 900 }}>Ti-Code Péyi</h1>
        </div>
      </div>
      <p style={{ fontSize: 17, lineHeight: 1.5, margin: "18px 4px" }}>Aide Ti-Colibri à traverser la Guyane en programmant son chemin. ⭐ {totalEtoiles(prog)} / {NIVEAUX.length * 3}</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", gap: 12 }}>
        {NIVEAUX.map((n, i) => {
          const ouvert = niveauOuvert(prog, i), e = prog.etoiles[n.id] || 0;
          return (
            <button key={n.id} data-testid={`niveau-${n.id}`} disabled={!ouvert} onClick={() => onChoisir(i)}
              style={{ textAlign: "left", minHeight: 96, border: "none", borderRadius: 22, padding: 16, cursor: ouvert ? "pointer" : "not-allowed", fontFamily: POLICE,
                background: ouvert ? "linear-gradient(135deg,#fff8e6,#ffe9b8)" : "rgba(255,255,255,.12)", color: ouvert ? "#0f3b2e" : "rgba(255,250,240,.6)", boxShadow: ouvert ? "0 8px 18px rgba(0,0,0,.25)" : "none" }}>
              <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 1, textTransform: "uppercase", opacity: .75 }}>Niveau {i + 1} · {n.notion === "boucle" ? "Boucles" : n.notion === "debogage" ? "Trouve et corrige l'erreur" : "Séquences"}</div>
              <div style={{ fontSize: 19, fontWeight: 900, margin: "4px 0" }}>{n.titre}</div>
              <div aria-label={`${e} étoile(s) sur 3`} style={{ fontSize: 20, letterSpacing: 2 }}>{[1, 2, 3].map(k => <span key={k} style={{ color: k <= e ? "#f2a900" : "rgba(15,59,46,.25)" }}>★</span>)}{!ouvert && <span style={{ fontSize: 14, marginLeft: 8 }}>Verrouillé</span>}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Partie({ n, index, onQuitter, onSuivant, onReussite }: { n: Niveau; index: number; onQuitter: () => void; onSuivant: () => void; onReussite: (etoiles: number) => void }) {
  const g = useMemo(() => lireGrille(n), [n]);
  const [programme, setProgramme] = useState<Instruction[]>(n.programmeBugge ? [...n.programmeBugge] : []);
  const [repete, setRepete] = useState<number | null>(null); // nombre de répétitions en cours de saisie
  const [corpsRepete, setCorpsRepete] = useState<Direction[]>([]);
  const [pos, setPos] = useState(g.depart); const [dir, setDir] = useState<Direction>("droite");
  const [etat, setEtat] = useState<"repos" | "vol" | "joie" | "oups">("repos");
  const [enCours, setEnCours] = useState(false); const [actif, setActif] = useState<number | null>(null);
  const [message, setMessage] = useState(n.consigne); const [resultat, setResultat] = useState<Resultat | null>(null);
  const [erreurCase, setErreurCase] = useState<{ x: number; y: number } | null>(null); const [butinees, setButinees] = useState<Set<string>>(new Set());
  const [voix, setVoix] = useState(true);
  const minuteur = useRef<any[]>([]);
  useEffect(() => { if (voix) parler(n.consigne); return () => { minuteur.current.forEach(clearTimeout); try { window.speechSynthesis?.cancel(); } catch {} }; }, []); // eslint-disable-line

  const reinit = () => { minuteur.current.forEach(clearTimeout); setPos(g.depart); setDir("droite"); setEtat("repos"); setActif(null); setErreurCase(null); setButinees(new Set()); setResultat(null); setEnCours(false); };
  const ajouter = (d: Direction) => { if (enCours) return; reinit(); if (repete !== null) setCorpsRepete(c => [...c, d]); else setProgramme(p => [...p, { type: "avance", dir: d }]); son("pas"); };
  const validerRepete = () => { if (repete && corpsRepete.length) setProgramme(p => [...p, { type: "repete", fois: repete, corps: corpsRepete.map(d => ({ type: "avance", dir: d })) }]); setRepete(null); setCorpsRepete([]); };

  const lancer = () => {
    if (enCours) return; reinit(); setEnCours(true); setEtat("vol");
    const r = executer(n, programme); const pas = 520;
    r.etapes.forEach((e, i) => minuteur.current.push(setTimeout(() => {
      setActif(i); setDir(e.dir);
      if (e.etat === "ok") { setPos(e.pos); son("pas"); if (caseEn(n, e.pos) === "fleur") setButinees(b => new Set(b).add(`${e.pos.x},${e.pos.y}`)); }
      else { const [dx, dy] = ({ haut: [0, -1], bas: [0, 1], gauche: [-1, 0], droite: [1, 0] } as const)[e.dir]; setErreurCase({ x: e.pos.x + dx, y: e.pos.y + dy }); }
    }, (i + 1) * pas)));
    minuteur.current.push(setTimeout(() => {
      setResultat(r); setEnCours(false);
      if (r.reussi) { setEtat("joie"); son("ok"); const t = `Bravo ! Ti-Colibri est arrivé au nid. ${r.etoiles} étoile${r.etoiles > 1 ? "s" : ""} !`; setMessage(t); if (voix) parler(t); onReussite(r.etoiles); }
      else { setEtat("oups"); son("ko"); setMessage(r.erreur!.motif); if (voix) parler(r.erreur!.motif); }
    }, (r.etapes.length + 1) * pas));
  };

  const plat = useMemo(() => programme.map((ins, i) => ({ ins, i })), [programme]);
  return (
    <div style={{ maxWidth: 760, margin: "0 auto", padding: "calc(env(safe-area-inset-top,0px) + 12px) 14px 0" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
        <button onClick={onQuitter} aria-label="Revenir aux niveaux" style={btnRond}>‹</button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 12, opacity: .75, letterSpacing: 1, textTransform: "uppercase" }}>Niveau {index + 1} · {DECORS[n.decor].nom}</div>
          <div style={{ fontSize: 21, fontWeight: 900 }}>{n.titre}</div>
        </div>
        <button onClick={() => { setVoix(v => !v); try { window.speechSynthesis?.cancel(); } catch {} }} aria-label={voix ? "Couper la voix" : "Activer la voix"} style={btnRond}>{voix ? "🔊" : "🔈"}</button>
      </div>
      <div style={{ borderRadius: 26, overflow: "hidden", boxShadow: "0 14px 34px rgba(0,0,0,.35)" }}><Scene n={n} pos={pos} dir={dir} etat={etat} erreurCase={erreurCase} butinees={butinees} /></div>
      <div role="status" aria-live="polite" data-testid="message" style={{ margin: "12px 2px", padding: "12px 14px", borderRadius: 18, background: resultat?.reussi ? "#fff3c4" : resultat ? "#ffe1dc" : "rgba(255,255,255,.12)", color: resultat ? "#2b2118" : "#fffaf0", fontSize: 17, lineHeight: 1.4, fontWeight: 700 }}>
        {message}{resultat?.reussi && <span style={{ marginLeft: 8, letterSpacing: 2 }} className="tc-etoiles">{[1, 2, 3].map(k => <span key={k} style={{ color: k <= resultat.etoiles ? "#f2a900" : "#d9cfb6" }}>★</span>)}</span>}
      </div>
      <div style={{ fontSize: 13, opacity: .8, margin: "0 2px 6px" }}>Mon programme · {tailleProgramme(programme)} bloc{tailleProgramme(programme) > 1 ? "s" : ""}{n.programmeBugge ? " · touche une flèche pour la changer" : ""}</div>
      <div data-testid="programme" style={{ display: "flex", flexWrap: "wrap", gap: 8, minHeight: 58, padding: 10, borderRadius: 18, background: "rgba(0,0,0,.18)" }}>
        {plat.length === 0 && <span style={{ opacity: .6, alignSelf: "center" }}>Touche les flèches ci-dessous…</span>}
        {plat.map(({ ins, i }) => ins.type === "avance"
          ? <button key={i} aria-label={`Flèche ${ins.dir}`} onClick={() => { if (enCours) return; reinit(); const ordre: Direction[] = ["droite", "bas", "gauche", "haut"]; setProgramme(p => p.map((x, k) => k === i && x.type === "avance" ? { type: "avance", dir: ordre[(ordre.indexOf(x.dir) + 1) % 4] } : x)); }}
              style={{ ...bloc, outline: actif !== null && i === indexActif(programme, actif) ? "4px solid #ffd166" : "none" }}><Fleche dir={ins.dir} /></button>
          : <div key={i} style={{ ...bloc, width: "auto", padding: "0 10px", gap: 4, background: "#8e5bd6", color: "#fff" }}>↻ {ins.fois}× {ins.corps.map((c, k) => c.type === "avance" ? <Fleche key={k} dir={c.dir} taille={22} /> : null)}</div>)}
      </div>
      {repete !== null && <div style={{ marginTop: 8, padding: 10, borderRadius: 16, background: "rgba(142,91,214,.35)", fontSize: 15 }}>Répète {repete} fois : {corpsRepete.map((d, k) => <Fleche key={k} dir={d} taille={22} />)} <button onClick={validerRepete} style={{ ...petit, marginLeft: 8 }}>Valider la boucle</button></div>}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginTop: 12 }}>
        {(["gauche", "haut", "bas", "droite"] as Direction[]).map(d => <button key={d} data-testid={`fleche-${d}`} aria-label={`Ajouter ${d}`} onClick={() => ajouter(d)} disabled={enCours} style={{ ...commande, color: "#0f3b2e" }}><Fleche dir={d} taille={36} /></button>)}
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
        {n.boucleAutorisee && repete === null && <button data-testid="repete" onClick={() => { reinit(); setRepete(r => r ?? 6); }} style={{ ...petit, background: "#8e5bd6", color: "#fff" }}>↻ Répète…</button>}
        {repete !== null && [2, 3, 4, 5, 6].map(k => <button key={k} onClick={() => setRepete(k)} style={{ ...petit, background: repete === k ? "#ffd166" : undefined }}>{k}×</button>)}
        <button onClick={() => { reinit(); setProgramme(p => p.slice(0, -1)); }} disabled={enCours || !programme.length} style={petit}>Retirer</button>
        <button onClick={() => { reinit(); setProgramme(n.programmeBugge ? [...n.programmeBugge] : []); setMessage(n.consigne); }} disabled={enCours} style={petit}>Recommencer</button>
        <button data-testid="lancer" onClick={lancer} disabled={enCours || !programme.length} style={{ ...petit, flex: 1, minWidth: 140, background: "linear-gradient(135deg,#ffd166,#f2a900)", color: "#2b2118", fontSize: 19 }}>▶ Jouer</button>
      </div>
      {resultat?.reussi && <button data-testid="suivant" onClick={onSuivant} style={{ ...petit, width: "100%", marginTop: 12, background: "#fff8e6", color: "#0f3b2e", fontSize: 18 }}>{index + 1 < NIVEAUX.length ? "Niveau suivant ›" : "Retour aux niveaux"}</button>}
    </div>
  );
}
function indexActif(p: Instruction[], etape: number): number { // étape exécutée → bloc du programme (boucles comprises)
  let k = 0; for (let i = 0; i < p.length; i++) { const n = p[i].type === "avance" ? 1 : (p[i] as any).fois * (p[i] as any).corps.length; if (etape < k + n) return i; k += n; } return -1;
}
const btnRond: React.CSSProperties = { width: 46, height: 46, borderRadius: 23, border: "none", background: "rgba(255,255,255,.16)", color: "#fffaf0", fontSize: 24, cursor: "pointer", flexShrink: 0 };
const bloc: React.CSSProperties = { width: 52, height: 52, borderRadius: 14, border: "none", background: "#fff8e6", color: "#0f3b2e", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" };
const commande: React.CSSProperties = { height: 70, borderRadius: 20, border: "none", background: "linear-gradient(180deg,#fffaf0,#ffe9b8)", boxShadow: "0 6px 0 #c99a3d", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" };
const petit: React.CSSProperties = { minHeight: 48, padding: "0 16px", borderRadius: 16, border: "none", background: "rgba(255,255,255,.18)", color: "#fffaf0", fontFamily: POLICE, fontWeight: 800, fontSize: 16, cursor: "pointer" };
const CSS = `
@keyframes tc-aile { 0%,100% { transform: rotate(0deg) } 50% { transform: rotate(-28deg) } }
.tc-aile { transform-origin: -2px -6px; animation: tc-aile .14s linear infinite }
@keyframes tc-plane { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-4px) } }
.tc-plane { animation: tc-plane 1.2s ease-in-out infinite }
@keyframes tc-saut { 0%,100% { transform: translateY(0) scale(1) } 40% { transform: translateY(-16px) scale(1.08) } }
.tc-sautille { animation: tc-saut .5s ease-in-out 3 }
@keyframes tc-tremble { 0%,100% { transform: translateX(0) } 25% { transform: translateX(-4px) } 75% { transform: translateX(4px) } }
.tc-tremble { animation: tc-tremble .25s linear 3 }
@keyframes tc-vague { 0%,100% { transform: translateX(0) } 50% { transform: translateX(6px) } }
.tc-vague { animation: tc-vague 2.4s ease-in-out infinite } .tc-vague2 { animation-delay: -1.2s }
@keyframes tc-balance { 0%,100% { transform: rotate(-2deg) } 50% { transform: rotate(2deg) } }
.tc-balance { animation: tc-balance 3s ease-in-out infinite; transform-box: fill-box; transform-origin: bottom center }
@keyframes tc-pulse { 0%,100% { opacity: 1 } 50% { opacity: .35 } } .tc-pulse { animation: tc-pulse .7s ease-in-out infinite }
@keyframes tc-etoiles { 0% { transform: scale(.4); opacity: 0 } 70% { transform: scale(1.25) } 100% { transform: scale(1); opacity: 1 } } .tc-etoiles { display: inline-block; animation: tc-etoiles .6s ease-out }
@media (prefers-reduced-motion: reduce) { .tc-aile, .tc-plane, .tc-vague, .tc-balance, .tc-pulse { animation: none } }
button:disabled { opacity: .55 }
`;
