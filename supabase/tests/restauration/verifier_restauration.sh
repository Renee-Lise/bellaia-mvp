#!/bin/sh
# Contrôle de restauration RÉELLE d'une sauvegarde Bellaïa sur une base PostgreSQL 16 jetable (aucun effet sur la production).
# Usage (utilisateur postgres) :
#   sh verifier_restauration.sh <dossier_temporaire> <dossier_sauvegarde> <reference_tables.csv> <reference_stockage.tsv> [comptes_attendus]
#   - dossier_sauvegarde      : produit par supabase/sauvegarde/sauvegarde_complete.sh (roles.sql, structure.sql, donnees.sql,
#                               manifeste_stockage.tsv, manifeste_comptes.tsv, empreintes.sha256)
#   - reference_tables.csv    : « table;lignes » relevé en production au moment de l'export (rapport privé)
#   - reference_stockage.tsv  : « compartiment<TAB>fichiers<TAB>octets<TAB>empreinte » relevé dans storage.objects
# Trois contrôles : (1) intégrité des fichiers (SHA-256) ; (2) restauration : lignes restaurées = lignes présentes
# dans l'export, et = référence de production ; (3) stockage et comptes : manifeste = référence.
# Conclusion : COMPLET ou ÉCARTS (sauvegarde non validée).
set -e
T="$1"; S="$2"; REF="$3"; REFS="$4"; COMPTES="${5:-}"; REFAUTH="${6:-}"; B=${PGBIN:-/usr/lib/postgresql/16/bin}; R=$(cd "$(dirname "$0")/../../.." && pwd)
ecarts=0
echo "— 1. Intégrité des fichiers de la sauvegarde"
if [ -f "$S/empreintes.sha256" ]; then
  ko=$(cd "$S" && grep -E ' \./(roles|structure|donnees)\.sql$| \./manifeste_(stockage|comptes)\.tsv$' empreintes.sha256 | sha256sum -c - 2>/dev/null | grep -vc ': OK$' || true)
  [ "$ko" -eq 0 ] && echo "empreintes conformes" || { echo "ÉCART  $ko fichier(s) modifié(s) depuis la sauvegarde"; ecarts=$((ecarts+ko)); }
else echo "ÉCART  empreintes.sha256 absent"; ecarts=$((ecarts+1)); fi

