/* ======================================================================
   Jeemko Lab : base des commandes (Supabase, PostgreSQL)
   Peut être relancé sans risque : les commandes déjà enregistrées sont gardées.

   Qui peut faire quoi :
   - un visiteur passe une commande, puis lit et commente la sienne, avec son lien secret
     ou avec son téléphone ET son code. Il ne peut jamais lister les commandes ;
   - l'atelier (comptes inscrits dans atelier_membres) voit et gère toutes les commandes ;
   - personne ne supprime une commande depuis le site : l'atelier l'archive.
   ====================================================================== */

create table if not exists public.commandes (
  code    text primary key,              -- JKL-XXXXX, tiré au hasard : il ne se devine pas
  jeton   text not null unique,          -- lien de suivi secret du client
  cle     uuid not null unique,          -- identifiant d'envoi : un nouvel essai ne crée pas de doublon
  tel     text not null,                 -- 9 chiffres, sans indicatif
  donnees jsonb not null,                -- la commande telle que le site l'affiche
  cree_le timestamptz not null default now(),
  maj     timestamptz not null default now()
);
create index if not exists commandes_cree_le on public.commandes (cree_le desc);
create index if not exists commandes_tel on public.commandes (tel, cree_le desc);

create table if not exists public.atelier_membres (
  user_id uuid primary key references auth.users (id) on delete cascade
);

-- Recherches ratées, pour bloquer celui qui essaie des codes au hasard
create table if not exists public.suivi_echecs (
  id bigint generated always as identity primary key,
  tel text not null,
  le  timestamptz not null default now()
);
create index if not exists suivi_echecs_tel on public.suivi_echecs (tel, le);

alter table public.commandes enable row level security;
alter table public.atelier_membres enable row level security; -- aucune règle : modifiable seulement depuis Supabase
alter table public.suivi_echecs enable row level security;    -- aucune règle : utilisée par les fonctions seulement

create or replace function public.est_atelier() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.atelier_membres where user_id = auth.uid())
$$;

drop policy if exists "atelier lit" on public.commandes;
create policy "atelier lit" on public.commandes for select to authenticated using ((select public.est_atelier()));

/* ---------- Petits outils ---------- */
create or replace function public.tel_sn(t text) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(regexp_replace(coalesce(t, ''), '\D', '', 'g'), '^221', '')
$$;

-- « 31 déc., 12:31 », le format de date du site, à l'heure de Dakar
create or replace function public.date_fr(t timestamptz, heure boolean default true) returns text
language sql stable set search_path = '' as $$
  select extract(day from d)::int || ' ' || (array['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'])[extract(month from d)::int]
    || case when heure then ', ' || to_char(d, 'HH24:MI') else '' end
  from (select t at time zone 'Africa/Dakar' as d) x
$$;

create or replace function public.fcfa(n numeric) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(round(n)::text, '(\d)(?=(\d{3})+$)', '\1 ', 'g') || ' FCFA'
$$;

create or replace function public.evenement(prefixe text, contenu jsonb) returns jsonb
language sql volatile set search_path = '' as $$
  select jsonb_build_object('id', prefixe || '-' || floor(extract(epoch from clock_timestamp()) * 1000)::bigint,
    'timestamp', public.date_fr(now())) || contenu
$$;

/* ---------- Ce que voit le client ----------
   La note interne, l'archivage et le poids des logos et photos restent à l'atelier. */
