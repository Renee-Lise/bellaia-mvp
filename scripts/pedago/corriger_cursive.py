#!/usr/bin/env python3
"""Fiches d'écriture cursive accompagnée du cahier GS-CP (041, 042…) — 15/12/2026.
Constat du contrôle : « fiche guidée par l'adulte sans modèle cursif typographique ».
Correction : sur chaque ligne d'écriture, un MODÈLE en vraie cursive scolaire française (lettres attachées) est posé
au début de la réglure, sur la ligne de base (trait renforcé), hauteur des minuscules = un interligne.
Police : Playwrite France Trad (TypeTogether, cursive scolaire française traditionnelle, lettres attachées ;
licence SIL Open Font License, référence embarquée dans le fichier). La mise en forme passe par Chromium (rendre_svg_pdf.js)
car l'insertion de texte brute n'applique pas les liaisons contextuelles : sans elle, les lettres ne sont pas attachées.
La consigne n'est pas modifiée (l'adulte démontre ; l'enfant écrit ensuite sur la ligne).
Nouvelle version GSCP-xxx-v2.pdf ; l'originale est conservée.
Usage : python3 corriger_cursive.py <fiches A4> <catalogue privé .json> <police .ttf> <sortie>"""
import json, sys, os, subprocess, tempfile, html, base64
import pymupdf
from fontTools.ttLib import TTFont
dossier, catalogue, police, sortie = sys.argv[1:5]
tt = TTFont(police); XH = tt["OS/2"].sxHeight / tt["head"].unitsPerEm
assert "openfontlicense" in " ".join(r.toUnicode() for r in tt["name"].names if r.nameID == 14), "licence OFL non trouvée dans la police"
cat = json.load(open(catalogue, encoding="utf-8")); os.makedirs(sortie, exist_ok=True); rapport = []
ENCRE = (0.11, 0.16, 0.27)
for f in cat["fiches"]:
    exs = [e for e in f["exercices"] if e["type"] == "ecriture_cursive_accompagnee"]
    if not exs: continue
    doc = pymupdf.open(os.path.join(dossier, f"GSCP-{f['id']}.pdf")); page = doc[0]
    lignes = []  # (y, x0, x1, épaisseur)
    for dr in page.get_drawings():
        for it in dr["items"]:
            if it[0] == "l" and abs(it[1].y - it[2].y) < 0.1 and it[2].x - it[1].x > 200:
                lignes.append((it[1].y, it[1].x, it[2].x, dr.get("width") or 0))
    lignes.sort()
    poses = 0; details = []; modeles = []
    for e in exs:
        for mot in e["donnees"]:
            zone = page.search_for(mot)
            if not zone: details.append({"mot": mot, "etat": "étiquette introuvable"}); continue
            bas = zone[0].y1
            groupe = [l for l in lignes if bas < l[0] < bas + 90]
            base = next((l for l in groupe if l[3] >= 1.0), None)
            inter = (groupe[1][0] - groupe[0][0]) if len(groupe) > 1 else 9
            if not base: details.append({"mot": mot, "etat": "ligne de base introuvable"}); continue
            taille = inter / XH
            modeles.append((base[1] + 6, base[0], taille, mot))
            poses += 1; details.append({"mot": mot, "etat": "modèle posé", "taille_pt": round(taille, 1), "interligne_pt": round(inter, 1)})
    if modeles:  # calque vectoriel mis en forme par Chromium, superposé à la page
        b64 = base64.b64encode(open(police, "rb").read()).decode()
        r = page.rect
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{r.width}pt" height="{r.height}pt" viewBox="0 0 {r.width} {r.height}">'
               f'<style>@font-face{{font-family:"BSCursiveEcole";src:url(data:font/ttf;base64,{b64})}}text{{font-family:"BSCursiveEcole";word-spacing:0.28em}}</style>'
               + "".join(f'<text x="{x:.2f}" y="{y:.2f}" font-size="{t:.2f}" fill="rgb({int(ENCRE[0]*255)},{int(ENCRE[1]*255)},{int(ENCRE[2]*255)})">{html.escape(m)}</text>' for x, y, t, m in modeles) + "</svg>")
        with tempfile.TemporaryDirectory() as tmp:
            open(os.path.join(tmp, "c.svg"), "w", encoding="utf-8").write(svg)
            subprocess.run(["node", os.path.join(os.path.dirname(os.path.abspath(__file__)), "rendre_svg_pdf.js"), os.path.join(tmp, "c.svg"), os.path.join(tmp, "c.pdf")], check=True)
            calque = pymupdf.open(os.path.join(tmp, "c.pdf"))
            page.show_pdf_page(r, calque, 0, overlay=True)
    doc.set_metadata({**doc.metadata, "title": f"Mon grand cahier GS-CP — fiche {f['id']} — v2 (modèle cursif attaché)", "producer": "Bella'Studio Éditions"})
    nom = f"GSCP-{f['id']}-v2.pdf"; doc.save(os.path.join(sortie, nom), garbage=4, deflate=True)
    polices = [x[3] for x in pymupdf.open(os.path.join(sortie, nom))[0].get_fonts()]
    rapport.append({"fiche": f["id"], "modeles": poses, "attendus": sum(len(e["donnees"]) for e in exs), "police_incorporee": any("Playwrite" in p for p in polices), "details": details, "fichier": nom})
json.dump(rapport, open(os.path.join(sortie, "rapport_cursive.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
for r in rapport: print(f"fiche {r['fiche']} : {r['modeles']}/{r['attendus']} modèle(s) cursif(s), police incorporée : {r['police_incorporee']}")
