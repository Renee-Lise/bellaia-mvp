"use client";
// Bibliothèque centralisée d'illustrations — UNE seule bibliothèque, ouverte depuis Fichiers, Création, Print Studio et
// le pôle Éditions (même écran, mêmes données : aucune copie des ressources).
// mode « base » : tables de la migration 0176 et compartiment privé « illustrations ».
// mode « apercu » (/apercu/illustrations) : registre de référence en mémoire, rien n'est enregistré.
import React, { useEffect, useMemo, useState } from "react";
import { IconeSignature } from "../signature/IconeSignature";
import { CATEGORIES, LIBELLE_STATUT, LIBELLE_DROITS, CADRE_MIN_MM, CADRE_GSCP_MM, CONDITIONS_OPENAI, DPI_MIN, chercher, synthese, controleImpression, importerLot, pxNecessaires, type Illustration, type Usage, type Categorie, type Statut, type MetaImport } from "./bibliotheque";
import { ILLUSTRATIONS_INITIALES, USAGES_INITIAUX } from "./registreInitial";
import { chargerBibliotheque, enregistrerImport, validerVersion, initialiserRegistre, lienOriginal } from "./donneesIllustrations";
import { mesAcces } from "../equipe/equipeLib";

const C = { fond: "#0e1229", carte: "#151a36", ligne: "rgba(222,199,150,0.2)", or: "#dec796", texte: "#f8f3ea", doux: "rgba(248,243,234,0.66)", rose: "#e9c6cb", vert: "#7fd6a0", rouge: "#f3a1a1" };
const COUL: Record<Statut, string> = { a_produire: C.doux, brouillon: "#9fb7ff", pilote: C.or, validee: C.vert, refusee: C.rouge, archivee: C.doux };
const champ: React.CSSProperties = { minHeight: 44, borderRadius: 12, border: `1px solid ${C.ligne}`, background: "#0b0f22", color: C.texte, padding: "0 12px", font: "15px system-ui", boxSizing: "border-box", width: "100%", minWidth: 0, maxWidth: "100%" };
const bouton: React.CSSProperties = { minHeight: 44, padding: "0 16px", borderRadius: 999, border: `1px solid ${C.or}`, background: "transparent", color: C.texte, font: "500 14px system-ui", cursor: "pointer" };

async function lireImage(f: File): Promise<{ largeur: number; hauteur: number; sha: string }> {
  const buf = await f.arrayBuffer();
  const sha = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", buf))).map(b => b.toString(16).padStart(2, "0")).join("");
  const url = URL.createObjectURL(f);
  const dims = await new Promise<{ largeur: number; hauteur: number }>((ok, ko) => { const i = new Image(); i.onload = () => ok({ largeur: i.naturalWidth, hauteur: i.naturalHeight }); i.onerror = () => ko(new Error("image illisible")); i.src = url; });
  URL.revokeObjectURL(url);
  return { ...dims, sha }; // dimensions D'ORIGINE du fichier : aucune mise à l'échelle
}

