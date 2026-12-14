-- 0173 — Facturation : contrôles de validation DANS la base (GO de la fondatrice du 14/12/2026, sous conditions).
-- Objet : la route /api/admin/pieces/valider contrôle déjà avant numérotation, mais bellaia_numeroter_piece()
-- reste appelable directement par la session de la fondatrice. Cette migration place les mêmes contrôles dans la
-- fonction elle-même, pour les factures et factures d'acompte :
--   • cliente/client, adresse et commune, date de vente, au moins une ligne ;
--   • date d'émission : pas dans le futur ; égale à aujourd'hui (Cayenne) pour un brouillon importé ;
--   • continuité chronologique de la série (date ≥ dernière facture numérotée de la même série et de la même année) ;
--   • « numéro d'origine prévu » non confirmé : refus ;
--   • Guardian : ligne sous surveillance (même offerte) ou blocage marqué → refus, sauf opération passée documentée
--     (attestation, date de remise réelle — du jour même ou antérieure, jamais future —, référence et lot renseignés) ;
--   • verrou consultatif par série et par année : deux validations simultanées ne peuvent ni se doubler ni
--     casser l'ordre chronologique.
--   • numéro écrit UNIQUEMENT par le moteur : une écriture directe de « numero » (UPDATE ou INSERT) est refusée,
--     sauf import d'archive (source_table = 'import_pdf_archive') portant un numéro hors des séries Bellaïa ;
--   • une validation refusée lève une exception AVANT l'incrément du compteur : aucun numéro consommé.
-- Inchangé : numérotation PREFIXE-ANNÉE-NNNN, compteur atomique, un document déjà numéroté renvoie son numéro,
-- inscription au suivi des factures (bellaia_factures), droits d'exécution. Aucune donnée modifiée.
-- Guardian : la détection « Pussycat » + miel/chocolat (sans « Pink ») s'applique aussi au catalogue (triggers 0171).
-- Retour arrière : supabase/migrations/rollback/0173_facturation_controles_serveur_rollback.sql — retire les contrôles métier
-- (corps 0108) mais CONSERVE la garde du numéro et la détection Guardian : aucune faille réintroduite.
begin;

-- Guardian : « Pussycat » + miel / honey / chocolat détecté même sans « Pink » (règle identique au code, conformiteProduits.ts).
create or replace function public.guardian_reference_surveillee(t text)
returns text language sql immutable parallel safe set search_path = '' as $$
  select case
    when c ~ 'b[l1i][a4]ckh[o0]rs[e3]' then 'Black Horse Vital Honey (rappels RappelConso)'
    when c ~ 'p[i1l]nkp[uv]ss[yi1]?c[a4]t' or (c ~ 'p[uv]ss[yi1]?c[a4]t' and c ~ '(m[i1][e3]l|h[o0]n[e3]y|ch[o0]c[o0])') then 'Pink Pussycat (avertissement FDA)'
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

