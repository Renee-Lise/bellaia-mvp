#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════════════════════
# Sauvegarde COMPLÈTE de la production Bellaïa — gratuite, à lancer par la fondatrice sur son ordinateur.
# Contenu : rôles, structure, données (public…), comptes (auth), fichiers de tous les compartiments de stockage,
# manifeste des fichiers, empreintes SHA-256 de chaque fichier de la sauvegarde.
# Prérequis : Supabase CLI (https://supabase.com/docs/guides/cli) ; le mot de passe de la base est saisi ici
# et n'est JAMAIS transmis à Claude ni écrit dans un fichier.
# Lecture seule pour la production : aucune écriture, aucune migration.
# Usage : bash sauvegarde_complete.sh [dossier_de_destination]
# ═══════════════════════════════════════════════════════════════════════════════
set -euo pipefail
PROJET=juewoennvtumkgbrbhme
ICI="$(cd "$(dirname "$0")" && pwd)"
D="${1:-.}/bellaia_sauvegarde_$(date +%Y-%m-%d_%H%M)"
COMPARTIMENTS="bellaia-branding bsh-documents bsh-visuels equipe-prive events-medias food-recettes-media histoires-medias stocks-images"
command -v supabase >/dev/null || { echo "Supabase CLI absente. Installation : https://supabase.com/docs/guides/cli"; exit 1; }
mkdir -p "$D/stockage"; umask 077
echo "1/6 Liaison au projet (mot de passe de la base demandé par la CLI, ou lu dans SUPABASE_DB_PASSWORD en exécution automatique)"
# Exécution automatique (GitHub Actions) : les exports passent par SUPABASE_DB_URL (Session pooler, IPv4),
# méthode documentée par Supabase, car les machines GitHub n'ont pas d'IPv6 (connexion directe impossible).
export SUPABASE_PROJECT_ID="$PROJET"
CIBLE=()
if [ -n "${SUPABASE_DB_URL:-}" ]; then
  CIBLE=(--db-url "$SUPABASE_DB_URL")
  supabase link --project-ref "$PROJET" -p "${SUPABASE_DB_PASSWORD:-}" || echo "  ⚠ liaison directe à la base impossible ; exports via SUPABASE_DB_URL, fichiers via l'API"
elif [ -n "${SUPABASE_DB_PASSWORD:-}" ]; then supabase link --project-ref "$PROJET" -p "$SUPABASE_DB_PASSWORD"; else supabase link --project-ref "$PROJET"; fi
echo "2/6 Rôles";      supabase db dump "${CIBLE[@]}" --role-only -f "$D/roles.sql"
echo "3/6 Structure";  supabase db dump "${CIBLE[@]}" -f "$D/structure.sql"
# --use-copy : une ligne par enregistrement, ce qui permet de compter exactement les lignes exportées.
echo "4/6 Données";    supabase db dump "${CIBLE[@]}" --data-only --use-copy -f "$D/donnees.sql"
echo "5/6 Comptes (fichier TRÈS sensible : mots de passe chiffrés, e-mails)"
supabase db dump "${CIBLE[@]}" --data-only --use-copy --schema auth -f "$D/auth_donnees.sql"
# Structure du schéma auth (tables des comptes, identités, sessions…) : permet de tester la restauration réelle des comptes.
supabase db dump "${CIBLE[@]}" --schema auth -f "$D/auth_structure.sql" || echo "  ⚠ structure auth non exportée"
echo "6/6 Fichiers du stockage"
for b in $COMPARTIMENTS; do mkdir -p "$D/stockage/$b"; done
if [ "${SANS_FICHIERS:-0}" = 1 ]; then
  echo "  sauvegarde quotidienne : fichiers non inclus (sauvegarde complète hebdomadaire)"
elif [ -n "${SUPABASE_DB_URL:-}" ]; then
  # Exécution automatique : liste lue dans storage.objects, téléchargement fichier par fichier
  # (adresse publique pour les compartiments publics ; clé de service, si fournie, pour les privés).
  L=$(mktemp); psql "$SUPABASE_DB_URL" -At -F"$(printf '\t')" -c "select o.bucket_id, o.name, case when b.public then 't' else 'f' end from storage.objects o join storage.buckets b on b.id = o.bucket_id order by 1, 2" > "$L"
  python3 -I "$ICI/telecharger_stockage.py" "https://$PROJET.supabase.co" "$D/stockage" "$L" || echo "  ⚠ stockage : téléchargement incomplet — voir le contrôle"
  rm -f "$L"
else
  for b in $COMPARTIMENTS; do
    supabase storage cp -r "ss:///$b" "$D/stockage/$b" --experimental || echo "  ⚠ $b : téléchargement incomplet ou compartiment vide — à vérifier"
  done
fi
echo "Manifeste et empreintes"
bash "$ICI/manifeste_stockage.sh" "$D/stockage" > "$D/manifeste_stockage.tsv"
compte_auth=$(awk '/^COPY "?auth"?\."?users"? /{c=1;next} c&&/^\\\.$/{c=0} c{n++} /^INSERT INTO "?auth"?\."?users"?/{n++} END{print n+0}' "$D/auth_donnees.sql")
printf 'auth.users\t%s\n' "$compte_auth" > "$D/manifeste_comptes.tsv"
( cd "$D" && find . -type f ! -name empreintes.sha256 | LC_ALL=C sort | while IFS= read -r f; do if command -v sha256sum >/dev/null; then sha256sum "$f"; else shasum -a 256 "$f"; fi; done > empreintes.sha256 )
echo; cat "$D/manifeste_stockage.tsv"; cat "$D/manifeste_comptes.tsv"
cat <<FIN

Sauvegarde terminée : $D
• À DÉPOSER dans le Drive privé pour le contrôle de restauration (Claude) :
    roles.sql, structure.sql, donnees.sql, manifeste_stockage.tsv, manifeste_comptes.tsv, empreintes.sha256
• À GARDER hors ligne (disque chiffré) et NE PAS transmettre : auth_donnees.sql, dossier stockage/
• Archive chiffrée conseillée :
    tar -czf "$D.tar.gz" "$D" && openssl enc -aes-256-cbc -pbkdf2 -salt -in "$D.tar.gz" -out "$D.tar.gz.enc" && rm "$D.tar.gz"
FIN
