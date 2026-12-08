"use client";
// ═══════════════════════════════════════════════════════════
// BSH Edit — Bella'Secret Home Edition (08/12/2026).
// Espace éditorial professionnel de BSH : création, production, édition, commercialisation.
// ≠ Secret Stories (plateforme de lecture des membres).
// Accès : Fondatrice → Bella'Secret Home → « ✒ BSH Edit ».
// Réutilise les moteurs existants (parité avec Bella'Studio Éditions, src/modules/editorial/publishingEngine.ts) :
//   studio éditorial (migration 0129 : ouvrages, chapitres versionnés, personnages, chronologie, continuité,
//   arbitrages, audio en file d'attente, traductions, droits, vente), export DOCX (modules/documents/docx).
// Règle : aucune rubrique n'affiche un bouton inactif. Une rubrique non construite le dit, avec son état réel.
// Données : base de l'environnement courant (bellaia-test pour les essais). Aucun texte d'ouvrage dans le code.
// ═══════════════════════════════════════════════════════════
import React, { useEffect, useMemo, useState } from "react";
import { MARQUES } from "../../design/marques";
import { Surface, Titre, Puce, Bouton, Indicateur } from "../../design/composants";
import StudioSecretStories from "../secretStories/StudioSecretStories";
import { ssDisponible, studio, motsDe, type Oeuvre, type Chapitre } from "../secretStories/secretStoriesLib";
import { CAPACITES, OFFRES_BSH, ACTIVATION_ABONNEMENTS, permission, ESPACES_BSH_EDIT, type Etat } from "../editorial/publishingEngine";
import { versDocx } from "../documents/docx";

const m = MARQUES.BSH;
const ROSE = m.secondaire;

export const LIBELLE_ETAT: Record<Etat, [string, "neutre" | "ok" | "alerte" | "accent"]> = {
  a_commencer: ["Non commencé", "neutre"], en_cours: ["En développement", "alerte"], developpe: ["Développé", "accent"],
  teste_simulation: ["Testé en simulation", "accent"], teste_base_isolee: ["Testé sur base isolée", "ok"], a_valider_telephone: ["À valider sur téléphone", "alerte"],
  pret_deploiement: ["Prêt au déploiement", "ok"], deploye_verifie: ["Déployé et vérifié", "ok"], bloque: ["Bloqué", "alerte"],
};

