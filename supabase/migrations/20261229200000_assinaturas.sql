-- Etapa 7: assinaturas, Pix conferido pela equipe, limites por plano e avisos.

-- O dia de vencimento é o da Bahia, não o do servidor.
create function private.today() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'America/Bahia')::date $$;

-- Ajustes comerciais, em uma linha só -------------------------------------------
create table public.commercial_settings (
  id uuid primary key default gen_random_uuid(),
  only_row boolean not null default true unique check (only_row),
  -- Chave aleatória, e-mail, telefone (+55) ou CNPJ. CPF não entra: ela aparece para os anunciantes.
  pix_key text check (
    pix_key ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' or pix_key ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
    or pix_key ~ '^\+55[0-9]{10,11}$' or pix_key ~ '^[0-9]{14}$'),
  pix_holder text check (char_length(pix_holder) between 2 and 25),
  trial_days int not null default 90 check (trial_days between 1 and 365),
  trial_slots int not null default 20 check (trial_slots between 0 and 1000),
  check (char_length(pix_key) <= 77),
  check (pix_key is null or pix_holder is not null)
);
insert into public.commercial_settings default values;
alter table public.commercial_settings enable row level security;
grant select, update on public.commercial_settings to authenticated;
grant all on public.commercial_settings to service_role;
create policy "ver ajustes" on public.commercial_settings for select to authenticated using ((select private.account_active()));
create policy "editar ajustes" on public.commercial_settings for update to authenticated
  using ((select private.has_role('admin'))) with check ((select private.has_role('admin')));

-- Assinaturas -----------------------------------------------------------------------
-- Cada linha é um período. Pedido ainda não pago: status active e payment_status pending.
alter table public.plans add column highlight boolean not null default false;
update public.plans set highlight = true where name = 'Destaque';
alter table public.subscriptions
  add column period text not null default 'quarterly' check (period in ('trial', 'quarterly', 'semiannual', 'annual')),
  add column listing_limit int check (listing_limit between 1 and 100),
  add column highlighted boolean not null default false;
comment on column public.subscriptions.listing_limit is 'Pacote combinado com quem tem vários imóveis. Vazio: vale o limite do plano.';
create unique index subscriptions_one_request on public.subscriptions (advertiser_id)
  where status = 'active' and payment_status = 'pending';
create unique index subscriptions_one_trial on public.subscriptions (advertiser_id) where period = 'trial';

-- Assinatura que vale hoje, com 5 dias de tolerância depois do vencimento.
create function private.current_subscription(advertiser uuid) returns setof public.subscriptions
language sql stable security definer set search_path = '' as $$
  select s.* from public.subscriptions s join public.plans p on p.id = s.plan_id
  where s.advertiser_id = advertiser and s.status = 'active' and s.payment_status = 'paid'
    and s.start_date <= private.today() and s.expiration_date + 5 >= private.today()
  order by (s.expiration_date >= private.today()) desc, p.display_order desc, s.expiration_date desc
  limit 1;
$$;

-- Sem plano em dia, o anúncio sai do site. Nada é apagado.
create or replace function private.advertiser_visible(advertiser uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.advertisers a
    left join public.profiles p on p.id = a.user_id
    where a.id = advertiser and a.status = 'active' and (a.user_id is null or p.status = 'active')
  ) and exists (select 1 from private.current_subscription(advertiser));
$$;

create function private.has_highlight(advertiser uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.current_subscription(advertiser) s join public.plans p on p.id = s.plan_id where p.highlight);
$$;

-- Motivo para não publicar, ou null quando está tudo certo.
create function private.publish_block(advertiser uuid, listing uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  anuncios int;
  fotos int;
begin
  select coalesce(s.listing_limit, p.listing_limit), p.image_limit into anuncios, fotos
  from private.current_subscription(advertiser) s join public.plans p on p.id = s.plan_id;
  if not found then return 'plan required'; end if;
  if (select count(*) from public.accommodations a
      where a.advertiser_id = advertiser and a.status = 'published' and a.id <> listing) >= anuncios then
    return 'listing limit reached';
  end if;
  if (select count(*) from public.accommodation_images i where i.accommodation_id = listing) > fotos then
    return 'image limit exceeded';
  end if;
  return null;
end $$;

-- Confere o plano quando a equipe publica e liga o destaque de quem tem direito.
create function private.apply_plan_rules() returns trigger
language plpgsql set search_path = '' as $$
declare motivo text;
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status <> 'published') then
    if current_user = 'authenticated' then
      motivo := private.publish_block(new.advertiser_id, new.id);
      if motivo is not null then raise exception '%', motivo using errcode = '23514'; end if;
    end if;
    if private.has_highlight(new.advertiser_id) then new.featured := true; end if;
  end if;
  return new;
