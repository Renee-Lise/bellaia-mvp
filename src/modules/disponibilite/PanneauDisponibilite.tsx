"use client";
// Compte → Administration → Disponibilité et maintenance.
// mode « base » : configuration enregistrée (migration 0177), modifiable par la fondatrice seule ; elle n'agit sur le
// public QUE si le contrôle serveur est activé (BELLAIA_DISPONIBILITE_ACTIVE=1, décision spécifique de la fondatrice).
// mode « apercu » (/apercu/disponibilite) : tout reste en mémoire.
// Toute modification passe par une confirmation explicite ; la voix ne fait que PRÉPARER.
import React, { useEffect, useMemo, useState } from "react";
import { IconeSignature } from "../signature/IconeSignature";
import { PROFILS, POLES_DISPO, FONCTIONS, CONFIG_OUVERTE, MESSAGES, ACTIONS_RAPIDES, changementsRapides, programmer, appliquer, apercuParProfil, decider, preparerDepuisPhrase, propositionGuardian, resume, verifierConfig, type Config, type Changement, type Mode, type Signal } from "../../lib/disponibiliteService";
import { pageMaintenanceHTML } from "../../lib/disponibiliteRoutes";
import { lireDisponibilite, enregistrerDisponibilite, lireEtatServeur } from "./donneesDisponibilite";

const C = { fond: "#0e1229", carte: "#151a36", ligne: "rgba(222,199,150,0.2)", or: "#dec796", texte: "#f8f3ea", doux: "rgba(248,243,234,0.66)", rose: "#e9c6cb", vert: "#7fd6a0", rouge: "#f3a1a1" };
const champ: React.CSSProperties = { minHeight: 44, borderRadius: 12, border: `1px solid ${C.ligne}`, background: "#0b0f22", color: C.texte, padding: "0 12px", font: "15px system-ui", boxSizing: "border-box", width: "100%", minWidth: 0, maxWidth: "100%" };
const bouton: React.CSSProperties = { minHeight: 44, padding: "0 16px", borderRadius: 999, border: `1px solid ${C.or}`, background: "transparent", color: C.texte, font: "500 14px system-ui", cursor: "pointer" };
const carte: React.CSSProperties = { background: C.carte, border: `1px solid ${C.ligne}`, borderRadius: 16, padding: 14, marginTop: 12 };
const h2: React.CSSProperties = { margin: "0 0 8px", font: "500 19px Georgia, serif" };
const LIB_MODE: Record<Mode, string> = { ferme: "Fermé (maintenance)", lecture_seule: "Lecture seule", preparation: "En préparation", incident: "Incident technique" };
const versLocal = (iso?: string | null) => (iso ? new Date(iso).toISOString().slice(0, 16) : "");

