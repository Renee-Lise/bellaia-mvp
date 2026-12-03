-- Retour arrière de 0157 : rétablit la politique d'origine (relevée en production le 03/12/2026).
drop policy if exists "Assistante lit les documents" on public.documents;
create policy "Assistante lit les documents" on public.documents for select using (public.is_assistante());