type Rubrique = { id: string; ico: string; titre: string; capacite?: string; studio?: { onglet: string; libelle: string; note?: string }; lien?: { libelle: string; agenda: string }; prevu?: string };
/** Les 17 rubriques demandées par la fondatrice (ordre conservé). */
export const RUBRIQUES: Rubrique[] = [
  { id: "tableau", ico: "◈", titre: "Tableau de bord éditorial" },
  { id: "ouvrages", ico: "📚", titre: "Mes ouvrages", capacite: "manuscrits" },
  { id: "writing", ico: "✒", titre: "Writing Studio", capacite: "writing", studio: { onglet: "chapitres", libelle: "Writing Studio" } },
  { id: "voice", ico: "🎙", titre: "Voice Studio", capacite: "voix", prevu: "Dictée et commandes vocales pour les ouvrages BSH. Le Voice Studio actuel (règles 29/29, simulateurs) est réservé à Bella'Studio Éditions : la séparation adulte/jeunesse interdit d'y ouvrir un ouvrage BSH. Une instance BSH distincte (même moteur, données et permissions séparées) reste à brancher." },
  { id: "audio", ico: "🎧", titre: "Audio Studio", capacite: "audio", studio: { onglet: "audio", libelle: "Audio Studio", note: "Narration : chaque demande entre dans une file avec un coût estimé et attend votre approbation (contrôle en base). Aucune génération payante n'est activée." } },
  { id: "cinema", ico: "🎬", titre: "Cinema Studio", capacite: "video", prevu: "Mini-séries verticales 9:16, bandes-annonces, découpage en plans à partir des épisodes, scènes intimes uniquement suggérées. Aucun générateur vidéo n'est branché (tous sont payants) : à décider avant développement." },
  { id: "design", ico: "🎨", titre: "Design Studio", capacite: "couvertures", lien: { libelle: "Ouvrir le Studio créatif BSH (Secret Agenda)", agenda: "studio" }, prevu: "Couvertures d'ouvrages : non commencé. En attendant, le Studio créatif BSH existant (6 ambiances, personnage officiel, exports PNG/JPEG/PDF) est utilisable." },
  { id: "personnages", ico: "👥", titre: "Personnages et univers narratifs", capacite: "univers", studio: { onglet: "personnages", libelle: "Personnages et univers" } },
  { id: "scenarios", ico: "🗺", titre: "Scénarios et storyboards", capacite: "structure", studio: { onglet: "chronologie", libelle: "Scénarios (chronologie)", note: "La chronologie des épisodes est disponible. Les storyboards illustrés ne sont pas encore développés." } },
  { id: "miseenpage", ico: "📐", titre: "Mise en page", capacite: "mise_en_page", prevu: "Gabarits de mise en page roman (A5, 6×9 pouces KDP), styles de chapitres, en-têtes. L'atelier de mise en page existant est réservé aux éditions pédagogiques ; sa déclinaison BSH n'est pas commencée." },
  { id: "corrections", ico: "✔", titre: "Corrections et validations", capacite: "correction" },
  { id: "publication", ico: "📤", titre: "Publication et exports", capacite: "exports" },
  { id: "ventes", ico: "💎", titre: "Ventes et abonnements", capacite: "catalogue", studio: { onglet: "commerce", libelle: "Ventes" } },
  { id: "mediatheque", ico: "🗂", titre: "Médiathèque", capacite: "bibliotheque", lien: { libelle: "Ouvrir la Médiathèque BSH (Secret Agenda)", agenda: "mediatheque" }, prevu: "La Médiathèque BSH commune existe dans Secret Agenda ; elle sera affichée ici directement après la mise en commun de son chargement de données." },
  { id: "missions", ico: "🤝", titre: "Missions et collaborateurs", capacite: "collaborateurs" },
  { id: "droits", ico: "⚖", titre: "Droits d'auteur", capacite: "droits", studio: { onglet: "droits", libelle: "Droits d'auteur", note: "Contrats, cessions et licences : visibles par la fondatrice seule (règle en base)." } },
  { id: "parametres", ico: "⚙", titre: "Paramètres" },
];

const etatDe = (cap?: string): Etat | null => (cap ? CAPACITES.find(c => c.code === cap)?.etat || null : null);

/** Texte balisé (Markdown simple) d'un ouvrage pour l'export DOCX : titre, puis chaque chapitre. */
export function manuscritMarkdown(o: { titre: string }, chapitres: { ordre: number; titre: string | null; texte: string }[]): string {
  const ch = [...chapitres].sort((a, b) => a.ordre - b.ordre);
  return [`# ${o.titre}`, ...ch.map(c => `## ${c.titre || `Chapitre ${c.ordre}`}\n\n${(c.texte || "").replace(/\r/g, "").split(/\n{2,}/).map(p => p.replace(/\n/g, " ").trim()).filter(Boolean).join("\n\n")}`)].join("\n\n");
}