create or replace function public.bellaia_numeroter_piece(p_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare p public.bellaia_pieces; pre text; an int; n int; num text; auj date; derniere date; l jsonb; surveille boolean := false; op jsonb;
begin
  if not public.is_fondatrice() then raise exception 'Réservé à la fondatrice'; end if;
  select * into p from public.bellaia_pieces where id = p_id for update;
  if not found then raise exception 'Document introuvable'; end if;
  if p.numero is not null then return p.numero; end if;
  pre := case p.type when 'devis' then 'DEV' when 'facture' then 'FAC' when 'facture_acompte' then 'FAA' when 'avoir' then 'AV'
    when 'bon_commande' then 'BC' when 'bon_achat' then 'BA' when 'bon_livraison' then 'BL' when 'bon_transport' then 'BT'
    when 'bon_envoi' then 'BE' when 'bordereau_envoi' then 'BDE' when 'bordereau_expedition' then 'BEX' when 'recu' then 'REC' else 'CR' end;
  an := extract(year from p.date_document)::int;
  -- Une validation à la fois par série et par année (ordre chronologique garanti)
  perform pg_advisory_xact_lock(hashtext('bellaia_serie:' || pre || ':' || an));

  if p.type in ('facture', 'facture_acompte') then
    auj := (now() at time zone 'America/Cayenne')::date;
    if coalesce(btrim(p.destinataire->>'nom'), '') = '' then raise exception 'Validation refusée : nom de la cliente ou du client manquant.'; end if;
    if coalesce(btrim(p.destinataire->>'adresse'), '') = '' or coalesce(btrim(p.destinataire->>'ville'), '') = '' then raise exception 'Validation refusée : adresse de facturation et commune à renseigner.'; end if;
    if coalesce(btrim(p.champs->>'date_prestation'), '') = '' then raise exception 'Validation refusée : date de la vente à renseigner.'; end if;
    if jsonb_array_length(coalesce(p.lignes, '[]'::jsonb)) = 0 then raise exception 'Validation refusée : aucune ligne.'; end if;
    if coalesce(btrim(p.champs->>'numero_origine_prevu'), '') <> '' then raise exception 'Validation refusée : numéro d''origine prévu (%) non confirmé.', p.champs->>'numero_origine_prevu'; end if;
    if p.date_document > auj then raise exception 'Validation refusée : date d''émission dans le futur.'; end if;
    if p.champs ? 'import' and p.date_document <> auj then raise exception 'Validation refusée : la date d''émission doit être la date réelle (%).', to_char(auj, 'DD/MM/YYYY'); end if;
    select max(date_document) into derniere from public.bellaia_pieces
      where type = p.type and numero like pre || '-' || an || '-%';
    if derniere is not null and p.date_document < derniere then raise exception 'Validation refusée : continuité chronologique (dernière facture de la série datée du %).', to_char(derniere, 'DD/MM/YYYY'); end if;
    for l in select * from jsonb_array_elements(coalesce(p.lignes, '[]'::jsonb)) loop
      if public.guardian_reference_surveillee(coalesce(l->>'designation', '') || ' ' || coalesce(l->>'detail', '')) is not null then surveille := true; end if;
    end loop;
    if surveille or coalesce((p.champs->>'blocage_sanitaire')::boolean, false) then
      op := p.champs->'operation_passee';
      if op is null or coalesce((op->>'attestation')::boolean, false) is not true
         or coalesce(op->>'date_remise', '') !~ '^\d{4}-\d{2}-\d{2}$' or (op->>'date_remise')::date > auj
         or coalesce(btrim(op->>'references_lots'), '') = '' then
        raise exception 'Validation refusée : référence sous surveillance sanitaire (aucune nouvelle vente ni distribution, même offerte). Documentez l''opération passée.';
      end if;
    end if;
  end if;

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
  if p.type in ('facture','facture_acompte') then
    insert into public.bellaia_factures (reference, business_unit, source_table, client_nom, client_tel, client_email, lignes, sous_total, tva_total, total_ttc, acompte, acompte_paye, solde, statut, date_emission, date_echeance, notes)
    values (num, p.bu, 'bellaia_pieces', coalesce(p.destinataire->>'nom', ''), p.destinataire->>'telephone', p.destinataire->>'email', p.lignes,
            p.total_ht, p.total_tva, p.total_ttc, p.acompte, false, p.total_ttc - p.acompte, 'emise', p.date_document, p.date_echeance, 'Document ' || p.id::text)
    on conflict (reference) do nothing;
  end if;
  return num;
end $$;
revoke all on function public.bellaia_numeroter_piece(uuid) from public;
revoke all on function public.bellaia_numeroter_piece(uuid) from anon;   -- droit hérité des privilèges par défaut : jamais nécessaire
grant execute on function public.bellaia_numeroter_piece(uuid) to authenticated;

-- Garde : le numéro d'un document ne s'écrit que par bellaia_numeroter_piece (drapeau de transaction).
create or replace function public.bellaia_pieces_garde_numero() returns trigger
language plpgsql set search_path = public as $$
begin
  if (tg_op = 'INSERT' and new.numero is not null) or (tg_op = 'UPDATE' and new.numero is distinct from old.numero) then
    -- drapeau posé par bellaia_numeroter_piece (SECURITY DEFINER : current_user = propriétaire, jamais authenticated/anon)
    if coalesce(current_setting('bellaia.numerotation', true), '') = 'on' and current_user not in ('authenticated', 'anon') then return new; end if;
    if tg_op = 'INSERT' and new.source_table = 'import_pdf_archive'
       and new.numero !~ '^(DEV|FAC|FAA|AV|BC|BA|BL|BT|BE|BDE|BEX|REC|CR)-[0-9]{4}-[0-9]{4}$' then return new; end if;
    raise exception 'Numéro refusé : il est attribué uniquement par le moteur de numérotation (import d''archive : numéro d''origine hors séries Bellaïa).';
  end if;
  return new;
end $$;
do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'bellaia_pieces_garde_numero') then
    create trigger bellaia_pieces_garde_numero before insert or update on public.bellaia_pieces for each row execute function public.bellaia_pieces_garde_numero();
  end if;
end $$;

commit;
