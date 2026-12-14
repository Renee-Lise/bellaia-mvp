#!/bin/bash
# Validations simultanées : deux sessions numérotent en même temps (verrou de série) ; même document deux fois.
P="$1"
$P -c "insert into bellaia_pieces (id, type, bu, date_document, destinataire, lignes, champs) select ('00000000-0000-0000-0000-0000000001' || lpad(g::text, 2, '0'))::uuid, 'facture', 'GENERAL', (now() at time zone 'America/Cayenne')::date, '{\"nom\":\"C\",\"adresse\":\"A\",\"ville\":\"V\"}', '[{\"designation\":\"X\",\"qte\":1,\"pu\":1}]', '{\"date_prestation\":\"x\"}' from generate_series(10, 19) g"
for g in 10 11 12 13 14 15 16 17 18 19; do
  ( $P -c "set bellaia.fondatrice='on'; begin; select bellaia_numeroter_piece('00000000-0000-0000-0000-0000000001$g'); select pg_sleep(0.3); commit;" >/dev/null 2>&1 ) &
  ( $P -c "set bellaia.fondatrice='on'; select bellaia_numeroter_piece('00000000-0000-0000-0000-0000000001$g');" >/dev/null 2>&1 ) &
done
wait
$P -tAc "select (count(*) = 10 and count(distinct numero) = 10)::text || ' ' || (select dernier from bellaia_compteurs where prefixe='FAC' and annee = extract(year from (now() at time zone 'America/Cayenne'))::int) from bellaia_pieces where id::text like '00000000-0000-0000-0000-0000000001%' and numero is not null"
