#!/bin/bash
# Base jetable PG locale : socle → 0108 (structures + fonction) → 0171 (fonction Guardian) → 0173 → scénarios → retour arrière → comparaison.
set -e
D=$(dirname "$0"); R=$D/../../migrations; PGB=${PGB:-/usr/lib/postgresql/16/bin}; SOCK=${SOCK:-/tmp/pg173}
rm -rf /tmp/pg173_data && mkdir -p $SOCK && $PGB/initdb -D /tmp/pg173_data -A trust -U postgres >/dev/null
$PGB/pg_ctl -D /tmp/pg173_data -o "-k $SOCK -p 5473 -c listen_addresses=''" -w -l /tmp/pg173.log start >/dev/null
P="$PGB/psql -h $SOCK -p 5473 -U postgres -v ON_ERROR_STOP=1 -q -d postgres"
trap '$PGB/pg_ctl -D /tmp/pg173_data -m fast stop >/dev/null' EXIT
$P -f $D/socle.sql
sed -n '/^create table if not exists public.bellaia_pieces/,/^revoke all on function public.bellaia_numeroter_piece/p' $R/0108_administratif_pieces.sql | $P
sed -n '/^create or replace function public.guardian_reference_surveillee/,/^\$\$;/p' $R/0171_guardian_blocage_serveur.sql | $P
AVANT=$($P -tAc "select md5(pg_get_functiondef('public.bellaia_numeroter_piece(uuid)'::regprocedure)) || md5(pg_get_functiondef('public.guardian_reference_surveillee(text)'::regprocedure))")
$P -f $R/0173_facturation_controles_serveur.sql
$P -f ${SCEN:-$D/scenarios.sql}
$P -f $R/rollback/0173_facturation_controles_serveur_rollback.sql
APRES=$($P -tAc "select md5(pg_get_functiondef('public.bellaia_numeroter_piece(uuid)'::regprocedure)) || md5(pg_get_functiondef('public.guardian_reference_surveillee(text)'::regprocedure))")
[ "$AVANT" = "$APRES" ] && echo "retour arrière : fonctions identiques à 0108 et 0171 ($APRES)" || { echo "retour arrière : ÉCART"; exit 1; }
