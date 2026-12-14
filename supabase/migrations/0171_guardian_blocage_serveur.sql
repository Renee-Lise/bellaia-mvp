-- 0171 — Guardian : blocage CÔTÉ SERVEUR des références sous alerte sanitaire (15/12/2026).
-- PRÉPARÉE, NON APPLIQUÉE EN PRODUCTION (GO requis). Complète le lot L4 (déployé en GO PARTIEL : blocage applicatif seul).
-- Toute écriture (INSERT/UPDATE) dans les catalogues et stocks commerciaux dont le nom ou la description désigne une
-- référence surveillée est refusée par la base, quel que soit le chemin (application, API, outil) — même pour la fondatrice.
-- Liste alignée sur src/lib/guardian/conformiteProduits.ts (SURVEILLANCE). Aucune donnée existante n'est modifiée
-- (vérifié le 14/12 : aucune de ces références n'existe en base). Une levée éventuelle exige une nouvelle migration validée :
-- jamais de réactivation automatique.
begin;

create or replace function public.guardian_reference_surveillee(t text)
returns text language sql immutable set search_path = '' as $$
  select case
    when n ~ 'black\s*horse' then 'Black Horse Vital Honey (rappels RappelConso)'
    when n ~ 'pink\s*pussy\s*cat' then 'Pink Pussycat (avertissement FDA)'
    when n ~ 'rhino\s*choco' then 'Rhino Choco VIP 10X (rappel FDA, tadalafil non déclaré)'
    when n ~ '(vital\s*honey|miel\s+vital)' then 'Miel « Vital Honey » (vente suspendue par la fondatrice)'
    else null end
  from (select regexp_replace(translate(lower(coalesce(t, '')), 'àâäéèêëîïôöùûüç', 'aaaeeeeiioouuuc'), '[^a-z0-9]+', ' ', 'g') as n) x
$$;

create or replace function public.guardian_bloquer_reference()
returns trigger language plpgsql set search_path = '' as $$
declare j jsonb := to_jsonb(new); ref text;
begin
  ref := public.guardian_reference_surveillee(concat_ws(' ', j->>'nom', j->>'nom_produit', j->>'description_courte', j->>'description_longue', j->>'composition', j->>'reference'));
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

revoke all on function public.guardian_reference_surveillee(text) from public, anon, authenticated;
revoke all on function public.guardian_bloquer_reference() from public, anon, authenticated;
commit;