end $$;
create trigger require_plan before insert or update on public.accommodations
  for each row execute function private.apply_plan_rules();

create or replace function private.limit_images() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  dono uuid;
  limite int;
begin
  select advertiser_id into dono from public.accommodations where id = new.accommodation_id for update;
  select p.image_limit into limite from private.current_subscription(dono) s join public.plans p on p.id = s.plan_id;
  if (select count(*) from public.accommodation_images where accommodation_id = new.accommodation_id) >= least(15, coalesce(limite, 15)) then
    raise exception 'image limit reached' using errcode = '23514';
  end if;
  return new;
end $$;

-- Liga e desliga o destaque só quando o plano começa ou acaba. Entre uma coisa e
-- outra, vale o que a equipe escolher no painel.
create function private.sync_highlights() returns void
language plpgsql security definer set search_path = '' as $$
declare s record;
begin
  for s in select x.id, x.advertiser_id from public.subscriptions x join public.plans p on p.id = x.plan_id
    where p.highlight and not x.highlighted and x.status = 'active' and x.payment_status = 'paid'
      and private.today() between x.start_date and x.expiration_date + 5
  loop
    update public.accommodations set featured = true where advertiser_id = s.advertiser_id and status = 'published' and not featured;
    update public.subscriptions set highlighted = true where id = s.id;
  end loop;
  for s in select x.id, x.advertiser_id from public.subscriptions x
    where x.highlighted and (x.status <> 'active' or x.payment_status <> 'paid' or x.expiration_date + 5 < private.today())
  loop
    if not private.has_highlight(s.advertiser_id) then
      update public.accommodations set featured = false where advertiser_id = s.advertiser_id and featured;
    end if;
    update public.subscriptions set highlighted = false where id = s.id;
  end loop;
end $$;

-- E-mails --------------------------------------------------------------------------
-- Fila com nova tentativa. A chave do Resend, o e-mail da equipe (aviso_email) e o
-- remetente com domínio próprio (email_remetente) ficam no Vault. Sem o remetente,
-- só a equipe recebe: o serviço não entrega a terceiros sem domínio confirmado.
create table private.email_outbox (
  id uuid primary key default gen_random_uuid(),
  dedupe_key text not null unique,
  recipient text, -- vazio: a equipe
  subject text not null,
  body text not null,
  attempts int not null default 0,
  request_id bigint,
  requested_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
revoke all on private.email_outbox from public, anon, authenticated;
alter table private.email_outbox enable row level security;

create function private.send_emails() returns void
language plpgsql security definer set search_path = '' as $$
declare
  e record;
  chave text;
  equipe text;
  remetente text;
  resposta int;
begin
  if not pg_try_advisory_xact_lock(720260001) then return; end if;
  for e in select * from private.email_outbox where request_id is not null and sent_at is null loop
    select r.status_code into resposta from net._http_response r where r.id = e.request_id;
    if not found and e.requested_at > now() - interval '30 minutes' then continue; end if;
    update private.email_outbox set request_id = null, sent_at = case when resposta between 200 and 299 then now() end where id = e.id;
  end loop;

  select decrypted_secret into chave from vault.decrypted_secrets where name = 'resend_api_key';
  select decrypted_secret into equipe from vault.decrypted_secrets where name = 'aviso_email';
  select decrypted_secret into remetente from vault.decrypted_secrets where name = 'email_remetente';
  if chave is null or equipe is null then return; end if;

  -- Poucos por vez, por causa do limite do serviço. Depois de 5 tentativas ou 3 dias, desiste.
  for e in select * from private.email_outbox
    where sent_at is null and request_id is null and attempts < 5 and created_at > now() - interval '3 days'
      and (recipient is null or remetente is not null)
    order by created_at limit 2
  loop
    update private.email_outbox set attempts = attempts + 1, requested_at = now(), request_id = net.http_post(
      url := 'https://api.resend.com/emails',
      headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || trim(chave), 'Idempotency-Key', e.id),
      body := jsonb_build_object(
        'from', coalesce(trim(remetente), 'Aluga Porto <onboarding@resend.dev>'),
        'to', jsonb_build_array(trim(coalesce(e.recipient, equipe))),
        'subject', e.subject, 'text', e.body),
      timeout_milliseconds := 10000
    ) where id = e.id;
  end loop;
