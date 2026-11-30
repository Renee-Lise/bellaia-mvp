# Page pilote n°1 — « Perle au clair de lune » — dessin vectoriel original (Bella'Studio Éditions).
# A4 portrait : viewBox 2100 × 2970 (1 unité = 0,1 mm). Trait principal 25 (2,5 mm), détails 12 (1,2 mm). Fond blanc, aucun gris.
import math
W, H = 2100, 2970
T, t = 25, 12
out = []
def add(s): out.append(s)
def star(cx, cy, r, w=t, pts=5):
    p = []
    for i in range(pts * 2):
        a = -math.pi / 2 + i * math.pi / pts
        rr = r if i % 2 == 0 else r * 0.45
        p.append(f"{cx + rr * math.cos(a):.1f},{cy + rr * math.sin(a):.1f}")
    add(f'<polygon points="{" ".join(p)}" fill="#fff" stroke="#000" stroke-width="{w}" stroke-linejoin="round"/>')
def flower(cx, cy, r):
    for i in range(5):
        a = i * 2 * math.pi / 5 - math.pi / 2
        add(f'<ellipse cx="{cx + r * 0.9 * math.cos(a):.1f}" cy="{cy + r * 0.9 * math.sin(a):.1f}" rx="{r * 0.62:.1f}" ry="{r * 0.62:.1f}" fill="#fff" stroke="#000" stroke-width="{t}"/>')
    add(f'<circle cx="{cx}" cy="{cy}" r="{r * 0.55:.1f}" fill="#fff" stroke="#000" stroke-width="{t}"/>')
def cloud(x, y, s):
    add(f'<path d="M{x},{y} a{60*s},{60*s} 0 0 1 {100*s},{-55*s} a{80*s},{80*s} 0 0 1 {150*s},{-10*s} a{65*s},{65*s} 0 0 1 {110*s},{60*s} a{45*s},{45*s} 0 0 1 {-20*s},{75*s} z" fill="#fff" stroke="#000" stroke-width="{T}" stroke-linejoin="round"/>')

