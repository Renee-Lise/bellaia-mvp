-- Retour arrière de 0166 : rétablit les droits d'origine (relevés en production le 12/12/2026).
-- N'expose aucune ligne (les règles de lignes « false » pour le public restent en place) ; à n'utiliser que si
-- un écran indispensable dépendait de ces droits.
grant all on public.stocks, public.catalogue_produits, public.catalogue_variantes to anon;
grant truncate, trigger, references on public.stocks, public.catalogue_produits, public.catalogue_variantes to authenticated;
