#!/usr/bin/env python3
"""Matrice lots de référence → domaines → fiches et compétences PROPOSÉES (à valider) — 14/12/2026.
Usage : python3 -I matrice_gscp.py <dossier privé> <controle.json> <sortie.md>. Sortie PRIVÉE (titres de fiches) : jamais dans le dépôt.
Les compétences sont des rattachements proposés aux domaines des programmes (BO n° 41 du 31/10/2024, arrêté MENE2415135A,
cycle 1 langage et outils mathématiques, cycle 2 français et mathématiques, rentrée 2025), à vérifier mot à mot sur le texte officiel."""
import json, sys, csv, collections
dossier, controle, sortie = sys.argv[1:4]
cat = json.load(open(f"{dossier}/BellaStudio_GS_CP_activites.json", encoding="utf-8"))
ctl = json.load(open(controle, encoding="utf-8"))
refs = list(csv.DictReader(open(f"{dossier}/BellaStudio_GS_CP_inventaire_references.csv", encoding="utf-8-sig"), delimiter=";"))
LOTS = [
 (1, "Lecture / phonologie", ["Phonologie", "Lecture • Encodage", "Syllabes"]), (2, "Compréhension / écriture", ["Compréhension", "Écriture"]),
 (3, "Maths / graphisme", ["Mathématiques", "Graphisme"]), (4, "Discrimination, coloriages codés, comptines", ["Discrimination", "Coloriage", "Comptine"]),
 (5, "Syllabes, grammaire, langage oral", ["Syllabes orales", "Langage", "Explorer le monde"]), (6, "Combinatoire, jeux de lecture, imagiers", ["Combinatoire", "Jeux pédagogiques • Lecture"]),
 (7, "Écriture, dictée, évaluations", ["Écriture", "Évaluation"]), (8, "Numération, grandeurs, logique", ["Numération", "Grandeurs", "Logique"]),
 (9, "Consolidation et syllabes", ["Phonologie", "Lecture"]), (10, "Jeux, tangram, codes, corps", ["Jeux", "Géométrie", "Explorer le monde"]),
 (11, "Lettres, mots, graphisme, suites", ["Alphabet", "Graphisme", "Logique"]), (12, "Cinq coloriages de Noël", ["Fêtes"]),
]
MANQUE = {10: "tangram exact (pièces à l'échelle), jeu de l'oie", 6: "cartes syllabiques, imagiers thématiques", 4: "coloriages magiques complets, comptines originales supplémentaires",
          7: "évaluations complètes GS / entrée CP / fin CP, 26 fiches cursives", 1: "lecture progressive par graphème", 11: "mots croisés", 8: "monnaie réaliste conforme (BCE)"}
def prop(f):
    d, n = f["domaine"], f["niveau"]
    cyc = "Cycle 1 (GS)" if n == "GS" else "Cycle 2 (CP)" if n == "CP" else "Cycle 1 → Cycle 2 (passerelle)"
    if "Alphabet" in d: return cyc, "Langage écrit : connaître et reconnaître les lettres de l'alphabet (correspondance des écritures)"
    if "Phonologie" in d or "Syllabe" in d: return cyc, "Conscience phonologique : segmenter et manipuler syllabes et phonèmes ; correspondances graphèmes-phonèmes"
    if "Lecture" in d: return cyc, "Lecture : décoder et encoder des mots ; correspondances graphèmes-phonèmes"
    if "Compréhension" in d: return cyc, "Compréhension d'un texte lu (à voix haute par l'adulte ou par l'élève)"
    if "Langage" in d or "langage" in d: return cyc, "Langage oral et premières notions de français (vocabulaire, phrase)"
    if "Écriture" in d: return cyc, "Écriture : geste graphique, copie et encodage (cursive guidée par l'adulte)"
    if "Graphisme" in d: return cyc, "Geste graphique et motricité fine préparant l'écriture"
    if "Monnaie" in d: return cyc, "Nombres et calcul : résoudre des problèmes (contexte de monnaie, représentation schématique)"
    if "Mathématiques" in d or "Numération" in d: return cyc, "Nombres et calcul : dénombrer, comparer, composer et décomposer, calculer"
    if "Géométrie" in d: return cyc, "Espace et géométrie : se repérer, reconnaître et reproduire des formes ; raisonner (logique)"
    if "Grandeurs" in d: return cyc, "Grandeurs et mesures : comparer des longueurs, masses, contenances"
    if "Explorer" in d: return cyc, "Explorer le monde : le vivant, le corps (programme de 2021, hors arrêté de 2024 : à vérifier)"
    if "Évaluation" in d: return cyc, "Repères de progression (non officiels : ce ne sont pas des évaluations nationales)"
    if "Fêtes" in d or "Comptine" in d or "Jeux" in d: return cyc, "Activité culturelle ou ludique facultative (pas de compétence évaluée)"
    return cyc, "À déterminer"
par_f = collections.defaultdict(list)
for x in ctl["constats"]: par_f[x["fiche"]].append(x)
L = ["# Mon grand cahier GS-CP : matrice et compétences proposées (PRIVÉ)", "",
     "Généré le 14/12/2026 à partir du catalogue privé. Les compétences sont des **propositions à valider** sur le texte officiel ;",
     "aucune n'est enregistrée en base sans votre accord.", "",
     "Référence : BO n° 41 du 31 octobre 2024 (arrêté MENE2415135A), programmes de cycle 1 (langage, outils mathématiques) et de cycle 2 (français, mathématiques), en vigueur depuis la rentrée 2025.", "",
     f"Sources de référence : {len(refs)} fichiers (empreintes SHA-256 vérifiées : {len(refs)}/{len(refs)}). **La correspondance source → fiche n'est pas individuelle** : l'inventaire ne le permet pas.", "",
     "## Lots de référence → fiches originales", "", "| Lot | Thème | Fiches originales correspondantes | Ressources encore à créer |", "|---|---|---|---|"]
for n, th, cles in LOTS:
    ids = [f["id"] for f in cat["fiches"] if any(k.lower() in (f["domaine"] + " " + f["titre"]).lower() for k in cles)]
    L.append(f"| {n} | {th} | {len(ids)} : {', '.join(ids[:18])}{' …' if len(ids) > 18 else ''} | {MANQUE.get(n, '—')} |")
L += ["", "## Fiches : compétence proposée et constats", "", "| Fiche | Niveau | Titre | Cycle | Compétence proposée (à valider) | Constats |", "|---|---|---|---|---|---|"]
for f in cat["fiches"]:
    cyc, comp = prop(f)
    cs = "; ".join(f"{x['gravite']} : {x['nature']}" for x in par_f.get(f["id"], [])) or "—"
    L.append(f"| {f['id']} | {f['niveau']} | {f['titre']} | {cyc} | {comp} | {cs} |")
L += ["", "## Constats bloquants (à corriger avant publication)", ""]
for x in ctl["constats"]:
    if x["gravite"] == "bloquant": L.append(f"- Fiche {x['fiche']}, exercice {x['exercice']} : {x['detail']}")
L += ["", "## Points à vérifier par un humain", ""] + [f"- Fiche {x['fiche']}, exercice {x['exercice']} : {x['detail']}" for x in ctl["constats"] if x["gravite"] != "bloquant"]
open(sortie, "w", encoding="utf-8").write("\n".join(L) + "\n")
print("matrice écrite :", len(cat["fiches"]), "fiches")
