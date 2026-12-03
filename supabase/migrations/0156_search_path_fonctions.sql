-- 0156 — Durcissement : chemin de recherche figé pour 16 fonctions (PRÉPARÉE, NON APPLIQUÉE ; GO requis)
-- Aucune donnée, aucune règle d'accès ni aucun comportement modifiés : seul le paramètre search_path est fixé.
-- Retour arrière : rollback/0156_search_path_fonctions_rollback.sql. Idempotente.
do $$ begin if to_regprocedure('public.bellaia_pay_updated_at()') is not null then alter function public.bellaia_pay_updated_at() set search_path = public, extensions; end if; end $$;
do $$ begin if to_regprocedure('public.est_hote_bsh()') is not null then alter function public.est_hote_bsh() set search_path = public, extensions; end if; end $$;
do $$ begin if to_regprocedure('public.get_my_role()') is not null then alter function public.get_my_role() set search_path = public, extensions; end if; end $$;
do $$ begin if to_regprocedure('public.is_cliente()') is not null then alter function public.is_cliente() set search_path = public, extensions; end if; end $$;
do $$ begin if to_regprocedure('public.is_fondatrice()') is not null then alter function public.is_fondatrice() set search_path = public, extensions; end if; end $$;
do $$ begin if to_regprocedure('public.log_document_statut()') is not null then alter function public.log_document_statut() set search_path = public, extensions; end if; end $$;
do $$ begin if to_regprocedure('public.log_paiement_statut()') is not null then alter function public.log_paiement_statut() set search_path = public, extensions; end if; end $$;
do $$ begin if to_regprocedure('public.log_pay_statut()') is not null then alter function public.log_pay_statut() set search_path = public, extensions; end if; end $$;
do $$ begin if to_regprocedure('public.maj_conversation_updated_at()') is not null then alter function public.maj_conversation_updated_at() set search_path = public, extensions; end if; end $$;
do $$ begin if to_regprocedure('public.salon_pseudo_propre(p text)') is not null then alter function public.salon_pseudo_propre(p text) set search_path = public, extensions; end if; end $$;
do $$ begin if to_regprocedure('public.set_invoice_number()') is not null then alter function public.set_invoice_number() set search_path = public, extensions; end if; end $$;
do $$ begin if to_regprocedure('public.set_quote_number()') is not null then alter function public.set_quote_number() set search_path = public, extensions; end if; end $$;
do $$ begin if to_regprocedure('public.set_updated_at()') is not null then alter function public.set_updated_at() set search_path = public, extensions; end if; end $$;
do $$ begin if to_regprocedure('public.unaccent_safe(t text)') is not null then alter function public.unaccent_safe(t text) set search_path = public, extensions; end if; end $$;
do $$ begin if to_regprocedure('public.update_invoice_on_payment()') is not null then alter function public.update_invoice_on_payment() set search_path = public, extensions; end if; end $$;
do $$ begin if to_regprocedure('public.update_nb_mots()') is not null then alter function public.update_nb_mots() set search_path = public, extensions; end if; end $$;
