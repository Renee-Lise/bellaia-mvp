-- ═══════════════════════════════════════════════════════════════════════════════
-- 0158 — Bellaïa Voice Studio : sessions éditoriales vocales et espace audio PRIVÉ (Bella'Studio Éditions)
-- PRÉPARÉE, NON APPLIQUÉE. Application en production uniquement sur autorisation de la fondatrice, après une
-- sauvegarde COMPLET, d'abord sur l'environnement de test bellaia-test. Retour arrière : rollback/0158_voice_studio_rollback.sql
-- Principes :
--  • strictement additive (aucune table existante modifiée) ;
--  • chaque personne ne voit que ses sessions ; la fondatrice voit tout ; aucun accès visiteur (anon) ;
--  • la création exige la permission « editions.voix.dicter » (pôle EDITIONS) accordée par la fondatrice ;
--  • l'historique des versions est en AJOUT SEUL (la transcription originale n'est jamais remplacée) ;
--  • circuit de validation en 12 statuts ; seule la fondatrice attribue, demande des corrections, valide, prépare la publication, publie ou archive ;
--  • aucun lien vers un ouvrage adulte (After Dark, Secret Stories) : isolation jeunesse / adulte en base ;
--  • audio dans un compartiment PRIVÉ, rangé par personne ; suppression possible par son autrice.
-- ═══════════════════════════════════════════════════════════════════════════════

