#!/usr/bin/env python3
# Mo Ti-Péyi V4 : mise en page A4 des fiches originales (élève couleur, élève économie, corrigés).
# Entrée : JSON produit par fiches_v4_donnees.js. Police liée : Playwrite FR Trad (OFL 1.1), chemin en argument.
# Usage : python3 -I fiches_v4_pdf.py fiches_v4.json police_cursive.ttf dossier_sortie
# Aucun contenu tiers. Pied de page « brouillon à valider » : rien n'est publiable sans validation de la fondatrice.
import json, math, sys, os
from collections import deque
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.colors import HexColor, white, black
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

SRC, POLICE, SORTIE = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(SORTIE, exist_ok=True)
# Écriture liée : mise en forme HarfBuzz (ligatures et attaques contextuelles de la police) puis contours fontTools.
# Sans cette mise en forme, les lettres ne se lient pas (constaté le 25/12/2026) : interdit pour la cursive.
import uharfbuzz as hb
from fontTools.ttLib import TTFont as FTFont
from fontTools.pens.basePen import BasePen
_HB_FACE = hb.Face(open(POLICE, "rb").read()); _HB_FONT = hb.Font(_HB_FACE); _FT = FTFont(POLICE); _GS = _FT.getGlyphSet(); _UPM = _FT["head"].unitsPerEm
_ORDRE = _FT.getGlyphOrder()
class _Pen(BasePen):
    def __init__(self, gs, path, ox, oy, k): super().__init__(gs); self.p, self.ox, self.oy, self.k, self.pts = path, ox, oy, k, []
    def _t(self, pt): q = (self.ox + pt[0] * self.k, self.oy + pt[1] * self.k); self.pts.append(q); return q
    def _moveTo(self, pt): self.p.moveTo(*self._t(pt))
    def _lineTo(self, pt): self.p.lineTo(*self._t(pt))
    def _curveToOne(self, a, b, c): self.p.curveTo(*self._t(a), *self._t(b), *self._t(c))
    def _closePath(self): self.p.close()
def cursive(cv, texte, x, y, taille, couleur=None, dessiner=True):
    """Dessine un mot en écriture liée ; renvoie (largeur, point de départ du tracé)."""
    buf = hb.Buffer(); buf.add_str(texte); buf.guess_segment_properties(); hb.shape(_HB_FONT, buf, {"calt": True, "liga": True})
    k = taille / _UPM; cx = x; depart = None; path = cv.beginPath()
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        pen = _Pen(_GS, path, cx + pos.x_offset * k, y + pos.y_offset * k, k); _GS[_ORDRE[info.codepoint]].draw(pen)
        if depart is None and pen.pts:
            if texte[0] in "acdgoq":  # lettres rondes : départ en haut à droite du rond (modèle scolaire français)
                xs = [q[0] for q in pen.pts]; depart = (min(xs) + 0.72 * (max(xs) - min(xs)), y + 0.92 * 500 * k)
            else:                     # autres lettres : départ au début de l'attaque, sur la ligne de base
                depart = min(pen.pts, key=lambda q: (q[0], abs(q[1] - y)))
        cx += pos.x_advance * k
    if dessiner:
        if couleur is not None: cv.setFillColor(couleur)
        cv.drawPath(path, stroke=0, fill=1)
    return cx - x, depart or (x, y)
