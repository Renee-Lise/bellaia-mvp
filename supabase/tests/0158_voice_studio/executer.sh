#!/bin/sh
# 0158 — test isolé sur une base PostgreSQL 16 JETABLE (port 55458), jamais en production.
# Environnement : supabase/tests/0129_secret_stories/1_environnement_supabase_minimal.sql puis répliques de STRUCTURE de
# production relevées en lecture seule (/tmp/pgrep/*.sql, hors du dépôt public). 0158 ne dépend d'aucune migration en attente.
# 1) application de 0158 deux fois (idempotence) ; 2) retour arrière sur base vide : empreinte identique à l'état d'avant ;
# 3) réapplication ; 4) scénarios (comptes fictifs) ; 5) retour arrière AVEC données : données conservées, accès fermé,
#    isolation conservée ; 6) réapplication sur données conservées.
# Usage (utilisateur postgres) : RD=/tmp/pgrep sh executer.sh /tmp/pgdoc
set -e
T="$1"; D=$(cd "$(dirname "$0")" && pwd); R=$(cd "$D/../../.." && pwd); B=/usr/lib/postgresql/16/bin; M="$R/supabase/migrations"; TS="$R/supabase/tests"; CC="$TS/chaine_complete"
RD="${RD:-/tmp/pgrep}"
rm -rf "$T/pg"; mkdir -p "$T"; $B/initdb -D "$T/pg" -U postgres -A trust >/dev/null
[ -n "$KEEP" ] || trap '$B/pg_ctl -D "$T/pg" stop -m fast >/dev/null 2>&1 || true' EXIT
$B/pg_ctl -D "$T/pg" -o "-p 55458 -k $T -c listen_addresses=''" -l "$T/pg.log" start >/dev/null
export PGOPTIONS="-c client_min_messages=warning"; P="$B/psql -h $T -p 55458 -U postgres -X -q"
# Tables de production : la réplique des colonnes (ALTER … ADD COLUMN) suppose les tables présentes ; on les crée vides d'abord.
sed -n 's/^alter table \(public\.[a-z0-9_]*\) add column.*/create table if not exists \1 ();/p' "$RD/replique_colonnes.sql" | sort -u > "$T/tables.sql"
base() { db="$1"
  $P -c "create database $db" >/dev/null; $P -v ON_ERROR_STOP=1 -d $db -f "$TS/0129_secret_stories/1_environnement_supabase_minimal.sql" >/dev/null
  $P -d $db -f "$CC/socle_storage.sql" >/dev/null 2>&1 || true
  $P -d $db -f "$RD/replique_auth_storage.sql" >/dev/null 2>&1 || true
  $P -d $db -f "$T/tables.sql" >/dev/null 2>&1 || true
  for r in colonnes contraintes identites; do $P -d $db -f "$RD/replique_$r.sql" >/dev/null 2>&1 || true; done
  $P -d $db -f "$RD/replique_objets_production.sql" >/dev/null 2>&1 || true
  $P -d $db -f "$RD/replique_identites.sql" >/dev/null 2>&1 || true
  [ -f "$RD/replique_nettoyage.sql" ] && $P -d $db -f "$RD/replique_nettoyage.sql" >/dev/null 2>&1 || true
  c=$($P -d $db -A -t -c "select count(*) from information_schema.columns where table_name in ('histoires_tomes','bellaia_permissions','profiles')")
  f=$($P -d $db -A -t -c "select count(*) from pg_proc where proname in ('a_permission','is_fondatrice')")
  echo "  base $db : $c colonnes de production (histoires_tomes, bellaia_permissions, profiles), $f fonctions de droits de production"; }