create table if not exists public.editorial_sessions_voix (
  id uuid primary key default gen_random_uuid(),
  auteur uuid not null default auth.uid(),
  titre text not null default 'Sans titre' check (char_length(titre) between 1 and 200),
  type text not null default 'texte' check (type in ('texte','histoire','fiche','livre','import')),
  niveau text check (niveau in ('PS','MS','GS','CP','CE1','CE2','CM1','CM2')),
  collection text check (char_length(collection) <= 120),
  espace text not null default 'jeunesse' check (espace in ('jeunesse','editions','motipy')),
  statut text not null default 'en_cours' check (statut in ('mission_attribuee','en_cours','brouillon','a_completer','a_relire','transmis',
    'corrections_demandees','corrige','valide','pret_publication','publie','archive')),
  etape text not null default 'dictee' check (etape in ('idee','dictee','transcription','redaction','correction','illustration','mise_en_page','narration')),
  tome_id uuid,
  mission_id uuid,
  versions jsonb not null default '[]'::jsonb check (jsonb_typeof(versions) = 'array'),
  segments jsonb not null default '[]'::jsonb check (jsonb_typeof(segments) = 'array'),
  audio_chemin text,
  audio_conserver boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists editorial_sessions_voix_auteur_idx on public.editorial_sessions_voix (auteur, updated_at desc);
create index if not exists editorial_sessions_voix_statut_idx on public.editorial_sessions_voix (statut) where statut = 'transmis';

-- Garde : ajout seul, statuts réservés, auteur immuable, aucun ouvrage adulte, horodatage.
create or replace function public.editorial_voix_garde() returns trigger language plpgsql security definer set search_path = public as $$
declare n int; espace_tome text; fondatrice boolean := public.is_fondatrice();
begin
  if tg_op = 'UPDATE' then
    if new.auteur is distinct from old.auteur then raise exception 'L''autrice d''une session ne change pas.'; end if;
    n := jsonb_array_length(old.versions);
    if jsonb_array_length(new.versions) < n
       or (n > 0 and (select jsonb_agg(e order by i) from jsonb_array_elements(new.versions) with ordinality t(e, i) where i <= n) is distinct from old.versions) then
      raise exception 'Historique en ajout seul : une version existante ne peut être ni modifiée ni supprimée.';
    end if;
    if not fondatrice and exists (select 1 from jsonb_array_elements(new.versions) with ordinality t(e, i) where i > n and e->>'couche' = 'valide') then
      raise exception 'Seule la fondatrice valide une version.';
    end if;
    if not fondatrice and old.statut in ('valide','pret_publication','publie','archive') then raise exception 'Production validée : modification réservée à la fondatrice.'; end if;
  else
    if not fondatrice and exists (select 1 from jsonb_array_elements(new.versions) e where e->>'couche' = 'valide') then raise exception 'Seule la fondatrice valide une version.'; end if;
  end if;
  if not fondatrice and new.statut in ('mission_attribuee','corrections_demandees','valide','pret_publication','publie','archive')
     and (tg_op = 'INSERT' or new.statut is distinct from old.statut) then
    raise exception 'Étape réservée à la fondatrice.';
  end if;
  if new.tome_id is not null then
    select espace into espace_tome from public.histoires_tomes where id = new.tome_id;
    -- Liste blanche : seuls les ouvrages jeunesse et éditions tout public ; tout autre espace (actuel ou futur) est refusé.
    if espace_tome is null or espace_tome not in ('jeunesse','editions') then raise exception 'Isolation : seul un ouvrage jeunesse ou éditions peut être rattaché au Voice Studio.'; end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists editorial_voix_garde on public.editorial_sessions_voix;
create trigger editorial_voix_garde before insert or update on public.editorial_sessions_voix for each row execute function public.editorial_voix_garde();

alter table public.editorial_sessions_voix enable row level security;
revoke all on public.editorial_sessions_voix from anon;
grant select, insert, update, delete on public.editorial_sessions_voix to authenticated;
do $$ begin
  drop policy if exists voix_lire on public.editorial_sessions_voix;
  create policy voix_lire on public.editorial_sessions_voix for select to authenticated using (auteur = auth.uid() or public.is_fondatrice());
  drop policy if exists voix_creer on public.editorial_sessions_voix;
  create policy voix_creer on public.editorial_sessions_voix for insert to authenticated
    with check (auteur = auth.uid() and (public.is_fondatrice() or public.a_permission('editions.voix.dicter', 'EDITIONS')));
  drop policy if exists voix_modifier on public.editorial_sessions_voix;
  create policy voix_modifier on public.editorial_sessions_voix for update to authenticated
    using (public.is_fondatrice() or (auteur = auth.uid() and public.a_permission('editions.brouillons.modifier', 'EDITIONS')))
    with check (public.is_fondatrice() or (auteur = auth.uid() and public.a_permission('editions.brouillons.modifier', 'EDITIONS')));
  drop policy if exists voix_supprimer on public.editorial_sessions_voix;
  create policy voix_supprimer on public.editorial_sessions_voix for delete to authenticated
    using (public.is_fondatrice() or (auteur = auth.uid() and statut not in ('valide','pret_publication','publie')));
end $$;

-- Compartiment audio PRIVÉ (50 Mo par fichier, formats audio uniquement). Chemin : <identifiant de l'autrice>/<session>/<fichier>
-- Les limites (taille, formats) s'appliquent quand le stockage les gère (Supabase) ; sinon le compartiment est créé privé.
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'storage' and table_name = 'buckets' and column_name = 'allowed_mime_types') then
    execute $x$insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
      values ('voix-prive', 'voix-prive', false, 52428800, array['audio/webm','audio/mp4','audio/mpeg','audio/ogg','audio/wav','audio/x-wav','audio/aac','audio/x-m4a'])
      on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types$x$;
  else
    insert into storage.buckets (id, name, public) values ('voix-prive', 'voix-prive', false) on conflict (id) do update set public = false;
  end if;
end $$;
do $$ begin
  drop policy if exists voix_prive_deposer on storage.objects;
  create policy voix_prive_deposer on storage.objects for insert to authenticated with check (
    bucket_id = 'voix-prive' and (storage.foldername(name))[1] = auth.uid()::text
    and (public.is_fondatrice() or public.a_permission('editions.voix.dicter', 'EDITIONS')));
  drop policy if exists voix_prive_lire on storage.objects;
  create policy voix_prive_lire on storage.objects for select to authenticated using (
    bucket_id = 'voix-prive' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_fondatrice()));
  drop policy if exists voix_prive_supprimer on storage.objects;
  create policy voix_prive_supprimer on storage.objects for delete to authenticated using (
    bucket_id = 'voix-prive' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_fondatrice()));
end $$;

comment on table public.editorial_sessions_voix is 'Bellaïa Voice Studio (0158) : sessions éditoriales vocales. Versions en ajout seul ; isolation jeunesse/adulte ; audio privé (voix-prive).';