pdfmetrics.registerFont(TTFont("Texte", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"))
pdfmetrics.registerFont(TTFont("TexteG", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"))
W, H = A4; M = 12 * mm
DATA = json.load(open(SRC, encoding="utf-8"))
COUL = {"nav": "#1c2246", "or": "#a8843f", "vert": "#3f7d5b", "orange": "#d9822b", "rouge": "#b4523f", "fond": "#f6efe2", "gris": "#9aa0ad"}

class Style:
    def __init__(self, eco): self.eco = eco
    def c(self, k):
        if self.eco: return {"nav": black, "or": HexColor("#555555"), "vert": HexColor("#333333"), "orange": HexColor("#555555"), "rouge": black, "fond": white, "gris": HexColor("#999999")}[k]
        return HexColor(COUL[k])

def entete(cv, f, st, corrige):
    if not st.eco:
        cv.setFillColor(st.c("fond")); cv.rect(0, H - 38 * mm, W, 38 * mm, stroke=0, fill=1)
    cv.setFillColor(st.c("or")); cv.setFont("TexteG", 9)
    cv.drawString(M, H - 10 * mm, "MO TI-PÉYI · BELLA'STUDIO ÉDITIONS")
    cv.setFillColor(st.c("gris")); cv.setFont("Texte", 8)
    cv.drawRightString(W - M, H - 10 * mm, f"{f['chapitre']} · {f['niveau']} · {f['id']}")
    cv.setFillColor(st.c("nav")); cv.setFont("TexteG", 17)
    cv.drawString(M, H - 19 * mm, f["titre"] + ("  — CORRIGÉ" if corrige else ""))
    cv.setFont("Texte", 10); cv.setStrokeColor(st.c("gris")); cv.setLineWidth(0.6)
    cv.drawString(M, H - 28 * mm, "Prénom :"); cv.line(M + 17 * mm, H - 28.5 * mm, M + 95 * mm, H - 28.5 * mm)
    cv.drawString(W - M - 60 * mm, H - 28 * mm, "Date :"); cv.line(W - M - 48 * mm, H - 28.5 * mm, W - M, H - 28.5 * mm)

def pied(cv, f, st, num):
    cv.setFillColor(st.c("gris")); cv.setFont("Texte", 7.5)
    cv.drawString(M, 7 * mm, f"Brouillon V4 — statut « à valider » — ne pas diffuser · {f['id']}")
    cv.drawRightString(W - M, 7 * mm, str(num))

def consigne(cv, st, y, texte, n=1):
    cv.setFillColor(st.c("orange")); cv.circle(M + 3.5 * mm, y + 1.2 * mm, 3.5 * mm, stroke=0, fill=1)
    cv.setFillColor(white); cv.setFont("TexteG", 10); cv.drawCentredString(M + 3.5 * mm, y, str(n))
    cv.setFillColor(st.c("nav")); cv.setFont("TexteG", 12.5); cv.drawString(M + 10 * mm, y, texte)
    return y - 10 * mm

def rep(cv, st, x, y, texte, taille=13, centre=False):
    cv.setFillColor(st.c("rouge")); cv.setFont("TexteG", taille)
    (cv.drawCentredString if centre else cv.drawString)(x, y, str(texte))

# ── Exercices ─────────────────────────────────────────────────────────────────────
def ex_calculs(cv, st, e, y, corr):
    cols = 3 if len(e["calculs"]) > 16 else 2; n = len(e["calculs"]); rows = math.ceil(n / cols)
    lw = (W - 2 * M) / cols; pas = min(13 * mm, (y - 20 * mm) / rows)
    for i, k in enumerate(e["calculs"]):
        c, r = i // rows, i % rows; x = M + 6 * mm + c * lw; yy = y - r * pas
        cv.setFillColor(st.c("nav")); cv.setFont("Texte", 15); cv.drawString(x, yy, f"{k} =")
        bx = x + cv.stringWidth(f"{k} =", "Texte", 15) + 3 * mm
        cv.setStrokeColor(st.c("gris")); cv.roundRect(bx, yy - 2.5 * mm, 16 * mm, 8 * mm, 2 * mm)
        if corr: rep(cv, st, bx + 8 * mm, yy, e["reponses"][i], 14, True)
    return y - rows * pas

def ex_comparaison(cv, st, e, y, corr):
    n = len(e["items"]); cols = 2; rows = math.ceil(n / cols); lw = (W - 2 * M) / cols; pas = min(14 * mm, (y - 20 * mm) / rows)
    for i, it in enumerate(e["items"]):
        a, b = it["libelle"].split(" … "); c, r = i // rows, i % rows; x = M + 15 * mm + c * lw; yy = y - r * pas
        cv.setFillColor(st.c("nav")); cv.setFont("Texte", 18); cv.drawRightString(x + 18 * mm, yy, a); cv.drawString(x + 34 * mm, yy, b)
        cv.setStrokeColor(st.c("or")); cv.roundRect(x + 21 * mm, yy - 3 * mm, 10 * mm, 10 * mm, 2 * mm)
        if corr: rep(cv, st, x + 26 * mm, yy, it["bonnes"][0], 16, True)
    return y - rows * pas

def ex_droite(cv, st, e, y, corr):
    g = e["graduations"]; n = len(g); x0, x1 = M + 4 * mm, W - M - 4 * mm; pas = (x1 - x0) / (n - 1)
    cv.setStrokeColor(st.c("nav")); cv.setLineWidth(1.4); cv.line(x0 - 3 * mm, y, x1 + 3 * mm, y)
    for i, v in enumerate(g):
        x = x0 + i * pas; cv.line(x, y - 2.5 * mm, x, y + 2.5 * mm)
        if v is None:
            cv.setStrokeColor(st.c("or")); cv.setLineWidth(0.8); cv.rect(x - 3.6 * mm, y - 11 * mm, 7.2 * mm, 7 * mm); cv.setStrokeColor(st.c("nav")); cv.setLineWidth(1.4)
            if corr: rep(cv, st, x, y - 9 * mm, i + g[0] if g[0] is not None else i, 10, True)
        else:
            cv.setFillColor(st.c("nav")); cv.setFont("Texte", 10); cv.drawCentredString(x, y - 9 * mm, str(v))
    return y - 24 * mm

def ex_probleme(cv, st, e, y, corr):
    for i, p in enumerate(e["problemes"]):
        cv.setFillColor(st.c("nav")); cv.setFont("Texte", 11.5)
        mots = p["texte"].split(); ligne = ""; yy = y
        for m in mots:
            if cv.stringWidth(ligne + " " + m, "Texte", 11.5) > W - 2 * M - 8 * mm: cv.drawString(M + 4 * mm, yy, ligne.strip()); yy -= 5.5 * mm; ligne = ""
            ligne += " " + m
        cv.drawString(M + 4 * mm, yy, ligne.strip()); yy -= 5 * mm
        bw = (W - 2 * M - 16 * mm) / 3
        for k, lab in enumerate(["Au début", "Ce qui change", "À la fin : dessine"]):
            bx = M + 4 * mm + k * (bw + 4 * mm); cv.setStrokeColor(st.c("or")); cv.roundRect(bx, yy - 30 * mm, bw, 28 * mm, 3 * mm)
            cv.setFillColor(st.c("gris")); cv.setFont("Texte", 9); cv.drawString(bx + 2 * mm, yy - 6 * mm, lab)
            if corr and k < 2: rep(cv, st, bx + bw / 2, yy - 18 * mm, p["depart"] if k == 0 else f"{p['signe']} {p['change']}", 16, True)
        yy -= 38 * mm; cv.setFillColor(st.c("nav")); cv.setFont("Texte", 13)
        if corr: cv.drawString(M + 4 * mm, yy, "Mon calcul :"); rep(cv, st, M + 34 * mm, yy, f"{p['depart']} {'+' if p['signe'] == '+' else '−'} {p['change']} = {p['resultat']}", 13)
        else: cv.drawString(M + 4 * mm, yy, "Mon calcul :  …… " + ("+" if p["signe"] == "+" else "−") + " …… = ……")
        y = yy - 12 * mm
    return y

def billet(cv, st, x, y, v):
    coul = {5: "#8c8f96", 10: "#c44b45", 20: "#3e6fb0", 50: "#e08a3c"}[v]
    cv.setStrokeColor(black if st.eco else HexColor(coul)); cv.setLineWidth(1.2)
    cv.setFillColor(white if st.eco else HexColor(coul)); cv.roundRect(x, y, 30 * mm, 15 * mm, 2 * mm, stroke=1, fill=1)
    cv.setFillColor(black if st.eco else white); cv.setFont("TexteG", 15); cv.drawString(x + 3 * mm, y + 9 * mm, str(v)); cv.setFont("TexteG", 8); cv.drawRightString(x + 28 * mm, y + 2.5 * mm, "EURO")
    return 33 * mm

def piece(cv, st, x, y, v):
    r = 6.5 * mm if v == 2 else 6 * mm; cx, cy = x + r, y + 7.5 * mm
    ext, cen = ("#c9c9c9", "#d8b24a") if v == 1 else ("#d8b24a", "#c9c9c9")
    cv.setStrokeColor(black); cv.setLineWidth(0.8)
    cv.setFillColor(white if st.eco else HexColor(ext)); cv.circle(cx, cy, r, stroke=1, fill=1)
    cv.setFillColor(white if st.eco else HexColor(cen)); cv.circle(cx, cy, r * 0.66, stroke=1, fill=1)
    cv.setFillColor(black); cv.setFont("TexteG", 10); cv.drawCentredString(cx, cy - 1.3 * mm, f"{v}")
    return 2 * r + 3 * mm

def ex_monnaie(cv, st, e, y, corr):
    for l in e["lignes"]:
        x = M + 4 * mm
        for v in l["valeurs"]: x += billet(cv, st, x, y - 12 * mm, v) if v >= 5 else piece(cv, st, x, y - 12 * mm, v)
        bx = W - M - 32 * mm; cv.setStrokeColor(st.c("or")); cv.roundRect(bx, y - 10 * mm, 22 * mm, 11 * mm, 2 * mm)
        cv.setFillColor(st.c("nav")); cv.setFont("Texte", 13); cv.drawString(bx + 23.5 * mm, y - 6.5 * mm, "€")
        if corr: rep(cv, st, bx + 11 * mm, y - 6.5 * mm, l["total"], 14, True)
        y -= 24 * mm
    cv.setFillColor(st.c("gris")); cv.setFont("Texte", 8); cv.drawString(M + 4 * mm, y + 6 * mm, "Billets et pièces dessinés (couleurs et valeurs réelles, taille réduite).")
    return y

def horloge(cv, st, cx, cy, r, hdeg, mdeg):
    cv.setStrokeColor(st.c("nav")); cv.setLineWidth(1.5); cv.setFillColor(white); cv.circle(cx, cy, r, stroke=1, fill=1)
    for k in range(60):
        a = math.radians(90 - k * 6); r0 = r * (0.86 if k % 5 == 0 else 0.93); cv.setLineWidth(1.2 if k % 5 == 0 else 0.4)
        cv.line(cx + r0 * math.cos(a), cy + r0 * math.sin(a), cx + r * 0.98 * math.cos(a), cy + r * 0.98 * math.sin(a))
    cv.setFillColor(st.c("nav")); cv.setFont("Texte", 9)
    for k in range(1, 13):
        a = math.radians(90 - k * 30); cv.drawCentredString(cx + r * 0.72 * math.cos(a), cy + r * 0.72 * math.sin(a) - 1.2 * mm, str(k))
    for deg, lg, ep, col in [(hdeg, 0.5, 3, "nav"), (mdeg, 0.8, 1.8, "orange")]:
        a = math.radians(90 - deg); cv.setStrokeColor(st.c(col)); cv.setLineWidth(ep); cv.line(cx, cy, cx + r * lg * math.cos(a), cy + r * lg * math.sin(a))
    cv.setFillColor(st.c("nav")); cv.circle(cx, cy, 1.2 * mm, stroke=0, fill=1)

def ex_heure(cv, st, e, y, corr):
    r = 20 * mm; lw = (W - 2 * M) / 3
    for i, h in enumerate(e["horloges"]):
        c, l = i % 3, i // 3; cx = M + lw * (c + 0.5); cy = y - r - l * 68 * mm
        horloge(cv, st, cx, cy, r, h["heures"], h["minutes"])
        cv.setStrokeColor(st.c("or")); cv.roundRect(cx - 16 * mm, cy - r - 17 * mm, 32 * mm, 10 * mm, 2 * mm)
        if corr: rep(cv, st, cx, cy - r - 13.5 * mm, f"{h['h']} h {h['m']:02d}", 13, True)
        else: cv.setFillColor(st.c("nav")); cv.setFont("Texte", 12); cv.drawCentredString(cx, cy - r - 13.5 * mm, "…… h ……")
    return y - 140 * mm

def ex_fractions(cv, st, e, y, corr):
    lw = (W - 2 * M) / 3; r = 17 * mm
    for i, f in enumerate(e["fractions"]):
        c, l = i % 3, i // 3; cx = M + lw * (c + 0.5); cy = y - r - l * 62 * mm; n, k = f["parts"], f["numerateur"]
        cv.setStrokeColor(st.c("nav")); cv.setLineWidth(1.2)
        if i % 2 == 0:
            for j in range(n):
                p = cv.beginPath(); p.moveTo(cx, cy); p.arcTo(cx - r, cy - r, cx + r, cy + r, 90 - j * 360 / n, -360 / n); p.close()
                cv.setFillColor(st.c("or") if corr and j < k else white); cv.drawPath(p, stroke=1, fill=1)
        else:
            bw = 2 * r / n * 1.4
            for j in range(n):
                cv.setFillColor(st.c("or") if corr and j < k else white); cv.rect(cx - r * 1.4 + j * bw, cy - r * 0.6, bw, r * 1.2, stroke=1, fill=1)
        cv.setFillColor(st.c("nav")); cv.setFont("TexteG", 16); cv.drawCentredString(cx, cy - r - 9 * mm, f"{k}/{n}")
    return y - 190 * mm

def ex_labyrinthe(cv, st, e, y, corr):
    g = e["grille"]; h, w = len(g), len(g[0]); taille = min((W - 2 * M - 10 * mm) / w, (y - 25 * mm) / h); x0 = (W - w * taille) / 2
    for yy in range(h):
        for xx in range(w):
            if g[yy][xx] == "#": cv.setFillColor(st.c("vert") if not st.eco else HexColor("#444444")); cv.rect(x0 + xx * taille, y - (yy + 1) * taille, taille, taille, stroke=0, fill=1)
    if corr:
        d = next((x, yy) for yy in range(h) for x in range(w) if g[yy][x] == "D"); prev = {d: None}; q = deque([d]); fin = None
        while q:
            x, yy = q.popleft()
            if g[yy][x] == "A": fin = (x, yy); break
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, yy + dy
                if 0 <= ny < h and 0 <= nx < w and g[ny][nx] != "#" and (nx, ny) not in prev: prev[(nx, ny)] = (x, yy); q.append((nx, ny))
        cv.setStrokeColor(st.c("rouge")); cv.setLineWidth(2.5); p = fin
        while p and prev[p]:
            a, b = p, prev[p]; cv.line(x0 + (a[0] + .5) * taille, y - (a[1] + .5) * taille, x0 + (b[0] + .5) * taille, y - (b[1] + .5) * taille); p = b
    for ch, lab in (("D", "Départ"), ("A", "Arrivée")):
        x, yy = next((x, yy) for yy in range(h) for x in range(w) if g[yy][x] == ch)
        cv.setFillColor(st.c("orange")); cv.circle(x0 + (x + .5) * taille, y - (yy + .5) * taille, taille * 0.32, stroke=0, fill=1)
        cv.setFillColor(st.c("nav")); cv.setFont("TexteG", 10); cv.drawCentredString(x0 + (x + .5) * taille, y - (yy + 1) * taille - 4 * mm if ch == "A" else y + 2 * mm, lab)
    return y - h * taille - 10 * mm

def lignage(cv, st, y, inter=3 * mm):
    """Réglure Seyès agrandie : 4 interlignes fins, ligne de base appuyée ; renvoie l'ordonnée de la ligne de base."""
    base = y - 5 * inter
    for k in range(-2, 6):   # ligne de base appuyée, ligne des lettres courtes (2 interlignes) marquée, boucles jusqu'à 5 interlignes
        cv.setStrokeColor(HexColor("#8fa7c9") if not st.eco else HexColor("#aaaaaa")); cv.setLineWidth(1.1 if k == 0 else 0.7 if k == 2 else 0.3)
        cv.line(M, base + k * inter, W - M, base + k * inter)
    return base

def ex_ecriture(cv, st, e, y, corr):
    taille = 34  # corps choisi pour que les lettres courtes occupent 2 interlignes de 3 mm (épreuve à contrôler)
    gris = HexColor("#c4c9d4")
    for item in e["lettres"] + e["mots"]:
        base = lignage(cv, st, y); x = M + 4 * mm
        lw, dep = cursive(cv, item, x, base, taille, st.c("nav"))
        cv.setFillColor(st.c("rouge")); cv.circle(dep[0], dep[1], 1.1 * mm, stroke=0, fill=1)
        x += lw + 10 * mm
        for k in range(3):
            if x + lw > W - M - 10 * mm: break
            _, dep = cursive(cv, item, x, base, taille, gris)
            cv.setFillColor(st.c("rouge")); cv.circle(dep[0], dep[1], 1.1 * mm, stroke=0, fill=1); x += lw + 8 * mm
        y = base - 2 * 3 * mm - 4 * mm
        base2 = lignage(cv, st, y); _, dep = cursive(cv, item, M + 4 * mm, base2, taille, dessiner=False)
        cv.setFillColor(st.c("rouge")); cv.circle(dep[0], dep[1], 1.1 * mm, stroke=0, fill=1)
        y = base2 - 2 * 3 * mm - 6 * mm
    cv.setFillColor(st.c("gris")); cv.setFont("Texte", 8)
    cv.drawString(M, y + 4 * mm, "Écriture liée : Playwrite FR Trad (licence OFL 1.1), mise en forme HarfBuzz. Points de départ et liaisons à vérifier sur épreuve imprimée.")
    return y

def ex_imagier(cv, st, e, y, corr):
    lw = (W - 2 * M - 8 * mm) / 2; hc = 52 * mm
    for i, m in enumerate(e["mots"]):
        c, l = i % 2, i // 2; x = M + c * (lw + 8 * mm); yy = y - (l + 1) * (hc + 6 * mm)
        cv.setStrokeColor(st.c("or")); cv.setLineWidth(1.2); cv.roundRect(x, yy, lw, hc, 4 * mm)
        cv.setStrokeColor(st.c("gris")); cv.setDash(3, 3); cv.roundRect(x + 4 * mm, yy + 16 * mm, lw - 8 * mm, hc - 20 * mm, 3 * mm); cv.setDash()
        cv.setFillColor(st.c("gris")); cv.setFont("Texte", 8); cv.drawCentredString(x + lw / 2, yy + 16 * mm + (hc - 20 * mm) / 2, "illustration validée à placer (banque Bella'Studio)")
        cv.setFillColor(st.c("nav")); cv.setFont("TexteG", 15); cv.drawCentredString(x + lw / 2, yy + 9 * mm, m["cible"])
        cv.setFont("Texte", 10); cv.setFillColor(st.c("gris")); cv.drawCentredString(x + lw / 2, yy + 3.5 * mm, m["fr"] + ("  · créole à vérifier" if e.get("langue") == "gcr" else ""))
    return y - 3 * (hc + 6 * mm)

RENDU = {"addition": ex_calculs, "comparaison": ex_comparaison, "droite": ex_droite, "probleme": ex_probleme, "monnaie": ex_monnaie,
         "heure": ex_heure, "fraction": ex_fractions, "labyrinthe": ex_labyrinthe, "ecriture": ex_ecriture, "imagier": ex_imagier}
SANS_CORRIGE = {"ecriture", "imagier"}

def page(cv, f, st, corr, num):
    entete(cv, f, st, corr); y = H - 46 * mm
    for i, e in enumerate(f["exercices"]):
        y = consigne(cv, st, y, e["consigne"], i + 1); y = RENDU[e["type"]](cv, st, e, y, corr) - 6 * mm
    pied(cv, f, st, num); cv.showPage()

def sommaire(cv, st, titre):
    cv.setFillColor(st.c("nav")); cv.setFont("TexteG", 20); cv.drawString(M, H - 25 * mm, titre)
    cv.setFont("Texte", 10); cv.setFillColor(st.c("gris")); cv.drawString(M, H - 32 * mm, "Fiches originales V4 · statut « à valider » · intégrées par chapitre · fiches V3 001–137 inchangées")
    y = H - 45 * mm; col = None
    for i, f in enumerate(DATA["fiches"]):
        if f["collection"] != col:
            col = f["collection"]; y -= 3 * mm; cv.setFillColor(st.c("or")); cv.setFont("TexteG", 12)
            cv.drawString(M, y, {"gscp": "Grand Cahier GS-CP", "passerelle": "Défis et perfectionnement – Passerelle CE1-CE2", None: "Langues (modules séparés)"}.get(col, "Langues (modules séparés)")); y -= 7 * mm
        cv.setFillColor(st.c("nav")); cv.setFont("Texte", 10.5)
        cv.drawString(M + 4 * mm, y, f"{f['id']}  {f['titre']}"); cv.setFillColor(st.c("gris")); cv.drawRightString(W - M, y, f"{f['chapitre']} · {f['niveau']} · p. {i + 2}"); y -= 6 * mm
    cv.showPage()

for nom, eco, corr in (("MoTiPeyi_V4_fiches_couleur.pdf", False, False), ("MoTiPeyi_V4_fiches_economie.pdf", True, False), ("MoTiPeyi_V4_corriges.pdf", False, True)):
    st = Style(eco); cv = Canvas(os.path.join(SORTIE, nom), pagesize=A4); cv.setTitle(nom[:-4].replace("_", " ")); cv.setAuthor("Bella'Studio Éditions — brouillon")
    sommaire(cv, st, "Mo Ti-Péyi V4 — " + ("corrigés" if corr else "fiches élève" + (" (économie d'encre)" if eco else "")))
    for i, f in enumerate(DATA["fiches"]):
        if corr and all(e["type"] in SANS_CORRIGE for e in f["exercices"]): continue
        page(cv, f, st, corr, i + 2)
    cv.save(); print("écrit", nom)
