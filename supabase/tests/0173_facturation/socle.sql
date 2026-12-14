-- Socle minimal pour tester 0173 hors production (structures de 0108 + fonction Guardian de 0171 + stub is_fondatrice).
create or replace function public.is_fondatrice() returns boolean language sql stable as $$ select coalesce(current_setting('bellaia.fondatrice', true), 'off') = 'on' $$;
create table public.bellaia_factures (reference text unique, business_unit text, source_table text, client_nom text, client_tel text, client_email text, lignes jsonb, sous_total numeric, tva_total numeric, total_ttc numeric, acompte numeric, acompte_paye boolean, solde numeric, statut text, date_emission date, date_echeance date, notes text);
create role authenticated;