export default function PanneauDisponibilite({ maintenant, mode = "base" }: { maintenant?: Date; mode?: "base" | "apercu"; onPage?: (p: string) => void }) {
  const base = mode === "base";
  const now = useMemo(() => maintenant || new Date(), [maintenant]);
  const [config, setConfig] = useState<Config>(CONFIG_OUVERTE);
  const [journal, setJournal] = useState<{ le: string; par: string; action: string }[]>([]);
  const [lecture, setLecture] = useState<{ charge: boolean; erreur: string; le: string | null }>({ charge: !base, erreur: "", le: null });
  const [serveur, setServeur] = useState<{ actif: boolean; force: boolean } | null>(null);
  const [prog, setProg] = useState({ debut: "", fin: "" });
  const recharger = async () => {
    try { const d = await lireDisponibilite(); setConfig(d.config); setJournal(d.journal); setLecture({ charge: true, erreur: "", le: new Date().toLocaleString("fr-FR") }); }
    catch { setLecture(l => ({ ...l, charge: true, erreur: l.le ? `Connexion impossible : état affiché = dernier état connu (${l.le}). Aucune modification n'est possible pour le moment.` : "Connexion impossible : l'état enregistré n'a pas pu être lu. Aucune modification n'est possible pour le moment." })); }
  };
  useEffect(() => { if (base) { recharger(); lireEtatServeur().then(setServeur); } }, [base]);
  /** Enregistre une configuration CONFIRMÉE (base : la base vérifie la fondatrice, incrémente la version, journalise). */
  const enregistrer = async (c2: Config, action: string) => {
    if (!base) { setConfig({ ...c2, version: config.version + 1 }); setJournal(j => [{ le: new Date().toISOString(), par: "fondatrice", action }, ...j]); setEnAttente(null); return; }
    if (lecture.erreur) { alert("Connexion impossible : rien n'a été modifié."); return; }
    const r = await enregistrerDisponibilite(c2, config.version, action);
    if (r !== "ok") alert(r === "conflit" ? "La configuration a été modifiée ailleurs : elle vient d'être rechargée. Rien n'a été écrasé ; recommencez si besoin." : `Enregistrement refusé : ${r}. Rien n'a été modifié.`);
    setEnAttente(null); await recharger();
  };
  const [enAttente, setEnAttente] = useState<Changement | null>(null);
  const [phrase, setPhrase] = useState("");
  const [msgVoix, setMsgVoix] = useState("");
  const [profilApercu, setProfilApercu] = useState<string>("cliente");
  const [poleApercu, setPoleApercu] = useState<string>("");
  const [signaux, setSignaux] = useState<Signal[]>([]);
  const [general, setGeneral] = useState<{ mode: Mode | "reserve"; message: string; debut: string; fin: string }>({ mode: "ferme", message: "", debut: "", fin: "" });

  const confirmer = (ch: Changement, libelle: string) => {
    if (typeof window !== "undefined" && !window.confirm(`${libelle}\n\n${avertir}Confirmer ce changement ?`)) return;
    const r = appliquer(config, ch, "fondatrice", new Date().toISOString());
    enregistrer(r.config, r.journal.action);
  };
  const basculer = (portee: "profil" | "pole" | "fonction", cible: string, mode: Mode = "ferme") => {
    const actuel = (portee === "profil" ? config.profils : portee === "pole" ? config.poles : config.fonctions)[cible];
    confirmer({ portee, cible, regle: actuel ? null : { mode } }, `${actuel ? "Rouvrir" : "Fermer"} : ${cible}`);
  };
  const appliquerGeneral = () => {
    const regle = { mode: (general.mode === "reserve" ? "ferme" : general.mode) as Mode, message: general.message || undefined, debut: general.debut ? new Date(general.debut).toISOString() : null, fin: general.fin ? new Date(general.fin).toISOString() : null };
    const c2: Config = { ...config, general: { ...regle, reserve: general.mode === "reserve" } };
    const e = verifierConfig(c2); if (e.length) { alert(e.join("\n")); return; }
    if (typeof window !== "undefined" && !window.confirm(`Maintenance générale : ${general.mode === "reserve" ? "accès réservé" : LIB_MODE[regle.mode]}${regle.debut ? `, du ${general.debut.replace("T", " à ")}` : ""}${regle.fin ? ` au ${general.fin.replace("T", " à ")}` : " (sans heure de réouverture annoncée)"}.\n\n${avertir}Confirmer ?`)) return;
    enregistrer(c2, "maintenance générale programmée ou activée");
  };
  const rapide = (id: (typeof ACTIONS_RAPIDES)[number]["id"]) => {
    const a = ACTIONS_RAPIDES.find(x => x.id === id)!;
    if (typeof window !== "undefined" && !window.confirm(`${a.libelle}\n${a.detail}\n\n${avertir}Confirmer ?`)) return;
    const c2 = changementsRapides(id).reduce((c, ch) => appliquer(c, ch, "fondatrice", new Date().toISOString()).config, config);
    enregistrer(c2, a.libelle.toLowerCase());
  };
  const programmerMaintenance = () => {
    const ch = programmer(prog.debut, prog.fin || null, new Date(), general.message || undefined);
    if (typeof ch === "string") { alert(`Programmation impossible : ${ch}.`); return; }
    confirmer(ch, `Programmer une maintenance générale le ${prog.debut.replace("T", " à ")}${prog.fin ? `, réouverture le ${prog.fin.replace("T", " à ")}` : " (aucune heure de réouverture annoncée)"}`);
  };
  const previsualiser = () => {
    const d = decider({ ...config, general: config.general || { mode: "ferme" } }, { profil: "visiteur", lecture: true, maintenant: now });
    const w = typeof window !== "undefined" ? window.open("", "_blank") : null;
    if (w) { w.document.open(); w.document.write(pageMaintenanceHTML(d)); w.document.close(); } else setProfilApercu("visiteur");
  };
  const avertir = !base ? "Aperçu : rien n'est activé réellement.\n" : serveur?.actif ? "Le contrôle serveur est ACTIF : ce changement s'applique au public dès sa confirmation.\n" : "Le contrôle serveur est désactivé : ce changement est enregistré mais n'agit pas encore sur le public.\n";
  const preparer = () => {
    const ch = preparerDepuisPhrase(phrase);
    if (!ch) { setMsgVoix("Je n'ai pas compris la demande. Rien n'a été préparé."); setEnAttente(null); return; }
    setEnAttente(ch); setMsgVoix("");
  };
  const ecouter = () => {
    const R = typeof window !== "undefined" ? ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition) : null;
    if (!R) { setMsgVoix("Dictée indisponible sur cet appareil : écrivez la demande."); return; }
    const rec = new R(); rec.lang = "fr-FR"; rec.onresult = (e: any) => setPhrase(e.results[0][0].transcript); rec.start();
  };
  const apercus = apercuParProfil(config, now, poleApercu || null);
  const dApercu = decider(config, { profil: profilApercu as any, pole: poleApercu || null, lecture: true, maintenant: now });
  const prop = propositionGuardian(signaux, now);

  return (
    <div data-testid="dispo-panneau" style={{ minHeight: "100dvh", background: C.fond, color: C.texte, font: "15px system-ui", padding: "calc(env(safe-area-inset-top,0px) + 16px) 16px 40px", boxSizing: "border-box" }}>
      <div style={{ maxWidth: 760, margin: "0 auto" }}>
        <div style={{ font: "600 11px system-ui", letterSpacing: "0.2em", color: C.or }}>COMPTE · ADMINISTRATION</div>
        <h1 style={{ margin: "4px 0 2px", font: "500 30px Georgia, serif" }}>Disponibilité et maintenance</h1>
        <p data-testid="dispo-avertissement" style={{ margin: 0, color: C.rose, fontSize: 13 }}>{!base ? "Aperçu privé : aucune activation réelle. Rien n'est enregistré." : serveur === null ? "État du contrôle serveur : vérification…" : serveur.force ? "Ouverture d'urgence en place : aucune fermeture n'est appliquée au public." : serveur.actif ? "Contrôle serveur ACTIF : les fermetures enregistrées s'appliquent au public." : "Contrôle serveur désactivé (aucune activation réelle sans votre autorisation) : les réglages sont enregistrés mais n'agissent pas sur le public."}</p>
        {base && lecture.erreur && <p data-testid="dispo-erreur" role="alert" style={{ margin: "8px 0 0", color: C.rouge, fontSize: 13.5 }}>{lecture.erreur}</p>}

        <section style={carte} data-testid="dispo-rapides">
          <h2 style={h2}>Actions rapides</h2>
          <div style={{ display: "grid", gap: 8 }}>
            {ACTIONS_RAPIDES.map(a => (
              <button key={a.id} data-testid={`dispo-rapide-${a.id}`} style={{ ...bouton, textAlign: "left", borderRadius: 14, padding: "8px 14px", borderColor: a.id === "rouvrir" ? C.vert : C.or }} onClick={() => rapide(a.id)}>
                <span style={{ display: "block", fontWeight: 600 }}>{a.libelle}</span><span style={{ display: "block", fontSize: 12.5, color: C.doux, fontWeight: 400 }}>{a.detail}</span>
              </button>
            ))}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: 8 }}>
              <label style={{ fontSize: 12.5, color: C.doux, display: "grid", gap: 4, minWidth: 0 }}>Début de la maintenance<input data-testid="dispo-prog-debut" type="datetime-local" value={prog.debut} onChange={e => setProg({ ...prog, debut: e.target.value })} style={champ} /></label>
              <label style={{ fontSize: 12.5, color: C.doux, display: "grid", gap: 4, minWidth: 0 }}>Réouverture (facultative)<input data-testid="dispo-prog-fin" type="datetime-local" value={prog.fin} onChange={e => setProg({ ...prog, fin: e.target.value })} style={champ} /></label>
            </div>
            <button data-testid="dispo-rapide-programmer" style={bouton} onClick={programmerMaintenance}>Programmer une maintenance</button>
            <button data-testid="dispo-rapide-previsualiser" style={bouton} onClick={previsualiser}>Prévisualiser la page publique</button>
          </div>
        </section>

        <section style={carte}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
            <div><div style={{ fontSize: 12, color: C.doux }}>État (aperçu)</div><div data-testid="dispo-etat" style={{ font: "500 18px Georgia, serif" }}>{resume(config, now)}</div></div>
            <button data-testid="dispo-rouvrir" style={{ ...bouton, borderColor: C.vert }} onClick={() => confirmer({ portee: "tout", cible: null, regle: null }, "Rouvrir immédiatement tous les services")}>Rouvrir tout</button>
          </div>
        </section>

        <section style={carte}>
          <h2 style={h2}>Préparer par la voix</h2>
          <div style={{ display: "flex", gap: 8 }}>
            <input data-testid="dispo-phrase" aria-label="Demande" placeholder="Ex. : mets Bella'Secret Home en maintenance" value={phrase} onChange={e => setPhrase(e.target.value)} style={champ} />
            <button aria-label="Dicter" onClick={ecouter} style={{ ...bouton, padding: 0, width: 44, flexShrink: 0, display: "grid", placeItems: "center" }}><IconeSignature nom="micro" taille={18} /></button>
            <button data-testid="dispo-preparer" onClick={preparer} style={{ ...bouton, flexShrink: 0 }}>Préparer</button>
          </div>
          {msgVoix && <p role="status" style={{ color: C.doux, fontSize: 13.5 }}>{msgVoix}</p>}
          {enAttente && (
            <div data-testid="dispo-attente" style={{ marginTop: 10, padding: 10, borderRadius: 12, border: `1px dashed ${C.or}` }}>
              Changement préparé : <b>{enAttente.portee === "tout" ? "réouverture complète" : `${enAttente.regle ? LIB_MODE[enAttente.regle.mode] : "réouverture"} — ${enAttente.portee}${enAttente.cible ? " " + enAttente.cible : ""}`}</b>. Rien n'est appliqué sans votre confirmation.
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <button data-testid="dispo-confirmer" style={{ ...bouton, background: C.or, color: C.fond }} onClick={() => confirmer(enAttente, "Appliquer le changement préparé")}>Confirmer</button>
                <button style={bouton} onClick={() => setEnAttente(null)}>Annuler</button>
              </div>
            </div>
          )}
        </section>

        <section style={carte}>
          <h2 style={h2}>Maintenance générale</h2>
          <div style={{ display: "grid", gap: 8 }}>
            <select data-testid="dispo-general-mode" aria-label="Mode général" value={general.mode} onChange={e => setGeneral({ ...general, mode: e.target.value as any })} style={champ}>
              <option value="ferme">Maintenance générale</option><option value="lecture_seule">Lecture seule</option><option value="reserve">Accès réservé aux comptes autorisés</option><option value="incident">Incident technique</option>
            </select>
            <textarea aria-label="Message personnalisé" placeholder={`Message (par défaut : « ${MESSAGES.maintenance_generale.titre} »)`} value={general.message} onChange={e => setGeneral({ ...general, message: e.target.value })} style={{ ...champ, minHeight: 80, padding: 10 }} />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: 8 }}>
              <label style={{ fontSize: 12.5, color: C.doux, display: "grid", gap: 4, minWidth: 0 }}>Fermeture programmée<input data-testid="dispo-debut" type="datetime-local" value={general.debut} onChange={e => setGeneral({ ...general, debut: e.target.value })} style={champ} /></label>
              <label style={{ fontSize: 12.5, color: C.doux, display: "grid", gap: 4, minWidth: 0 }}>Réouverture (facultative)<input data-testid="dispo-fin" type="datetime-local" value={general.fin} onChange={e => setGeneral({ ...general, fin: e.target.value })} style={champ} /></label>
            </div>
            <p style={{ margin: 0, fontSize: 12.5, color: C.doux }}>Sans date de réouverture, aucune heure n'est annoncée au public.</p>
            <button data-testid="dispo-general-appliquer" style={bouton} onClick={appliquerGeneral}>Appliquer (aperçu)</button>
            {config.general && <p style={{ margin: 0, fontSize: 13 }}>Actuel : {config.general.reserve ? "accès réservé" : LIB_MODE[config.general.mode]}{config.general.debut ? ` · dès ${versLocal(config.general.debut).replace("T", " ")}` : ""}{config.general.fin ? ` · jusqu'au ${versLocal(config.general.fin).replace("T", " ")}` : ""}</p>}
          </div>
        </section>

        {([["Par profil", "profil", PROFILS, config.profils], ["Par pôle", "pole", POLES_DISPO, config.poles], ["Par fonctionnalité", "fonction", FONCTIONS, config.fonctions]] as const).map(([titre, portee, liste, etat]) => (
          <section key={portee} style={carte} data-testid={`dispo-${portee}s`}>
            <h2 style={h2}>{titre}</h2>
            <div style={{ display: "grid", gap: 6 }}>
              {liste.map((x: any) => {
                const r = (etat as any)[x.id];
                return (
                  <div key={x.id} style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 44 }}>
                    <span style={{ flex: 1 }}>{x.libelle}</span>
                    <span style={{ fontSize: 12.5, color: r ? C.rouge : C.vert }}>{r ? LIB_MODE[r.mode as Mode] : "Ouvert"}</span>
                    {portee === "pole" && !r && <button data-testid={`dispo-prep-${x.id}`} style={{ ...bouton, minHeight: 36, padding: "0 10px", fontSize: 12.5 }} onClick={() => basculer("pole", x.id, "preparation")}>En préparation</button>}
                    <button data-testid={`dispo-${portee}-${x.id}`} style={{ ...bouton, minHeight: 36, padding: "0 12px", fontSize: 12.5, borderColor: r ? C.vert : C.rouge }} onClick={() => basculer(portee, x.id)}>{r ? "Rouvrir" : "Fermer"}</button>
                  </div>
                );
              })}
            </div>
            {portee === "profil" && <p style={{ margin: "8px 0 0", fontSize: 12.5, color: C.doux }}>La fondatrice garde toujours l'accès. Les rôles et permissions enregistrés ne sont jamais modifiés. Le profil « ambassadeur » n'existe pas encore dans la base.</p>}
          </section>
        ))}

        <section style={carte}>
          <h2 style={h2}>Prévisualiser le rendu</h2>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <select data-testid="dispo-apercu-profil" aria-label="Profil" value={profilApercu} onChange={e => setProfilApercu(e.target.value)} style={champ}>{PROFILS.map(p => <option key={p.id} value={p.id}>{p.libelle}</option>)}</select>
            <select aria-label="Pôle" value={poleApercu} onChange={e => setPoleApercu(e.target.value)} style={champ}><option value="">Accueil (sans pôle)</option>{POLES_DISPO.map(p => <option key={p.id} value={p.id}>{p.libelle}</option>)}</select>
          </div>
          <div data-testid="dispo-apercu-resultat" data-acces={dApercu.acces} style={{ marginTop: 8, fontSize: 13.5 }}>{dApercu.acces === "ok" ? "Accès normal pour ce profil." : `Page affichée (HTTP ${dApercu.http}) : ${dApercu.titre}`}</div>
          {dApercu.acces !== "ok" && <iframe data-testid="dispo-apercu-page" title="Aperçu de la page" srcDoc={pageMaintenanceHTML(dApercu)} style={{ display: "block", width: "100%", height: 460, border: `1px solid ${C.ligne}`, borderRadius: 12, marginTop: 8, background: "#000", pointerEvents: "none" }} />}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
            {Object.entries(apercus).map(([p, d]) => <span key={p} data-testid={`dispo-badge-${p}`} style={{ fontSize: 12, padding: "3px 8px", borderRadius: 999, border: `1px solid ${d.acces === "ok" ? C.vert : C.rouge}`, color: d.acces === "ok" ? C.vert : C.rouge }}>{p} : {d.acces === "ok" ? "ouvert" : d.acces === "lecture_seule" ? "lecture" : "fermé"}</span>)}
          </div>
        </section>

        <section style={carte}>
          <h2 style={h2}>Bellaïa Guardian</h2>
          <p data-testid="dispo-guardian" style={{ margin: 0, fontSize: 13.5 }}>{prop ? `Proposition : ${prop.motif}. Fermeture suggérée — ${prop.changement.portee}${prop.changement.cible ? " " + prop.changement.cible : ""}. Rien n'est fermé sans votre confirmation.` : "Aucune proposition. Une erreur isolée ne ferme jamais l'application."}</p>
          <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
            <button data-testid="dispo-simuler" style={{ ...bouton, fontSize: 13 }} onClick={() => setSignaux([1, 2, 3].map(i => ({ type: "base_indisponible" as const, le: new Date(now.getTime() - i * 60e3).toISOString() })))}>Simuler 3 pannes de base (test)</button>
            {prop && <button style={{ ...bouton, fontSize: 13 }} onClick={() => setEnAttente(prop.changement)}>Préparer la proposition</button>}
            {signaux.length > 0 && <button style={{ ...bouton, fontSize: 13 }} onClick={() => setSignaux([])}>Effacer la simulation</button>}
          </div>
        </section>

        <section style={carte}>
          <h2 style={h2}>Historique des interventions</h2>
          {journal.length ? journal.map((j, k) => <div key={k} data-testid="dispo-journal-ligne" style={{ fontSize: 13, color: C.doux, borderTop: `1px solid ${C.ligne}`, padding: "6px 0" }}>{new Date(j.le).toLocaleString("fr-FR", { timeZone: "America/Cayenne" })} — {j.action}</div>) : <p style={{ margin: 0, color: C.doux, fontSize: 13 }}>Aucune intervention dans cet aperçu.</p>}
          <p style={{ margin: "8px 0 0", fontSize: 12.5, color: C.doux }}>Récupération d'urgence : la variable BELLAIA_FORCE_OUVERTURE=1 dans Vercel rouvre tout, même si la base est indisponible.</p>
        </section>
      </div>
    </div>
  );
}
