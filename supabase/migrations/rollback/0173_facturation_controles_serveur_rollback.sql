-- Retour arrière SÉCURISÉ de 0173 : retire seulement les contrôles métier de validation (retour au corps 0108).
-- CONSERVÉ volontairement, pour ne réintroduire aucune faille :
--   • la garde « numéro écrit uniquement par le moteur » (trigger bellaia_pieces_garde_numero) ; la fonction
--     garde donc l'activation du drapeau de transaction autour de l'écriture du numéro ;
--   • la détection Guardian « Pussycat » + miel/chocolat (guardian_reference_surveillee).
-- Aucune donnée modifiée.
begin;
create or replace function public.bellaia_numeroter_piece(p_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare p public.bellaia_pieces; pre text; an int; n int; num text;
begin
  if not public.is_fondatrice() then raise exception 'Réservé à la fondatrice'; end if;
  select * into p from public.bellaia_pieces where id = p_id for update;
  if not found then raise exception 'Document introuvable'; end if;
  if p.numero is not null then return p.numero; end if;
  pre := case p.type when 'devis' then 'DEV' when 'facture' then 'FAC' when 'facture_acompte' then 'FAA' when 'avoir' then 'AV'
    when 'bon_commande' then 'BC' when 'bon_achat' then 'BA' when 'bon_livraison' then 'BL' when 'bon_transport' then 'BT'
    when 'bon_envoi' then 'BE' when 'bordereau_envoi' then 'BDE' when 'bordereau_expedition' then 'BEX' when 'recu' then 'REC' else 'CR' end;
  an := extract(year from p.date_document)::int;
  insert into public.bellaia_compteurs (prefixe, annee, dernier) values (pre, an, 1)
    on conflict (prefixe, annee) do update set dernier = public.bellaia_compteurs.dernier + 1
    returning dernier into n;
  num := pre || '-' || an || '-' || lpad(n::text, 4, '0');
  perform set_config('bellaia.numerotation', 'on', true);
  update public.bellaia_pieces set numero = num,
    statut = case when p.type in ('facture','facture_acompte','avoir') then 'valide' else statut end,
    valide_le = case when p.type in ('facture','facture_acompte','avoir') then now() else valide_le end
  where id = p_id;
  perform set_config('bellaia.numerotation', 'off', true);
  -- Suivi des paiements existant (écran Factures / Compta)
  if p.type in ('facture','facture_acompte') then
    insert into public.bellaia_factures (reference, business_unit, source_table, client_nom, client_tel, client_email, lignes, sous_total, tva_total, total_ttc, acompte, acompte_paye, solde, statut, date_emission, date_echeance, notes)
    values (num, p.bu, 'bellaia_pieces', coalesce(p.destinataire->>'nom', ''), p.destinataire->>'telephone', p.destinataire->>'email', p.lignes,
            p.total_ht, p.total_tva, p.total_ttc, p.acompte, false, p.total_ttc - p.acompte, 'emise', p.date_document, p.date_echeance, 'Document ' || p.id::text)
    on conflict (reference) do nothing;
  end if;
  return num;
end $$;
revoke all on function public.bellaia_numeroter_piece(uuid) from public;
revoke all on function public.bellaia_numeroter_piece(uuid) from anon;   -- conservé : ne pas réintroduire le droit anonyme
grant execute on function public.bellaia_numeroter_piece(uuid) to authenticated;
commit;
