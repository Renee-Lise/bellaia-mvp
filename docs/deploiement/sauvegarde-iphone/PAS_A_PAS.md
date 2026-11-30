# Sauvegarde COMPLET depuis l'iPhone — pas à pas (≈ 15 min, gratuit)

Rien à me transmettre sauf le **mot final** affiché (« COMPLET » ou « ÉCARTS … »). Ne jamais coller une valeur de secret dans une conversation.

## A. Créer le dépôt privé (Safari, github.com, connectée)
1. « + » (en haut) → **New repository**.
2. Nom : `bellaia-sauvegardes` · cocher **Private** · cocher **Add a README file** · **Create repository**.

## B. Ajouter la tâche (dans ce nouveau dépôt)
3. **Add file → Create new file**. Nom du fichier : `.github/workflows/sauvegarde.yml`
4. Contenu : ouvrir dans un autre onglet `github.com/Renee-Lise/bellaia-mvp/blob/claude/session-sdcuy0/docs/deploiement/sauvegarde-iphone/sauvegarde.yml` → bouton **Raw** → tout sélectionner → copier → coller dans le fichier → **Commit changes**.

## C. Les 4 secrets (Settings → Secrets and variables → Actions → New repository secret)
Astuce : si « Settings » n'apparaît pas, « aA » dans la barre de Safari → **Version pour ordinateur**.
| Nom exact | Où trouver la valeur |
|---|---|
| `SUPABASE_ACCESS_TOKEN` | supabase.com → avatar → Account preferences → **Access Tokens** → Generate new token (nom : sauvegarde) |
| `SUPABASE_DB_PASSWORD` | projet Bellaïa → Project Settings → **Database** → mot de passe (le **réinitialiser** s'il est inconnu : l'application ne l'utilise pas) |
| `SUPABASE_DB_URL` | projet Bellaïa → bouton **Connect** (en haut) → **Session pooler** → copier l'adresse `postgresql://…` et y remplacer `[YOUR-PASSWORD]` par le mot de passe ci-dessus |
| `BACKUP_PASSPHRASE` | une phrase longue inventée (6 mots ou plus), **écrite sur papier** : sans elle l'archive ne s'ouvre pas |

## D. Lancer et lire le résultat
5. Onglet **Actions** → **Sauvegarde Bellaïa** → **Run workflow** → **Run workflow**.
6. Attendre la coche verte (≈ 10 min). Ouvrir l'exécution → dernière étape : lire **COMPLET** (sauvegarde restaurée et identique à la production) ou **ÉCARTS : n**.
7. Me répondre uniquement : « COMPLET » ou le texte de la ligne ÉCARTS.

## Sécurité
- Dépôt **privé**, aucun collaborateur, double authentification GitHub active.
- La tâche utilise une version **figée** des scripts publics : une modification ultérieure du dépôt public n'atteint pas vos secrets.
- Ne supprimez pas la branche `claude/session-sdcuy0` avant la fusion du lot A (elle contient cette version figée).
