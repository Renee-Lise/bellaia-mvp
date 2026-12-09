#!/bin/sh
# Migration 0159 (atelier pédagogique) sur base PostgreSQL 16 JETABLE : application ×2 (idempotence), scénarios de droits,
# retour arrière (structure identique à l'état initial, données existantes conservées), réapplication (structure identique).
# Usage (utilisateur postgres) : sh executer.sh /tmp/pg0159
set -e
T="$1"; D=$(cd "$(dirname "$0")" && pwd); R=$(cd "$D/../../.." && pwd); B=/usr/lib/postgresql/16/bin; M="$R/supabase/migrations"
rm -rf "$T/pg"; mkdir -p "$T"; $B/initdb -D "$T/pg" -U postgres -A trust >/dev/null
trap '$B/pg_ctl -D "$T/pg" stop -m fast >/dev/null 2>&1 || true' EXIT
$B/pg_ctl -D "$T/pg" -o "-p 55459 -k $T -c listen_addresses=''" -l "$T/pg.log" start >/dev/null
export PGOPTIONS="-c client_min_messages=warning"; P="$B/psql -h $T -p 55459 -U postgres -X -q -v ON_ERROR_STOP=1"
$P -c 'create database essai' >/dev/null
$P -d essai -f "$R/supabase/tests/0129_secret_stories/1_environnement_supabase_minimal.sql" >/dev/null
$P -d essai -f "$R/supabase/tests/0130_editions_pedagogiques/1_tables_existantes.sql" >/dev/null
$P -d essai -f "$R/supabase/tests/chaine_complete/socle_storage.sql" >/dev/null
$P -d essai -f "$D/environnement.sql" >/dev/null
EMP="$P -d essai -A -t -F | -f $R/supabase/tests/chaine_complete/empreinte.sql"
DONNEES="$P -d essai -A -t -c \"select md5(string_agg(row(r.id, r.collection, r.identifiant, r.type, r.publication, r.sha256)::text, ',' order by r.id)) from public.editions_ressources r\""
$EMP > "$T/e_avant.txt"; d0=$(eval $DONNEES)
echo "— application de 0159 (deux fois)"; $P -d essai -f "$M/0159_atelier_pedagogique.sql" >/dev/null; $P -d essai -f "$M/0159_atelier_pedagogique.sql" >/dev/null; echo "  OK (idempotente)"
$EMP > "$T/e_apres.txt"; echo "  objets ajoutés ou modifiés : $(diff "$T/e_avant.txt" "$T/e_apres.txt" | grep -c '^>')"
echo "— scénarios de droits"; $P -d essai -A -t -f "$D/scenarios.sql"
echo "— retour arrière"; $P -d essai -f "$M/rollback/0159_atelier_pedagogique_rollback.sql" >/dev/null; $EMP > "$T/e_retour.txt"
if diff -q "$T/e_avant.txt" "$T/e_retour.txt" >/dev/null; then echo "  structure identique à l'état initial : OUI"; else echo "  structure identique à l'état initial : NON"; diff "$T/e_avant.txt" "$T/e_retour.txt" | head -20; exit 1; fi
d1=$(eval $DONNEES); [ "$d0" = "$d1" ] && echo "  ressources existantes conservées à l'identique : OUI ($d1)" || { echo "  ressources existantes modifiées : NON CONFORME"; exit 1; }
echo "— réapplication"; $P -d essai -f "$M/0159_atelier_pedagogique.sql" >/dev/null; $EMP > "$T/e_reappl.txt"
diff -q "$T/e_apres.txt" "$T/e_reappl.txt" >/dev/null && echo "  structure identique à la première application : OUI" || { echo "  structure différente : NON CONFORME"; diff "$T/e_apres.txt" "$T/e_reappl.txt" | head; exit 1; }
echo "— retour arrière avec un fichier présent dans le compartiment (le compartiment et le fichier doivent rester)"
$P -d essai -c "insert into storage.objects (bucket_id, name) values ('editions-pedago', 'x/garde.pdf')" >/dev/null
$P -d essai -f "$M/rollback/0159_atelier_pedagogique_rollback.sql" >/dev/null
echo "  compartiment conservé : $($P -d essai -A -t -c "select count(*) from storage.buckets where id = 'editions-pedago'") ; fichier conservé : $($P -d essai -A -t -c "select count(*) from storage.objects where name = 'x/garde.pdf'")"
echo "TERMINÉ"
