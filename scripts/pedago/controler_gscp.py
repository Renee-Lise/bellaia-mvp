#!/usr/bin/env python3
"""Contrôle déterministe du cahier GS-CP (14/12/2026). Usage : python3 -I controler_gscp.py <dossier privé> <sortie.json>
Recalcule les corrigés calculables, cherche les réponses visibles sur la page enfant du PDF, signale les
formulations proscrites et les points à vérifier par un humain. N'écrit rien dans le dépôt (sortie hors dépôt)."""
import json, sys, subprocess, re, unicodedata
dossier, sortie = sys.argv[1], sys.argv[2]
cat = json.load(open(f"{dossier}/BellaStudio_GS_CP_activites.json", encoding="utf-8"))
pdf = f"{dossier}/{cat.get('pdf', 'BellaStudio_Mon_grand_cahier_GS_CP.pdf')}"
def page(n): return subprocess.run(["pdftotext", "-f", str(n), "-l", str(n), pdf, "-"], capture_output=True, text=True).stdout
def n_(s): return re.sub(r"\s+", " ", unicodedata.normalize("NFC", str(s))).strip()
VOY = set("aeiouyàâäéèêëîïôöùûüÿAEIOUYÀÂÄÉÈÊËÎÏÔÖÙÛÜŸ")
OPS = {"+": lambda a, b: a + b, "−": lambda a, b: a - b, "-": lambda a, b: a - b}
constats = []
def c(f, e, gravite, nature, detail): constats.append({"fiche": f["id"], "exercice": e["numero"] if e else None, "gravite": gravite, "nature": nature, "detail": detail})
for f in cat["fiches"]:
    txt = n_(page(f["page_pdf"]))
    for e in f["exercices"]:
        t, d, k = e["type"], e["donnees"], e["corrige"]
        attendu = None
        try:
            if t == "calcul": attendu = [OPS[o](a, b) for a, b, o in d]
            elif t == "des": attendu = [a + b for a, b in d]
            elif t == "double": attendu = [a + b for a, b in d]
            elif t == "complement": attendu = [tot - a for a, tot in d]
            elif t == "comparaison": attendu = ["<" if a < b else ">" if a > b else "=" for a, b in d]
            elif t == "ordre_nombres": attendu = [sorted(l) for l in d]
            elif t == "dizaines_unites": attendu = [[x // 10, x % 10] for x in d]
            elif t == "monnaie_jeu": attendu = [sum(l) for l in d]
            elif t == "moitie": attendu = [x // 2 for x in d]
            elif t == "quantite": attendu = list(d)
            elif t == "denombrement": attendu = [x[0] if isinstance(x, list) else x for x in d]
            elif t == "nombre" and "voyelle" in e["consigne"].lower(): attendu = [sum(ch in VOY for ch in m) for m in d]
            elif t == "compte_mots": attendu = [len(re.findall(r"[\wÀ-ÿ’'-]+", p)) for p in d]
            elif t == "suite_numerique": attendu = [[int(x) for x in l] for l in k] if all(all(str(v) in ("", str(k[i][j])) for j, v in enumerate(l)) for i, l in enumerate(d)) else "incoherent"
            elif t == "combinatoire": attendu = [l[-1] for l in d]
            elif t == "ordre_syllabes": attendu = [x[1] for x in d]
        except Exception as ex:
            c(f, e, "a_verifier", "calcul_impossible", str(ex))
        if attendu is not None and json.dumps(attendu) != json.dumps(k):
            c(f, e, "bloquant", "corrige_incoherent", f"recalculé {attendu} ≠ corrigé {k}")
        # Réponse visible sur la fiche enfant
        if t == "choix" and isinstance(d, dict) and d.get("mot") and n_(d["mot"]) in txt:
            c(f, e, "bloquant", "reponse_visible", f"le mot « {d['mot']} » est écrit sur la fiche : il donne la réponse (« {k} ») ; le remplacer par une image")
        if t in ("ordre_syllabes",) and any(n_(x[1]) in txt for x in d):
            c(f, e, "a_verifier", "reponse_visible", "un mot-solution apparaît sur la page (vérifier s'il s'agit d'un exemple identifié)")
        if t == "combinatoire" and sum(1 for x in d if re.search(r"=\s*" + re.escape(x[-1]) + r"\b", txt)) > 1:
            c(f, e, "a_verifier", "reponse_visible", "syllabes résultats imprimées après « = »")
        if re.search(r"\b(mod[eè]le|repasse|recopie|continue seul)\b", e["consigne"], re.I):
            c(f, e, "bloquant", "consigne_proscrite", e["consigne"])
        if t in ("monnaie_jeu", "problemes_monnaie"):
            c(f, e, "a_verifier", "monnaie", "représentations schématiques « JEU » : à remplacer par des reproductions conformes aux règles de la BCE (billets) et aux règles applicables aux pièces, ou à conserver comme jeu explicite")
        if t == "ecriture_cursive_accompagnee":
            c(f, e, "a_completer", "cursive", "fiche guidée par l'adulte sans modèle cursif typographique : intégrer une police cursive scolaire libre (ex. Marelle, licence OFL à vérifier) après test des liaisons")
        if t in ("lecture_orale", "syllabes_orales", "jeu_de") and isinstance(d, list) and all(isinstance(l, list) for l in d):
            syl = [s for l in d for s in l if isinstance(s, str)]
            if syl and all(re.fullmatch(r"[^aeiouyéèêàâîôû]+[aeiouyéèêàâîôû]+", s, re.I) for s in syl):
                c(f, e, "a_verifier", "syllabes_cv", "toutes les syllabes sont de forme consonne + voyelle : prévoir d'autres structures (V, CVC, CCV) dans la progression")
    if not txt: c(f, None, "bloquant", "page_vide", f"page {f['page_pdf']} sans texte extractible")
res = {"fiches": len(cat["fiches"]), "constats": constats,
       "synthese": {g: sum(1 for x in constats if x["gravite"] == g) for g in ("bloquant", "a_verifier", "a_completer")}}
json.dump(res, open(sortie, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(json.dumps(res["synthese"], ensure_ascii=False))
for x in constats:
    if x["gravite"] == "bloquant": print("BLOQUANT", x["fiche"], x["exercice"], x["nature"], x["detail"][:120])
