-- Tests de 0171 v2 (Guardian, blocage côté serveur) — à exécuter sur bellaia-test APRÈS application de 0171.
-- Tout est annulé à la fin (ROLLBACK) : aucune donnée de test ne reste. Résultat : une ligne par contrôle (ok = true attendu).
-- Le compte « fondatrice » du banc de test (données fictives) sert à rejouer les écritures de l'application (rôle authenticated + RLS).
begin;
create temp table r (n serial, controle text, ok boolean, detail text) on commit drop;
grant all on r to public; grant usage on sequence r_n_seq to public;

create or replace function pg_temp.essai(sql text) returns text language plpgsql as $$
begin execute sql; return 'accepté'; exception when others then return 'refusé : ' || sqlerrm; end $$;

-- 1. Détection : variantes et contournements (doivent être détectés)
insert into r(controle, ok, detail)
select 'détection : ' || v, public.guardian_reference_surveillee(v) is not null, public.guardian_reference_surveillee(v)
from unnest(array['Black Horse Vital Honey', 'Black-Horse', 'B l a c k  H o r s e', 'B1ack H0rse', 'BLACKHORSE',
  'Pink Pussycat', 'Pink' || chr(8203) || 'Pussy.cat', chr(1056) || chr(1110) || 'nk Pussycat', 'Rhino Choco VIP 10X',
  'ＲＨＩＮＯ ＣＨＯＣＯ', 'Rh1no-Choco', 'Rhino chocolat VIP 10X', 'Vital Honey', 'VitalHoney', 'MIEL VITAL 250 g', 'Miel vital']) v;

-- 2. Absence de blocage arbitraire (ne doivent PAS être détectés)
insert into r(controle, ok, detail)
select 'non bloqué : ' || v, public.guardian_reference_surveillee(v) is null, coalesce(public.guardian_reference_surveillee(v), '—')
from unnest(array['Rhino en peluche', 'Rhinocéros en chocolat', 'Rhino chocolat', 'Miel vitalité des Antilles', 'Cheval noir',
  'Coussin chat rose', 'Miel de Guyane', 'Black Friday', 'Horse ball', 'Peluche Rhino 10 x 20 cm', 'Bougie VIP', 'Jus de pitaya 33 cl']) v;

-- 3. Écritures avec le compte fondatrice depuis l'application (authenticated + RLS)
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"cddc9e66-6e0f-4cd9-b7ba-b7d2b4c823d7","role":"authenticated"}', true);
insert into r(controle, ok, detail) select 'fondatrice : création d''un produit ordinaire acceptée (correctif v1)', d = 'accepté', d
  from pg_temp.essai($q$insert into public.catalogue_produits(nom, business_unit, statut) values ('Test 0171 bougie ordinaire', 'bsh', 'brouillon')$q$) d;
insert into r(controle, ok, detail) select 'fondatrice : création « Black-Horse » refusée', d like 'refusé : Guardian%', d
  from pg_temp.essai($q$insert into public.catalogue_produits(nom, business_unit, statut) values ('Black-Horse miel', 'bsh', 'brouillon')$q$) d;
insert into r(controle, ok, detail) select 'fondatrice : renommage d''un produit en « B1ack H0rse » refusé', d like 'refusé : Guardian%', d
  from pg_temp.essai($q$update public.catalogue_produits set nom = 'B1ack H0rse' where nom = 'Test 0171 bougie ordinaire'$q$) d;
insert into r(controle, ok, detail) select 'fondatrice : référence glissée dans les étiquettes (tags) refusée', d like 'refusé : Guardian%', d
  from pg_temp.essai($q$update public.catalogue_produits set tags = array['nouveau','rhino choco'] where nom = 'Test 0171 bougie ordinaire'$q$) d;
insert into r(controle, ok, detail) select 'fondatrice : modification ordinaire (prix) acceptée', d = 'accepté', d
  from pg_temp.essai($q$update public.catalogue_produits set prix = 12 where nom = 'Test 0171 bougie ordinaire'$q$) d;
insert into r(controle, ok, detail) select 'fondatrice : stock avec composition « Pink Pussy cat » refusé', d like 'refusé : Guardian%', d
  from pg_temp.essai($q$insert into public.stocks(nom_produit, quantite, composition) values ('Coffret découverte', 1, 'miel Pink Pussy cat')$q$) d;
