-- Retour arrière de 0173 : rétablit guardian_reference_surveillee (0171) et le corps de bellaia_numeroter_piece (0108), à l'identique (empreinte de prod au 14/12 : md5 35d9606f6e72b12be1fd9876a6a73514).
begin;
create or replace function public.guardian_reference_surveillee(t text)
returns text language sql immutable parallel safe set search_path = '' as $$
  select case
    when c ~ 'b[l1i][a4]ckh[o0]rs[e3]' then 'Black Horse Vital Honey (rappels RappelConso)'
    when c ~ 'p[i1l]nkp[uv]ss[yi1]?c[a4]t' then 'Pink Pussycat (avertissement FDA)'
    when c ~ 'rh[i1]n[o0]ch[o0]c[o0](?!l[a4]t)' or (e ~ '(^| )rh[i1]n[o0]( |$)' and e ~ '(^| )v[i1]p( |$)')
      then 'Rhino Choco VIP 10X (rappel FDA, tadalafil non déclaré)'
    when c ~ 'v[i1l]t[a4]lh[o0]n[e3]y' or c ~ 'm[i1][e3]lv[i1l]t[a4]l(?![a-z])'
      then 'Miel « Vital Honey » (vente suspendue par la fondatrice)'
    else null end
  from (select e, replace(e, ' ', '') as c from (
    select btrim(regexp_replace(
      translate(lower(regexp_replace(normalize(normalize(coalesce(t, ''), NFKC), NFD), '[̀-ͯ]', '', 'g')),
                'аеорсхуікмтнвѕοανικρτυ', 'aeopcxyikmthbsoavikptu'),
      '[^a-z0-9]+', ' ', 'g')) as e) n) x
$$;
-- Numérotation sans trou (une seule fois par document)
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
  update public.bellaia_pieces set numero = num,
    statut = case when p.type in ('facture','facture_acompte','avoir') then 'valide' else statut end,
    valide_le = case when p.type in ('facture','facture_acompte','avoir') then now() else valide_le end
  where id = p_id;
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
grant execute on function public.bellaia_numeroter_piece(uuid) to authenticated;
commit;
