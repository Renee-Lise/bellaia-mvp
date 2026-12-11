-- Retour arrière de 0168 : volontairement SANS effet sur les droits (décision de la fondatrice : un retour arrière ne
-- réintroduit jamais TRUNCATE, TRIGGER ni REFERENCES pour anon ou authenticated). Aucun écran de l'application
-- n'utilise ces droits ; s'il fallait exceptionnellement en rendre un, ce serait par une migration nominative,
-- table par table, sur autorisation explicite.
select 'retour arrière 0168 : aucun droit dangereux réintroduit' as information;
