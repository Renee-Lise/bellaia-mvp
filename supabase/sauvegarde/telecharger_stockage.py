#!/usr/bin/env python3
# Téléchargement des fichiers du stockage Supabase, un par un, par l'API (lecture seule).
# Utilisé en exécution automatique à la place de « supabase storage cp » (expérimental, échecs silencieux).
# Usage : SUPABASE_SERVICE_KEY=… python3 -I telecharger_stockage.py <https://REF.supabase.co> <dossier_stockage> <liste.tsv>
#   liste.tsv : « compartiment<TAB>chemin » (relevé dans storage.objects).
# N'affiche jamais la clé ni le nom des fichiers : seulement des comptes.
import os, sys, time, urllib.parse, urllib.request

base, dest, liste = sys.argv[1].rstrip("/"), sys.argv[2], sys.argv[3]
cle = os.environ["SUPABASE_SERVICE_KEY"]
ok = ko = refuses = 0
par_compartiment = {}
with open(liste, encoding="utf-8") as f:
    lignes = [l.rstrip("\n").split("\t", 1) for l in f if "\t" in l]
for b, nom in lignes:
    parties = nom.split("/")
    if nom.startswith("/") or any(p in ("", ".", "..") for p in parties):
        refuses += 1; continue  # chemin anormal : jamais écrit hors du dossier
    cible = os.path.join(dest, b, *parties)
    os.makedirs(os.path.dirname(cible), exist_ok=True)
    url = f"{base}/storage/v1/object/authenticated/{urllib.parse.quote(b)}/{urllib.parse.quote(nom)}"
    req = urllib.request.Request(url, headers={"Authorization": f"Bearer {cle}", "apikey": cle})
    for essai in range(4):
        try:
            with urllib.request.urlopen(req, timeout=120) as r, open(cible, "wb") as out:
                while True:
                    bloc = r.read(1 << 20)
                    if not bloc: break
                    out.write(bloc)
            ok += 1; par_compartiment[b] = par_compartiment.get(b, 0) + 1
            break
        except Exception:
            if essai == 3: ko += 1
            else: time.sleep(2 * (essai + 1))
for b in sorted(par_compartiment):
    print(f"  {b} : {par_compartiment[b]} fichier(s) téléchargé(s)")
print(f"  fichiers : {ok} téléchargé(s), {ko} en échec, {refuses} chemin(s) refusé(s)")
sys.exit(1 if (ko or refuses) else 0)
