-- Retour arrière de 0176. EXPORTER d'abord les tables bellaia_illustration* et le compartiment « illustrations ».
-- Le compartiment n'est supprimé que s'il est vide (les fichiers ne sont jamais effacés par ce script).
begin;
drop policy if exists illustrations_lire on storage.objects;
drop policy if exists illustrations_deposer on storage.objects;
delete from storage.buckets where id = 'illustrations' and not exists (select 1 from storage.objects where bucket_id = 'illustrations');
drop table if exists public.bellaia_illustration_usages;
drop table if exists public.bellaia_illustration_versions;
drop table if exists public.bellaia_illustration_journal;
drop table if exists public.bellaia_illustrations;
drop function if exists public.bellaia_illustration_versions_garde();
drop function if exists public.bellaia_illustrations_garde();
drop function if exists public.bellaia_illustration_usages_garde();
drop function if exists public.bellaia_illustration_journal_garde();
drop function if exists public.bellaia_illustrations_public_garde();
drop function if exists public.bellaia_illustration_accessible(text, text);
commit;
