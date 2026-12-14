-- Retour arrière de 0170 : supprime la table des appareils (tous les raccourcis associés cessent de fonctionner).
begin;
drop table if exists public.bellaia_appareils;
commit;
