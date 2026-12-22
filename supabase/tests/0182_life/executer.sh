#!/bin/sh
# Test 0182 (Bellaïa Life) sur PG16 jetable. Usage (utilisateur postgres) : sh executer.sh <dossier_temp>
set -e
T="$1"; D=$(cd "$(dirname "$0")" && pwd); M="$D/../../migrations"; B=/usr/lib/postgresql/16/bin
rm -rf "$T/pg"; mkdir -p "$T"; $B/initdb -D "$T/pg" -U postgres -A trust >/dev/null
trap '$B/pg_ctl -D "$T/pg" stop -m fast >/dev/null 2>&1 || true' EXIT
$B/pg_ctl -D "$T/pg" -o "-p 55482 -k $T -c listen_addresses=''" -l "$T/pg.log" start >/dev/null
export PGOPTIONS="-c client_min_messages=warning"; P="$B/psql -h $T -p 55482 -U postgres -X -q -t -A"
$P -c 'create database essai' >/dev/null; P="$P -d essai"
$P -v ON_ERROR_STOP=1 -f "$D/environnement.sql" >/dev/null
ok=0; ko=0; t(){ if [ "$2" = "1" ]; then ok=$((ok+1)); echo "OK  $1"; else ko=$((ko+1)); echo "KO  $1 [$3]"; fi; }
F=00000000-0000-0000-0000-0000000000f1; A=00000000-0000-0000-0000-0000000000a2; F3=00000000-0000-0000-0000-0000000000f3
en(){ u="$1"; r="$2"; shift 2; $P -c "set role $r; select set_config('request.jwt.claims', '{\"sub\":\"$u\",\"role\":\"$r\"}', false);" -c "$*" 2>&1 | grep -v "^CONTEXT" | tail -1 || true; }
$P -v ON_ERROR_STOP=1 -f "$M/0182_life.sql" >/dev/null; $P -v ON_ERROR_STOP=1 -f "$M/0182_life.sql" >/dev/null; t "1 appliquée deux fois (idempotence)" 1
o=$(en $F authenticated "insert into life_elements (espace, titre, donnees) values ('courses', 'Riz', '{\"rayon\":\"Épicerie\"}') returning espace"); [ "$o" = "courses" ] && v=1 || v=0; t "2 fondatrice : ajout" $v "$o"
o=$(en $F authenticated "select count(*) from life_elements"); [ "$o" = "1" ] && v=1 || v=0; t "3 fondatrice : lit sa ligne" $v "$o"
o=$(en $A authenticated "select count(*) from life_elements"); [ "$o" = "0" ] && v=1 || v=0; t "4 assistante : ne voit rien" $v "$o"
o=$(en $A authenticated "insert into life_elements (espace, titre) values ('courses', 'x')"); case "$o" in *"row-level security"*) v=1;; *) v=0;; esac; t "5 assistante : écriture refusée" $v "$o"
o=$(en $F3 authenticated "select count(*) from life_elements"); [ "$o" = "0" ] && v=1 || v=0; t "6 autre compte fondatrice : ne voit pas les lignes d'autrui" $v "$o"
o=$(en $F3 authenticated "update life_elements set titre = 'pirate'"); case "$o" in *"UPDATE 0"*|"") v=1;; *) v=0;; esac
n=$($P -c "select count(*) from life_elements where titre = 'pirate'"); [ "$n" = "0" ] && v=1 || v=0; t "7 autre compte : modification sans effet" $v "$n"
o=$(en "" anon "select count(*) from life_elements"); case "$o" in *"permission denied"*) v=1;; *) v=0;; esac; t "8 anonyme : accès refusé" $v "$o"
o=$(en $F authenticated "insert into life_elements (proprietaire, espace, titre) values ('$F3', 'courses', 'usurpation')"); case "$o" in *"row-level security"*) v=1;; *) v=0;; esac; t "9 insertion au nom d'autrui refusée" $v "$o"
o=$(en $F authenticated "update life_elements set proprietaire = '$F3'"); case "$o" in *"row-level security"*|*"non modifiable"*) v=1;; *) v=0;; esac; t "10 changement de propriétaire refusé" $v "$o"
o=$(en $F authenticated "insert into life_elements (espace, titre) values ('compta_pro', 'x')"); case "$o" in *"check constraint"*) v=1;; *) v=0;; esac; t "11 espace inconnu refusé (aucun mélange avec le professionnel)" $v "$o"
o=$(en $F authenticated "insert into life_elements (espace, titre) values ('courses', '   ')"); case "$o" in *"check constraint"*) v=1;; *) v=0;; esac; t "12 titre vide refusé" $v "$o"
o=$(en $F authenticated "insert into life_elements (espace, titre, donnees) values ('courses', 'x', '[1]')"); case "$o" in *"check constraint"*) v=1;; *) v=0;; esac; t "13 données non objet refusées" $v "$o"
$P -c "update profiles set role = 'assistante' where id = '$F'" >/dev/null
o=$(en $F authenticated "select count(*) from life_elements"); [ "$o" = "0" ] && v=1 || v=0; t "14 rôle retiré : plus aucun accès" $v "$o"
$P -c "update profiles set role = 'fondatrice' where id = '$F'" >/dev/null
o=$(en $F authenticated "update life_elements set statut = 'fait' returning (modifie_le >= cree_le)"); [ "$o" = "t" ] && v=1 || v=0; t "15 modification datée" $v "$o"
$P -v ON_ERROR_STOP=1 -f "$M/rollback/0182_life_rollback.sql" >/dev/null
v=$($P -c "select (to_regclass('public.life_elements') is null and not exists (select 1 from pg_proc where proname = 'life_elements_garde'))::int"); t "16 retour arrière : rien ne subsiste" $v
$P -v ON_ERROR_STOP=1 -f "$M/0182_life.sql" >/dev/null; t "17 réapplication sans erreur" 1
echo "0182 : $ok OK, $ko KO"; [ $ko -eq 0 ]
