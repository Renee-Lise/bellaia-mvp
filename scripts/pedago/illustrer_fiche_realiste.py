#!/usr/bin/env python3
"""Fiches alphabet GS-CP 001-026, exercice 3 « Trouve la première lettre du mot » — direction artistique RÉALISTE (15/12/2026).
Remplace l'ancien pictogramme vectoriel (refusé par la fondatrice) par une image réaliste :
  1. caviardage réel du mot qui donnait la réponse (supprimé du contenu du PDF, pas un cache) ;
  2. image réaliste détourée (marges blanches retirées), sans lettre ni légende, à la place du mot ;
  3. CONTRÔLE D'IMPRESSION : résolution effective ≥ 300 dpi à la taille posée, sinon la fiche est REFUSÉE ;
     option --epreuve : produit seulement une épreuve écran filigranée « ne pas imprimer » (pour juger la mise en page) ;
  4. le mot ne doit plus être extractible (ni sélection, ni lecteur d'écran, ni recherche).
Images attendues : <dossier images>/<LETTRE>_<mot>.(png|jpg|jpeg|webp) ; source et licence dans le registre des illustrations.
Usage : python3 illustrer_fiche_realiste.py <fiches A4 v1> <catalogue privé .json> <dossier images> <sortie> [--epreuve]"""
import json, sys, os, glob, io, unicodedata
import pymupdf
from PIL import Image, ImageChops
args = [a for a in sys.argv[1:] if not a.startswith("--")]; EPREUVE = "--epreuve" in sys.argv
dossier, catalogue, images, sortie = args[:4]
DPI_MIN = 300; COTE_PT = 60
sans = lambda s: unicodedata.normalize("NFD", str(s)).encode("ascii", "ignore").decode().upper()
fichiers = {}
for f in glob.glob(os.path.join(images, "*")):
    if f.lower().endswith((".png", ".jpg", ".jpeg", ".webp")): fichiers[os.path.basename(f)[0].upper()] = f

def detourer(chemin):
    """Retire les marges blanches (fond d'exercice blanc conservé) et renvoie (octets PNG, largeur px, hauteur px)."""
    im = Image.open(chemin).convert("RGB")
    fond = Image.new("RGB", im.size, (255, 255, 255))
    diff = ImageChops.difference(im, fond).convert("L").point(lambda v: 255 if v > 12 else 0)
    boite = diff.getbbox() or (0, 0, im.width, im.height)
    m = int(0.02 * max(im.size)); boite = (max(0, boite[0] - m), max(0, boite[1] - m), min(im.width, boite[2] + m), min(im.height, boite[3] + m))
    im = im.crop(boite); b = io.BytesIO(); im.save(b, "PNG"); return b.getvalue(), im.width, im.height

cat = json.load(open(catalogue, encoding="utf-8")); os.makedirs(sortie, exist_ok=True); rapport = []
for f in [x for x in cat["fiches"] if 1 <= int(x["id"]) <= 26]:
    ex = next((e for e in f["exercices"] if e["type"] == "choix" and isinstance(e["donnees"], dict) and e["donnees"].get("mot")), None)
    if not ex: continue
    mot = str(ex["donnees"]["mot"]); lettre = sans(mot)[0]; img = fichiers.get(lettre)
    if not img: rapport.append({"fiche": f["id"], "lettre": lettre, "etat": "image réaliste à produire"}); continue
    octets, w, h = detourer(img)
    # taille posée : boîte carrée COTE_PT, proportions de l'image conservées
    k = min(COTE_PT / w, COTE_PT / h); wp, hp = w * k, h * k
    dpi = round(min(w / (wp / 72), h / (hp / 72)))
    if dpi < DPI_MIN and not EPREUVE:
        rapport.append({"fiche": f["id"], "lettre": lettre, "etat": f"REFUSÉE : {dpi} dpi < {DPI_MIN} (image trop petite pour l'impression)", "image": os.path.basename(img)}); continue
    doc = pymupdf.open(os.path.join(dossier, f"GSCP-{f['id']}.pdf")); page = doc[0]
    zones = page.search_for(mot)
    if not zones: rapport.append({"fiche": f["id"], "lettre": lettre, "etat": "mot introuvable : non modifié"}); continue
    r = zones[0]
    for z in zones: page.add_redact_annot(z + (-2, -2, 2, 2), fill=(1, 1, 1))
    page.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE)
    cx, cy = (r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2 - 6
    page.insert_image(pymupdf.Rect(cx - wp / 2, cy - hp / 2, cx + wp / 2, cy + hp / 2), stream=octets, keep_proportion=True)
    suffixe = "v3-epreuve" if dpi < DPI_MIN else "v3"
    if dpi < DPI_MIN:
        page.insert_textbox(pymupdf.Rect(30, 6, page.rect.width - 30, 24), f"EPREUVE ECRAN - image en basse definition ({dpi} dpi) - NE PAS IMPRIMER NI PUBLIER", fontsize=9, color=(0.8, 0.1, 0.1), align=1)
    doc.set_metadata({**doc.metadata, "title": f"Mon grand cahier GS-CP — fiche {f['id']} — {suffixe} (image réaliste)", "producer": "Bella'Studio Éditions"})
    nom = f"GSCP-{f['id']}-{suffixe}.pdf"; doc.save(os.path.join(sortie, nom), garbage=4, deflate=True)
    reste = sans(pymupdf.open(os.path.join(sortie, nom))[0].get_text())
    rapport.append({"fiche": f["id"], "lettre": lettre, "etat": ("ÉCHEC : mot encore extractible" if sans(mot) in reste else ("épreuve écran" if dpi < DPI_MIN else "corrigée")), "dpi_effectifs": dpi, "image": os.path.basename(img), "fichier": nom})
json.dump(rapport, open(os.path.join(sortie, "rapport_realiste.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
for x in rapport: print(x["fiche"], x["lettre"], x["etat"], x.get("dpi_effectifs", ""))
