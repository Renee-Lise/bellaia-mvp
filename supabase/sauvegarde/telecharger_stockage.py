#!/usr/bin/env python3
# Téléchargement des fichiers du stockage Supabase par l'API (lecture seule), 4 en parallèle puis reprise un par un.
# Utilisé en exécution automatique à la place de « supabase storage cp » (expérimental, échecs silencieux).
# Usage : [SUPABASE_SERVICE_KEY=…] python3 -I telecharger_stockage.py <https://REF.supabase.co> <dossier_stockage> <liste.tsv>
#   liste.tsv : « compartiment<TAB>chemin<TAB>public(t/f) » (relevé dans storage.objects et storage.buckets).
#   Compartiment public : adresse publique, sans clé. Compartiment privé : clé de service obligatoire, sinon échec signalé.
# N'affiche jamais la clé ni le nom des fichiers : seulement des comptes.
import os, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

base, dest, liste = sys.argv[1].rstrip("/"), sys.argv[2], sys.argv[3]
cle = os.environ.get("SUPABASE_SERVICE_KEY", "")
with open(liste, encoding="utf-8") as f:
    lignes = [(l.rstrip("\n").split("\t") + ["f"])[:3] for l in f if "\t" in l]


def telecharger(b, nom, public):
    """Renvoie 'ok', 'echec', 'prive_sans_cle' ou 'refuse'."""
    parties = nom.split("/")
    if nom.startswith("/") or any(p in ("", ".", "..") for p in parties):
        return "refuse"  # chemin anormal : jamais écrit hors du dossier
    cible = os.path.join(dest, b, *parties)
    os.makedirs(os.path.dirname(cible), exist_ok=True)
    chemin = f"{urllib.parse.quote(b)}/{urllib.parse.quote(nom)}"
    if cle:
        req = urllib.request.Request(f"{base}/storage/v1/object/authenticated/{chemin}", headers={"Authorization": f"Bearer {cle}", "apikey": cle})
    elif public == "t":
        req = urllib.request.Request(f"{base}/storage/v1/object/public/{chemin}")
    else:
        return "prive_sans_cle"
    for essai in range(6):
        try:
            with urllib.request.urlopen(req, timeout=120) as r, open(cible, "wb") as out:
                while True:
                    bloc = r.read(1 << 20)
                    if not bloc:
                        break
                    out.write(bloc)
            return "ok"
        except Exception:
            if os.path.exists(cible):
                os.remove(cible)  # jamais de fichier partiel compté comme sauvegardé
            if essai < 5:
                time.sleep(2 ** (essai + 1))  # 2, 4, 8, 16, 32 s
    return "echec"


with ThreadPoolExecutor(max_workers=4) as ex:
    resultats = list(ex.map(lambda l: (l[0], telecharger(*l)), lignes))
# Seconde passe, un par un, pour les échecs (limitation de débit, coupure passagère).
reprise = [i for i, (_, r) in enumerate(resultats) if r == "echec"]
for i in reprise:
    resultats[i] = (lignes[i][0], telecharger(*lignes[i]))
if reprise:
    print(f"  reprise un par un : {len(reprise)} fichier(s), {sum(1 for i in reprise if resultats[i][1] == 'ok')} récupéré(s)")
par_compartiment = {}
for b, r in resultats:
    if r == "ok":
        par_compartiment[b] = par_compartiment.get(b, 0) + 1
ok = sum(1 for _, r in resultats if r == "ok")
prives = sum(1 for _, r in resultats if r == "prive_sans_cle")
refuses = sum(1 for _, r in resultats if r == "refuse")
ko = sum(1 for _, r in resultats if r == "echec") + prives
for b in sorted(par_compartiment):
    print(f"  {b} : {par_compartiment[b]} fichier(s) téléchargé(s)")
print(f"  fichiers : {ok} téléchargé(s), {ko} en échec (dont {prives} privé(s) sans clé), {refuses} chemin(s) refusé(s)")
sys.exit(1 if (ko or refuses) else 0)
