#!/bin/sh
# 0153 + fonction « fondatrice_pole » d'Elsa limitée à Vil'Dor — base PostgreSQL 16 JETABLE (port 55451, jamais 55449),
# par-dessus la chaîne complète des migrations en attente (ORDRE de chaine_complete/executer.sh, qui inclut 0151) et la réplique
# de structure de production. 1) 0153 deux fois (idempotence) ; 2) retour arrière sur base vide : empreinte identique ;
# 3) scénarios : script d'attribution PRÉPARÉ exécuté sur des comptes fictifs, puis 0153 et non-escalade ; 4) script de retrait :
# révocation effective et tracée ; 5) retour arrière AVEC données : tables conservées, accès fermé ; 6) réapplication.
# Usage (utilisateur postgres) : REPLIQUE=/tmp/pgrep/replique_tables_production.sql sh executer.sh /tmp/pgvildor
set -e
T="$1"; D=$(cd "$(dirname "$0")" && pwd); R=$(cd "$D/../../.." && pwd); B=/usr/lib/postgresql/16/bin; M="$R/supabase/migrations"; TS="$R/supabase/tests"; CC="$TS/chaine_complete"
DOS="$R/supabase/dossiers/vildor"; E=00000000-0000-0000-0000-00000000e15a; C1=00000000-0000-0000-0000-0000000000c1
rm -rf "$T/pg"; mkdir -p "$T"; $B/initdb -D "$T/pg" -U postgres -A trust >/dev/null
[ -n "$KEEP" ] || trap '$B/pg_ctl -D "$T/pg" stop -m fast >/dev/null 2>&1 || true' EXIT
$B/pg_ctl -D "$T/pg" -o "-p 55451 -k $T -c listen_addresses=''" -l "$T/pg.log" start >/dev/null
export PGOPTIONS="-c client_min_messages=warning"; P="$B/psql -h $T -p 55451 -U postgres -X -q"
ORDRE=$(sed -n 's/^ORDRE="\(.*\)"$/\1/p' "$CC/executer.sh")
case " $ORDRE " in *" 0151_atelier_entreprise "*) ;; *) ORDRE="$ORDRE 0151_atelier_entreprise";; esac
RD="$(dirname "$REPLIQUE")"
base() { db="$1"; envs="$2"
  $P -c "create database $db" >/dev/null; $P -v ON_ERROR_STOP=1 -d $db -f "$TS/0129_secret_stories/1_environnement_supabase_minimal.sql" >/dev/null
  $P -d $db -f "$CC/socle_storage.sql" >/dev/null 2>&1 || true
  [ -n "$REPLIQUE" ] && { $P -d $db -f "$RD/replique_auth_storage.sql" >/dev/null 2>&1 || true; $P -d $db -f "$REPLIQUE" >/dev/null 2>&1 || true; for r in colonnes contraintes identites; do $P -d $db -f "$RD/replique_$r.sql" >/dev/null 2>&1 || true; done; }
  for e in $envs; do (cd "$(dirname "$TS/$e")" && $P -d $db -f "$TS/$e" >/dev/null 2>&1) || true; done
  [ -n "$REPLIQUE" ] && { for r in colonnes contraintes identites; do $P -d $db -f "$RD/replique_$r.sql" >/dev/null 2>&1 || true; done; $P -d $db -f "$RD/replique_objets_production.sql" >/dev/null 2>&1 || true; $P -d $db -f "$RD/replique_identites.sql" >/dev/null 2>&1 || true; }
  for m in $ORDRE; do $P -v ON_ERROR_STOP=1 -d $db -f "$M/$m.sql" >/dev/null 2>"$T/err_$db.txt" || { echo "  ÉCHEC de la chaîne à $m"; head -3 "$T/err_$db.txt"; exit 1; }; done; }
