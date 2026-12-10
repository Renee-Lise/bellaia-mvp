#!/usr/bin/env bash
# Relevé de RÉFÉRENCE en production (lecture seule) pour le contrôle de restauration :
#   tables.csv / auth.csv : « table;lignes » des schémas public et auth ; stockage.tsv : fichiers par compartiment
#   (nombre, octets, empreinte de la liste « chemin|taille ») ; comptes.txt : nombre de comptes.
# auth.schema_migrations (journal interne du service de comptes) est exclu : Supabase ne l'exporte jamais, il est
# recréé par le service lui-même dans tout projet restauré.
# Usage : SUPABASE_DB_PASSWORD=… bash references_production.sh <dossier>   (aucune valeur secrète affichée)
set -euo pipefail
R="$1"; mkdir -p "$R"
PROJET=${PROJET:-juewoennvtumkgbrbhme}; POOLER=${POOLER:-aws-1-eu-central-1.pooler.supabase.com}
ENC=$(python3 -I -c 'import os,urllib.parse as u;print(u.quote(os.environ["SUPABASE_DB_PASSWORD"],safe=""))')
[ -n "${GITHUB_ACTIONS:-}" ] && echo "::add-mask::$ENC"
U="postgresql://postgres.$PROJET:$ENC@$POOLER:5432/postgres"
compter() {
  echo "table;lignes"
  psql "$U" -At -F';' -c "select c.relname, (xpath('/row/c/text()', query_to_xml(format('select count(*) c from %I.%I', n.nspname, c.relname), false, true, '')))[1]::text from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = '$1' and c.relkind in ('r','p') and not c.relispartition and not (n.nspname = 'auth' and c.relname = 'schema_migrations') order by 1"
}
compter public > "$R/tables.csv"
compter auth > "$R/auth.csv"
psql "$U" -At -F"$(printf '\t')" -c "select bucket_id, count(*), sum((metadata->>'size')::bigint), md5(string_agg(name||'|'||coalesce(metadata->>'size','0'), E'\n' order by name collate \"C\")) from storage.objects group by 1 order by 1" > "$R/stockage.tsv"
psql "$U" -At -c 'select count(*) from auth.users' > "$R/comptes.txt"
# Structure attendue (contrôle de fidélité de la restauration) : fonctions, déclencheurs, politiques, vues du schéma public,
# déclencheurs sur auth.users, tables publiées en temps réel. Aucune donnée personnelle.
psql "$U" -At -F';' -c "select 'fonctions', count(*) from pg_proc where pronamespace = 'public'::regnamespace
  union all select 'declencheurs', count(*) from pg_trigger t join pg_class c on c.oid = t.tgrelid where c.relnamespace = 'public'::regnamespace and not t.tgisinternal
  union all select 'politiques', count(*) from pg_policies where schemaname = 'public'
  union all select 'vues', count(*) from pg_views where schemaname = 'public'
  union all select 'declencheurs_auth_users', count(*) from pg_trigger where tgrelid = 'auth.users'::regclass and not tgisinternal" > "$R/structure.csv"
psql "$U" -At -c "select schemaname || '.' || tablename from pg_publication_tables where pubname = 'supabase_realtime' order by 1" > "$R/publication.txt"
echo "références : $(wc -l < "$R/publication.txt") table(s) en temps réel, $(($(wc -l < "$R/tables.csv")-1)) tables publiques, $(($(wc -l < "$R/auth.csv")-1)) tables auth, $(wc -l < "$R/stockage.tsv") compartiment(s) non vide(s), $(cat "$R/comptes.txt") comptes"
