"use client";
// Bellaïa Import Studio — écran universel de dépôt : fichiers (PDF, Word, Excel, ZIP, images, vidéos, audio),
// photos, liens (Instagram, TikTok, Pinterest, YouTube, Internet), idées écrites ou dictées.
// Analyse sur l'appareil, sans IA payante (routage.ts + entrees.ts) : nature, pôle, destination, informations
// manquantes, doublons. Les cas incertains restent dans « À classer ». Rien n'est publié ni transmis.
// Enregistrement des originaux : dans l'atelier de destination (bouton « Ouvrir l'atelier ») ; le dépôt direct
// dans Bellaïa arrivera avec la migration 0160 (lot A2). Seule la liste (sans contenu) est gardée sur l'appareil.
import React, { useEffect, useRef, useState } from "react";
import { recapituler, LIBELLE_POLE, type Analyse } from "./routage";
import { analyserFichier, analyserLien, analyserIdee, pageAtelier, libelleConfiance, LIBELLE_PLATEFORME, type Famille } from "./entrees";
import { IconeSignature, SIG } from "../../signature/IconeSignature";
import { EnTeteEspace } from "../../signature/HubSignature";

type Element = Analyse & { id: string; famille: Famille; sha256?: string; taille?: number; ajoute: string; note?: string; doublonDe?: string };
import { CLE_BOITE as CLE } from "./boite";
const ICONE: Record<Famille, string> = { pdf: "document", word: "document", tableur: "liste", texte: "document", archive: "archive", image: "image", video: "video", audio: "audio", lien: "lien", idee: "idee", autre: "document" };
const LISIBLES = /\.(txt|md|markdown|csv)$/i;

async function empreinte(f: File): Promise<string | undefined> {
  try { if (f.size > 60 * 1024 * 1024 || !crypto?.subtle) return undefined; const h = await crypto.subtle.digest("SHA-256", await f.arrayBuffer()); return Array.from(new Uint8Array(h)).map(b => b.toString(16).padStart(2, "0")).join(""); } catch { return undefined; }
}
const taille = (o: number) => o > 1048576 ? `${(o / 1048576).toFixed(1)} Mo` : `${Math.max(1, Math.round(o / 1024))} Ko`;

