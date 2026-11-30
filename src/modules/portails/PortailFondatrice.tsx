"use client";
// ═══════════════════════════════════════════════════════════
// Portail fondatrice — centre de direction (prévisualisation).
// Accueil personnalisé, indicateurs réels (CA, encaissements, en attente,
// commandes, clientes, stocks critiques), Actions requises, agenda,
// univers en cartes illustrées, raccourcis personnalisables.
// Lecture seule : les outils existants restent accessibles tels quels
// (onOuvrir(section)). Aucune donnée n'est modifiée ici.
// Personnalisable : ordre et visibilité des blocs, raccourcis (centreDirection.ts).
// Réseau : une source en erreur n'affiche jamais « 0 » ; dernières données connues, datées.
// ═══════════════════════════════════════════════════════════
import React, { useEffect, useMemo, useState } from "react";
import { sbSelect } from "../events/eventsAtelierLib";
import { MARQUES, marqueDe } from "../../design/marques";
import { Surface, Titre, Indicateur, Puce, LogoMarque, Carrousel, BandeauInfo, type Banniere } from "../../design/composants";
import { REQUETE_ACTIONS, aTraiter, compterActions } from "../../lib/actionsRequises";
import { BLOCS, RACCOURCIS, CLE_PREFS, CLE_CACHE, PREFS_DEFAUT, lirePrefs, deplacer, basculerBloc, basculerRaccourci, fusionSource, affiche, type Prefs, type Source } from "./centreDirection";

const euros = (n: number) => (Number(n) || 0).toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
type Donnees = Record<"fin" | "crm" | "cmd" | "stocks" | "actions" | "agenda" | "unites", Source<any>>;
const SOURCES: [keyof Donnees, string, string][] = [
  ["fin", "v_dashboard_finances", "select=*"], ["crm", "v_dashboard_crm", "select=*"], ["cmd", "bellaia_commandes", ""],
  ["stocks", "v_stocks_critiques", "select=id,nom,univers,quantite,quantite_min&limit=50"], ["actions", "bellaia_actions", REQUETE_ACTIONS],
  ["agenda", "v_calendar_upcoming", "select=id,titre,date_debut,pole,countdown_label&limit=6"], ["unites", "business_units", "select=code,nom,couleur,statut,ordre&order=ordre.asc"],
];

