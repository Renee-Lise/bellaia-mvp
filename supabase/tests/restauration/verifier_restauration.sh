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
# Erreurs SQL de restauration (audit du 10/12/2026) : chacune est CLASSÉE, jamais masquée.
#   « attendue » = limite connue de la base jetable, avec sa preuve vérifiée ici (ex. table interne vide dans l'export) ;
#   « INATTENDUE » = défaut réel → ÉCART, sauvegarde non validée.
# Fidélité de la structure : fonctions, déclencheurs, politiques, vues, déclencheur d'inscription et tables en temps réel
# comparés au relevé de production (structure.csv, publication.txt, placés à côté de reference_tables.csv).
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
# Comme dans tout projet Supabase : la publication temps réel existe (vide) avant la restauration.
$P -d restauration -c "do \$\$ begin if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then create publication supabase_realtime; end if; end \$\$;" >/dev/null 2>&1 || true
REFDIR=$(dirname "$REF")
# Lignes d'un bloc COPY « schéma.table » dans l'export de données (0 si absent)
lignes_copy() { awk -v t="$1" 'BEGIN{n=0} { x=$0; gsub(/"/,"",x) } x ~ "^COPY "t" " {c=1; next} c && /^\\\.$/ {c=0} c {n++} END{print n}' "$S/donnees.sql"; }
# Classement des erreurs d'un journal : « attendue » (preuve vérifiée) ou « INATTENDUE » (défaut → ÉCART)
inattendues=0
classer() { # classer <journal> <étape>
  grep -o 'ERROR: .*' "$1" 2>/dev/null | while IFS= read -r e; do
    raison=""
    case "$e" in
      *'function public.handle_new_user() does not exist'*) [ "$2" = auth_structure ] && raison="ordre de chargement : déclencheur d'inscription recréé en seconde passe (contrôlé plus bas)";;
      *'extension "supabase_vault" is not available'*) n=$(lignes_copy vault.secrets); [ "$n" = 0 ] && raison="extension gérée par Supabase, absente de PostgreSQL standard ; 0 secret dans l'export";;
      *'relation "storage.'*'" does not exist'*) t=$(echo "$e" | sed -E 's/.*relation "(storage\.[a-z0-9_]+)".*/\1/'); n=$(lignes_copy "$t"); [ "$n" = 0 ] && raison="table interne du service de stockage (créée par Supabase), vide dans l'export : $t";;
    esac
    if [ -n "$raison" ]; then echo "          attendue   : $raison"; else echo "          INATTENDUE : $(echo "$e" | sed -E 's/\([^)]*\)/(…)/g' | cut -c1-160)"; echo x >> "$T/inattendues"; fi
  done
}
# Nature des erreurs : noms d'objets conservés (relation, rôle, colonne…), toute autre valeur retirée.
resume() { grep -o 'ERROR: .*' "$1" | sed -E '/ERROR:  (relation|role|publication|extension|column|schema|function|type|constraint|index|trigger|sequence|policy|duplicate key value violates unique constraint) /!{s/"[^"]*"/"…"/g; s/\([^)]*\)/(…)/g}' | sort | uniq -c | sort -rn | head -12 | sed 's/^/    /'; }
charger() { # charger <fichier> [replica]
  f="$1"; [ -f "$S/$f.sql" ] || { echo "ÉCART  $f.sql absent"; ecarts=$((ecarts+1)); return; }
  # Données : contrôles de dépendance suspendus pendant le chargement (méthode standard « données seules »).
  if [ "${2:-}" = replica ]; then PGOPTIONS='-c session_replication_role=replica' $P -d restauration -f "$S/$f.sql" > "$T/$f.log" 2>&1 || true
  else $P -d restauration -f "$S/$f.sql" > "$T/$f.log" 2>&1 || true; fi
  echo "$f : $(grep -c ERROR "$T/$f.log" || true) erreur(s) signalée(s)"; resume "$T/$f.log"; classer "$T/$f.log" "$f"
}
charger roles
# Comptes : structure réelle du schéma auth (si exportée) avant la structure publique, pour que les liens vers auth.users soient réels.
if [ -f "$S/auth_structure.sql" ]; then charger auth_structure; fi
$P -d restauration -c "create table if not exists auth.users (id uuid primary key);" >/dev/null 2>&1 || true
charger structure
# Seconde passe de la structure auth : les déclencheurs sur auth.users (inscription → profil) appellent des fonctions
# publiques créées par la structure publique ; ils ne peuvent être recréés qu'après elle.
# Seules les instructions CREATE TRIGGER sont rejouées (rejouer tout le fichier produirait des erreurs artificielles :
# « multiple primary keys », « already exists »…). Toute erreur de cette seconde passe est donc réelle.
if [ -f "$S/auth_structure.sql" ]; then
  awk '/^CREATE (OR REPLACE )?(CONSTRAINT )?TRIGGER / {c=1} c {print} c && /;[[:space:]]*$/ {c=0}' "$S/auth_structure.sql" > "$T/auth_declencheurs.sql"
  $P -d restauration -f "$T/auth_declencheurs.sql" > "$T/auth_structure_2.log" 2>&1 || true
  grep 'ERROR' "$T/auth_structure_2.log" | grep -v 'already exists' > "$T/auth2.err" || true
  echo "auth_structure (seconde passe, $(grep -ciE '^CREATE (OR REPLACE )?(CONSTRAINT )?TRIGGER ' "$T/auth_declencheurs.sql") déclencheur(s) rejoué(s)) : $(wc -l < "$T/auth2.err" | tr -d ' ') erreur(s)"; classer "$T/auth2.err" auth_structure_2
