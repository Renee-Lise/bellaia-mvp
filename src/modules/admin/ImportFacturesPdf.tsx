"use client";
// ═══════════════════════════════════════════════════════════
// Administratif — « Importer des factures PDF » (anciennes factures)
// Lecture déterministe (importFacturesPdf.ts), relecture par la fondatrice,
// puis enregistrement dans bellaia_pieces :
//  • « Archive » : facture déjà émise ailleurs, numéro d'origine conservé
//    tel quel (aucun compteur Bellaïa consommé, aucun paiement, aucune
//    écriture de caisse ou de stock) ;
//  • « Brouillon » : à compléter puis valider (numéro attribué par le serveur).
// Doublons refusés (même fichier ou même numéro).
// ═══════════════════════════════════════════════════════════
import React, { useState } from "react";
import { sbInsert } from "../events/eventsAtelierLib";
import { analyserFacture, extraireFacturePdf, doublons, typeDocument, originalSeulPossible, type FactureAnalysee, type TypeImporte } from "./importFacturesPdf";
import { lignesDocx, lignesXlsx, typeImport } from "../../lib/zipLecture";
import { sha256Hex } from "./factureModele";
import { conserverOriginal } from "./originaux";
import { euros, dateFr } from "./piecesTypes";

const SA = "system-ui, -apple-system, sans-serif";
const C = { card: "rgba(255,255,255,0.05)", ligne: "rgba(255,255,255,0.12)", texte: "#f1ece0", doux: "rgba(241,236,224,0.6)", or: "#c9a96e", ok: "#4ade80", rouge: "#f87171" };
const btn = (fort = false, couleur = C.or): React.CSSProperties => ({ minHeight: 40, padding: "8px 12px", borderRadius: 10, border: `1px solid ${fort ? couleur : C.ligne}`, background: fort ? `${couleur}22` : C.card, color: fort ? couleur : C.texte, fontSize: 13, fontWeight: 700, fontFamily: SA, cursor: "pointer" });
const champ: React.CSSProperties = { background: "rgba(255,255,255,0.07)", border: `1px solid ${C.ligne}`, borderRadius: 10, padding: "8px 10px", color: "#fff", fontSize: 14, fontFamily: SA, minHeight: 40 };
const BU = [["GENERAL", "Bella’Studio (général)"], ["BSH", "Bella'Secret Home"], ["EVENTS", "Bella'Even's"], ["FOOD", "Bella'Food"], ["ODYSSEE", "Bella'Odyssée"], ["VILO", "Vilo'Assistance"], ["EDITIONS", "Bella'Studio Éditions"], ["STRUCTURE", "Bella'Structure"], ["INVEST", "BellaInvest"]];

type Element = { nom: string; sha256: string; octets?: Uint8Array; format?: { ext: string; mime: string; libelle: string }; type?: TypeImporte; a: FactureAnalysee; bu: string; mode: "archive" | "brouillon"; doublons: string[]; fait?: string; erreur?: string };

const devinerPole = (nom: string) => /secret|bsh/i.test(nom) ? "BSH" : /odyss/i.test(nom) ? "ODYSSEE" : /food/i.test(nom) ? "FOOD" : /even/i.test(nom) ? "EVENTS" : /vilo/i.test(nom) ? "VILO" : "GENERAL";

