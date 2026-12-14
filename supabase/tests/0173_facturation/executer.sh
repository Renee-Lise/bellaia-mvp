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
$P -f $R/0173_facturation_controles_serveur.sql
$P -f $R/0173_facturation_controles_serveur.sql   # réexécution : idempotente
$P -f ${SCEN:-$D/scenarios.sql}
avant=$($P -tAc "select coalesce(max(dernier),0) from bellaia_compteurs where prefixe='FAC'")
res=$(bash $D/concurrence.sh "$P")
echo "concurrence (20 appels simultanés sur 10 factures) : numéros distincts=${res% *} ; compteur ${avant} -> ${res#* } (attendu +10)"
$P -f $R/rollback/0173_facturation_controles_serveur_rollback.sql
$P -tAc "set bellaia.fondatrice='on'; insert into bellaia_pieces (id, type, bu, destinataire, lignes, champs) values ('00000000-0000-0000-0000-0000000002aa', 'facture', 'GENERAL', '{\"nom\":\"C\"}', '[]', '{}'); select 'retour arrière : contrôles métier retirés -> ' || bellaia_numeroter_piece('00000000-0000-0000-0000-0000000002aa');" | tail -1
$P -tAc "select 'retour arrière : garde du numéro conservée -> ' || case when (select count(*) from pg_trigger where tgname='bellaia_pieces_garde_numero') = 1 then 'oui' else 'NON' end || ' ; Guardian Pussycat conservé -> ' || case when guardian_reference_surveillee('Miel Pussycat') is not null then 'oui' else 'NON' end"
r=$($PGB/psql -h $SOCK -p 5473 -U postgres -q -d postgres -tAc "update bellaia_pieces set numero='FAC-2026-0900' where numero is null and type='facture'" 2>&1 || true)
echo "retour arrière : écriture directe du numéro -> ${r}"
$P -f $R/0173_facturation_controles_serveur.sql && echo "réapplication après retour arrière : OK"