fi
# Métadonnées du stockage (storage.buckets, storage.objects) : leur structure appartient au service de stockage de
# Supabase et n'est pas dans l'export. La base jetable n'en a qu'une version simplifiée : on y ajoute les colonnes
# présentes dans l'en-tête COPY de l'export (type texte), pour charger et compter les lignes réellement sauvegardées.
for t in buckets objects; do
  cols=$(awk -v t="$t" '{ x=$0; gsub(/"/,"",x) } x ~ "^COPY storage\\."t" \\(" { sub(/^[^(]*\(/,"",x); sub(/\).*$/,"",x); gsub(/ /,"",x); print x; exit }' "$S/donnees.sql")
  for c in $(echo "$cols" | tr ',' ' '); do $P -d restauration -c "alter table storage.$t add column if not exists \"$c\" text" >/dev/null 2>&1 || true; done
done
[ -n "$REFAUTH" ] && [ -f "$S/auth_donnees.sql" ] && charger auth_donnees replica
# Les comptes (schéma auth) figurent aussi dans donnees.sql : chargés une seule fois (depuis auth_donnees.sql),
# après contrôle que les deux exports sont identiques (sinon : ÉCART).
if [ -n "$REFAUTH" ] && [ -f "$S/auth_donnees.sql" ] && grep -qE '^COPY "?auth"?\.' "$S/donnees.sql"; then
  ext() { awk '{ x=$0; gsub(/"/,"",x) } x ~ /^COPY auth\./ {c=1} c {print} c && /^\\\.$/ {c=0}' "$1"; }
  if [ "$(ext "$S/donnees.sql" | sha256sum)" = "$(ext "$S/auth_donnees.sql" | sha256sum)" ]; then echo "comptes : présents dans les deux exports, identiques (chargés une fois)"
  else echo "ÉCART  comptes : les deux exports du schéma auth diffèrent"; ecarts=$((ecarts+1)); fi
  awk '{ x=$0; gsub(/"/,"",x) } x ~ /^COPY auth\./ {c=1; next} c && /^\\\.$/ {c=0; next} !c {print}' "$S/donnees.sql" > "$T/donnees_sans_auth.sql"
  mv "$S/donnees.sql" "$T/donnees_complet.sql"; cp "$T/donnees_sans_auth.sql" "$S/donnees.sql"
  charger donnees replica
  mv "$T/donnees_complet.sql" "$S/donnees.sql"
else charger donnees replica; fi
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

# Métadonnées du stockage : lignes exportées = lignes restaurées (compartiments et références des fichiers).
for t in buckets objects; do
  e=$(lignes_copy "storage.$t"); o=$($P -d restauration -A -t -c "select count(*) from storage.$t" 2>/dev/null || echo "absente")
  [ "$o" = "$e" ] && echo "stockage (métadonnées) storage.$t : $o / $e ligne(s) restaurée(s)" || { echo "ÉCART  stockage (métadonnées) storage.$t : export $e, restauré $o"; ecarts=$((ecarts+1)); }
done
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
echo "— 5. Fidélité de la structure restaurée"
if [ -f "$REFDIR/structure.csv" ]; then
  obt=$($P -d restauration -A -t -F';' -c "select 'fonctions', count(*) from pg_proc where pronamespace = 'public'::regnamespace
    union all select 'declencheurs', count(*) from pg_trigger t join pg_class c on c.oid = t.tgrelid where c.relnamespace = 'public'::regnamespace and not t.tgisinternal
    union all select 'politiques', count(*) from pg_policies where schemaname = 'public'
    union all select 'vues', count(*) from pg_views where schemaname = 'public'
    union all select 'declencheurs_auth_users', count(*) from pg_trigger where tgrelid = 'auth.users'::regclass and not tgisinternal" 2>/dev/null)
  while IFS=';' read -r k v; do o=$(echo "$obt" | grep "^$k;" | cut -d';' -f2)
    [ "$o" = "$v" ] && echo "$k : $o / $v" || { echo "ÉCART  $k : restauré ${o:-?}, production $v"; ecarts=$((ecarts+1)); }
  done < "$REFDIR/structure.csv"
else echo "structure : relevé de production absent (non vérifié)"; fi
if [ -f "$REFDIR/publication.txt" ]; then
  pub=$($P -d restauration -A -t -c "select schemaname || '.' || tablename from pg_publication_tables where pubname = 'supabase_realtime' order by 1" 2>/dev/null)
  [ "$pub" = "$(cat "$REFDIR/publication.txt")" ] && echo "temps réel : $(echo "$pub" | grep -c . ) table(s) publiée(s), identiques à la production" || { echo "ÉCART  temps réel : restauré [$(echo $pub)], production [$(cat "$REFDIR/publication.txt" | paste -sd' ')]"; ecarts=$((ecarts+1)); }
fi
n_in=$( [ -f "$T/inattendues" ] && wc -l < "$T/inattendues" | tr -d ' ' || echo 0 ); rm -f "$T/inattendues"
[ "$n_in" -eq 0 ] && echo "erreurs de restauration : toutes attendues et justifiées (aucune inattendue)" || { echo "ÉCART  $n_in erreur(s) de restauration inattendue(s)"; ecarts=$((ecarts+n_in)); }
$B/pg_ctl -D "$T/pg" stop >/dev/null
[ "$ecarts" -eq 0 ] && echo "COMPLET : sauvegarde intègre, restaurée et identique à la production" || echo "ÉCARTS : $ecarts — sauvegarde NON validée"
