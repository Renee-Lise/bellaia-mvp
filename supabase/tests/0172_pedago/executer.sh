#!/bin/sh
# Test de 0172 dans une base PostgreSQL 16 jetable : application, import (2 fois : idempotence), scénarios d'accès,
# retour arrière, réapplication. Usage (utilisateur postgres) : sh executer.sh <dossier temporaire> <import.sql>
set -e
T="$1"; IMPORT="$2"; D=$(cd "$(dirname "$0")" && pwd); M="$D/../../migrations"; B=/usr/lib/postgresql/16/bin
rm -rf "$T/pg"; mkdir -p "$T"; $B/initdb -D "$T/pg" -U postgres -A trust >/dev/null
trap '$B/pg_ctl -D "$T/pg" stop -m fast >/dev/null 2>&1 || true' EXIT
$B/pg_ctl -D "$T/pg" -o "-p 55452 -k $T -c listen_addresses=''" -l "$T/pg.log" start >/dev/null
P="$B/psql -h $T -p 55452 -U postgres -X -q -v ON_ERROR_STOP=1"
$P -c "create database essai" && P="$P -d essai"
$P -f "$D/socle_supabase.sql"
$P -f "$M/0172_pedago_cahiers.sql"; echo "0172 appliquée"
$P -f "$IMPORT"; $P -f "$IMPORT"; echo "import exécuté deux fois"
$P -At -c "select count(*) from public.pedago_fiches" | sed 's/^/fiches après 2 imports : /'
$P -At -F ' | ' -f "$D/scenarios.sql"
$P -f "$M/rollback/0172_pedago_cahiers_rollback.sql"
$P -At -c "select count(*) from pg_tables where tablename like 'pedago_%'" | sed 's/^/tables restantes après retour arrière : /'
$P -f "$M/0172_pedago_cahiers.sql"; $P -f "$IMPORT"; $P -At -c "select count(*) from public.pedago_fiches" | sed 's/^/réapplication + import : fiches = /'