export default function ImportStudio({ onPage }: { onPage?: (page: string) => void }) {
  const [elements, setElements] = useState<Element[]>([]);
  const [saisie, setSaisie] = useState("");
  const [description, setDescription] = useState("");
  const [ecoute, setEcoute] = useState(false);
  const [message, setMessage] = useState("");
  const [filtre, setFiltre] = useState<"tous" | "a_classer">("tous");
  const fichiers = useRef<HTMLInputElement>(null); const photo = useRef<HTMLInputElement>(null);
  const reco = useRef<any>(null);
  useEffect(() => { try { const s = JSON.parse(localStorage.getItem(CLE) || "[]"); if (Array.isArray(s)) setElements(s); } catch { /* stockage indisponible */ } }, []);
  const sauver = (l: Element[]) => { setElements(l); try { localStorage.setItem(CLE, JSON.stringify(l.slice(0, 300))); } catch { /* stockage plein */ } };
  const ajouter = (nouveaux: Element[]) => {
    const tous = [...nouveaux, ...elements];
    const vus = new Map<string, string>();
    for (const e of [...tous].reverse()) { if (!e.sha256) continue; if (vus.has(e.sha256) && vus.get(e.sha256) !== e.id) e.doublonDe = tous.find(x => x.id === vus.get(e.sha256))?.nom; else vus.set(e.sha256, e.id); }
    sauver(tous);
  };
  const id = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

  const deposer = async (liste: FileList | null) => {
    if (!liste?.length) return;
    setMessage(`Analyse de ${liste.length} fichier${liste.length > 1 ? "s" : ""}…`);
    const res: Element[] = [];
    for (const f of Array.from(liste)) {
      let texte: string | undefined; if (LISIBLES.test(f.name)) { try { texte = (await f.text()).slice(0, 20000); } catch { /* illisible */ } }
      const a = analyserFichier(f.name, texte);
      res.push({ ...a, id: id(), sha256: await empreinte(f), taille: f.size, ajoute: new Date().toISOString(), note: a.format.note });
    }
    ajouter(res); setMessage(`${res.length} élément${res.length > 1 ? "s" : ""} analysé${res.length > 1 ? "s" : ""}.`);
  };
  const ajouterTexte = () => {
    const t = saisie.trim(); if (!t) return;
    if (/^https?:\/\//i.test(t)) {
      const l = analyserLien(t, description.trim()); if (!l) { setMessage("Adresse non reconnue."); return; }
      ajouter([{ ...l, id: id(), ajoute: new Date().toISOString() }]); setMessage(`${LIBELLE_PLATEFORME[l.plateforme]} : lien enregistré, contenu non lu.`);
    } else { ajouter([{ ...analyserIdee(t), id: id(), ajoute: new Date().toISOString(), note: "Idée enregistrée sur cet appareil." }]); setMessage("Idée ajoutée."); }
    setSaisie(""); setDescription("");
  };
  const dicter = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setMessage("La dictée n'est pas disponible sur ce navigateur. Utilisez le micro du clavier de l'iPhone."); return; }
    if (ecoute) { reco.current?.stop(); return; }
    const r = new SR(); r.lang = "fr-FR"; r.interimResults = false; r.continuous = false; reco.current = r;
    r.onresult = (e: any) => { const t = Array.from(e.results).map((x: any) => x[0].transcript).join(" "); setSaisie(s => (s ? s + " " : "") + t); };
    r.onend = () => setEcoute(false); r.onerror = () => { setEcoute(false); setMessage("Dictée interrompue."); };
    setEcoute(true); r.start();
  };
  const retirer = (i: string) => sauver(elements.filter(e => e.id !== i));
  const recap = recapituler(elements);
  const visibles = filtre === "a_classer" ? elements.filter(e => e.confiance === "indetermine") : elements;
  const aClasser = elements.filter(e => e.confiance === "indetermine").length;
  const bouton = (plein = false): React.CSSProperties => ({ minHeight: 48, padding: "0 16px", borderRadius: 14, border: plein ? "none" : `1px solid ${SIG.ligneForte}`, background: plein ? SIG.or : "rgba(222,199,150,0.06)", color: plein ? SIG.nuit : SIG.ivoire, fontWeight: 700, fontSize: 14.5, fontFamily: SIG.sans, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8, cursor: "pointer" });

  return (
    <div data-test="import-studio" style={{ maxWidth: 820, margin: "0 auto", paddingBottom: 28, fontFamily: SIG.sans, color: SIG.ivoire }}>
      <EnTeteEspace sur="Déposer, reconnaître, classer" titre="Import Studio" intro="Transmettez tout à Bellaïa : documents, photos, vidéos, audio, liens et idées. Chaque élément est reconnu, orienté vers le bon pôle, et les cas incertains restent « À classer »." />
      <section style={{ margin: "8px 14px 0", padding: 16, borderRadius: 22, background: "linear-gradient(150deg, #2a2347 0%, #1a1f3f 60%, #3a2a3c 100%)", border: `1px solid ${SIG.ligneForte}`, boxShadow: SIG.ombre }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <button data-test="is-fichiers" style={{ ...bouton(true), gridColumn: "1 / -1", minHeight: 54, fontSize: 15.5 }} onClick={() => fichiers.current?.click()}><IconeSignature nom="import" taille={18} />Fichiers</button>
          <button data-test="is-photo" style={bouton()} onClick={() => photo.current?.click()}><IconeSignature nom="image" taille={18} />Photo ou vidéo</button>
          <button data-test="is-dicter" style={{ ...bouton(), borderColor: ecoute ? SIG.rose : SIG.ligneForte, color: ecoute ? SIG.rose : SIG.ivoire }} onClick={dicter}><IconeSignature nom="micro" taille={18} />{ecoute ? "J'écoute…" : "Dicter une idée"}</button>
        </div>
        <input ref={fichiers} data-test="is-input-fichiers" type="file" multiple hidden onChange={e => { deposer(e.target.files); e.target.value = ""; }} accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.md,.zip,image/*,video/*,audio/*" />
        <input ref={photo} type="file" hidden accept="image/*,video/*" capture="environment" onChange={e => { deposer(e.target.files); e.target.value = ""; }} />
        <div style={{ marginTop: 12 }}>
          <textarea data-test="is-saisie" value={saisie} onChange={e => setSaisie(e.target.value)} placeholder="Collez un lien (Instagram, TikTok, Pinterest, YouTube, site) ou écrivez une idée" rows={3}
            style={{ width: "100%", boxSizing: "border-box", minHeight: 88, padding: 12, borderRadius: 14, border: `1px solid ${SIG.ligneForte}`, background: "rgba(14,18,41,0.6)", color: SIG.ivoire, fontSize: 16, fontFamily: SIG.sans, resize: "vertical" }} />
          {/^https?:\/\//i.test(saisie.trim()) && <input data-test="is-description" value={description} onChange={e => setDescription(e.target.value)} placeholder="Ce que contient ce lien (pour le classer)"
            style={{ width: "100%", boxSizing: "border-box", marginTop: 8, minHeight: 46, padding: "0 12px", borderRadius: 12, border: `1px solid ${SIG.ligne}`, background: "rgba(14,18,41,0.6)", color: SIG.ivoire, fontSize: 16, fontFamily: SIG.sans }} />}
          <button data-test="is-ajouter" disabled={!saisie.trim()} style={{ ...bouton(true), width: "100%", marginTop: 8, opacity: saisie.trim() ? 1 : 0.5 }} onClick={ajouterTexte}><IconeSignature nom="plus" taille={18} />Ajouter</button>
        </div>
        {message && <div role="status" data-test="is-message" style={{ marginTop: 10, fontSize: 13, color: SIG.doux }}>{message}</div>}
      </section>

      {elements.length > 0 && <section data-test="is-recap" style={{ margin: "14px 14px 0", padding: "12px 14px", borderRadius: 18, background: SIG.nuit2, border: `1px solid ${SIG.ligne}`, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        <span style={{ fontWeight: 700 }}>{recap.total} élément{recap.total > 1 ? "s" : ""}</span>
        <span style={{ fontSize: 13, color: SIG.doux }}>· {recap.parConfiance.certain || 0} classé(s) · {recap.parConfiance.probable || 0} proposé(s) · {aClasser} à classer{recap.doublons.length ? ` · ${recap.doublons.length} doublon(s)` : ""}</span>
        <span style={{ flex: 1 }} />
        {(["tous", "a_classer"] as const).map(f => <button key={f} data-test={`is-filtre-${f}`} onClick={() => setFiltre(f)} style={{ minHeight: 40, padding: "0 12px", borderRadius: 999, border: `1px solid ${filtre === f ? SIG.or : SIG.ligne}`, background: "transparent", color: filtre === f ? SIG.or : SIG.doux, fontFamily: SIG.sans, fontSize: 13, fontWeight: 700 }}>{f === "tous" ? "Tout" : `À classer (${aClasser})`}</button>)}
      </section>}

      <div style={{ margin: "10px 14px 0", display: "flex", flexDirection: "column", gap: 10 }}>
        {visibles.map(e => { const page = pageAtelier(e); const coul = e.confiance === "certain" ? "#9fd4ad" : e.confiance === "probable" ? SIG.or : SIG.rose; return (
          <article key={e.id} data-test="is-element" style={{ padding: 14, borderRadius: 18, background: SIG.nuit2, border: `1px solid ${SIG.ligne}` }}>
            <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <span style={{ width: 40, height: 40, borderRadius: 12, display: "grid", placeItems: "center", background: "rgba(222,199,150,0.08)", color: SIG.or, flex: "none" }}><IconeSignature nom={ICONE[e.famille]} taille={20} /></span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14.5, fontWeight: 600, overflowWrap: "anywhere" }}>{e.nom}</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6, fontSize: 12 }}>
                  <span data-test="is-confiance" style={{ padding: "2px 9px", borderRadius: 999, border: `1px solid ${coul}`, color: coul, fontWeight: 700 }}>{libelleConfiance(e.confiance)}</span>
                  {e.pole && <span style={{ padding: "2px 9px", borderRadius: 999, background: "rgba(222,199,150,0.08)", color: SIG.doux }}>{LIBELLE_POLE[e.pole]}</span>}
                  {e.taille ? <span style={{ color: SIG.tresDoux }}>{taille(e.taille)}</span> : null}
                </div>
                <div style={{ fontSize: 12.5, color: SIG.doux, marginTop: 6, lineHeight: 1.45 }}>Destination : {e.destination.chemin}</div>
                {e.note && <div style={{ fontSize: 12.5, color: SIG.doux, marginTop: 4, lineHeight: 1.45 }}>{e.note}</div>}
                {e.manquants.length > 0 && <div style={{ fontSize: 12.5, color: SIG.rose, marginTop: 4 }}>À compléter : {e.manquants.join(", ")}</div>}
                {e.alerte && <div style={{ fontSize: 12.5, color: SIG.rose, marginTop: 4 }}>Attention : {e.alerte}</div>}
                {e.doublonDe && <div data-test="is-doublon" style={{ fontSize: 12.5, color: SIG.rose, marginTop: 4 }}>Doublon de « {e.doublonDe} »</div>}
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
                  {page && onPage && <button data-test="is-ouvrir" onClick={() => onPage(page)} style={{ ...bouton(), minHeight: 40, fontSize: 13 }}>Ouvrir l'atelier<IconeSignature nom="chevron" taille={15} /></button>}
                  {e.famille === "lien" && /^https?:/.test(e.nom) && <a href={e.nom} target="_blank" rel="noopener noreferrer" style={{ ...bouton(), minHeight: 40, fontSize: 13, textDecoration: "none" }}>Ouvrir le lien</a>}
                  <button onClick={() => retirer(e.id)} style={{ ...bouton(), minHeight: 40, fontSize: 13, color: SIG.doux }}>Retirer</button>
                </div>
              </div>
            </div>
          </article>); })}
      </div>

      <section style={{ margin: "16px 14px 0", padding: 14, borderRadius: 18, border: `1px solid ${SIG.ligne}`, fontSize: 12.5, color: SIG.doux, lineHeight: 1.55 }}>
        <div style={{ fontWeight: 700, color: SIG.ivoire, marginBottom: 4 }}>Depuis le menu « Partager » de l'iPhone</div>
        iOS ne permet pas encore à une application web d'apparaître dans le menu Partager. Alternative simple : « Partager » puis « Enregistrer dans Fichiers », et ici « Fichiers ». Pour un lien : « Copier », puis collez-le ci-dessus.
        <div style={{ fontWeight: 700, color: SIG.ivoire, margin: "10px 0 4px" }}>Ce qui est conservé</div>
        L'analyse se fait sur cet appareil, sans crédit d'IA. Seule la liste (noms, classement) est gardée ici ; l'original s'enregistre dans l'atelier de destination. Le dépôt direct dans Bellaïa arrivera avec la mise en production du lot A2.
      </section>
    </div>
  );
}
