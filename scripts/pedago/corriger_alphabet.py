#!/usr/bin/env python3
# OBSOLÈTE (15/12/2026) : pictogrammes vectoriels refusés par la fondatrice. Utiliser illustrer_fiche_realiste.py.
"""Correction des fiches alphabet 001-026 du cahier GS-CP (exercice 3, « Trouve la première lettre du mot ») — 14/12/2026.
Le mot écrit en toutes lettres donnait la réponse à un enfant de GS. Pour chaque fiche dont l'illustration originale existe
(scripts/pedago/illustrations_alphabet/<LETTRE>_<mot>.svg) :
  1. CAVIARDAGE RÉEL du mot (suppression dans le contenu du PDF, pas un simple cache blanc) ;
  2. insertion de l'illustration en VECTORIEL à la place du mot ;
  3. nouvelle version GSCP-xxx-v2.pdf (l'originale est conservée : historique) ;
  4. contrôle : le mot n'est plus extractible de la page (ni sélection, ni lecteur d'écran, ni recherche).
Usage (PyMuPDF requis, outil local) : python3 corriger_alphabet.py <fiches A4> <catalogue privé .json> <sortie>"""
import json, sys, os, unicodedata, glob
import pymupdf
dossier, catalogue, sortie = sys.argv[1:4]
ILL = os.path.join(os.path.dirname(os.path.abspath(__file__)), "archives", "illustrations_alphabet_vectorielles_REFUSEES")  # style refusé le 15/12/2026 : archive seulement
dessins = {os.path.basename(f)[0]: f for f in glob.glob(os.path.join(ILL, "*.svg"))}
sans = lambda s: unicodedata.normalize("NFD", str(s)).encode("ascii", "ignore").decode().upper()
cat = json.load(open(catalogue, encoding="utf-8")); os.makedirs(sortie, exist_ok=True); rapport = []
for f in [x for x in cat["fiches"] if 1 <= int(x["id"]) <= 26]:
    ex = next((e for e in f["exercices"] if e["type"] == "choix" and isinstance(e["donnees"], dict) and e["donnees"].get("mot")), None)
    if not ex: rapport.append({"fiche": f["id"], "etat": "sans exercice « première lettre »"}); continue
    mot = str(ex["donnees"]["mot"]); lettre = sans(mot)[0]; svg = dessins.get(lettre)
    if not svg: rapport.append({"fiche": f["id"], "lettre": lettre, "etat": "illustration à produire"}); continue
    doc = pymupdf.open(os.path.join(dossier, f"GSCP-{f['id']}.pdf")); page = doc[0]
    zones = page.search_for(mot)
    if not zones: rapport.append({"fiche": f["id"], "lettre": lettre, "etat": "mot introuvable : non modifié"}); continue
    r = zones[0]
    for z in zones: page.add_redact_annot(z + (-2, -2, 2, 2), fill=(1, 1, 1))
    page.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE)
    cote = min(58, max(50, r.height * 2.6)); cx, cy = (r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2 - 4
    cible = pymupdf.Rect(cx - cote / 2, cy - cote / 2, cx + cote / 2, cy + cote / 2)
    vect = pymupdf.open("pdf", pymupdf.open(svg).convert_to_pdf())
    page.show_pdf_page(cible, vect, 0)
    doc.set_metadata({**doc.metadata, "title": f"Mon grand cahier GS-CP — fiche {f['id']} — v2 (illustration à la place du mot)", "producer": "Bella'Studio Éditions"})
    nom = f"GSCP-{f['id']}-v2.pdf"; doc.save(os.path.join(sortie, nom), garbage=4, deflate=True)
    reste = sans(pymupdf.open(os.path.join(sortie, nom))[0].get_text())
    rapport.append({"fiche": f["id"], "lettre": lettre, "etat": "corrigée" if sans(mot) not in reste else "ÉCHEC : mot encore extractible", "fichier": nom})
json.dump(rapport, open(os.path.join(sortie, "rapport_alphabet.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
c = lambda k: sum(1 for x in rapport if x["etat"].startswith(k))
print(f"alphabet : {c('corrigée')} corrigée(s), {c('illustration à produire')} illustration(s) à produire, {c('ÉCHEC')} échec(s), {c('mot introuvable')} introuvable(s)")
