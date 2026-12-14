-- Retour arrière de 0171 : retire les déclencheurs et fonctions. Le blocage applicatif (lot L4) reste en place ;
-- ce retour arrière ne réactive AUCUN produit (aucune donnée n'est modifiée par 0171).
begin;
do $$ declare t text; begin
  foreach t in array array['catalogue_produits', 'stocks', 'food_revente_produits'] loop
    if to_regclass('public.' || t) is not null then execute format('drop trigger if exists guardian_bloquer_reference on public.%I', t); end if;
  end loop;
end $$;
drop function if exists public.guardian_bloquer_reference();
drop function if exists public.guardian_reference_surveillee(text);
commit;