EMP() { $P -d "$1" -A -t -F '|' -f "$CC/empreinte.sql"; }
echo "— base 1 : environnement minimal + réplique de production"
base essai
EMP essai > "$T/empreinte_avant.txt"
for i in 1 2; do $P -v ON_ERROR_STOP=1 -d essai -f "$M/0158_voice_studio.sql" >"$T/0158_$i.log" 2>&1 || { echo "  ÉCHEC 0158 (passage $i)"; grep ERROR "$T/0158_$i.log" | head -3; exit 1; }; done
echo "  OK  0158 appliquée deux fois (idempotence)"
EMP essai > "$T/empreinte_0158.txt"
echo "  objets ajoutés par 0158 : $(diff "$T/empreinte_avant.txt" "$T/empreinte_0158.txt" | grep -c '^>') ; objets retirés ou modifiés : $(diff "$T/empreinte_avant.txt" "$T/empreinte_0158.txt" | grep -c '^<') (strictement additive si 0)"
for i in 1 2; do $P -v ON_ERROR_STOP=1 -d essai -f "$M/rollback/0158_voice_studio_rollback.sql" >"$T/rb_vide_$i.log" 2>&1 || { echo "  ÉCHEC retour arrière (passage $i)"; grep ERROR "$T/rb_vide_$i.log" | head -3; exit 1; }; done
echo "  OK  retour arrière (base sans données), deux fois"
EMP essai > "$T/empreinte_apres.txt"
diff "$T/empreinte_avant.txt" "$T/empreinte_apres.txt" > "$T/diff.txt" && echo "  structure IDENTIQUE à l'état d'avant 0158 ($(wc -l < "$T/empreinte_avant.txt") objets comparés)" || { echo "  ÉCARTS : $(grep -c '^[<>]' "$T/diff.txt")"; grep '^[<>]' "$T/diff.txt" | cut -d'|' -f1,2 | head -20; }
$P -v ON_ERROR_STOP=1 -d essai -f "$M/0158_voice_studio.sql" >/dev/null 2>&1 && echo "  OK  réapplication après retour arrière"
echo "— base 2 : scénarios (comptes et entreprises fictifs)"
base scen
$P -v ON_ERROR_STOP=1 -d scen -f "$M/0158_voice_studio.sql" >/dev/null
(cd "$D" && $P -d scen -A -t -F ' | ' -f "$TS/0133_messagerie_securite/0_outils.sql" -f "$D/scenarios.sql" > "$T/scenarios.txt" 2>&1) || true
ok=$(grep -c '| t$' "$T/scenarios.txt" || true); tot=$(grep -c ' | ' "$T/scenarios.txt" || true); err=$(grep -c ERROR "$T/scenarios.txt" || true)
echo "  scénarios : $ok/$tot conformes, $err erreur(s)"; grep -E ' \| f$|ERROR' "$T/scenarios.txt" | head -10 | sed 's/^/      /'
echo "— retour arrière AVEC données (base 2)"
$P -d scen -f "$M/rollback/0158_voice_studio_rollback.sql" >"$T/rb_donnees.log" 2>&1 || true
ses=$($P -d scen -A -t -c "select count(*) from public.editorial_sessions_voix")
pol=$($P -d scen -A -t -c "select count(*) from pg_policies where tablename = 'editorial_sessions_voix' or policyname like 'voix_prive_%'")
droits=$($P -d scen -A -t -c "select count(*) from information_schema.role_table_grants where table_name = 'editorial_sessions_voix' and grantee in ('anon','authenticated')")
fic=$($P -d scen -A -t -c "select count(*) from storage.objects where bucket_id = 'voix-prive'")
cpt=$($P -d scen -A -t -c "select count(*) from storage.buckets where id = 'voix-prive' and public = false")
echo "  sessions conservées : $ses ; fichiers audio conservés : $fic ; compartiment privé conservé : $cpt ; politiques restantes : $pol ; droits anon/authenticated : $droits"
[ "$ses" -gt 0 ] && [ "$fic" -gt 0 ] && [ "$cpt" = 1 ] && [ "$pol" = 0 ] && [ "$droits" = 0 ] && echo "  OK  données conservées, accès fermé" || echo "  ÉCHEC retour arrière avec données"
$P -v ON_ERROR_STOP=1 -d scen -f "$M/0158_voice_studio.sql" >"$T/re.log" 2>&1 && echo "  OK  réapplication sur données conservées" || { echo "  ÉCHEC réapplication"; grep ERROR "$T/re.log" | head -3; }
