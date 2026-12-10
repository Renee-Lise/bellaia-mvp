#!/bin/sh
# Jeu d'essai du contrôle de restauration (10/12/2026) : reproduit les 21 erreurs SQL de l'exécution 48544124905
# (fonction d'inscription, publication temps réel, extension vault, 7 tables internes de stockage, comptes en double)
# puis vérifie : (1) cas conforme → COMPLET, chaque erreur classée « attendue » ; (2) défauts injectés → ÉCARTS.
# Aucune donnée réelle. Usage (root) : sh supabase/tests/restauration/tester_classement.sh
set -e
R=$(cd "$(dirname "$0")/../../.." && pwd); J="$R/supabase/tests/restauration/jeu_essai"; T=/var/tmp/classement; rm -rf $T; mkdir -p $T; chmod 777 $T
cp -r "$J" $T/ok; chmod -R a+rwX $T
run() { su postgres -c "sh $R/supabase/tests/restauration/verifier_restauration.sh $T/v_$1 $T/$1 $T/$1/ref/tables.csv $T/$1/ref/stockage.tsv 1 $T/$1/ref/auth.csv" > $T/$1.txt 2>&1 || true; }
run ok; cat $T/ok.txt
echo "=== défaut injecté : une table de stockage interne NON vide dans l'export, une table temps réel manquante"
cp -r "$J" $T/ko; sed -i 's|COPY "storage"."vector_indexes" ("id") FROM stdin;|COPY "storage"."vector_indexes" ("id") FROM stdin;\nx1|' $T/ko/donnees.sql
sed -i '/ADD TABLE ONLY public.bsh_salons;/d' $T/ko/structure.sql
(cd $T/ko && sha256sum ./roles.sql ./structure.sql ./donnees.sql ./manifeste_stockage.tsv ./manifeste_comptes.tsv > empreintes.sha256); chmod -R a+rwX $T
run ko; grep -E "INATTENDUE|ÉCART|COMPLET" $T/ko.txt
grep -q '^COMPLET' $T/ok.txt && ! grep -q 'INATTENDUE' $T/ok.txt && grep -q '^ÉCARTS' $T/ko.txt && grep -q 'INATTENDUE' $T/ko.txt && echo "RÉSULTAT : classement conforme (cas sain COMPLET, défauts détectés)" || { echo "RÉSULTAT : ÉCHEC du jeu d'essai"; exit 1; }