const GEN = "outil_generatif_usage_commercial_sous_reserve";
export default function BibliothequeIllustrations({ mode = "base" }: { mode?: "base" | "apercu"; onPage?: (p: string) => void }) {
  const base = mode === "base";
  const [bib, setBib] = useState<Illustration[]>(base ? [] : ILLUSTRATIONS_INITIALES);
  const [usages, setUsages] = useState<Usage[]>(base ? [] : USAGES_INITIAUX);
  const [etat, setEtat] = useState<{ charge: boolean; erreur: string; le: string | null }>({ charge: !base, erreur: "", le: null });
  const [fondatrice, setFondatrice] = useState(!base);
  const [occupe, setOccupe] = useState("");
  const recharger = async () => {
    try { const d = await chargerBibliotheque(); setBib(d.bib); setUsages(d.usages); setEtat({ charge: true, erreur: "", le: new Date().toLocaleString("fr-FR") }); }
    catch { setEtat(e => ({ ...e, charge: true, erreur: e.le ? `Connexion impossible : dernières données connues (${e.le}).` : "Connexion impossible : la bibliothèque n'a pas pu être lue. Réessayez dans un instant." })); }
  };
  useEffect(() => { if (base) { recharger(); mesAcces().then(a => setFondatrice(!!a.fondatrice)); } }, [base]);
  const [q, setQ] = useState(""); const [cat, setCat] = useState<Categorie | "">(""); const [st, setSt] = useState<Statut | "">("");
  const [sel, setSel] = useState<string | null>(null);
  const [imp, setImp] = useState<{ nom: string; categorie: Categorie; source: string; droits: string; mots: string; public_cible: "jeunesse" | "tous_publics" | "adulte"; outil: string; cree_le: string; consigne: string; conditions: string; restrictions: string }>(
    { nom: "", categorie: "fruits", source: "", droits: "droits_non_verifies", mots: "", public_cible: "jeunesse", outil: "ChatGPT (OpenAI)", cree_le: "", consigne: "", conditions: CONDITIONS_OPENAI, restrictions: "Non exclusive ; droits de tiers réservés (marques, personnes, œuvres reconnaissables)." });
  const [rapport, setRapport] = useState<string>("");
  const liste = useMemo(() => chercher(bib, q, cat, st), [bib, q, cat, st]);
  const s = synthese(bib);
  const ill = bib.find(i => i.id === sel) || null;

  const importer = async (fichiers: FileList | null) => {
    if (!fichiers || !fichiers.length) return;
    const lot: MetaImport[] = []; const parSha = new Map<string, File>();
    const gen = imp.droits === GEN ? { outil: imp.outil, cree_le_origine: imp.cree_le, consigne: imp.consigne, licence_url: imp.conditions, restrictions: imp.restrictions } : {};
    for (const f of Array.from(fichiers)) {
      try { const d = await lireImage(f); parSha.set(d.sha, f); lot.push({ nom: fichiers.length === 1 && imp.nom ? imp.nom : f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "), categorie: imp.categorie, mots_cles: imp.mots.split(",").map(x => x.trim()).filter(Boolean), fichier: f.name, sha256: d.sha, largeur_px: d.largeur, hauteur_px: d.hauteur, source: imp.source, droits: imp.droits, public_cible: imp.public_cible, ...gen }); }
      catch { lot.push({ nom: f.name, categorie: imp.categorie, fichier: f.name, sha256: "", largeur_px: 0, hauteur_px: 0, source: imp.source, droits: imp.droits }); }
    }
    const r = importerLot(bib, lot, "fondatrice", new Date().toISOString().slice(0, 10));
    const bilan = `${r.ajoutees.length} ajoutée(s), ${r.versions.length} nouvelle(s) version(s), ${r.refusees.length} refusée(s)${r.refusees.length ? " : " + r.refusees.map(x => `${x.nom} (${x.motifs.join(" ; ")})`).join(" — ") : ""}.`;
    if (!base) { setBib(r.bibliotheque); setRapport(bilan + " Aperçu : rien n'est enregistré."); return; }
    if (!r.ajoutees.length && !r.versions.length) { setRapport(bilan + " Rien n'a été enregistré."); return; }
    setOccupe("Enregistrement des originaux…");
    try { const faits = await enregistrerImport(r.bibliotheque, bib, parSha, lot); setRapport(`${bilan} Enregistré : ${faits.join(", ")}.`); }
    catch (e: any) { setRapport(`${bilan} Enregistrement interrompu : ${e?.message || "erreur"}. Ce qui a été enregistré est conservé ; rien n'est doublé si vous recommencez.`); }
    finally { setOccupe(""); recharger(); }
  };

  return (
    <div data-testid="ill-bib" style={{ overflowWrap: "anywhere", minHeight: "100dvh", background: C.fond, color: C.texte, font: "15px system-ui", padding: "calc(env(safe-area-inset-top,0px) + 16px) 16px 40px", boxSizing: "border-box" }}>
      <div style={{ maxWidth: 760, margin: "0 auto" }}>
        <div style={{ font: "600 11px system-ui", letterSpacing: "0.2em", color: C.or }}>BELLA'STUDIO ÉDITIONS</div>
        <h1 style={{ margin: "4px 0 2px", font: "500 30px Georgia, serif" }}>Bibliothèque d'illustrations</h1>
        <p data-testid="ill-avertissement" style={{ margin: 0, color: C.doux, fontSize: 13 }}>{base ? "Ressources partagées par Fichiers, Création, Print Studio et Éditions. Les originaux restent privés ; seule une illustration validée par la fondatrice peut être posée dans un support." : "Aperçu privé : rien n'est enregistré. Aucune illustration n'est validée."}</p>
        {base && etat.erreur && <p data-testid="ill-erreur" role="alert" style={{ margin: "8px 0 0", color: C.rose, fontSize: 13.5 }}>{etat.erreur}</p>}
        {base && !etat.charge && <p style={{ color: C.doux }}>Chargement…</p>}
        {base && etat.charge && !etat.erreur && bib.length === 0 && fondatrice && (
          <div data-testid="ill-init" style={{ background: C.carte, border: `1px solid ${C.ligne}`, borderRadius: 14, padding: 12, marginTop: 12, fontSize: 13.5 }}>
            La bibliothèque est vide. Créer les 26 sujets de l'alphabet (fiches sans fichier, statut « à produire » ou « pilote », jamais validés) et leurs 26 fiches GS-CP en brouillon, au cadre cible de {CADRE_GSCP_MM.min} à {CADRE_GSCP_MM.max} mm ?
            <div><button style={{ ...bouton, marginTop: 8 }} onClick={async () => { if (!window.confirm("Créer le registre de départ (26 sujets, 26 fiches en brouillon) ? Rien n'est publié.")) return; setOccupe("Création du registre…"); try { await initialiserRegistre(); } catch (e: any) { setRapport(`Création interrompue : ${e?.message || "erreur"}`); } finally { setOccupe(""); recharger(); } }}>Créer le registre de départ</button></div>
          </div>
        )}
        {occupe && <p role="status" style={{ color: C.or, fontSize: 13.5 }}>{occupe}</p>}

        <div data-testid="ill-synthese" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8, marginTop: 14 }}>
          {([["Total", s.total], ["À produire", s.a_produire], ["Pilotes", s.pilote], ["Brouillons", s.brouillon], ["Validées", s.validee], ["Refusées", s.refusee]] as [string, number][]).map(([l, v]) => (
            <div key={l} style={{ background: C.carte, border: `1px solid ${C.ligne}`, borderRadius: 14, padding: "10px 12px" }}><div style={{ fontSize: 12, color: C.doux }}>{l}</div><div style={{ font: "500 22px Georgia, serif" }}>{v}</div></div>
          ))}
        </div>

        <div style={{ display: "grid", gap: 8, marginTop: 14 }}>
          <input data-testid="ill-recherche" aria-label="Rechercher" placeholder="Rechercher : nom, mot-clé, identifiant…" value={q} onChange={e => setQ(e.target.value)} style={champ} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <select data-testid="ill-filtre-cat" aria-label="Catégorie" value={cat} onChange={e => setCat(e.target.value as Categorie | "")} style={champ}><option value="">Toutes les catégories</option>{CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.libelle}</option>)}</select>
            <select data-testid="ill-filtre-statut" aria-label="Statut" value={st} onChange={e => setSt(e.target.value as Statut | "")} style={champ}><option value="">Tous les statuts</option>{(Object.keys(LIBELLE_STATUT) as Statut[]).map(k => <option key={k} value={k}>{LIBELLE_STATUT[k]}</option>)}</select>
          </div>
        </div>

        <ul data-testid="ill-liste" style={{ listStyle: "none", padding: 0, margin: "12px 0 0" }}>
          {liste.map(i => (
            <li key={i.id}><button data-testid={`ill-${i.id}`} onClick={() => setSel(sel === i.id ? null : i.id)} style={{ width: "100%", textAlign: "left", display: "flex", alignItems: "center", gap: 12, minHeight: 56, padding: "8px 12px", marginBottom: 6, borderRadius: 14, border: `1px solid ${sel === i.id ? C.or : C.ligne}`, background: C.carte, color: C.texte, cursor: "pointer" }}>
              <span style={{ width: 44, height: 44, borderRadius: 10, border: `1px dashed ${C.ligne}`, display: "grid", placeItems: "center", color: C.doux, flexShrink: 0 }}><IconeSignature nom="image" taille={20} /></span>
              <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontWeight: 600 }}>{i.nom}</span><span style={{ display: "block", fontSize: 12.5, color: C.doux }}>{i.id} · {CATEGORIES.find(c => c.id === i.categorie)?.libelle} · {i.versions.length} version(s)</span></span>
              <span data-statut={i.statut} style={{ fontSize: 12, color: COUL[i.statut], border: `1px solid ${COUL[i.statut]}`, borderRadius: 999, padding: "3px 8px", whiteSpace: "nowrap" }}>{LIBELLE_STATUT[i.statut]}</span>
            </button></li>
          ))}
          {!liste.length && <li style={{ color: C.doux, padding: 12 }}>Aucune illustration ne correspond.</li>}
        </ul>

        {ill && (
          <section data-testid="ill-detail" style={{ background: C.carte, border: `1px solid ${C.ligne}`, borderRadius: 16, padding: 14, marginTop: 8 }}>
            <h2 style={{ margin: 0, font: "500 22px Georgia, serif" }}>{ill.nom} <span style={{ fontSize: 13, color: C.doux }}>{ill.id}</span></h2>
            <div style={{ fontSize: 13, color: C.doux, marginTop: 4 }}>Mots-clés : {ill.mots_cles.join(", ") || "—"}</div>
            <h3 style={{ font: "600 13px system-ui", color: C.or, letterSpacing: "0.1em", margin: "14px 0 6px" }}>VERSIONS (aucune n'est supprimée)</h3>
            {ill.versions.map(v => (
              <div key={v.n} data-testid={`ill-version-${v.n}`} style={{ borderTop: `1px solid ${C.ligne}`, padding: "8px 0", fontSize: 13.5 }}>
                <b>v{v.n}</b> · <span style={{ color: COUL[v.statut] }}>{LIBELLE_STATUT[v.statut]}</span> · {v.largeur_px} × {v.hauteur_px} px · {LIBELLE_DROITS[v.droits]}
                <div style={{ color: C.doux }}>Source : {v.source}{v.note ? ` — ${v.note}` : ""}</div>
                {(v.outil || v.consigne) && <div style={{ color: C.doux }}>Origine : {v.outil || "—"}{v.cree_le_origine ? `, créée le ${v.cree_le_origine}` : ""}{v.consigne ? ` · consigne : « ${v.consigne} »` : ""}</div>}
                {(v.licence_url || v.restrictions) && <div style={{ color: C.doux }}>Conditions : {v.licence_url || "—"}{v.restrictions ? ` · restrictions : ${v.restrictions}` : ""}</div>}
                {base && (
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
                    <button style={{ ...bouton, minHeight: 36, fontSize: 13 }} onClick={async () => { const l = await lienOriginal(v.fichier); if (l) window.open(l, "_blank", "noopener"); else setRapport("Original indisponible pour le moment."); }}>Voir l'original</button>
                    {fondatrice && v.statut !== "validee" && v.statut !== "refusee" && <button data-testid={`ill-valider-${v.n}`} style={{ ...bouton, minHeight: 36, fontSize: 13, borderColor: C.vert }} onClick={async () => { if (!window.confirm(`Valider graphiquement la version ${v.n} de « ${ill!.nom} » ? Elle pourra alors être posée dans les brouillons ; les supports publiés ne changent pas.`)) return; try { await validerVersion(ill!.id, v.n); setRapport(`Version ${v.n} validée.`); } catch (e: any) { setRapport(`Validation refusée : ${e?.message || "erreur"}`); } recharger(); }}>Valider cette version</button>}
                  </div>
                )}
              </div>
            ))}
            <h3 style={{ font: "600 13px system-ui", color: C.or, letterSpacing: "0.1em", margin: "14px 0 6px" }}>UTILISATIONS ET CONTRÔLE À LA TAILLE RÉELLE</h3>
            {usages.filter(u => u.illustration_id === ill.id).map(u => {
              const meilleure = [...ill.versions].filter(v => v.statut !== "refusee").sort((a, b) => b.n - a.n)[0] || null;
              const ctl = controleImpression(meilleure, u);
              return (
                <div key={u.support_id} data-testid={`ill-usage-${u.support_id}`} style={{ borderTop: `1px solid ${C.ligne}`, padding: "8px 0", fontSize: 13.5 }}>
                  <b>{u.support_id}</b> ({u.support_type}, {u.etat_support}) · cadre {u.cadre_mm.l} × {u.cadre_mm.h} mm
                  <div data-ok={ctl.ok ? "1" : "0"} style={{ color: ctl.ok ? C.vert : C.rouge }}>{ctl.ok ? `Conforme (${ctl.dpi} dpi)` : ctl.motifs.join(" ; ")}</div>
                  <div style={{ color: C.doux, fontSize: 12.5 }}>Cadre conseillé ≥ {CADRE_MIN_MM[u.support_type]} mm, soit au moins {pxNecessaires(CADRE_MIN_MM[u.support_type])} px à {DPI_MIN} dpi.</div>
                </div>
              );
            })}
            <h3 style={{ font: "600 13px system-ui", color: C.or, letterSpacing: "0.1em", margin: "14px 0 6px" }}>HISTORIQUE</h3>
            {ill.historique.map((h, k) => <div key={k} style={{ fontSize: 13, color: C.doux }}>{h.le} — {h.action} ({h.par})</div>)}
            <p style={{ fontSize: 12.5, color: C.doux, marginTop: 10 }}>Remplacement dans les supports : seulement après validation par la fondatrice ; seuls les brouillons changent ; un support publié n'est jamais modifié silencieusement.</p>
          </section>
        )}

        <section data-testid="ill-import" style={{ background: C.carte, border: `1px solid ${C.ligne}`, borderRadius: 16, padding: 14, marginTop: 16 }}>
          <h2 style={{ margin: "0 0 8px", font: "500 20px Georgia, serif" }}>Importer une illustration ou un lot</h2>
          <div style={{ display: "grid", gap: 8 }}>
            <input aria-label="Nom (import individuel)" placeholder="Nom (pour un fichier seul)" value={imp.nom} onChange={e => setImp({ ...imp, nom: e.target.value })} style={champ} />
            <select aria-label="Catégorie d'import" value={imp.categorie} onChange={e => setImp({ ...imp, categorie: e.target.value as Categorie })} style={champ}>{CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.libelle}</option>)}</select>
            <input data-testid="ill-import-source" aria-label="Source" placeholder="Source (outil, auteur, date) — obligatoire" value={imp.source} onChange={e => setImp({ ...imp, source: e.target.value })} style={champ} />
            <select data-testid="ill-import-droits" aria-label="Droits d'utilisation" value={imp.droits} onChange={e => setImp({ ...imp, droits: e.target.value })} style={champ}>{Object.entries(LIBELLE_DROITS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
            <input aria-label="Mots-clés" placeholder="Mots-clés séparés par des virgules" value={imp.mots} onChange={e => setImp({ ...imp, mots: e.target.value })} style={champ} />
            <select data-testid="ill-import-public" aria-label="Public" value={imp.public_cible} onChange={e => setImp({ ...imp, public_cible: e.target.value as any })} style={champ}>
              <option value="jeunesse">Public : jeunesse</option><option value="tous_publics">Public : tous publics</option>{fondatrice && <option value="adulte">Public : adulte (jamais dans un support jeunesse)</option>}
            </select>
            {imp.droits === GEN && (
              <div data-testid="ill-import-generatif" style={{ display: "grid", gap: 8, border: `1px solid ${C.ligne}`, borderRadius: 12, padding: 10 }}>
                <div style={{ fontSize: 12.5, color: C.doux }}>Image générée : utilisable commercialement sous réserve des conditions applicables et des droits de tiers. Jamais présentée comme libre de droits ni exclusive.</div>
                <input aria-label="Outil d'origine" placeholder="Outil d'origine" value={imp.outil} onChange={e => setImp({ ...imp, outil: e.target.value })} style={champ} />
                <input data-testid="ill-import-date" aria-label="Date de création" type="date" value={imp.cree_le} onChange={e => setImp({ ...imp, cree_le: e.target.value })} style={champ} />
                <textarea data-testid="ill-import-consigne" aria-label="Consigne de génération" placeholder="Consigne de génération (texte exact)" value={imp.consigne} onChange={e => setImp({ ...imp, consigne: e.target.value })} style={{ ...champ, minHeight: 70, padding: 10 }} />
                <input aria-label="Conditions d'utilisation" placeholder="Adresse des conditions d'utilisation" value={imp.conditions} onChange={e => setImp({ ...imp, conditions: e.target.value })} style={champ} />
                <input aria-label="Restrictions" placeholder="Restrictions éventuelles" value={imp.restrictions} onChange={e => setImp({ ...imp, restrictions: e.target.value })} style={champ} />
              </div>
            )}
            <label style={{ ...bouton, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8 }}><IconeSignature nom="import" taille={18} />Choisir un ou plusieurs fichiers
              <input data-testid="ill-import-fichiers" type="file" accept="image/png,image/jpeg,image/webp,image/tiff" multiple style={{ display: "none" }} onChange={e => importer(e.target.files)} />
            </label>
          </div>
          {rapport && <p data-testid="ill-import-rapport" role="status" style={{ marginTop: 10, fontSize: 13.5 }}>{rapport}</p>}
          <p style={{ fontSize: 12.5, color: C.doux }}>Les dimensions lues sont celles du fichier d'origine. Une miniature (moins de 800 px) est refusée : jamais d'agrandissement artificiel.</p>
        </section>
      </div>
    </div>
  );
}
