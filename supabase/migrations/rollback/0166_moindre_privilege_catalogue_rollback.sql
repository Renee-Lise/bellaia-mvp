-- Retour arrière SÛR de 0166 (décision de la fondatrice du 12/12/2026 : ne jamais réintroduire de droit dangereux).
-- Rétablit uniquement les droits de lecture et d'écriture ORDINAIRES du rôle anonyme sur les trois tables (soumis aux
-- règles de lignes « false » pour le public : aucune ligne exposée). TRUNCATE, TRIGGER et REFERENCES ne sont JAMAIS
-- rendus, ni à anon ni à authenticated. À n'utiliser que si un écran indispensable dépendait de ces droits.
grant select, insert, update, delete on public.stocks, public.catalogue_produits, public.catalogue_variantes to anon;