insert into r(controle, ok, detail) select 'fondatrice : revente Food avec parfum « Vital Honey » refusée', d like 'refusé : Guardian%', d
  from pg_temp.essai($q$insert into public.food_revente_produits(nom, parfums) values ('Gâteau test 0171', array['coco','Vital Honey'])$q$) d;
-- Import d'un catalogue (plusieurs lignes en une écriture) : une seule ligne surveillée → tout l'import est refusé, rien n'est écrit.
insert into r(controle, ok, detail) select 'import de catalogue contenant une référence surveillée : refusé en entier', d like 'refusé : Guardian%', d
  from pg_temp.essai($q$insert into public.catalogue_produits(nom, business_unit, statut) values ('Import A 0171', 'bsh', 'brouillon'), ('Rhino VIP', 'bsh', 'brouillon'), ('Import C 0171', 'bsh', 'brouillon')$q$) d;
insert into r(controle, ok, detail) select 'import refusé : aucune ligne partielle écrite', count(*) = 0, count(*)::text
  from public.catalogue_produits where nom like 'Import _ 0171';
insert into r(controle, ok, detail) select 'appel direct de la fonction de déclenchement interdit', d like 'refusé%', d
  from pg_temp.essai($q$select public.guardian_bloquer_reference()$q$) d;
reset role;

-- 4. Visiteur non connecté (anon)
set local role anon;
insert into r(controle, ok, detail) select 'anon : fonction de détection non exécutable', d like 'refusé : permission denied%', d
  from pg_temp.essai($q$select public.guardian_reference_surveillee('x')$q$) d;
insert into r(controle, ok, detail) select 'anon : écriture dans la revente Food refusée', d like 'refusé%', d
  from pg_temp.essai($q$insert into public.food_revente_produits(nom) values ('Black Horse')$q$) d;
reset role;

-- 5. Routes serveur (clé de service, contourne la RLS) : le blocage s'applique quand même
set local role service_role;
insert into r(controle, ok, detail) select 'route serveur (service_role) : création refusée', d like 'refusé : Guardian%', d
  from pg_temp.essai($q$insert into public.catalogue_produits(nom, business_unit, statut) values ('Pink Pussycat', 'bsh', 'brouillon')$q$) d;
insert into r(controle, ok, detail) select 'route serveur (service_role) : produit ordinaire accepté', d = 'accepté', d
  from pg_temp.essai($q$insert into public.catalogue_produits(nom, business_unit, statut) values ('Test 0171 serveur ordinaire', 'bsh', 'brouillon')$q$) d;
reset role;

-- 6. Réactivation d'un produit suspendu existant (cas d'un produit entré AVANT 0171) : refusée
alter table public.catalogue_produits disable trigger guardian_bloquer_reference;
insert into public.catalogue_produits(nom, business_unit, statut, visible_client, disponible) values ('Rhino Choco ancien 0171', 'bsh', 'suspendu', false, false);
alter table public.catalogue_produits enable trigger guardian_bloquer_reference;
insert into r(controle, ok, detail) select 'réactivation d''un produit suspendu refusée (statut, visibilité)', d like 'refusé : Guardian%', d
  from pg_temp.essai($q$update public.catalogue_produits set statut = 'actif', visible_client = true, disponible = true where nom = 'Rhino Choco ancien 0171'$q$) d;
insert into r(controle, ok, detail) select 'produit suspendu inchangé', statut = 'suspendu' and not visible_client, statut
  from public.catalogue_produits where nom = 'Rhino Choco ancien 0171';

-- 7. Déclencheurs et droits en place
insert into r(controle, ok, detail) select 'déclencheurs présents sur les 3 tables', count(*) = 3, count(*)::text from pg_trigger where tgname = 'guardian_bloquer_reference' and tgenabled = 'O';
insert into r(controle, ok, detail) select 'fonction de détection : authenticated oui, anon non', has_function_privilege('authenticated', 'public.guardian_reference_surveillee(text)', 'execute') and not has_function_privilege('anon', 'public.guardian_reference_surveillee(text)', 'execute'), null;

select n, controle, ok, detail from r order by n;
rollback;
