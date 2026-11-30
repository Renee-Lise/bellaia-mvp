#!/bin/sh
# Réversibilité de 0150 sur réplique de production : retour standard (20 objets conservés), retour complet (0 écart), garde anti-perte.
# Usage (utilisateur postgres) : REPLIQUE=/chemin/replique_tables_production.sql sh reversibilite.sh /tmp/pgrev150
set -e
T="${1:-/tmp/pgrev150}"; R=$(cd "$(dirname "$0")/../../.." && pwd); B=/usr/lib/postgresql/16/bin; RD="$(dirname "${REPLIQUE:-/tmp/pgrep/replique_tables_production.sql}")"
rm -rf $T; mkdir -p $T; $B/initdb -D $T/pg -U postgres -A trust >/dev/null
trap "$B/pg_ctl -D $T/pg stop -m fast >/dev/null 2>&1 || true" EXIT
$B/pg_ctl -D $T/pg -o "-p 55452 -k $T -c listen_addresses=''" -l $T/pg.log start >/dev/null
P="$B/psql -h $T -p 55452 -U postgres -X -q -d postgres"
$P -f $R/supabase/tests/0129_secret_stories/1_environnement_supabase_minimal.sql >/dev/null 2>&1 || true
for f in replique_auth_storage.sql replique_tables_production.sql replique_colonnes.sql replique_contraintes.sql replique_identites.sql replique_objets_production.sql replique_identites.sql replique_nettoyage.sql; do $P -f $RD/$f >/dev/null 2>&1 || true; done
$P -c "insert into public.bellaia_actions (cle, titre, statut) values ('t1','Essai', 'a_faire')" >/dev/null 2>&1 || echo "(insertion d'essai impossible)"
D="$B/pg_dump -h $T -p 55452 -U postgres -s --no-owner postgres"
$D > $T/avant.sql
$P -v ON_ERROR_STOP=1 -f $R/supabase/migrations/0150_centre_missions.sql >/dev/null && echo "0150 appliquée"
$P -v ON_ERROR_STOP=1 -f $R/supabase/migrations/rollback/0150_centre_missions_rollback.sql >/dev/null && echo "retour arrière appliqué"
$D > $T/apres.sql
diff $T/avant.sql $T/apres.sql > $T/diff.txt || true
echo "lignes de différence : $(grep -c '^[<>]' $T/diff.txt)"
$P -v ON_ERROR_STOP=1 -f $R/supabase/migrations/0150_centre_missions.sql >/dev/null && echo "réapplication après retour arrière : OK"
$P -At -c "select identifiant, statut, etape_livraison, avancement from public.bellaia_actions where cle='t1'"
echo "— retour arrière standard puis complet, sur données vierges"
$P -v ON_ERROR_STOP=1 -f $R/supabase/migrations/rollback/0150_centre_missions_rollback.sql >/dev/null
$P -v ON_ERROR_STOP=1 -f $R/supabase/migrations/rollback/0150_centre_missions_rollback_complet.sql >/dev/null && echo "retour arrière complet appliqué"
$D > $T/apres_complet.sql
echo "différences restantes après retour complet : $(diff $T/avant.sql $T/apres_complet.sql | grep '^[<>]' | grep -vc restrict)"
echo "— garde : donnée saisie → refus"
$P -v ON_ERROR_STOP=1 -f $R/supabase/migrations/0150_centre_missions.sql >/dev/null
$P -c "update public.bellaia_actions set pole = 'FOOD' where cle = 't1'" >/dev/null
$P -v ON_ERROR_STOP=1 -f $R/supabase/migrations/rollback/0150_centre_missions_rollback.sql >/dev/null
if $P -v ON_ERROR_STOP=1 -f $R/supabase/migrations/rollback/0150_centre_missions_rollback_complet.sql >/dev/null 2>$T/refus.txt; then echo "ÉCHEC : retour complet accepté malgré une donnée saisie"; else echo "refus correct : $(grep -o 'Retour arrière complet refusé' $T/refus.txt)"; fi
echo "donnée conservée : $($P -At -c "select pole from public.bellaia_actions where cle='t1'")"