export default function ImportFacturesPdf({ pieces, onFermer }: { pieces: any[]; onFermer: () => void }) {
  const [liste, setListe] = useState<Element[]>([]);
  const [occupe, setOccupe] = useState("");

  const lire = async (fichiers: FileList | null) => {
    if (!fichiers?.length) return;
    const out: Element[] = [];
    for (const f of Array.from(fichiers)) {
      setOccupe(`Lecture de ${f.name}…`);
      try {
        const oct = new Uint8Array(await f.arrayBuffer());
        const sha256 = await sha256Hex(oct);
        const format = typeImport(f.name);
        if (!format) throw new Error("Format non pris en charge (PDF, Word .docx ou Excel .xlsx). Photos et captures : reconnaissance de texte à venir.");
        const { lignes, champs } = format.ext === "pdf" ? await extraireFacturePdf(oct) : { lignes: format.ext === "docx" ? await lignesDocx(oct) : await lignesXlsx(oct), champs: {} };
        const a = analyserFacture(lignes, champs);
        out.push({ nom: f.name, sha256, octets: oct, format, type: a.typeDoc, a, bu: devinerPole(f.name + " " + (a.mentionTva || "")), mode: a.numero ? "archive" : "brouillon", doublons: doublons({ sha256, numero: a.numero }, [...pieces, ...out.map(x => ({ source_table: "import_pdf_archive", source_id: x.sha256, numero: x.a.numero }))]) });
      } catch (e: any) { out.push({ nom: f.name, sha256: "", a: analyserFacture([], {}), bu: "GENERAL", mode: "brouillon", doublons: [], erreur: "Lecture impossible : " + (e?.message || e) }); }
    }
    setListe(out); setOccupe("");
  };

  /** Brouillon déjà importé avant la conservation des originaux (lot F2) : dépose seulement le fichier d'origine. */
  const conserverSeul = async (i: number) => {
    const x = liste[i]; if (!x || !originalSeulPossible(x)) return;
    setOccupe(`Conservation de l'original de ${x.nom}…`);
    try {
      const r = await conserverOriginal(x.sha256, x.octets!, x.format?.ext || "pdf", x.format?.mime || "application/pdf");
      setListe(l => l.map((y, j) => j === i ? { ...y, octets: undefined, noteOriginal: r === "depose" ? "Original conservé (privé, non modifiable), lié au brouillon existant par son empreinte." : "Original déjà conservé : rien n'a été remplacé." } as any : y));
    } catch (e: any) { setListe(l => l.map((y, j) => j === i ? { ...y, noteOriginal: String(e?.message || e) } as any : y)); }
    setOccupe("");
  };
  const importer = async (i: number) => {
    const x = liste[i]; if (!x || x.doublons.length || x.erreur || x.fait) return;
    const archive = x.mode === "archive" && !!x.a.numero;
    setOccupe(`Import de ${x.nom}…`);
    try {
      const total = x.a.total ?? x.a.lignes.reduce((s, l) => s + l.qte * l.pu, 0);
      const [r] = await sbInsert("bellaia_pieces", {
        type: x.type || "facture", bu: x.bu, statut: archive ? "valide" : "brouillon", numero: archive ? x.a.numero : null,
        objet: `${archive ? "Importé (archive)" : "Importé (brouillon)"} — ${x.format?.libelle || "PDF"}`, date_document: x.a.date || new Date().toISOString().slice(0, 10),
        destinataire: { nom: x.a.client || "" }, lignes: x.a.lignes, remise_pct: 0, acompte: 0,
        total_ht: total, total_tva: 0, total_ttc: total, mentions: x.a.mentionTva || null,
        champs: { mode_paiement: x.a.modePaiement || "", import: { fichier: x.nom, sha256: x.sha256, importe_le: new Date().toISOString(), avant_remise: x.a.avantRemise, remise: x.a.remise, alertes: x.a.alertes, archive } },
        source_table: archive ? "import_pdf_archive" : "import_pdf", source_id: x.sha256,
        valide_le: archive ? new Date((x.a.date || "") + "T12:00:00").toISOString() : null,
        historique: [{ le: new Date().toISOString(), action: archive ? `Import d'une facture déjà émise (n° d'origine ${x.a.numero}) depuis ${x.nom} : aucun paiement ni écriture de caisse déduits` : `Import en brouillon depuis ${x.nom}` }],
      });
      let conserve = ""; try { if (x.octets) { await conserverOriginal(x.sha256, x.octets, x.format?.ext || "pdf", x.format?.mime || "application/pdf"); conserve = " · original conservé"; } } catch { conserve = " · original NON conservé (réessayez depuis la facture)"; }
      setListe(l => l.map((y, j) => j === i ? { ...y, fait: (r?.id || "ok"), erreur: undefined, octets: undefined, note: conserve } as any : y));
    } catch (e: any) { setListe(l => l.map((y, j) => j === i ? { ...y, erreur: String(e?.message || e) } : y)); }
    setOccupe("");
  };

  return (
    <div data-testid="import-factures" style={{ background: C.card, border: `1px solid ${C.or}55`, borderRadius: 14, padding: 12, display: "flex", flexDirection: "column", gap: 10, fontFamily: SA, color: C.texte }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}><b style={{ flex: 1 }}>📥 Importer des documents (PDF, Word, Excel)</b><button style={btn()} onClick={onFermer}>Fermer</button></div>
      <div style={{ fontSize: 12, color: C.doux, lineHeight: 1.5 }}>Bellaïa lit le texte du PDF, du document Word ou du classeur Excel (nature du document, numéro, date, client, lignes, remise, total, mention de TVA) sans ressaisie. Vérifiez puis importez : une facture <b>déjà émise</b> garde son numéro d'origine (archive) ; une facture sans numéro devient un <b>brouillon</b> numéroté plus tard par Bellaïa. Aucun paiement, aucune caisse, aucun stock n'est modifié. Un PDF scanné (image) ne peut pas être lu automatiquement.</div>
      <label style={{ ...btn(true), alignSelf: "flex-start", display: "inline-flex", alignItems: "center" }}>Choisir des fichiers<input type="file" accept="application/pdf,.pdf,.docx,.xlsx,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" multiple data-testid="import-fichiers" style={{ display: "none" }} onChange={e => { lire(e.target.files); e.target.value = ""; }} /></label>
      {occupe && <div style={{ fontSize: 13, color: C.or }}>⏳ {occupe}</div>}
      {liste.map((x, i) => (
        <div key={i} data-testid="import-element" style={{ border: `1px solid ${C.ligne}`, borderRadius: 12, padding: 10, display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
          <b style={{ wordBreak: "break-all" }}>{x.nom}</b>
          {x.erreur ? <span style={{ color: C.rouge }}>⚠️ {x.erreur}</span> : <>
            <span>N° {x.a.numero || "—"} · {x.a.date ? dateFr(x.a.date) : "date ?"} · {x.a.client || "client ?"} · {x.a.lignes.length} ligne(s){x.a.remise ? ` · remise ${euros(x.a.remise)}` : ""} · <b>{x.a.total !== null ? euros(x.a.total) : "total ?"}</b></span>
            {x.a.lignes.map((l, j) => <span key={j} style={{ color: C.doux }}>• {l.designation} × {l.qte} — {l.pu ? euros(l.pu) : "offert"}</span>)}
            {x.a.alertes.map((m, j) => <span key={j} style={{ color: C.or }}>ℹ️ {m}</span>)}
            {x.doublons.map((m, j) => <span key={j} style={{ color: C.rouge }}>⛔ {m}</span>)}
            {!x.fait && originalSeulPossible(x) && <button style={btn(false)} data-testid="import-original-seul" disabled={!!occupe} onClick={() => conserverSeul(i)}>Conserver l'original (aucun nouveau brouillon)</button>}
            {(x as any).noteOriginal && <span data-testid="import-original-note" style={{ color: C.ok }}>{(x as any).noteOriginal}</span>}
            {!x.fait && !x.doublons.length && <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <select style={champ} value={x.bu} onChange={e => setListe(l => l.map((y, j) => j === i ? { ...y, bu: e.target.value } : y))}>{BU.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
              <select style={champ} data-testid="import-type" value={x.type || "facture"} onChange={e => setListe(l => l.map((y, j) => j === i ? { ...y, type: e.target.value as TypeImporte } : y))}>
                {([["facture", "Facture"], ["facture_acompte", "Facture d'acompte"], ["avoir", "Avoir"], ["devis", "Devis"], ["recu", "Reçu"], ["bon_livraison", "Bon de livraison"], ["bon_commande", "Bon de commande"]] as const).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
              <select style={champ} value={x.mode} onChange={e => setListe(l => l.map((y, j) => j === i ? { ...y, mode: e.target.value as any } : y))}>
                {x.a.numero && <option value="archive">Archive : déjà émise (n° {x.a.numero} conservé)</option>}
                <option value="brouillon">Brouillon à compléter</option>
              </select>
              <button style={btn(true, C.ok)} data-testid="import-valider" onClick={() => importer(i)} disabled={!!occupe}>Importer</button>
            </div>}
            {x.fait && <span style={{ color: C.ok }}>✅ Importée ({x.mode === "archive" ? "archive" : "brouillon"}){(x as any).note || ""}. Retrouvez-la dans Documents.</span>}
          </>}
        </div>
      ))}
    </div>
  );
}