end $$;

create function private.queue_email(dedupe text, destino text, assunto text, texto text) returns void
language sql security definer set search_path = '' as $$
  insert into private.email_outbox (dedupe_key, recipient, subject, body) values (dedupe, destino, assunto, texto)
  on conflict (dedupe_key) do nothing;
$$;

-- Rotina do dia: vencimentos, destaque e avisos.
create function private.subscriptions_daily() returns void
language plpgsql security definer set search_path = '' as $$
declare
  s record;
  hoje date := private.today();
  tipo text;
  quando text;
  site text := 'https://mesquitaigorsaas.github.io/alugaportoba';
  tem_remetente boolean := exists (select 1 from vault.decrypted_secrets where name = 'email_remetente');
  resumo text := '';
begin
  for s in
    select x.id, x.expiration_date, x.period, p.name as plano, a.business_name, a.id as anunciante,
      case when a.user_id is null then a.contact_email else u.email end as email
    from public.subscriptions x
    join public.plans p on p.id = x.plan_id
    join public.advertisers a on a.id = x.advertiser_id
    left join auth.users u on u.id = a.user_id
    where x.status = 'active' and x.payment_status = 'paid' and x.expiration_date <= hoje + 7
      and not exists (select 1 from public.subscriptions y where y.advertiser_id = x.advertiser_id and y.id <> x.id
        and y.status = 'active' and y.payment_status = 'paid' and y.expiration_date > x.expiration_date)
    order by x.expiration_date
  loop
    tipo := case when s.expiration_date > hoje then '7dias' when s.expiration_date + 5 >= hoje then 'hoje' else 'fim' end;
    quando := to_char(s.expiration_date, 'DD/MM/YYYY');
    if not exists (select 1 from private.email_outbox o where o.dedupe_key = 'equipe-' || tipo || '-' || s.id) then
      resumo := resumo || format(E'- %s, plano %s: %s em %s\n', s.business_name, s.plano,
        case when s.expiration_date >= hoje then 'vence' when tipo = 'hoje' then 'venceu' else 'saiu do ar, venceu' end, quando);
      -- Marca cada aviso para não repetir amanhã. O texto vai junto no resumo do dia.
      insert into private.email_outbox (dedupe_key, subject, body, sent_at) values ('equipe-' || tipo || '-' || s.id, 'no resumo do dia', '', now());
    end if;
    if tem_remetente and s.email is not null then
      perform private.queue_email('anunciante-' || tipo || '-' || s.id, s.email,
        case tipo when '7dias' then 'Seu plano no Aluga Porto vence em ' || quando
          when 'hoje' then case when s.expiration_date = hoje then 'Seu plano no Aluga Porto vence hoje' else 'Seu plano no Aluga Porto venceu em ' || quando end
          else 'Seu anúncio saiu do ar no Aluga Porto' end,
        format(E'Olá, %s!\n\n%s\n\nPara renovar, entre na sua conta:\n%s/conta/plano/\n\nNão há cobrança automática.\nAluga Porto', s.business_name,
          case tipo when '7dias' then format('O plano %s vence em %s. Renove antes para o seu anúncio continuar no ar.', s.plano, quando)
            when 'hoje' then format('O plano %s %s. O anúncio continua no ar até %s.', s.plano, case when s.expiration_date = hoje then 'vence hoje' else 'venceu em ' || quando end, to_char(s.expiration_date + 5, 'DD/MM/YYYY'))
            else format('O plano %s venceu em %s e o anúncio saiu do ar. Seus textos e fotos continuam guardados.', s.plano, quando) end, site));
    end if;
  end loop;
  if resumo <> '' then
    perform private.queue_email('resumo-' || hoje, null, 'Planos vencendo no Aluga Porto', E'Situação dos planos:\n\n' || resumo || E'\nPara ver todos:\n' || site || '/admin/assinaturas/');
  end if;
  update public.subscriptions set status = 'expired' where status = 'active' and payment_status = 'paid' and expiration_date + 5 < hoje;
  perform private.sync_highlights();
end $$;

-- Pedidos, vagas grátis e confirmação ------------------------------------------------
create function public.trial_slots_left() returns int
language sql stable security definer set search_path = '' as $$
  select case when exists (select 1 from public.plans where status = 'published' and offer is not null)
    then greatest(0, c.trial_slots - (select count(*)::int from public.subscriptions where period = 'trial' and status <> 'cancelled'))
    else 0 end
  from public.commercial_settings c;
$$;

