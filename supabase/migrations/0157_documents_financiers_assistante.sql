-- 0157 — Documents financiers : l'assistante ne lit plus les documents liés à une facture ou à un devis
--        sans permission explicite « finances.voir » (PRÉPARÉE, NON APPLIQUÉE ; GO requis).
-- Avant : « Assistante lit les documents » = is_assistante() (tous les documents, y compris financiers).
-- Après : documents non financiers, ou permission finances. Aucune donnée modifiée. Idempotente.
-- Retour arrière : rollback/0157_documents_financiers_assistante_rollback.sql (politique d'origine à l'identique).
drop policy if exists "Assistante lit les documents" on public.documents;
create policy "Assistante lit les documents" on public.documents for select
  using (public.is_assistante() and ((invoice_id is null and quote_id is null) or public.a_permission('finances.voir')));
