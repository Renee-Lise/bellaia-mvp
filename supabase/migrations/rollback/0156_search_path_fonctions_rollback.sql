-- Retour arrière de 0156 : rétablit le chemin de recherche par défaut.
do $$ begin if to_regprocedure('public.bellaia_pay_updated_at()') is not null then alter function public.bellaia_pay_updated_at() reset search_path; end if; end $$;
do $$ begin if to_regprocedure('public.est_hote_bsh()') is not null then alter function public.est_hote_bsh() reset search_path; end if; end $$;
do $$ begin if to_regprocedure('public.get_my_role()') is not null then alter function public.get_my_role() reset search_path; end if; end $$;
do $$ begin if to_regprocedure('public.is_cliente()') is not null then alter function public.is_cliente() reset search_path; end if; end $$;
do $$ begin if to_regprocedure('public.is_fondatrice()') is not null then alter function public.is_fondatrice() reset search_path; end if; end $$;
do $$ begin if to_regprocedure('public.log_document_statut()') is not null then alter function public.log_document_statut() reset search_path; end if; end $$;
do $$ begin if to_regprocedure('public.log_paiement_statut()') is not null then alter function public.log_paiement_statut() reset search_path; end if; end $$;
do $$ begin if to_regprocedure('public.log_pay_statut()') is not null then alter function public.log_pay_statut() reset search_path; end if; end $$;
do $$ begin if to_regprocedure('public.maj_conversation_updated_at()') is not null then alter function public.maj_conversation_updated_at() reset search_path; end if; end $$;
do $$ begin if to_regprocedure('public.salon_pseudo_propre(p text)') is not null then alter function public.salon_pseudo_propre(p text) reset search_path; end if; end $$;
do $$ begin if to_regprocedure('public.set_invoice_number()') is not null then alter function public.set_invoice_number() reset search_path; end if; end $$;
do $$ begin if to_regprocedure('public.set_quote_number()') is not null then alter function public.set_quote_number() reset search_path; end if; end $$;
do $$ begin if to_regprocedure('public.set_updated_at()') is not null then alter function public.set_updated_at() reset search_path; end if; end $$;
do $$ begin if to_regprocedure('public.unaccent_safe(t text)') is not null then alter function public.unaccent_safe(t text) reset search_path; end if; end $$;
do $$ begin if to_regprocedure('public.update_invoice_on_payment()') is not null then alter function public.update_invoice_on_payment() reset search_path; end if; end $$;
do $$ begin if to_regprocedure('public.update_nb_mots()') is not null then alter function public.update_nb_mots() reset search_path; end if; end $$;