-- Sem alvo, é o anunciante da sessão. Com alvo, só o administrador principal.
create function private.target_advertiser(target uuid) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare dono uuid;
begin
  if target is null then
    dono := private.my_advertiser_id();
  elsif private.has_role('admin') then
    select id into dono from public.advertisers where id = target;
  end if;
  if dono is null then raise exception 'not allowed' using errcode = '42501'; end if;
  return dono;
end $$;

create function public.start_trial(target uuid default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  dono uuid := private.target_advertiser(target);
  plano uuid;
  dias int;
  nova uuid;
begin
  -- A trava na linha única evita passar do número de vagas.
  select trial_days into dias from public.commercial_settings for update;
  if public.trial_slots_left() < 1 then raise exception 'no trial left' using errcode = 'P0002'; end if;
  if exists (select 1 from public.subscriptions where advertiser_id = dono and payment_status <> 'pending') then
    raise exception 'trial is for new advertisers' using errcode = '23505';
  end if;
  select id into plano from public.plans where status = 'published' and offer is not null order by display_order limit 1;
  update public.subscriptions set status = 'cancelled' where advertiser_id = dono and status = 'active' and payment_status = 'pending';
  insert into public.subscriptions (advertiser_id, plan_id, period, start_date, expiration_date, payment_status)
  values (dono, plano, 'trial', private.today(), private.today() + dias - 1, 'paid') returning id into nova;
  perform private.sync_highlights();
  perform private.queue_email('gratis-' || nova, null, 'Nova vaga grátis usada no Aluga Porto',
    format(E'%s começou o período grátis.\nVagas que restam: %s.', (select business_name from public.advertisers where id = dono), public.trial_slots_left()));
  return nova;
end $$;

-- Cria o pedido, ou troca o que ainda não foi pago. O preço vem sempre do banco.
create function public.request_plan(plan uuid, plan_period text, target uuid default null, custom_amount numeric default null, custom_listings int default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  dono uuid := private.target_advertiser(target);
  valor numeric(10, 2);
  nome text;
  pedido uuid;
begin
  if (custom_amount is not null or custom_listings is not null) and not (target is not null and private.has_role('admin')) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  select p.name, case plan_period when 'quarterly' then p.price_quarterly when 'semiannual' then p.price_semiannual when 'annual' then p.price_annual end
  into nome, valor from public.plans p where p.id = plan and p.status = 'published';
  valor := coalesce(custom_amount, valor);
  if nome is null or valor is null or valor < 0 or plan_period not in ('quarterly', 'semiannual', 'annual') then
    raise exception 'invalid plan' using errcode = '22023';
  end if;
  perform 1 from public.advertisers where id = dono for update;
  select id into pedido from public.subscriptions where advertiser_id = dono and status = 'active' and payment_status = 'pending' for update;
  if pedido is null then
    insert into public.subscriptions (advertiser_id, plan_id, period, listing_limit, start_date, expiration_date)
    values (dono, plan, plan_period, custom_listings, private.today(), private.today()) returning id into pedido;
    insert into public.subscription_payments (subscription_id, amount, due_date) values (pedido, valor, private.today() + 3);
  else
    update public.subscriptions set plan_id = plan, period = plan_period, listing_limit = custom_listings where id = pedido;
    update public.subscription_payments set amount = valor, due_date = private.today() + 3 where subscription_id = pedido and status = 'pending';
  end if;
  if target is null then
    perform private.queue_email('pedido-' || dono || '-' || private.today(), null, 'Pedido de plano no Aluga Porto',
      format(E'%s pediu o plano %s.\n\nConfira o Pix no banco e confirme em:\nhttps://mesquitaigorsaas.github.io/alugaportoba/admin/assinaturas/',
        (select business_name from public.advertisers where id = dono), nome));
  end if;
  return pedido;
end $$;

-- expected evita confirmar um valor diferente do que estava na tela.
create function public.confirm_payment(payment uuid, expected numeric, start_now boolean) returns date
language plpgsql security definer set search_path = '' as $$
declare
  pg public.subscription_payments;
  s public.subscriptions;
  inicio date := private.today();
  fim date;
begin
  if not private.has_role('admin') then raise exception 'main administrator only' using errcode = '42501'; end if;
  select x.* into s from public.subscriptions x join public.subscription_payments y on y.subscription_id = x.id where y.id = payment;
  perform 1 from public.advertisers where id = s.advertiser_id for update;
  select * into pg from public.subscription_payments where id = payment for update;
  select * into s from public.subscriptions where id = pg.subscription_id for update;
  if s.id is null or s.status <> 'active' or s.payment_status <> 'pending' or pg.status <> 'pending' or pg.amount <> expected then
    raise exception 'request changed' using errcode = '40001';
  end if;
  if not coalesce(start_now, false) then
    select greatest(inicio, max(x.expiration_date) + 1) into inicio from public.subscriptions x
    where x.advertiser_id = s.advertiser_id and x.status = 'active' and x.payment_status = 'paid';
  end if;
  fim := (inicio + case s.period when 'quarterly' then interval '3 months' when 'semiannual' then interval '6 months' else interval '1 year' end)::date - 1;
  update public.subscription_payments set status = 'paid', paid_at = now() where id = pg.id;
  update public.subscriptions set payment_status = 'paid', start_date = inicio, expiration_date = fim where id = s.id;
  perform private.sync_highlights();
  return fim;
end $$;

-- O anunciante só desiste do pedido não pago. O administrador encerra qualquer uma.
create function public.cancel_subscription(subscription uuid, refunded boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.subscriptions;
begin
  select * into s from public.subscriptions where id = subscription for update;
  if s.id is null or s.status <> 'active' or not (private.has_role('admin')
      or (s.payment_status = 'pending' and s.advertiser_id = private.my_advertiser_id())) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.subscriptions set status = 'cancelled',
    payment_status = case when refunded and s.payment_status = 'paid' then 'refunded'::public.payment_status else s.payment_status end where id = s.id;
  if refunded then
    update public.subscription_payments set status = 'refunded' where subscription_id = s.id and status = 'paid';
  end if;
  perform private.sync_highlights();
end $$;

-- Registro de mudanças -----------------------------------------------------------------
create or replace function private.audit_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  antes jsonb;
  depois jsonb;
  campos text[] := array['role', 'status', 'featured', 'payment_status', 'plan_id', 'expiration_date', 'amount', 'pix_key', 'pix_holder', 'trial_slots', 'trial_days'];
begin
  if tg_op <> 'INSERT' then
    select jsonb_object_agg(key, value) into antes from jsonb_each(to_jsonb(old)) where key = any (campos);
  end if;
  if tg_op <> 'DELETE' then
    select jsonb_object_agg(key, value) into depois from jsonb_each(to_jsonb(new)) where key = any (campos);
  end if;
  if antes is distinct from depois then
    insert into public.audit_logs (actor_id, table_name, record_id, action, old_values, new_values)
    values (
      (select auth.uid()), tg_table_name,
      case when tg_op = 'DELETE' then old.id else new.id end,
      lower(tg_op), antes, depois
    );
  end if;
  return null;
end $$;
create trigger audit after insert or update or delete on public.commercial_settings for each row execute function private.audit_change();
create trigger audit after insert or update or delete on public.subscription_payments for each row execute function private.audit_change();

-- Resumo do painel com os pedidos e os vencimentos.
create or replace function public.admin_summary() returns jsonb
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
      where status = 'active' and payment_status = 'paid' and start_date <= private.today() and expiration_date >= private.today()),
    'payments_pending', (select count(*) from public.subscriptions where status = 'active' and payment_status = 'pending'),
    'subscriptions_ending', (select count(*) from public.subscriptions
      where status = 'active' and payment_status = 'paid' and expiration_date between private.today() and private.today() + 7),
    'subscriptions_expired', (select count(*) from public.subscriptions
      where status = 'expired' or (status = 'active' and payment_status = 'paid' and expiration_date < private.today())),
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

revoke all on all functions in schema private from public;
grant execute on function private.today(), private.has_highlight(uuid), private.publish_block(uuid, uuid) to authenticated;
revoke all on function public.trial_slots_left(), public.start_trial(uuid),
  public.request_plan(uuid, text, uuid, numeric, int), public.confirm_payment(uuid, numeric, boolean),
  public.cancel_subscription(uuid, boolean) from public, anon;
grant execute on function public.trial_slots_left() to anon, authenticated;
grant execute on function public.start_trial(uuid), public.request_plan(uuid, text, uuid, numeric, int),
  public.confirm_payment(uuid, numeric, boolean), public.cancel_subscription(uuid, boolean) to authenticated;

-- 9h da Bahia para a rotina do dia; a fila de e-mails anda a cada 10 minutos.
select cron.schedule('assinaturas-do-dia', '0 12 * * *', 'select private.subscriptions_daily()');
select cron.schedule('enviar-emails', '5-59/10 * * * *', 'select private.send_emails()');
