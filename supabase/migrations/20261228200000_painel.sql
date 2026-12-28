-- Etapa 6: painel de administração.

-- Anunciante cadastrado pela equipe ------------------------------------------
-- Não tem conta de acesso. Em vez do aceite no cadastro, fica a data em que a
-- equipe confirmou ter a autorização do anunciante.
alter table public.advertisers alter column user_id drop not null;
alter table public.advertisers add column authorized_at timestamptz;
alter table public.advertisers add constraint advertisers_account_or_authorized
  check (user_id is not null or authorized_at is not null);

grant insert on public.advertisers to authenticated;
create policy "cadastrar anunciante" on public.advertisers for insert to authenticated
  with check (user_id is null and (select private.has_role('admin', 'operator')));

create or replace function private.protect_advertiser() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' then
    if new.id <> old.id or new.user_id is distinct from old.user_id
       or new.authorized_at is distinct from old.authorized_at or new.created_at <> old.created_at then
      raise exception 'field not editable' using errcode = '42501';
    end if;
    if new.status <> old.status and not private.has_role('admin', 'operator') then
      raise exception 'status is managed by the administration' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

create or replace function private.advertiser_visible(advertiser uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.advertisers a
    left join public.profiles p on p.id = a.user_id
    where a.id = advertiser and a.status = 'active' and (a.user_id is null or p.status = 'active')
  );
$$;

-- Destinos: texto de apresentação editável -------------------------------------
alter table public.destinations add constraint destinations_description_size check (char_length(description) <= 300);

-- Planos por período -----------------------------------------------------------
-- O site mostra os publicados. A oferta é o convite de lançamento e pode ser apagada no painel.
alter table public.plans rename column price to price_quarterly;
alter table public.plans
  add column price_semiannual numeric(10, 2) not null check (price_semiannual >= 0),
  add column price_annual numeric(10, 2) not null check (price_annual >= 0),
  add column display_order int not null default 0,
  add column tagline text check (char_length(tagline) <= 120),
  add column offer text check (char_length(offer) <= 120),
  add constraint plans_name_unique unique (name);
insert into public.plans (name, price_quarterly, price_semiannual, price_annual, listing_limit, image_limit, display_order, status, tagline, offer, benefits) values
  ('Essencial', 99.90, 179.90, 299.90, 1, 8, 1, 'published', 'Sua hospedagem na frente de quem já planeja a viagem.', '90 dias grátis para os 20 primeiros anunciantes',
    array['1 anúncio com página própria', 'Até 8 fotos', 'Localização no mapa', 'Contato direto no seu WhatsApp', 'Sem comissão sobre reservas']),
  ('Destaque', 179.90, 319.90, 539.90, 1, 15, 2, 'published', 'Apareça antes e seja visto por mais viajantes.', null,
    array['Tudo do Essencial', 'Até 15 fotos', 'Posição acima do Essencial na busca', 'Destaque na página inicial', '1 post por mês nas redes do Aluga Porto']);

-- Resumo do painel ---------------------------------------------------------------
-- Roda com as permissões de quem chama: cada papel só conta o que pode ver.
create function public.admin_summary() returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
begin
  if not private.has_role('admin', 'operator', 'editor') then
    raise exception 'team only' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'listings', (select coalesce(jsonb_object_agg(s.status, s.n), '{}'::jsonb)
      from (select status, count(*) as n from public.accommodations group by status) s),
    'advertisers', (select count(*) from public.advertisers),
    'advertisers_active', (select count(*) from public.advertisers where status = 'active'),
    'reports_open', (select count(*) from public.reports where status <> 'closed'),
    'reviews_pending', (select count(*) from public.reviews where status = 'pending'),
    'guide_drafts', (select count(*) from public.beaches where status = 'draft')
      + (select count(*) from public.attractions where status = 'draft'),
    'views_30d', (select count(*) from public.analytics
      where event_type = 'view' and event_date > now() - interval '30 days'),
    'clicks_30d', (select count(*) from public.analytics
      where event_type = 'whatsapp_click' and event_date > now() - interval '30 days'),
    'subscriptions_active', (select count(*) from public.subscriptions
      where status = 'active' and expiration_date >= current_date),
    'subscriptions_expired', (select count(*) from public.subscriptions
      where status = 'expired' or (status = 'active' and expiration_date < current_date)),
    'by_destination', (select coalesce(jsonb_agg(jsonb_build_object('name', d.name, 'total', d.total, 'published', d.published) order by d.display_order), '[]'::jsonb)
      from (select x.name, x.display_order, count(a.id) as total, count(a.id) filter (where a.status = 'published') as published
        from public.destinations x left join public.accommodations a on a.destination_id = x.id
        where x.status = 'published' group by x.id) d),
    'by_category', (select coalesce(jsonb_agg(jsonb_build_object('name', c.name, 'total', c.total, 'published', c.published) order by c.display_order), '[]'::jsonb)
      from (select x.name, x.display_order, count(a.id) as total, count(a.id) filter (where a.status = 'published') as published
        from public.accommodation_categories x left join public.accommodations a on a.category_id = x.id
        where x.status = 'published' group by x.id) c)
  );
end $$;

-- Equipe ---------------------------------------------------------------------------
-- Só o administrador principal lê. O e-mail vem do acesso confirmado, e não do
-- contato do cadastro, que qualquer anunciante pode trocar.
create function public.admin_team(search_email text default null)
returns table (id uuid, name text, email text, role public.user_role, status public.account_status)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.has_role('admin') then
    raise exception 'main administrator only' using errcode = '42501';
  end if;
  return query
    select p.id, p.name, u.email::text, p.role, p.status
    from public.profiles p join auth.users u on u.id = p.id
    where p.role <> 'advertiser'
       or (u.email_confirmed_at is not null and lower(u.email) = lower(trim(search_email)))
    order by p.name;
end $$;

revoke all on function public.admin_summary(), public.admin_team(text) from public, anon;
grant execute on function public.admin_summary(), public.admin_team(text) to authenticated;