add(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="210mm" height="297mm">')
add(f'<rect width="{W}" height="{H}" fill="#fff"/>')
# Cadre intérieur (marge de sécurité 10 mm + 6 mm)
add(f'<rect x="160" y="160" width="{W-320}" height="{H-320}" rx="60" fill="none" stroke="#000" stroke-width="{t}"/>')
# Lune et cratères
add(f'<circle cx="1400" cy="560" r="250" fill="#fff" stroke="#000" stroke-width="{T}"/>')
for (x, y, r) in [(1330, 490, 48), (1470, 630, 36), (1440, 480, 24), (1320, 650, 28)]:
    add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" stroke="#000" stroke-width="{t}"/>')
# Étoiles
for (x, y, r) in [(420, 420, 70), (760, 330, 48), (1820, 420, 60), (330, 820, 45), (1080, 760, 40), (1880, 1000, 45)]:
    star(x, y, r)
# Nuages
cloud(260, 1180, 1.25); cloud(820, 1000, 0.9)
# Colline (sol) — grande courbe fermée
add(f'<path d="M160,2120 C 600,1880 1400,1900 1940,2080 L1940,2810 L160,2810 Z" fill="#fff" stroke="#000" stroke-width="{T}" stroke-linejoin="round"/>')
# Fleurs et herbes sur la colline
for (x, y, r) in [(330, 2380, 55), (620, 2560, 48), (1620, 2400, 55), (1820, 2620, 45), (1100, 2660, 50)]:
    add(f'<path d="M{x},{y + r} q 10,{r*1.6} -5,{r*3}" fill="none" stroke="#000" stroke-width="{t}" stroke-linecap="round"/>')
    flower(x, y, r)
for x in range(260, 1900, 230):
    add(f'<path d="M{x},2790 q 15,-70 0,-120 M{x+20},2790 q 25,-60 45,-95" fill="none" stroke="#000" stroke-width="{t}" stroke-linecap="round"/>')

# ── Perle, la licorne (de profil, tournée vers la droite) ──
# Queue bouclée (derrière le corps)
add(f'<path d="M640,1760 C 460,1700 400,1900 500,1980 C 600,2060 700,1960 640,1900 C 600,1860 540,1900 560,1940" fill="none" stroke="#000" stroke-width="{T}" stroke-linecap="round"/>')
add(f'<path d="M650,1800 C 520,1820 470,2020 560,2110 C 620,2170 720,2120 700,2060" fill="none" stroke="#000" stroke-width="{T}" stroke-linecap="round"/>')
# Pattes arrière (derrière)
for x in (760, 1240):
    add(f'<rect x="{x}" y="1880" width="110" height="300" rx="50" fill="#fff" stroke="#000" stroke-width="{T}"/>')
    add(f'<path d="M{x},2120 h110 v40 a55,30 0 0 1 -110,0 z" fill="#fff" stroke="#000" stroke-width="{T}" stroke-linejoin="round"/>')
# Corps
add(f'<ellipse cx="1060" cy="1780" rx="440" ry="250" fill="#fff" stroke="#000" stroke-width="{T}"/>')
# Pattes avant (devant)
for x in (880, 1360):
    add(f'<rect x="{x}" y="1900" width="115" height="310" rx="52" fill="#fff" stroke="#000" stroke-width="{T}"/>')
    add(f'<path d="M{x},2150 h115 v42 a57,32 0 0 1 -115,0 z" fill="#fff" stroke="#000" stroke-width="{T}" stroke-linejoin="round"/>')
# Étoile sur la cuisse (signe distinctif de Perle)
star(820, 1760, 70, t)
# Cou
add(f'<path d="M1280,1640 C 1330,1450 1400,1330 1480,1250 L1650,1360 C 1600,1450 1560,1580 1500,1720 Z" fill="#fff" stroke="#000" stroke-width="{T}" stroke-linejoin="round"/>')
# Tête
add(f'<ellipse cx="1640" cy="1260" rx="230" ry="160" transform="rotate(25 1640 1260)" fill="#fff" stroke="#000" stroke-width="{T}"/>')
# Museau
add(f'<ellipse cx="1810" cy="1360" rx="120" ry="95" transform="rotate(25 1810 1360)" fill="#fff" stroke="#000" stroke-width="{T}"/>')
add(f'<circle cx="1855" cy="1360" r="14" fill="#000"/>')
add(f'<path d="M1760,1440 q 45,25 90,5" fill="none" stroke="#000" stroke-width="{t}" stroke-linecap="round"/>')
# Œil fermé souriant + cils
add(f'<path d="M1600,1220 q 45,40 95,5" fill="none" stroke="#000" stroke-width="{T}" stroke-linecap="round"/>')
for (x1, y1, x2, y2) in [(1610, 1232, 1592, 1270), (1645, 1244, 1640, 1285), (1680, 1238, 1690, 1278)]:
    add(f'<path d="M{x1},{y1} L{x2},{y2}" stroke="#000" stroke-width="{t}" stroke-linecap="round"/>')
# Joue
add(f'<circle cx="1700" cy="1320" r="38" fill="#fff" stroke="#000" stroke-width="{t}"/>')
# Oreille
add(f'<path d="M1520,1140 L1500,980 L1610,1100 Z" fill="#fff" stroke="#000" stroke-width="{T}" stroke-linejoin="round"/>')
# Corne torsadée (4 spires)
add(f'<path d="M1600,1080 L1700,820 L1680,1110 Z" fill="#fff" stroke="#000" stroke-width="{T}" stroke-linejoin="round"/>')
for i, y in enumerate((1040, 985, 930, 875)):
    w = 40 - i * 8
    add(f'<path d="M{1640 - w/2 + i*8},{y + 18} L{1660 + w/2 + i*4},{y - 8}" stroke="#000" stroke-width="{t}" stroke-linecap="round"/>')
# Crinière : 5 grandes boucles le long du cou
for (x, y, r) in [(1450, 1120, 95), (1370, 1270, 100), (1310, 1420, 100), (1260, 1570, 95), (1230, 1700, 80)]:
    add(f'<path d="M{x + r*0.6},{y - r*0.8} a{r},{r} 0 1 0 {-r*0.2},{r*1.9} a{r*0.55},{r*0.55} 0 1 1 {r*0.2},{-r*0.9}" fill="#fff" stroke="#000" stroke-width="{T}" stroke-linejoin="round" stroke-linecap="round"/>')
# Mèche sur le front
add(f'<path d="M1540,1110 C 1580,1060 1660,1080 1650,1150 C 1610,1120 1580,1130 1560,1160 Z" fill="#fff" stroke="#000" stroke-width="{T}" stroke-linejoin="round"/>')
add('</svg>')
import os; open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'page01_perle_clair_de_lune.svg'), 'w').write('\n'.join(out))
print('ok', len(out))
