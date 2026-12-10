#!/bin/sh
# Migration 0129 (BSH Edit / Secret Stories) sur base PostgreSQL 16 JETABLE (utilisateur postgres) :
# environnement Supabase minimal → 0129 ×2 (idempotence) → jeu d'essai FICTIF → 100 scénarios de droits par profil →
# retour arrière (structure identique à l'état initial, profils intacts) → réapplication (structure identique).
set -e
D=/var/lib/postgresql/pgss; R=$(cd "$(dirname "$0")/../../.." && pwd); K="$R/supabase/tests/0129_secret_stories"; B=/usr/lib/postgresql/16/bin; M="$R/supabase/migrations"
rm -rf "$D/pg"; mkdir -p "$D"; $B/initdb -D "$D/pg" -U postgres -A trust >/dev/null
trap '$B/pg_ctl -D "$D/pg" stop -m fast >/dev/null 2>&1 || true' EXIT
$B/pg_ctl -D "$D/pg" -o "-p 55432 -k $D -c listen_addresses=''" -l "$D/pg.log" start >/dev/null
export PGOPTIONS="-c client_min_messages=warning"; P="$B/psql -h $D -p 55432 -U postgres -X -q -v ON_ERROR_STOP=1"
$P -c 'create database t' >/dev/null
$P -d t -f "$K/1_environnement_supabase_minimal.sql" >/dev/null
EMP="$P -d t -A -t -F | -f $R/supabase/tests/chaine_complete/empreinte.sql"
PROF="$P -d t -A -t -c \"select md5(coalesce(string_agg(row(id, prenom, role)::text, ',' order by id), '')) from public.profiles\""
$EMP > "$D/e_avant.txt"
echo "— application de 0129 (deux fois)"; $P -d t -f "$M/0129_bsh_secret_stories.sql" >/dev/null; $P -d t -f "$M/0129_bsh_secret_stories.sql" >/dev/null; echo "  OK (idempotente)"
$EMP > "$D/e_apres.txt"; echo "  objets ajoutés : $(diff "$D/e_avant.txt" "$D/e_apres.txt" | grep -c '^>')"
$P -d t -f "$K/2_jeu_essai_fictif.sql" >/dev/null
echo "— scénarios de droits par profil"; PATH=$B:$PATH python3 "$K/3_tests_profils.py" | tail -1
p0=$(eval $PROF)
echo "— retour arrière (outils du banc d'essai retirés d'abord : t_erreur, t_nb)"; $P -d t -c "drop function if exists public.t_erreur(text), public.t_nb(text); delete from storage.objects where bucket_id = 'secret-stories-prive'" >/dev/null; $P -d t -f "$M/rollback/0129_bsh_secret_stories_rollback.sql" >/dev/null; $EMP > "$D/e_retour.txt"
if diff -q "$D/e_avant.txt" "$D/e_retour.txt" >/dev/null; then echo "  structure identique à l'état initial : OUI"; else echo "  structure identique : NON"; diff "$D/e_avant.txt" "$D/e_retour.txt" | head -20; exit 1; fi
p1=$(eval $PROF); [ "$p0" = "$p1" ] && echo "  profils conservés à l'identique : OUI" || { echo "  profils modifiés : NON CONFORME"; exit 1; }
echo "— réapplication"; $P -d t -f "$M/0129_bsh_secret_stories.sql" >/dev/null; $EMP > "$D/e_reappl.txt"
diff -q "$D/e_apres.txt" "$D/e_reappl.txt" >/dev/null && echo "  structure identique à la première application : OUI" || { echo "  structure différente : NON CONFORME"; diff "$D/e_apres.txt" "$D/e_reappl.txt" | head; exit 1; }
echo "TERMINÉ"