export default function BshEdit({ onOuvrirAgenda }: { onOuvrirAgenda?: (rubrique: string) => void }) {
  const [rub, setRub] = useState<string>("tableau");
  const [base, setBase] = useState<boolean | null>(null);
  const [autorise, setAutorise] = useState(true);
  const [oeuvres, setOeuvres] = useState<Oeuvre[]>([]);
  const [chapitres, setChapitres] = useState<Record<string, Chapitre[]>>({});
  const [ouvrir, setOuvrir] = useState<{ id: string; onglet: string } | null>(null);
  const [lire, setLire] = useState<string | null>(null);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    ssDisponible().then(async ok => {
      setBase(ok); if (!ok) return;
      const a = await studio.autorise(); setAutorise(a); if (!a) return;
      try {
        const os = await studio.oeuvres(); setOeuvres(os);
        const tous: Record<string, Chapitre[]> = {};
        await Promise.all(os.map(async o => { tous[o.id] = await studio.chapitres(o.id).catch(() => []); }));
        setChapitres(tous);
      } catch (e: any) { setErreur("Lecture des ouvrages impossible : " + (e?.message || "erreur réseau") + ". Les dernières données ne sont pas disponibles sur cet appareil."); }
    });
  }, []);

  const R = RUBRIQUES.find(r => r.id === rub)!;
  const stats = useMemo(() => {
    const chs = Object.values(chapitres).flat();
    return { ouvrages: oeuvres.length, chapitres: chs.length, mots: chs.reduce((s, c) => s + motsDe(c.texte || ""), 0), aRelire: chs.filter(c => c.statut === "a_relire").length, valides: chs.filter(c => c.statut === "valide").length };
  }, [oeuvres, chapitres]);

  const exporterDocx = (o: Oeuvre) => {
    const md = manuscritMarkdown(o, chapitres[o.id] || []);
    const octets = versDocx(md, { titre: o.titre, entreprise: "BSH Edit — Bella'Secret Home Edition" });
    const url = URL.createObjectURL(new Blob([octets as unknown as BlobPart], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }));
    const a = document.createElement("a"); a.href = url; a.download = `${o.titre.replace(/[^\p{L}\p{N} _-]+/gu, "").replace(/\s+/g, " ").trim().slice(0, 80) || "manuscrit"}.docx`;
    // Lien attaché à la page : nécessaire pour que Safari (iPhone) et Chromium respectent le nom du fichier.
    a.style.display = "none"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  // Ouvrage ouvert dans le studio commun (écriture, versions, personnages…)
  if (ouvrir) return <div data-testid="bsh-edit-studio" style={{ background: m.fond, minHeight: "100%" }}>
    <button type="button" onClick={() => setOuvrir(null)} style={{ all: "unset", cursor: "pointer", display: "block", padding: "12px 16px", color: m.accent, fontWeight: 700, fontFamily: m.sans }}>‹ BSH Edit · {R.titre}</button>
    <StudioSecretStories oeuvreId={ouvrir.id} rubrique={{ onglet: ouvrir.onglet, libelle: R.titre }} />
  </div>;

  // Lecture continue d'un ouvrage
  if (lire) { const o = oeuvres.find(x => x.id === lire); const ch = [...(chapitres[lire] || [])].sort((a, b) => a.ordre - b.ordre);
    return <div data-testid="bsh-edit-lecture" style={{ background: m.fond, color: m.texte, minHeight: "100%", fontFamily: m.sans }}>
      <button type="button" onClick={() => setLire(null)} style={{ all: "unset", cursor: "pointer", display: "block", padding: "12px 16px", color: m.accent, fontWeight: 700 }}>‹ Mes ouvrages</button>
      <article style={{ maxWidth: 680, margin: "0 auto", padding: "8px 20px 60px" }}>
        <h1 style={{ fontFamily: m.serif, fontWeight: 500, fontSize: 26, color: m.accent, lineHeight: 1.25 }}>{o?.titre}</h1>
        {ch.map(c => <section key={c.id} style={{ marginTop: 28 }}>
          <h2 style={{ fontFamily: m.serif, fontWeight: 500, fontSize: 20, color: ROSE }}>{c.titre}</h2>
          {(c.texte || "").split(/\n{2,}/).map((p, i) => <p key={i} style={{ fontSize: 16.5, lineHeight: 1.7, margin: "10px 0", whiteSpace: "pre-wrap" }}>{p}</p>)}
        </section>)}
      </article>
    </div>; }

  const etat = etatDe(R.capacite);
  const listeOuvrages = (action: (o: Oeuvre) => void, libelle: string) => oeuvres.length
    ? oeuvres.map(o => <button key={o.id} type="button" onClick={() => action(o)} data-testid="bsh-edit-ouvrage" style={{ all: "unset", boxSizing: "border-box", cursor: "pointer", display: "flex", gap: 10, alignItems: "center", width: "100%", padding: "12px 0", borderTop: `1px solid ${m.ligne}`, minHeight: 48 }}>
        <span style={{ flex: 1 }}><span style={{ display: "block", fontFamily: m.serif, fontSize: 17 }}>{o.titre}</span><span style={{ fontSize: 12, color: m.doux }}>{(chapitres[o.id] || []).length} chapitre(s) · {(chapitres[o.id] || []).reduce((s, c) => s + motsDe(c.texte || ""), 0).toLocaleString("fr-FR")} mots · {o.statut}</span></span>
        <span style={{ color: m.accent, fontSize: 13, fontWeight: 700 }}>{libelle} ›</span></button>)
    : <div style={{ color: m.doux, fontSize: 13.5 }}>Aucun ouvrage dans cette base.</div>;

  return (
    <div data-testid="bsh-edit" style={{ background: m.fond, color: m.texte, fontFamily: m.sans, minHeight: "100%" }}>
      <div style={{ background: m.degrade, padding: "22px 16px 16px", borderBottom: `1px solid ${m.ligne}` }}>
        <div style={{ fontSize: 11, letterSpacing: 2, textTransform: "uppercase", color: ROSE }}>Bella'Secret Home Edition</div>
        <div style={{ fontFamily: m.serif, fontSize: 28, color: m.accent }}>BSH Edit</div>
        <div style={{ fontSize: 13, color: m.doux, marginTop: 4, lineHeight: 1.5 }}>Espace professionnel de création, de production, d'édition et de commercialisation. Secret Stories reste la plateforme de lecture des membres.</div>
      </div>
      <nav aria-label="Rubriques BSH Edit" style={{ display: "flex", gap: 6, overflowX: "auto", padding: "10px 12px", borderBottom: `1px solid ${m.ligne}`, scrollbarWidth: "none" }}>
        {RUBRIQUES.map(r => <button key={r.id} type="button" data-testid={`bsh-edit-rub-${r.id}`} onClick={() => setRub(r.id)} style={{ flex: "none", minHeight: 40, padding: "8px 13px", borderRadius: 999, border: `1px solid ${rub === r.id ? m.accent : m.ligne}`, background: rub === r.id ? m.accent : "transparent", color: rub === r.id ? m.accentTexte : m.texte, fontWeight: 700, fontSize: 13, fontFamily: m.sans, cursor: "pointer" }}>{r.ico} {r.titre}</button>)}
      </nav>

      <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 14, maxWidth: 820, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <Titre m={m} niveau={2}>{R.ico} {R.titre}</Titre>
          {etat && <Puce m={m} ton={LIBELLE_ETAT[etat][1]}>{LIBELLE_ETAT[etat][0]}</Puce>}
        </div>
        {base === false && <Surface m={m}><div role="status" style={{ fontSize: 13.5, lineHeight: 1.5 }}>Les tables du studio éditorial (migration 0129) ne sont pas présentes dans cette base : les ouvrages ne peuvent pas être lus ici. Elles sont en place sur la base de test isolée ; leur application en production attend votre autorisation.</div></Surface>}
        {base && !autorise && <Surface m={m}><div role="status" style={{ fontSize: 13.5 }}>Accès réservé à la fondatrice et aux collaborateurs autorisés (permission « secret_stories.studio »).</div></Surface>}
        {erreur && <Surface m={m}><div role="alert" style={{ fontSize: 13.5 }}>{erreur}</div></Surface>}

        {rub === "tableau" && <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10 }}>
            <Indicateur m={m} libelle="Ouvrages" valeur={base ? String(stats.ouvrages) : "—"} onClick={() => setRub("ouvrages")} />
            <Indicateur m={m} libelle="Chapitres et épisodes" valeur={base ? String(stats.chapitres) : "—"} />
            <Indicateur m={m} libelle="Mots" valeur={base ? stats.mots.toLocaleString("fr-FR") : "—"} />
            <Indicateur m={m} libelle="À relire" valeur={base ? String(stats.aRelire) : "—"} detail={base ? `${stats.valides} validé(s)` : undefined} onClick={() => setRub("corrections")} />
          </div>
          <Surface m={m}>
            <Titre m={m} niveau={3} sur="Parité avec Bella'Studio Éditions">État réel des capacités</Titre>
            {CAPACITES.map(c => <div key={c.code} style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "8px 0", borderTop: `1px solid ${m.ligne}`, fontSize: 13.5 }}>
              <span>{c.libelle}</span><Puce m={m} ton={LIBELLE_ETAT[c.etat][1]}>{LIBELLE_ETAT[c.etat][0]}</Puce></div>)}
          </Surface>
        </>}

        {rub === "ouvrages" && <Surface m={m}>
          <div style={{ fontSize: 13, color: m.doux, marginBottom: 6 }}>Ouvrir pour écrire, modifier et consulter l'historique (chaque modification archive la version précédente).</div>
          {oeuvres.map(o => <div key={o.id} style={{ padding: "12px 0", borderTop: `1px solid ${m.ligne}` }}>
            <div style={{ fontFamily: m.serif, fontSize: 17 }}>{o.titre}</div>
            <div style={{ fontSize: 12, color: m.doux, margin: "2px 0 8px" }}>{(chapitres[o.id] || []).length} chapitre(s) · {(chapitres[o.id] || []).reduce((s, c) => s + motsDe(c.texte || ""), 0).toLocaleString("fr-FR")} mots · {o.statut}{o.prive ? " · 🔒 privé" : ""}</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Bouton m={m} onClick={() => setLire(o.id)}>Lire</Bouton>
              <Bouton m={m} variante="contour" onClick={() => setOuvrir({ id: o.id, onglet: "chapitres" })}>Écrire et modifier</Bouton>
              <Bouton m={m} variante="contour" onClick={() => setOuvrir({ id: o.id, onglet: "continuite" })}>Continuité</Bouton>
            </div>
          </div>)}
          {base && !oeuvres.length && <div style={{ color: m.doux, fontSize: 13.5 }}>Aucun ouvrage dans cette base.</div>}
        </Surface>}

        {R.studio && rub !== "ouvrages" && <Surface m={m}>
          {R.studio.note && <div role="note" style={{ fontSize: 13, color: m.doux, lineHeight: 1.5, marginBottom: 8 }}>{R.studio.note}</div>}
          <div style={{ fontSize: 13, color: m.doux, marginBottom: 4 }}>Choisissez un ouvrage :</div>
          {listeOuvrages(o => setOuvrir({ id: o.id, onglet: R.studio!.onglet }), "Ouvrir")}
        </Surface>}

        {rub === "corrections" && <Surface m={m}>
          <div style={{ fontSize: 13, color: m.doux, marginBottom: 8, lineHeight: 1.5 }}>Tableau éditorial par épisode (état, corrections nécessaires, décision attendue). Les arbitrages se tranchent dans l'onglet « Arbitrages » de chaque ouvrage ; un chapitre passe de « à relire » à « validé » dans l'éditeur.</div>
          {oeuvres.filter(o => Array.isArray((o.parametres as any)?.tableau_editorial)).map(o => <details key={o.id} style={{ borderTop: `1px solid ${m.ligne}`, padding: "10px 0" }}>
            <summary style={{ cursor: "pointer", fontFamily: m.serif, fontSize: 16, minHeight: 32 }}>{o.titre}</summary>
            {((o.parametres as any).tableau_editorial as any[]).map((t: any) => <div key={t.episode} style={{ fontSize: 12.5, lineHeight: 1.5, padding: "8px 0", borderTop: `1px dashed ${m.ligne}` }}>
              <b>Épisode {t.episode} — {t.titre}</b><br />
              {t["État rédactionnel"] && <>État : {t["État rédactionnel"]}<br /></>}
              {t["Corrections nécessaires"] && <>Corrections : {t["Corrections nécessaires"]}<br /></>}
              {t["Décision attendue (fondatrice)"] && <span style={{ color: ROSE }}>Décision attendue : {t["Décision attendue (fondatrice)"]}</span>}
            </div>)}
            <div style={{ marginTop: 8 }}><Bouton m={m} variante="contour" onClick={() => setOuvrir({ id: o.id, onglet: "arbitrages" })}>Ouvrir les arbitrages</Bouton></div>
          </details>)}
          {base && !oeuvres.some(o => Array.isArray((o.parametres as any)?.tableau_editorial)) && <div style={{ color: m.doux, fontSize: 13.5 }}>Aucun tableau éditorial enregistré.</div>}
        </Surface>}

        {rub === "publication" && <Surface m={m}>
          <div style={{ fontSize: 13, color: m.doux, lineHeight: 1.5, marginBottom: 8 }}>Export DOCX réel du manuscrit (titre, chapitres, paragraphes), à ouvrir dans Word, Pages ou Google Docs. PDF, EPUB et fichiers KDP : non développés pour BSH Edit. Aucune publication n'est automatique : seule la fondatrice publie (règle en base).</div>
          {listeOuvrages(exporterDocx, "Télécharger le DOCX")}
        </Surface>}

        {rub === "ventes" && <Surface m={m}>
          <Titre m={m} niveau={3} sur="Préparées, inactives">Formules d'abonnement BSH</Titre>
          {OFFRES_BSH.map(o => <div key={o.code} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderTop: `1px solid ${m.ligne}`, fontSize: 13.5 }}><span>{o.libelle}</span><span>{o.prix_eur.toLocaleString("fr-FR", { style: "currency", currency: "EUR" })} · {o.duree_jours} j</span></div>)}
          <div role="note" style={{ fontSize: 12.5, color: ROSE, marginTop: 8, lineHeight: 1.5 }}>Inactives : {ACTIVATION_ABONNEMENTS.raison}</div>
        </Surface>}

        {rub === "missions" && <Surface m={m}>
          <div style={{ fontSize: 13.5, lineHeight: 1.6 }}>Les missions éditoriales passent par le centre de missions commun (Organisation → Équipe ; Core → Rapports et tâches). La permission par capacité suit le code <code>{permission("bsh_edit", "collaborateurs")}</code> : une permission Bella'Studio Éditions n'ouvre jamais BSH Edit.</div>
          <div style={{ fontSize: 12.5, color: m.doux, marginTop: 6 }}>Vue des missions filtrée sur BSH Edit : non développée.</div>
        </Surface>}

        {rub === "parametres" && <Surface m={m}>
          <Titre m={m} niveau={3} sur="Maison d'édition">BSH Secret Éditions (nom provisoire)</Titre>
          <div style={{ fontSize: 13.5, lineHeight: 1.6 }}>
            Public : majeurs uniquement. Séparation stricte avec Bella'Studio Éditions : données, permissions, bibliothèques, collaborateurs et identité visuelle distincts.<br />
            Espaces : {ESPACES_BSH_EDIT.join(" · ")}.<br />
            Intelligence artificielle : désactivée (aucune dépense). Paiements : non activés.<br />
            Codes de permission : <code>{permission("bsh_edit", "*")}</code> ou par capacité (ex. <code>{permission("bsh_edit", "writing")}</code>).
          </div>
        </Surface>}

        {(R.prevu || R.lien) && !R.studio && <Surface m={m}>
          {R.prevu && <div role="note" style={{ fontSize: 13.5, lineHeight: 1.6 }}>{R.prevu}</div>}
          {R.lien && onOuvrirAgenda && <div style={{ marginTop: 10 }}><Bouton m={m} onClick={() => onOuvrirAgenda(R.lien!.agenda)}>{R.lien.libelle}</Bouton></div>}
        </Surface>}
      </div>
    </div>
  );
}
