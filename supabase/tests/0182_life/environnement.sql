-- Environnement minimal (structure Supabase relevée) pour tester 0182 sur PG16 jetable.
do $$ begin create role anon nologin; exception when others then null; end $$;
do $$ begin create role authenticated nologin; exception when others then null; end $$;
do $$ begin create role service_role nologin bypassrls; exception when others then null; end $$;
create extension if not exists pgcrypto;
create schema if not exists auth;
create table if not exists auth.users (id uuid primary key);
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claims', true)::jsonb ->> 'sub', '')::uuid $$;
grant usage on schema auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
create table if not exists public.profiles (id uuid primary key, role text);
grant select on public.profiles to authenticated;
create or replace function public.is_fondatrice() returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'fondatrice') $$;
grant execute on function public.is_fondatrice() to anon, authenticated;
grant usage on schema public to anon, authenticated;
insert into auth.users values ('00000000-0000-0000-0000-0000000000f1'), ('00000000-0000-0000-0000-0000000000a2'), ('00000000-0000-0000-0000-0000000000f3');
insert into public.profiles values ('00000000-0000-0000-0000-0000000000f1', 'fondatrice'), ('00000000-0000-0000-0000-0000000000a2', 'assistante'), ('00000000-0000-0000-0000-0000000000f3', 'fondatrice');
