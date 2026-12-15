-- Retour arrière de 0175. ATTENTION : supprime le registre des consentements et les préférences.
-- À n'exécuter qu'après EXPORT de bellaia_consentements (preuve de consentement à conserver) — voir la fiche du lot.
-- Les notifications sont conservées ; seules les colonnes V2 sont retirées (la colonne historique `lu` reste juste).
begin;
drop trigger if exists bellaia_notifications_garde_commerciale on public.bellaia_notifications;
drop function if exists public.bellaia_notifications_garde_commerciale();
drop function if exists public.bellaia_consentement_actif(uuid, text, text);
drop table if exists public.bellaia_consentements;
drop table if exists public.bellaia_notifications_preferences;
drop trigger if exists bellaia_notifications_cycle on public.bellaia_notifications;
drop function if exists public.bellaia_notifications_cycle();
drop index if exists public.bellaia_notifications_a_traiter;
alter table public.bellaia_notifications
  drop constraint if exists bellaia_notifications_etat_chk,
  drop constraint if exists bellaia_notifications_priorite_chk,
  drop constraint if exists bellaia_notifications_canal_chk,
  drop constraint if exists bellaia_notifications_nature_chk,
  drop column if exists etat, drop column if exists priorite, drop column if exists pole, drop column if exists canal,
  drop column if exists envoyee_le, drop column if exists recue_le, drop column if exists lue_le, drop column if exists traitee_le,
  drop column if exists traitee_par, drop column if exists rappel_le, drop column if exists source_table, drop column if exists source_id, drop column if exists nature;
commit;
