#!/bin/sh
# 0161 (Bellaïa Loyalty) sur base PostgreSQL 16 JETABLE : environnement minimal → 0161 ×2 (idempotence) → scénarios → retour arrière (structure identique) → réapplication.
set -e
B=/usr/lib/postgresql/16/bin; D=/var/tmp/pg0161; R=$(cd "$(dirname "$0")/../../.." && pwd); M="$R/supabase/migrations"
rm -rf $D; mkdir -p $D; chmod 777 $D
su postgres -c "$B/initdb -D $D/pg -U postgres -A trust >/dev/null"
su postgres -c "$B/pg_ctl -D $D/pg -o \"-p 55434 -k $D -c listen_addresses=''\" -l $D/pg.log start >/dev/null"
trap "su postgres -c '$B/pg_ctl -D $D/pg stop -m fast' >/dev/null 2>&1" EXIT
P="psql -h $D -p 55434 -U postgres -X -q"; export PGOPTIONS="-c client_min_messages=notice"
$P -c 'create database t' >/dev/null
$P -d t -v ON_ERROR_STOP=1 -f "$R/supabase/tests/0129_secret_stories/1_environnement_supabase_minimal.sql" >/dev/null
EMP="$P -d t -A -t -F | -f $R/supabase/tests/chaine_complete/empreinte.sql"
$EMP > $D/avant.txt
$P -d t -v ON_ERROR_STOP=1 -f "$M/0161_bellaia_loyalty.sql" >/dev/null 2>&1; $P -d t -v ON_ERROR_STOP=1 -f "$M/0161_bellaia_loyalty.sql" >/dev/null 2>&1 && echo "0161 appliquée deux fois : OK (idempotente)"
$EMP > $D/apres.txt
$P -d t -f "$R/supabase/tests/0161_loyalty/scenarios.sql" 2>&1 | grep -oE "(OK|ÉCHEC) +.*" | tee $D/res.txt
echo "SCÉNARIOS : $(grep -c '^OK' $D/res.txt)/$(wc -l < $D/res.txt)"
$P -d t -c "revoke all on all tables in schema public from authenticated" >/dev/null
$P -d t -v ON_ERROR_STOP=1 -f "$M/rollback/0161_bellaia_loyalty_rollback.sql" >/dev/null
$EMP > $D/retour.txt; diff -q $D/avant.txt $D/retour.txt >/dev/null && echo "Retour arrière : structure identique à l'état initial : OUI" || { echo "Retour arrière : NON"; diff $D/avant.txt $D/retour.txt | head; }
$P -d t -v ON_ERROR_STOP=1 -f "$M/0161_bellaia_loyalty.sql" >/dev/null 2>&1; $EMP > $D/reappl.txt
diff -q $D/apres.txt $D/reappl.txt >/dev/null && echo "Réapplication : structure identique : OUI" || echo "Réapplication : NON"
