-- Retour arrière de 0165. ATTENTION : supprime le journal de caisse ; l'exporter d'abord (select * from caisse_ventes / caisse_sessions).
drop function if exists public.caisse_cloturer(uuid, integer, text);
drop table if exists public.caisse_ventes;
drop table if exists public.caisse_sessions;
drop function if exists public.caisse_ventes_chainer();
drop function if exists public.caisse_ventes_inalterables();
drop function if exists public.caisse_sessions_garde();
drop function if exists public.caisse_peut(text);
drop function if exists public.caisse_peut();