create or replace function public.vue_client(c public.commandes) returns jsonb
language sql stable set search_path = '' as $$
  select (c.donnees - 'archived') || jsonb_build_object('code', c.code, 'trackingToken', c.jeton, 'internalNote', '',
    'items', (select jsonb_agg(i #- '{config,customLogoDataUrl}' #- '{config,ideaPhotoUrl}' order by n) from jsonb_array_elements(c.donnees -> 'items') with ordinality as x(i, n)))
$$;

/* ---------- Passer une commande ----------
   Le code, le lien secret, la date, les frais de livraison, le total, l'acompte et les statuts sont fixés ici,
   jamais par le navigateur. Le paiement en ligne n'est pas branché : l'atelier vérifie chaque acompte. */
create or replace function public.passer_commande(p_cle uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c public.commandes;
  v_atelier boolean := public.est_atelier();
  v_tel text := public.tel_sn(p ->> 'tel');
  v_etat text := p ->> 'etat';
  v_moyen text := p ->> 'moyen';
  v_zone text; v_frais numeric; v_items jsonb; v_sous_total numeric; v_total numeric; v_acompte numeric;
  v_code text; v_texte text;
  v_lettres constant text := '23456789BCDFGHJKMNPQRSTVWXZ';
begin
  if p_cle is null or p is null then raise exception 'commande_invalide'; end if;
  -- Une commande à la fois : deux envois simultanés de la même commande ne peuvent pas se croiser
  perform pg_advisory_xact_lock(hashtext('jeemko.passer_commande'));
  select * into c from public.commandes where cle = p_cle;
  if found then return public.vue_client(c); end if;

  if length(p::text) > 3000000
    or length(v_tel) <> 9
    or length(trim(coalesce(p ->> 'nom', ''))) < 2
    or coalesce(v_etat, '') not in ('sent', 'unpaid', 'on_delivery')
    or coalesce(v_moyen, '') not in ('wave', 'orange_money', 'cash')
    or jsonb_typeof(p -> 'items') is distinct from 'array'
    or jsonb_array_length(p -> 'items') not between 1 and 50
  then raise exception 'commande_invalide'; end if;

  case p ->> 'zone'
    when 'dakar' then v_zone := 'Dakar (tous les quartiers)'; v_frais := 1000;
    when 'regions' then v_zone := 'Régions du Sénégal (groupage)'; v_frais := 2000;
    when 'pickup' then v_zone := 'Retrait à l’atelier (Yeumbeul, Dakar)'; v_frais := 0;
    else raise exception 'commande_invalide';
  end case;

  -- Protection contre les envois automatiques
  if not v_atelier and ((select count(*) from public.commandes where cree_le > now() - interval '1 hour') >= 200
    or (select count(*) from public.commandes where tel = v_tel and cree_le > now() - interval '1 hour') >= 10)
  then raise exception 'trop_de_commandes'; end if;

  -- Seuls les champs connus sont gardés, toujours sous forme de texte ou de nombre
  select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
      'id', 'it-' || n,
      'productId', left(coalesce(i ->> 'productId', ''), 80),
      'productName', left(coalesce(i ->> 'productName', ''), 300),
      'unitPrice', round((i ->> 'unitPrice')::numeric),
      'quantity', (i ->> 'quantity')::int,
      'model3d', left(coalesce(i ->> 'model3d', 'keychain-name'), 40),
      'imageUrl', case when i ->> 'imageUrl' ~ '^(photos/|data:image/)' then i ->> 'imageUrl' end,
      'config', jsonb_strip_nulls(jsonb_build_object(
        'colorId', left(coalesce(i #>> '{config,colorId}', 'yellow'), 60),
        'textColorId', left(i #>> '{config,textColorId}', 60),
        'text', left(coalesce(i #>> '{config,text}', ''), 200),
        'fontStyle', left(coalesce(i #>> '{config,fontStyle}', 'Bricolage'), 30),
        'reliefStyle', left(coalesce(i #>> '{config,reliefStyle}', 'relief'), 30),
        'finish', left(coalesce(i #>> '{config,finish}', 'satin'), 30),
        'size', case when i #>> '{config,size}' in ('S', 'M', 'L') then i #>> '{config,size}' else 'S' end,
        'logoPreset', left(coalesce(i #>> '{config,logoPreset}', 'none'), 30),
        'customLogoName', left(i #>> '{config,customLogoName}', 200),
        'customLogoDataUrl', case when i #>> '{config,customLogoDataUrl}' ~ '^data:image/(png|jpeg|webp);base64,' then i #>> '{config,customLogoDataUrl}' end,
        'tag', case when i #>> '{config,tag}' = 'true' then true end,
        'tagColorId', left(i #>> '{config,tagColorId}', 60),
        'idea', left(i #>> '{config,idea}', 1000),
        'ideaPhotoName', left(i #>> '{config,ideaPhotoName}', 200),
        'ideaPhotoUrl', case when i #>> '{config,ideaPhotoUrl}' ~ '^data:image/(png|jpeg|webp);base64,' then i #>> '{config,ideaPhotoUrl}' end,
        'stlFileName', left(i #>> '{config,stlFileName}', 200),
        'stlDimensionsMm', left(i #>> '{config,stlDimensionsMm}', 80),
        'stlId', left(i #>> '{config,stlId}', 80)))
    )) order by n),
    sum(round((i ->> 'unitPrice')::numeric) * (i ->> 'quantity')::int)
  into v_items, v_sous_total
  from jsonb_array_elements(p -> 'items') with ordinality as x(i, n);

  if exists (select 1 from jsonb_array_elements(v_items) i
    where coalesce((i ->> 'unitPrice')::numeric, 0) not between 100 and 20000000
       or coalesce((i ->> 'quantity')::int, 0) not between 1 and 1000
       or i ->> 'productName' = '')
  then raise exception 'commande_invalide'; end if;

  v_total := v_sous_total + v_frais;
  v_acompte := case when v_etat = 'on_delivery' then 0 else least(v_total, ceil(v_total * 0.5 / 100) * 100) end;
  v_texte := case v_etat
    when 'on_delivery' then 'Commande confirmée, paiement à la livraison'
    when 'sent' then 'Acompte de ' || public.fcfa(v_acompte) || ' envoyé par ' || case v_moyen when 'wave' then 'Wave' else 'Orange Money' end
    else 'Commande créée, acompte en attente' end;

  loop
    select 'JKL-' || string_agg(substr(v_lettres, 1 + get_byte(extensions.gen_random_bytes(1), 0) % length(v_lettres), 1), '')
      into v_code from generate_series(1, 5);
    exit when not exists (select 1 from public.commandes where code = v_code);
  end loop;

  insert into public.commandes (code, jeton, cle, tel, donnees) values (v_code, encode(extensions.gen_random_bytes(16), 'hex'), p_cle, v_tel,
    jsonb_strip_nulls(jsonb_build_object(
      'id', 'ord-' || floor(extract(epoch from clock_timestamp()) * 1000)::bigint,
      'createdAt', public.date_fr(now()),
      'dueDate', public.date_fr(now() + make_interval(hours => least(720, greatest(48, coalesce((p ->> 'delaiHeures')::numeric::int, 48)))), false),
      'customerName', left(trim(p ->> 'nom'), 120),
      'customerPhone', left(trim(p ->> 'tel'), 24),
      'customerAddress', case when p ->> 'zone' = 'pickup' then 'Yeumbeul, Dakar' else left(trim(coalesce(p ->> 'adresse', '')), 300) end,
      'deliveryZoneId', p ->> 'zone', 'deliveryZoneLabel', v_zone,
      'notifyChannel', case when p ->> 'canal' = 'sms' then 'sms' else 'whatsapp' end,
      'items', v_items, 'subtotal', v_sous_total, 'deliveryFee', v_frais, 'total', v_total,
      'depositRequired', v_acompte, 'paidAmount', 0, 'remainingBalance', v_total,
      'paymentMethod', v_moyen, 'orderStatus', 'in_progress',
      'paymentStatus', case when v_etat = 'sent' then 'to_verify' else 'deposit_unpaid' end,
      'productionStatus', 'to_validate', 'deliveryStatus', 'to_prepare',
      'internalNote', case when v_etat = 'on_delivery' then 'Paiement intégral à la livraison.' else '' end,
      'gift', coalesce(p ->> 'cadeau', '') = 'true',
      'sourceQuoteCode', left(p ->> 'devis', 40),
      'messages', '[]'::jsonb,
      'history', jsonb_build_array(public.evenement('h', jsonb_build_object('text', v_texte, 'actor', 'client'))),
      'timelineDates', jsonb_build_object('received', public.date_fr(now())))))
  returning * into c;
  return public.vue_client(c);
end $$;

/* ---------- Suivi du client ---------- */
-- Par lien secret : un lien par commande
create or replace function public.suivre_commandes(p_jetons text[]) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(public.vue_client(c) order by c.cree_le desc), '[]'::jsonb)
  from public.commandes c where c.jeton = any (p_jetons[1:50])
$$;

-- Par téléphone et code. Après 10 erreurs en une heure, la recherche est bloquée pour ce numéro.
create or replace function public.retrouver_commande(p_tel text, p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.commandes; v_tel text := public.tel_sn(p_tel);
begin
  if length(v_tel) <> 9 then return jsonb_build_object('etat', 'inconnue'); end if;
  perform pg_advisory_xact_lock(hashtext('jeemko.suivi.' || v_tel));
  if (select count(*) from public.suivi_echecs where tel = v_tel and le > now() - interval '1 hour') >= 10 then
    return jsonb_build_object('etat', 'bloquee');
  end if;
  select * into c from public.commandes where code = upper(trim(p_code)) and tel = v_tel;
  if found then return jsonb_build_object('etat', 'trouvee', 'commande', public.vue_client(c)); end if;
  delete from public.suivi_echecs where le < now() - interval '1 day';
  insert into public.suivi_echecs (tel) values (v_tel);
  return jsonb_build_object('etat', 'inconnue');
end $$;

create or replace function public.ecrire_message(p_jeton text, p_texte text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.commandes; v_texte text := left(trim(coalesce(p_texte, '')), 1000);
begin
  select * into c from public.commandes where jeton = p_jeton for update;
  if not found or v_texte = '' or jsonb_array_length(c.donnees -> 'messages') >= 200 then raise exception 'message_refuse'; end if;
  update public.commandes set maj = clock_timestamp(), donnees = jsonb_set(donnees, '{messages}',
    (donnees -> 'messages') || public.evenement('msg', jsonb_build_object('sender', 'client', 'text', v_texte)))
  where jeton = p_jeton returning * into c;
  return public.vue_client(c);
end $$;

-- Le client dit avoir envoyé l'acompte (Wave ou Orange Money) ou choisit de payer à la livraison (cash).
-- Rien n'est marqué comme payé ici : l'atelier vérifie à la main.
create or replace function public.annoncer_acompte(p_jeton text, p_moyen text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.commandes;
begin
  select * into c from public.commandes where jeton = p_jeton for update;
  if not found or coalesce(p_moyen, '') not in ('wave', 'orange_money', 'cash') then raise exception 'acompte_refuse'; end if;
  if c.donnees ->> 'paymentStatus' = 'deposit_unpaid' and (c.donnees ->> 'depositRequired')::numeric > 0 and c.donnees ->> 'orderStatus' = 'in_progress' then
    update public.commandes set maj = clock_timestamp(), donnees = donnees || jsonb_build_object('paymentMethod', p_moyen, 'depositNotFound', false)
      || case when p_moyen = 'cash' then jsonb_build_object('depositRequired', 0,
          'history', jsonb_build_array(public.evenement('h', jsonb_build_object('actor', 'client', 'text', 'Commande confirmée, paiement à la livraison'))) || (donnees -> 'history'))
        else jsonb_build_object('paymentStatus', 'to_verify',
          'history', jsonb_build_array(public.evenement('h', jsonb_build_object('actor', 'client', 'text',
            'Acompte de ' || public.fcfa((donnees ->> 'depositRequired')::numeric) || ' envoyé par ' || case p_moyen when 'wave' then 'Wave' else 'Orange Money' end))) || (donnees -> 'history')) end
    where jeton = p_jeton returning * into c;
  end if;
  return public.vue_client(c);
end $$;

-- Un seul avis par commande livrée ; il arrive dans les messages de la commande
create or replace function public.laisser_avis(p_jeton text, p_note int, p_texte text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.commandes; v_texte text := left(trim(coalesce(p_texte, '')), 1000);
begin
  select * into c from public.commandes where jeton = p_jeton for update;
  if not found or v_texte = '' or coalesce(p_note, 0) not between 1 and 5 or c.donnees ->> 'deliveryStatus' <> 'delivered' or c.donnees ? 'reviewSubmitted'
  then raise exception 'avis_refuse'; end if;
  update public.commandes set maj = clock_timestamp(), donnees = donnees || jsonb_build_object('reviewSubmitted', true,
    'messages', (donnees -> 'messages') || public.evenement('msg', jsonb_build_object('sender', 'client', 'text', 'Avis ' || p_note || '/5 : ' || v_texte)))
  where jeton = p_jeton returning * into c;
  return public.vue_client(c);
end $$;

/* ---------- Atelier ----------
   Seuls les champs modifiés sont envoyés. Les messages et l'historique s'ajoutent ligne par ligne :
   ce que le client a envoyé entre-temps n'est jamais effacé. */
create or replace function public.modifier_commande(p_code text, p_champs jsonb, p_historique text default null, p_message text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.commandes; v_champs jsonb; v_message text := left(trim(coalesce(p_message, '')), 1000);
begin
  if not public.est_atelier() then raise exception 'acces_refuse' using errcode = '42501'; end if;
  select coalesce(jsonb_object_agg(k, v), '{}'::jsonb) into v_champs from jsonb_each(coalesce(p_champs, '{}'::jsonb)) as x(k, v)
  where k in ('dueDate', 'isLate', 'archived', 'paidAmount', 'remainingBalance', 'paymentMethod', 'orderStatus', 'paymentStatus',
    'productionStatus', 'deliveryStatus', 'internalNote', 'depositNotFound', 'timelineDates');
  update public.commandes set maj = clock_timestamp(), donnees = donnees || v_champs
    || case when coalesce(p_historique, '') = '' then '{}'::jsonb else jsonb_build_object('history',
      jsonb_build_array(public.evenement('h', jsonb_build_object('actor', 'atelier', 'text', left(p_historique, 300)))) || (donnees -> 'history')) end
    || case when v_message = '' then '{}'::jsonb else jsonb_build_object('messages',
      (donnees -> 'messages') || public.evenement('msg', jsonb_build_object('sender', 'atelier', 'text', v_message))) end
  where code = p_code returning * into c;
  if not found then raise exception 'commande_inconnue'; end if;
  return jsonb_build_object('code', c.code, 'jeton', c.jeton, 'maj', c.maj, 'donnees', c.donnees);
end $$;

/* ---------- Droits ---------- */
revoke all on public.commandes, public.atelier_membres, public.suivi_echecs from anon, authenticated;
grant select on public.commandes to authenticated; -- limité à l'atelier par la règle ci-dessus
revoke all on function public.est_atelier(), public.tel_sn(text), public.date_fr(timestamptz, boolean), public.fcfa(numeric), public.evenement(text, jsonb),
  public.vue_client(public.commandes), public.passer_commande(uuid, jsonb), public.suivre_commandes(text[]), public.retrouver_commande(text, text),
  public.ecrire_message(text, text), public.annoncer_acompte(text, text), public.laisser_avis(text, int, text),
  public.modifier_commande(text, jsonb, text, text) from public, anon, authenticated;
grant execute on function public.passer_commande(uuid, jsonb), public.suivre_commandes(text[]), public.retrouver_commande(text, text),
  public.ecrire_message(text, text), public.annoncer_acompte(text, text), public.laisser_avis(text, int, text) to anon, authenticated;
grant execute on function public.est_atelier(), public.modifier_commande(text, jsonb, text, text) to authenticated;
