"""Aperçu d'import (LECTURE SEULE) : rapproche les manuscrits jeunesse du Drive des fiches existantes de la bibliothèque.
Usage : python3 -I apercu.py <dossier_archives_extraites> <fiches.json> <sortie.csv>
fiches.json = [{"id","collection","titre","mots"}] lus en base. Aucun texte n'est écrit dans la sortie (titres, mots, empreintes)."""
import csv, hashlib, json, pathlib, re, sys, unicodedata

def norm(t):
    t = unicodedata.normalize("NFKD", t.replace("’", "'")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", t).strip()

def titre_de(texte):
    for l in texte.splitlines():
        if l.startswith("# "): return l[2:].strip()
    return ""

def main(racine, fiches_json, sortie):
    racine = pathlib.Path(racine); fiches = json.load(open(fiches_json))
    index = {norm(f["titre"]): f for f in fiches}
    lignes = []
    sources = sorted(racine.glob("TC_maitre/Tome_*.md")) + sorted(racine.glob("PL05_07/Tome_*.md")) + sorted(racine.glob("PL08_10/Tome_*.md"))
    for p in sources:
        tx = p.read_text(encoding="utf-8"); t = titre_de(tx); f = index.get(norm(t))
        mots = len(re.findall(r"\S+", tx))
        lignes.append({"source": str(p.relative_to(racine)), "titre_source": t, "mots_source": mots,
                       "empreinte_md5": hashlib.md5(tx.encode()).hexdigest()[:12],
                       "fiche_id": f["id"] if f else "", "titre_fiche": f["titre"] if f else "", "mots_en_base": f["mots"] if f else "",
                       "action_proposee": ("nouvelle version des scènes (ancienne conservée)" if f and f["mots"] else "premier texte dans la fiche existante") if f else "AUCUNE FICHE : rattachement à arbitrer (aucune création automatique)"})
    with open(sortie, "w", newline="", encoding="utf-8") as o:
        w = csv.DictWriter(o, fieldnames=list(lignes[0])); w.writeheader(); w.writerows(lignes)
    trouves = sum(1 for l in lignes if l["fiche_id"]); print(f"{len(lignes)} manuscrits, {trouves} rattachés à une fiche existante, {len(lignes) - trouves} à arbitrer")

if __name__ == "__main__": main(*sys.argv[1:4])