export default function PortailFondatrice({ prenom = "Renée-Lise", onOuvrir: ouvrirParent, ouvrables }: { prenom?: string; onOuvrir?: (cle: string) => void; ouvrables?: string[] }) {
  const [info, setInfo] = useState("");
  // Chaque bouton ouvre un écran réel, ou affiche clairement son état (jamais de clic sans effet).
  const onOuvrir = (k: string) => {
    if (k === "univers") { document.getElementById("pf-univers")?.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    if (ouvrables && !ouvrables.includes(k)) { setInfo(k.startsWith("univers:") ? "Cet univers n'a pas encore d'espace de gestion dédié : il est en préparation." : "Cet écran n'est pas encore disponible."); setTimeout(() => setInfo(""), 3200); return; }
    ouvrirParent?.(k);
  };
  const m = MARQUES.GENERAL;
  const [d, setD] = useState<Donnees | null>(null);
  const [prefs, setPrefs] = useState<Prefs>(PREFS_DEFAUT);
  const [edition, setEdition] = useState(false);
  const [branche, setBranche] = useState<{ genere_le: string; production: string; commits: any[] } | null>(null);
  useEffect(() => { fetch("/core/rapport-branche.json").then(r => r.ok ? r.json() : null).then(setBranche).catch(() => setBranche(null)); }, []);
  useEffect(() => { try { setPrefs(lirePrefs(window.localStorage)); } catch { /* stockage indisponible : réglages par défaut */ } }, []);
  useEffect(() => { (async () => {
    let cache: Partial<Donnees> = {}; try { cache = JSON.parse(localStorage.getItem(CLE_CACHE) || "{}") || {}; } catch { /* rien */ }
    const debutMois = new Date(); debutMois.setDate(1);
    const lire = async (t: string, q: string) => { try { return { ok: true as const, valeur: await sbSelect<any>(t, q) }; } catch { return { ok: false as const }; } };
    const maintenant = new Date().toISOString();
    const lectures = await Promise.all(SOURCES.map(([, t, q]) => lire(t, t === "bellaia_commandes" ? `select=id,bu,total,statut,created_at&created_at=gte.${debutMois.toISOString().slice(0, 10)}&order=created_at.desc&limit=500` : q)));
    const n = Object.fromEntries(SOURCES.map(([k], i) => [k, fusionSource((cache as any)[k], lectures[i], maintenant)])) as Donnees;
    setD(n);
    const fraiches = Object.fromEntries(Object.entries(n).filter(([, v]) => !v.perimee)); // seules les lectures réussies remplacent le cache
    try { localStorage.setItem(CLE_CACHE, JSON.stringify({ ...cache, ...fraiches })); } catch { /* stockage plein ou indisponible */ }
  })(); }, []);
  const sauver = (p: Prefs) => { setPrefs(p); try { localStorage.setItem(CLE_PREFS, JSON.stringify(p)); } catch { /* stockage indisponible */ } };
  const heure = new Date().getHours(); const salut = heure < 12 ? "Bonjour" : heure < 18 ? "Bel après-midi" : "Bonsoir";
  const actions: any[] | null = d?.actions.valeur ? d.actions.valeur.filter(aTraiter) : null;
  const compte = d?.actions.valeur ? compterActions(d.actions.valeur) : null;
  const urgentes = useMemo(() => (actions || []).filter((a: any) => a.priorite === 1), [actions]);
  const unites: any[] = d?.unites.valeur || [];
  const bannieres: Banniere[] = useMemo(() => !d ? [] : [
    urgentes.length ? { id: "a", type: "promo", statut: "publiee", titre: `${urgentes.length} décision${urgentes.length > 1 ? "s" : ""} prioritaire${urgentes.length > 1 ? "s" : ""}`, texte: urgentes[0]?.titre, cta: "Voir les actions", destination: "actions" } : null,
    unites.length ? { id: "b", type: "promo", statut: "publiee", titre: "Vos univers", texte: `${unites.filter((u: any) => u.statut !== "archive").length} marques dans la maison Bellaïa`, cta: "Explorer", destination: "univers" } : null,
  ].filter(Boolean) as Banniere[], [d, urgentes, unites]);
  if (!d) return <div style={{ background: m.fond, minHeight: "100vh", color: m.doux, padding: 30, fontFamily: m.sans }}>Préparation de votre centre de direction…</div>;
  const perimees = Object.values(d).filter(s => s.perimee);
  const plusAncienne = perimees.map(s => s.le).filter(Boolean).sort()[0] as string | undefined;
  const fin = d.fin.valeur?.[0] || null, crm = d.crm.valeur?.[0] || null, cmd: any[] | null = d.cmd.valeur, stocks: any[] | null = d.stocks.valeur, agenda: any[] | null = d.agenda.valeur;
  const caMois = cmd ? cmd.filter((c: any) => !/annul/i.test(c.statut || "")).reduce((s: number, c: any) => s + (Number(c.total) || 0), 0) : null;
  const indispo = (quoi: string) => <div style={{ fontSize: 13, color: m.doux }}>{quoi} indisponible(s) pour le moment (réseau) : aucune valeur inventée.</div>;

  const blocs: Record<string, React.ReactNode> = {
    indicateurs: <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
      <Indicateur m={m} libelle="Facturé ce mois" valeur={affiche(fin?.ca_facture_mois, euros)} detail={fin ? `Encaissé ${euros(fin.encaisse_mois)}` : "Donnée indisponible"} onClick={() => onOuvrir("finances")} />
      <Indicateur m={m} libelle="En attente de paiement" valeur={affiche(fin?.total_en_attente, euros)} detail={!fin ? "Donnée indisponible" : fin.nb_factures_retard ? `${fin.nb_factures_retard} facture(s) en retard` : "Aucun retard"} tendance={fin?.nb_factures_retard ? "bas" : null} onClick={() => onOuvrir("finances")} />
      <Indicateur m={m} libelle="Commandes du mois" valeur={affiche(cmd?.length)} detail={caMois === null ? "Donnée indisponible" : `${euros(caMois)} commandés`} onClick={() => onOuvrir?.("commandes")} />
      <Indicateur m={m} libelle="Clientes actives" valeur={affiche(crm?.nb_clientes_actives)} detail={crm ? `${crm.nb_prospects ?? "—"} prospects` : "Donnée indisponible"} onClick={() => onOuvrir("clientes")} />
    </div>,
    actions: <Surface m={m} style={{ background: m.surface2 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}><Titre m={m} niveau={3} sur="À décider">Actions requises</Titre><button onClick={() => onOuvrir?.("actions")} style={{ background: "none", border: "none", color: m.accent, fontWeight: 700, fontSize: 13, minHeight: 44 }}>Tout voir{actions ? ` (${actions.length})` : ""}</button></div>
      {!actions ? indispo("Actions") : actions.slice(0, 4).map((a: any) => <div key={a.id} onClick={() => onOuvrir?.("actions")} style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "10px 0", borderTop: `1px solid ${m.ligne}`, cursor: "pointer" }}>
        <span style={{ width: 8, height: 8, borderRadius: 9, marginTop: 6, flex: "none", background: a.priorite === 1 ? m.secondaire : m.accent }} />
        <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 14, lineHeight: 1.35, overflowWrap: "anywhere" }}>{a.titre}</div><div style={{ fontSize: 11.5, color: m.doux, marginTop: 2 }}>{marqueDe(a.univers).nom}{a.date_limite ? ` · avant le ${new Date(a.date_limite).toLocaleDateString("fr-FR")}` : ""}</div></div>
      </div>)}
    </Surface>,
    raccourcis: <div>
      <Titre m={m} niveau={3} sur="Accès rapide">Mes raccourcis</Titre>
      <div data-test="pf-raccourcis" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }}>
        {prefs.raccourcis.map(k => RACCOURCIS.find(r => r[0] === k)).filter(Boolean).map(r => { const [k, l, i] = r!; return (
          <button key={k} data-test={`pf-rac-${k}`} onClick={() => onOuvrir?.(k)} style={{ background: m.surface, border: `1px solid ${m.ligne}`, borderRadius: m.rayon, padding: "14px 4px", minHeight: 88, color: m.texte, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, fontFamily: m.sans, boxShadow: m.ombre, minWidth: 0 }}>
            <span style={{ width: 38, height: 38, borderRadius: 99, display: "grid", placeItems: "center", background: `${m.accent}22`, color: m.accent, fontSize: 17 }}>{i}</span><span style={{ fontSize: 12, fontWeight: 600, textAlign: "center", overflowWrap: "anywhere" }}>{l}</span></button>); })}
      </div>
    </div>,
    univers: <div>
      <div id="pf-univers" style={{ scrollMarginTop: 12 }}><Titre m={m} niveau={3} sur="La maison Bellaïa">Mes univers</Titre></div>
      {!d.unites.valeur ? indispo("Univers") : <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
        {unites.filter((u: any) => u.code !== "GENERAL").map((u: any) => { const mu = marqueDe(u.code, u); const bientot = !!ouvrables && !ouvrables.includes("univers:" + u.code); return (
          <button key={u.code} onClick={() => onOuvrir?.("univers:" + u.code)} style={{ position: "relative", overflow: "hidden", border: "none", borderRadius: m.rayon, padding: 0, minHeight: 112, background: mu.degrade, textAlign: "left", cursor: "pointer", boxShadow: m.ombre }}>
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0) 30%, rgba(0,0,0,0.45))" }} />
            <div style={{ position: "absolute", top: 10, left: 10 }}><LogoMarque m={mu} taille={34} /></div>
            {mu.jeunesse && <div style={{ position: "absolute", top: 12, right: 10 }}><Puce m={m}>Jeunesse</Puce></div>}
            {mu.independant && <div style={{ position: "absolute", top: 12, right: 10 }}><Puce m={m}>Indépendant</Puce></div>}
            {bientot && !mu.jeunesse && !mu.independant && <div style={{ position: "absolute", top: 12, right: 10 }}><Puce m={m}>Bientôt</Puce></div>}
            <div style={{ position: "absolute", bottom: 10, left: 12, right: 10, color: "#fff", fontFamily: m.serif, fontSize: 17, fontWeight: 600, lineHeight: 1.1, overflowWrap: "anywhere" }}>{mu.nom}</div>
          </button>); })}
      </div>}
    </div>,
    stocks: <Surface m={m} onClick={() => onOuvrir("stocks")}><Titre m={m} niveau={3} sur="Stocks">Sous le seuil d'alerte</Titre>
      {!stocks ? indispo("Stocks") : stocks.length ? stocks.slice(0, 5).map((s: any) => <div key={s.id} style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "7px 0", borderTop: `1px solid ${m.ligne}`, fontSize: 13.5 }}><span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{s.nom}</span><span style={{ color: m.secondaire, flex: "none" }}>{s.quantite} / {s.quantite_min}</span></div>) : <div style={{ fontSize: 13, color: m.doux }}>Aucun stock critique.</div>}</Surface>,
    core: <Surface m={m} onClick={() => onOuvrir("core")}><Titre m={m} niveau={3} sur="Bellaïa Core">Développement et preuves</Titre>
      <div data-test="pf-core" style={{ fontSize: 13.5, lineHeight: 1.5 }}>{branche ? <>{branche.commits.length} développement(s) prêt(s) mais <b>non déployé(s)</b> (production {branche.production}). Relevé du {new Date(branche.genere_le).toLocaleDateString("fr-FR")}.</> : "Relevé des développements indisponible."}{compte ? <> · {compte.aTraiter} action(s) à traiter.</> : null}</div>
      <div style={{ fontSize: 12.5, color: m.accent, marginTop: 6, fontWeight: 700 }}>Rapprocher avec les tâches ›</div></Surface>,
    agenda: <Surface m={m} onClick={() => onOuvrir("agenda")}><Titre m={m} niveau={3} sur="Agenda">Prochaines échéances</Titre>
      {!agenda ? indispo("Échéances") : agenda.length ? agenda.map((e: any) => <div key={e.id} style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "7px 0", borderTop: `1px solid ${m.ligne}`, fontSize: 13.5 }}><span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{e.titre}</span><span style={{ color: m.doux, flex: "none" }}>{e.countdown_label || new Date(e.date_debut).toLocaleDateString("fr-FR")}</span></div>) : <div style={{ fontSize: 13, color: m.doux }}>Rien de prévu prochainement.</div>}</Surface>,
  };
  const btnP: React.CSSProperties = { minHeight: 44, minWidth: 44, borderRadius: 10, border: `1px solid ${m.ligne}`, background: m.surface, color: m.texte, fontFamily: m.sans, fontWeight: 700 };

  return (
    <div data-test="pf-centre" style={{ background: m.degrade, backgroundColor: m.fond, minHeight: "100vh", color: m.texte, fontFamily: m.sans, paddingBottom: 40, overflowX: "hidden" }}>
      <BandeauInfo m={m} messages={[compte ? `${compte.aTraiter} action${compte.aTraiter > 1 ? "s" : ""} à traiter${compte.enCours ? ` · ${compte.enCours} en cours` : ""}` : "Actions : donnée indisponible", stocks ? `${stocks.length} stocks sous le seuil` : "Stocks : donnée indisponible", cmd ? `${cmd.length} commandes ce mois-ci` : "Commandes : donnée indisponible"]} />
      <div style={{ padding: "18px 16px 6px", display: "flex", alignItems: "center", gap: 12 }}>
        <LogoMarque m={m} taille={44} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 11, letterSpacing: 2.6, textTransform: "uppercase", color: m.accent, fontWeight: 700 }}>Centre de direction</div>
          <div style={{ fontFamily: m.serif, fontSize: 28, fontWeight: 600, lineHeight: 1.05, overflowWrap: "anywhere" }}>{salut}, {prenom}</div>
        </div>
        <button data-test="pf-personnaliser" onClick={() => setEdition(e => !e)} style={{ ...btnP, padding: "0 12px", color: m.accent, flex: "none" }}>{edition ? "Terminer" : "Personnaliser"}</button>
      </div>
      {perimees.length > 0 && <div data-test="pf-hors-ligne" style={{ margin: "4px 16px 0", padding: "8px 12px", borderRadius: 12, border: `1px solid ${m.secondaire}66`, fontSize: 12.5, color: m.doux }}>
        Connexion incomplète : {plusAncienne ? `dernières données connues du ${new Date(plusAncienne).toLocaleString("fr-FR")} pour ${perimees.length} rubrique(s)` : `${perimees.length} rubrique(s) indisponible(s)`}.</div>}
      <div style={{ padding: "8px 16px", display: "flex", flexDirection: "column", gap: 14 }}>
        {edition && <Surface m={m} style={{ background: m.surface2 }}>
          <div data-test="pf-edition" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <Titre m={m} niveau={3} sur="Mon centre">Blocs affichés et ordre</Titre>
            {prefs.blocs.map((b, i) => <div key={b.cle} data-test={`pf-bloc-reglage-${b.cle}`} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ flex: 1, minWidth: 0, fontSize: 14, opacity: b.visible ? 1 : 0.5 }}>{BLOCS.find(x => x[0] === b.cle)?.[1]}</span>
              <button aria-label="Monter" data-test={`pf-monter-${b.cle}`} style={btnP} onClick={() => sauver({ ...prefs, blocs: deplacer(prefs.blocs, i, -1) })}>↑</button>
              <button aria-label="Descendre" style={btnP} onClick={() => sauver({ ...prefs, blocs: deplacer(prefs.blocs, i, 1) })}>↓</button>
              <button data-test={`pf-voir-${b.cle}`} style={{ ...btnP, padding: "0 10px", color: b.visible ? m.accent : m.doux }} onClick={() => sauver(basculerBloc(prefs, b.cle))}>{b.visible ? "Masquer" : "Afficher"}</button>
            </div>)}
            <Titre m={m} niveau={3} sur="Accès rapide">Raccourcis</Titre>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {RACCOURCIS.map(([k, l, i]) => { const actif = prefs.raccourcis.includes(k); return <button key={k} data-test={`pf-choix-${k}`} onClick={() => sauver(basculerRaccourci(prefs, k))} style={{ ...btnP, padding: "0 10px", border: `1px solid ${actif ? m.accent : m.ligne}`, color: actif ? m.accent : m.doux }}>{i} {l}</button>; })}
            </div>
            {prefs.raccourcis.length > 1 && <div style={{ fontSize: 12, color: m.doux }}>Ordre : {prefs.raccourcis.map((k, i) => <button key={k} onClick={() => sauver({ ...prefs, raccourcis: deplacer(prefs.raccourcis, i, -1) })} style={{ ...btnP, minHeight: 36, margin: 2, padding: "0 8px", fontWeight: 600 }}>{i > 0 ? "↑ " : ""}{RACCOURCIS.find(r => r[0] === k)?.[1]}</button>)}</div>}
            <button onClick={() => sauver(PREFS_DEFAUT)} style={{ ...btnP, alignSelf: "flex-start", padding: "0 12px", color: m.doux }}>Rétablir l'affichage d'origine</button>
            <div style={{ fontSize: 11.5, color: m.doux }}>Réglages enregistrés sur cet appareil.</div>
          </div>
        </Surface>}
        {bannieres.length > 0 && <Carrousel m={m} bannieres={bannieres} hauteur={200} onAller={b => onOuvrir?.(b.destination || "")} />}
        {prefs.blocs.filter(b => b.visible).map(b => <div key={b.cle} data-test={`pf-bloc-${b.cle}`}>{blocs[b.cle]}</div>)}
        {info && <div role="status" style={{ position: "fixed", left: 16, right: 16, bottom: 86, zIndex: 120, background: m.surface2, border: `1px solid ${m.accent}`, color: m.texte, borderRadius: 14, padding: 12, fontSize: 13.5 }}>{info}</div>}
      </div>
    </div>
  );
}