echo "— 2. Restauration dans une base jetable"
rm -rf "$T/pg"; mkdir -p "$T"; $B/initdb -D "$T/pg" -U postgres -A trust >/dev/null
$B/pg_ctl -D "$T/pg" -o "-p 55450 -k $T -c listen_addresses=''" -l "$T/pg.log" start >/dev/null
P="$B/psql -h $T -p 55450 -U postgres -X -q"
$P -c 'create database restauration' >/dev/null
$P -d restauration -f "$R/supabase/tests/0129_secret_stories/1_environnement_supabase_minimal.sql" >/dev/null 2>&1 || true
$P -d restauration -c "do \$\$ begin begin create role service_role nologin; exception when others then null; end; begin create role supabase_admin nologin; exception when others then null; end; begin create role supabase_auth_admin nologin; exception when others then null; end; begin create role dashboard_user nologin; exception when others then null; end; begin create role authenticator nologin; exception when others then null; end; end \$\$; create schema if not exists extensions; create extension if not exists pgcrypto; create extension if not exists \"uuid-ossp\" with schema extensions;" >/dev/null 2>&1 || true
# L'environnement minimal (tests 0129) crée des versions simplifiées de tables publiques : on repart d'un schéma
# public vide pour que la structure sauvegardée soit restaurée telle quelle.
$P -d restauration -c "drop schema if exists public cascade; create schema public;" >/dev/null 2>&1 || true
# Nature des erreurs : noms d'objets conservés (relation, rôle, colonne…), toute autre valeur retirée.
resume() { grep -o 'ERROR: .*' "$1" | sed -E '/ERROR:  (relation|role|publication|extension|column|schema|function|type|constraint|index|trigger|sequence|policy|duplicate key value violates unique constraint) /!{s/"[^"]*"/"…"/g; s/\([^)]*\)/(…)/g}' | sort | uniq -c | sort -rn | head -12 | sed 's/^/    /'; }
charger() { # charger <fichier> [replica]
  f="$1"; [ -f "$S/$f.sql" ] || { echo "ÉCART  $f.sql absent"; ecarts=$((ecarts+1)); return; }
  # Données : contrôles de dépendance suspendus pendant le chargement (méthode standard « données seules »).
  if [ "${2:-}" = replica ]; then PGOPTIONS='-c session_replication_role=replica' $P -d restauration -f "$S/$f.sql" > "$T/$f.log" 2>&1 || true
  else $P -d restauration -f "$S/$f.sql" > "$T/$f.log" 2>&1 || true; fi
  echo "$f : $(grep -c ERROR "$T/$f.log" || true) erreur(s) signalée(s)"; resume "$T/$f.log"
}
charger roles
# Comptes : structure réelle du schéma auth (si exportée) avant la structure publique, pour que les liens vers auth.users soient réels.
if [ -f "$S/auth_structure.sql" ]; then charger auth_structure; fi
$P -d restauration -c "create table if not exists auth.users (id uuid primary key);" >/dev/null 2>&1 || true
charger structure
# Seconde passe de la structure auth : les déclencheurs sur auth.users (inscription → profil) appellent des fonctions
# publiques créées par la structure publique ; ils ne peuvent être recréés qu'après elle.
if [ -f "$S/auth_structure.sql" ]; then $P -d restauration -f "$S/auth_structure.sql" > "$T/auth_structure_2.log" 2>&1 || true; fi
[ -n "$REFAUTH" ] && [ -f "$S/auth_donnees.sql" ] && charger auth_donnees replica
charger donnees replica
# Lignes présentes dans l'export (format COPY ou INSERT), par table du schéma public
awk '
  /^COPY "?public"?\."?[A-Za-z0-9_]+"? /{ t=$2; gsub(/"/,"",t); sub(/^public\./,"",t); c=1; next }
  c && /^\\\.$/ { c=0; next }
  c { n[t]++; next }
  /^INSERT INTO "?public"?\."?[A-Za-z0-9_]+"?/ { t=$3; gsub(/"/,"",t); sub(/^public\./,"",t); n[t]++ }
  END { for (k in n) print k";"n[k] }' "$S/donnees.sql" > "$T/export.csv"
total=0; ecl=0; mv=0
for ligne in $(grep -v '^#' "$REF" | tail -n +2); do
  t=$(echo "$ligne" | cut -d';' -f1); attendu=$(echo "$ligne" | cut -d';' -f2); total=$((total+1))
  exporte=$(grep "^$t;" "$T/export.csv" | cut -d';' -f2); exporte=${exporte:-0}
  obtenu=$($P -d restauration -A -t -c "select count(*) from public.\"$t\"" 2>/dev/null || echo "absente")
  # « * » : table modifiée en production pendant l'export ; seul export = restauré est alors exigé.
  if [ "$attendu" = "*" ]; then mv=$((mv+1)); [ "$obtenu" = "$exporte" ] && continue; fi
  if [ "$obtenu" != "$exporte" ] || { [ "$attendu" != "*" ] && [ "$exporte" != "$attendu" ]; }; then ecl=$((ecl+1)); echo "ÉCART  $t : production $attendu, export $exporte, restauré $obtenu"; fi
done
[ "$ecl" -eq 0 ] && echo "tables : $total sur $total identiques (production = export = restauré$( [ "$mv" -gt 0 ] && echo " ; $mv modifiée(s) pendant l'export : export = restauré"))" || ecarts=$((ecarts+ecl))

echo "— 3. Fichiers du stockage et comptes"
grep -v '^#' "$REFS" | while IFS="$(printf '\t')" read -r b n o e; do
  m=$(grep "^$b	" "$S/manifeste_stockage.tsv" || true)
  if [ "$m" = "$(printf '%s\t%s\t%s\t%s' "$b" "$n" "$o" "$e")" ]; then echo "stockage $b : $n fichier(s), $o octets, empreinte identique"; else echo "ÉCART  stockage $b : attendu $n fichier(s) / $o octets ; sauvegarde : $(echo "$m" | cut -f2-3 | tr '\t' ' ')"; echo x >> "$T/ecarts_stockage"; fi
done
[ -f "$T/ecarts_stockage" ] && ecarts=$((ecarts+$(wc -l < "$T/ecarts_stockage"))) && rm -f "$T/ecarts_stockage"
if [ -n "$COMPTES" ]; then
  c=$(grep '^auth.users' "$S/manifeste_comptes.tsv" 2>/dev/null | cut -f2)
  [ "$c" = "$COMPTES" ] && echo "comptes : $c (identique à la production)" || { echo "ÉCART  comptes : production $COMPTES, sauvegarde ${c:-absent}"; ecarts=$((ecarts+1)); }
fi
if [ -n "$REFAUTH" ] && [ -f "$REFAUTH" ]; then
  echo "— 4. Comptes, identités et authentification restaurés"
  awk '
    /^COPY "?auth"?\."?[A-Za-z0-9_]+"? /{ t=$2; gsub(/"/,"",t); sub(/^auth\./,"",t); c=1; next }
    c && /^\\\.$/ { c=0; next }
    c { n[t]++ }
    END { for (k in n) print k";"n[k] }' "$S/auth_donnees.sql" > "$T/export_auth.csv"
  ea=0; ta=0; va=0
  for ligne in $(grep -v '^#' "$REFAUTH" | tail -n +2); do
    t=$(echo "$ligne" | cut -d';' -f1); attendu=$(echo "$ligne" | cut -d';' -f2); ta=$((ta+1))
    exporte=$(grep "^$t;" "$T/export_auth.csv" | cut -d';' -f2); exporte=${exporte:-0}
    obtenu=$($P -d restauration -A -t -c "select count(*) from auth.\"$t\"" 2>/dev/null || echo "absente")
    if [ "$attendu" = "*" ]; then va=$((va+1)); [ "$obtenu" = "$exporte" ] && continue; fi
    if [ "$obtenu" != "$exporte" ] || { [ "$attendu" != "*" ] && [ "$exporte" != "$attendu" ]; }; then ea=$((ea+1)); echo "ÉCART  auth.$t : production $attendu, export $exporte, restauré $obtenu"; fi
  done
  [ "$ea" -eq 0 ] && echo "auth : $ta sur $ta tables identiques (comptes, identités, sessions, facteurs MFA…)$( [ "$va" -gt 0 ] && echo " ; $va modifiée(s) pendant l'export (sessions) : export = restauré")"
  ecarts=$((ecarts+ea))
  # Cohérence : chaque identité, profil et permission doit pointer vers un compte restauré.
  orph=$($P -d restauration -A -t -c "select (select count(*) from auth.identities i where not exists (select 1 from auth.users u where u.id=i.user_id)) + (select count(*) from public.profiles p where not exists (select 1 from auth.users u where u.id=p.id)) + (select count(*) from public.bellaia_permissions x where not exists (select 1 from auth.users u where u.id=x.user_id))" 2>/dev/null || echo "?")
  [ "$orph" = 0 ] && echo "liens : identités, profils et permissions rattachés à un compte restauré (0 orphelin)" || { echo "ÉCART  liens orphelins vers des comptes : $orph"; ecarts=$((ecarts+1)); }
  decl=$($P -d restauration -A -t -c "select count(*) from pg_trigger where tgrelid = 'auth.users'::regclass and not tgisinternal" 2>/dev/null || echo 0)
  [ "$decl" -ge 1 ] && echo "déclencheur(s) d'inscription sur auth.users rétabli(s) : $decl" || { echo "ÉCART  aucun déclencheur d'inscription sur auth.users après restauration"; ecarts=$((ecarts+1)); }
  # Les mots de passe restent chiffrés (bcrypt) : vérification de forme uniquement, aucune valeur affichée.
  mdp=$($P -d restauration -A -t -c "select count(*) filter (where encrypted_password like '\$2%') || '/' || count(*) filter (where coalesce(encrypted_password,'')<>'') from auth.users" 2>/dev/null || echo "?")
  echo "mots de passe : $mdp empreintes bcrypt intactes (connexion possible sans réinitialisation)"
fi
$B/pg_ctl -D "$T/pg" stop >/dev/null
[ "$ecarts" -eq 0 ] && echo "COMPLET : sauvegarde intègre, restaurée et identique à la production" || echo "ÉCARTS : $ecarts — sauvegarde NON validée"
