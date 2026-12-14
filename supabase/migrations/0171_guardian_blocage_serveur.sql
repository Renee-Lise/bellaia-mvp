-- 0171 (v2, 14/12/2026) — Guardian : blocage CÔTÉ SERVEUR des références sous alerte sanitaire.
-- PRÉPARÉE, NON APPLIQUÉE EN PRODUCTION : autorisation spécifique requise. Complète le lot L4 (GO PARTIEL : blocage applicatif seul).
--
-- Toute écriture (INSERT/UPDATE, donc création, modification, import, réactivation) dans les catalogues et stocks commerciaux
-- dont un champ descriptif désigne une référence surveillée est refusée par la base, quel que soit le chemin
-- (application, route serveur, clé de service, outil SQL) — même pour la fondatrice.
--
-- Règle IDENTIQUE à src/lib/guardian/conformiteProduits.ts (normaliserGuardian + REGLES), testée des deux côtés :
--   normalisation NFKC, accents retirés, minuscules, cyrillique/grec d'apparence latine ramené au latin,
--   ponctuation et caractères invisibles retirés ; substitutions 1→l/i, 0→o, 3→e, 4→a tolérées.
--   Non bloqués : « Rhino » seul, « Rhino chocolat », « rhinocéros en chocolat », « miel vitalité ».
--
-- v2 (corrige v1) :
--   * v1 retirait l'exécution de la fonction de détection au rôle « authenticated » : comme le déclencheur s'exécute avec
--     les droits de l'auteur de l'écriture, TOUTE écriture de la fondatrice depuis l'application aurait échoué
--     (« permission denied »). v2 accorde l'exécution de cette fonction pure (aucun accès aux données) à authenticated
--     et service_role ; anon reste exclu.
--   * v1 ne détectait pas « Black-Horse », les espaces intercalés, les chiffres de substitution ni les caractères invisibles.
--   * v1 ne lisait pas les étiquettes (tags), parfums, notes et conseils d'usage.
-- Aucune donnée existante n'est modifiée. Une levée exige une nouvelle migration validée : jamais de réactivation automatique.
begin;

create or replace function public.guardian_reference_surveillee(t text)
returns text language sql immutable parallel safe set search_path = '' as $$
  select case
    when c ~ 'b[l1i][a4]ckh[o0]rs[e3]' then 'Black Horse Vital Honey (rappels RappelConso)'
    when c ~ 'p[i1l]nkp[uv]ss[yi1]?c[a4]t' then 'Pink Pussycat (avertissement FDA)'
    when c ~ 'rh[i1]n[o0]ch[o0]c[o0](?!l[a4]t)' or (e ~ '(^| )rh[i1]n[o0]( |$)' and e ~ '(^| )v[i1]p( |$)')
      then 'Rhino Choco VIP 10X (rappel FDA, tadalafil non déclaré)'
    when c ~ 'v[i1l]t[a4]lh[o0]n[e3]y' or c ~ 'm[i1][e3]lv[i1l]t[a4]l(?![a-z])'
      then 'Miel « Vital Honey » (vente suspendue par la fondatrice)'
    else null end
  from (select e, replace(e, ' ', '') as c from (
    select btrim(regexp_replace(
      translate(lower(regexp_replace(normalize(normalize(coalesce(t, ''), NFKC), NFD), '[̀-ͯ]', '', 'g')),
                'аеорсхуікмтнвѕοανικρτυ', 'aeopcxyikmthbsoavikptu'),
      '[^a-z0-9]+', ' ', 'g')) as e) n) x
$$;

create or replace function public.guardian_bloquer_reference()
returns trigger language plpgsql set search_path = '' as $$
declare j jsonb := to_jsonb(new); ref text;
begin
  ref := public.guardian_reference_surveillee(concat_ws(' ',
    j->>'nom', j->>'nom_produit', j->>'reference', j->>'description_courte', j->>'description_longue',
    j->>'composition', j->>'usage_conseils', j->>'notes', j->>'tags', j->>'parfums', j->>'collection', j->>'famille'));
  if ref is not null then
    raise exception 'Guardian : référence sous surveillance sanitaire (%). Commercialisation bloquée.', ref using errcode = 'P0001';
  end if;
  return new;
end $$;

do $$ declare t text; begin
  foreach t in array array['catalogue_produits', 'stocks', 'food_revente_produits'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists guardian_bloquer_reference on public.%I', t);
      execute format('create trigger guardian_bloquer_reference before insert or update on public.%I for each row execute function public.guardian_bloquer_reference()', t);
    end if;
  end loop;
end $$;

revoke all on function public.guardian_reference_surveillee(text) from public, anon;
grant execute on function public.guardian_reference_surveillee(text) to authenticated, service_role;
revoke all on function public.guardian_bloquer_reference() from public, anon, authenticated;
commit;