EMP() { $P -d "$1" -A -t -F '|' -f "$CC/empreinte.sql"; }
echo "— base 1 : environnement + réplique + chaîne des $(echo $ORDRE | wc -w) migrations en attente (dont 0151)"
base essai "0145_repertoire/environnement.sql"
EMP essai > "$T/empreinte_avant.txt"
for i in 1 2; do $P -v ON_ERROR_STOP=1 -d essai -f "$M/0153_atelier_couts_tracabilite.sql" >"$T/0153_$i.log" 2>&1 || { echo "  ÉCHEC 0153 (passage $i)"; grep ERROR "$T/0153_$i.log" | head -3; exit 1; }; done
echo "  OK  0153 appliquée deux fois (idempotence)"
$P -v ON_ERROR_STOP=1 -d essai -f "$M/rollback/0153_atelier_couts_tracabilite_rollback.sql" >"$T/rb_vide.log" 2>&1 && echo "  OK  retour arrière (base sans données)" || { echo "  ÉCHEC retour arrière"; grep ERROR "$T/rb_vide.log" | head -3; }
EMP essai > "$T/empreinte_apres.txt"
diff "$T/empreinte_avant.txt" "$T/empreinte_apres.txt" > "$T/diff.txt" && echo "  structure IDENTIQUE à l'état d'avant 0153 ($(wc -l < "$T/empreinte_avant.txt") objets comparés)" || { echo "  ÉCARTS : $(grep -c '^[<>]' "$T/diff.txt")"; grep '^[<>]' "$T/diff.txt" | cut -d'|' -f1,2 | head -20; }
$P -v ON_ERROR_STOP=1 -d essai -f "$M/0153_atelier_couts_tracabilite.sql" >/dev/null 2>&1 && echo "  OK  réapplication après retour arrière"
echo "— base 2 : script d'attribution préparé (comptes fictifs), puis scénarios"
base scen "0145_repertoire/environnement.sql"
$P -v ON_ERROR_STOP=1 -d scen -f "$M/0153_atelier_couts_tracabilite.sql" >/dev/null
$P -v ON_ERROR_STOP=1 -d scen >/dev/null <<SQL
insert into auth.users (id, email) values ('$E', 'elsa.fictive@exemple.invalid') on conflict do nothing;
insert into public.profiles (id, prenom, nom, role, statut) values ('$E', 'Elsa', 'FICTIVE', 'partenaire', 'actif') on conflict (id) do nothing;
insert into public.business_units (id, code, nom, statut, ordre) select gen_random_uuid(), 'VILDOR', 'Vil''Dor Pâtisse', 'actif', 99 where not exists (select 1 from public.business_units where code = 'VILDOR');
SQL
$P -d scen -v elsa_id=$E -v vildor_org=$C1 -f "$DOS/attribuer_fondatrice_pole_elsa.sql" 2>&1 | sed 's/^/  attribution : /'
$P -d scen -v elsa_id=$E -v vildor_org=$C1 -f "$DOS/attribuer_fondatrice_pole_elsa.sql" 2>&1 | sed 's/^/  attribution rejouée : /'
echo "  fonctions fondatrice_pole actives de E : $($P -d scen -A -t -c "select count(*) || ' (organisation Vil''Dor : ' || count(*) filter (where organisation_id = '$C1') || ')' from bellaia_roles where user_id = '$E' and role = 'fondatrice_pole' and statut = 'actif'")"
(cd "$D" && $P -d scen -A -t -F ' | ' -f "$TS/0133_messagerie_securite/0_outils.sql" -f "$D/scenarios.sql" > "$T/scenarios.txt" 2>&1) || true
$P -d scen -v elsa_id=$E -v vildor_org=$C1 -f "$DOS/retirer_fondatrice_pole_elsa.sql" 2>&1 | sed 's/^/  retrait : /'
(cd "$D" && $P -d scen -A -t -F ' | ' -f "$TS/0133_messagerie_securite/0_outils.sql" -f "$D/apres_revocation.sql" >> "$T/scenarios.txt" 2>&1) || true
ok=$(grep -c '| t$' "$T/scenarios.txt" || true); tot=$(grep -c ' | ' "$T/scenarios.txt" || true); err=$(grep -c ERROR "$T/scenarios.txt" || true)
echo "  scénarios : $ok/$tot conformes, $err erreur(s)"; grep -E ' \| f$|ERROR' "$T/scenarios.txt" | head -12 | sed 's/^/      /'
echo "— retour arrière AVEC données (base 2)"
$P -d scen -f "$M/rollback/0153_atelier_couts_tracabilite_rollback.sql" >"$T/rb_donnees.log" 2>&1 || { echo "  ÉCHEC retour arrière avec données"; grep ERROR "$T/rb_donnees.log" | head -3; }
nouvelles="'atelier_parametres','atelier_lots','atelier_lots_production','atelier_lots_composition','atelier_temperatures','atelier_commande_lignes'"
gardees=$($P -d scen -A -t -c "select count(*) from pg_tables where schemaname='public' and tablename in ($nouvelles)")
pol=$($P -d scen -A -t -c "select count(*) from pg_policies where tablename in ($nouvelles)")
droits=$($P -d scen -A -t -c "select count(*) from information_schema.role_table_grants where table_name in ($nouvelles) and grantee in ('anon','authenticated')")
temp=$($P -d scen -A -t -c "select count(*) from public.atelier_temperatures")
fn=$($P -d scen -A -t -c "select count(*) from pg_proc where proname in ('atelier_reception_achat','atelier_controle_prix','atelier_rappel_lot','atelier_est_dirigeante')")
echo "  tables conservées : $gardees ; relevés de température conservés : $temp ; politiques : $pol ; droits anon/authenticated : $droits ; fonctions 0153 restantes : $fn"
[ "$pol" = 0 ] && [ "$droits" = 0 ] && [ "$fn" = 0 ] && [ "$temp" -gt 0 ] && echo "  OK  données conservées, accès fermé" || echo "  ÉCHEC retour arrière avec données"
$P -v ON_ERROR_STOP=1 -d scen -f "$M/0153_atelier_couts_tracabilite.sql" >"$T/re.log" 2>&1 && echo "  OK  réapplication sur données conservées" || { echo "  ÉCHEC réapplication"; grep ERROR "$T/re.log" | head -3; }
