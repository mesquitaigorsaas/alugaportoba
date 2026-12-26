-- Quem pode ver e mudar cada coisa. O banco aplica estas regras,
-- mesmo que alguém contorne as telas do site.

-- Funções de apoio, fora do alcance da API pública -------------------------

create function private.account_active() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and status = 'active'
  );
$$;

create function private.has_role(variadic roles public.user_role[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and status = 'active' and role = any (roles)
  );
$$;

-- Anunciante da sessão, só se a conta e o cadastro estiverem ativos.
create function private.my_advertiser_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select a.id from public.advertisers a
  join public.profiles p on p.id = a.user_id
  where a.user_id = (select auth.uid()) and a.status = 'active' and p.status = 'active';
$$;

create function private.advertiser_visible(advertiser uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.advertisers a
    join public.profiles p on p.id = a.user_id
    where a.id = advertiser and a.status = 'active' and p.status = 'active'
  );
$$;

create function private.can_edit_listing(listing uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.accommodations
    where id = listing and advertiser_id = private.my_advertiser_id() and status <> 'suspended'
  );
$$;

-- Gatilhos -----------------------------------------------------------------

create function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- Cria o perfil e o cadastro de anunciante junto com a conta.
-- O papel é sempre "advertiser": nada enviado pelo navegador muda isso.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  dados jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  negocio text := nullif(trim(dados ->> 'business_name'), '');
  termos text := nullif(trim(dados ->> 'terms_version'), '');
begin
  if negocio is not null and termos is null then
    raise exception 'terms not accepted';
  end if;

  insert into public.profiles (id, name, phone, terms_version, terms_accepted_at)
  values (
    new.id,
    coalesce(nullif(trim(dados ->> 'name'), ''), 'Sem nome'),
    nullif(regexp_replace(coalesce(dados ->> 'phone', ''), '\D', '', 'g'), ''),
    left(termos, 40),
    case when termos is not null then now() end
  );

  if negocio is not null then
    insert into public.advertisers (user_id, business_name, whatsapp, contact_email)
    values (new.id, negocio, regexp_replace(coalesce(dados ->> 'whatsapp', ''), '\D', '', 'g'), new.email);
  end if;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

create function private.protect_profile() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' then
    if new.id <> old.id or new.created_at <> old.created_at
       or new.terms_version is distinct from old.terms_version
       or new.terms_accepted_at is distinct from old.terms_accepted_at then
      raise exception 'field not editable' using errcode = '42501';
    end if;
    if (new.role <> old.role or new.status <> old.status)
       and (not private.has_role('admin') or old.id = (select auth.uid())) then
      raise exception 'role and status are managed by the main administrator' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

create function private.protect_advertiser() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' then
    if new.id <> old.id or new.user_id <> old.user_id or new.created_at <> old.created_at then
      raise exception 'field not editable' using errcode = '42501';
    end if;
    if new.status <> old.status and not private.has_role('admin', 'operator') then
      raise exception 'status is managed by the administration' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

-- O anunciante nunca publica nem destaca o próprio anúncio. Mudar o conteúdo
-- de um anúncio publicado manda o anúncio de volta para aprovação.
create function private.protect_accommodation() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' and not private.has_role('admin', 'operator') then
    if new.id <> old.id or new.advertiser_id <> old.advertiser_id
       or new.featured <> old.featured or new.created_at <> old.created_at then
      raise exception 'field not editable' using errcode = '42501';
    end if;
    if new.status <> old.status
       and (old.status = 'suspended' or new.status not in ('draft', 'pending', 'archived')) then
      raise exception 'status is managed by the administration' using errcode = '42501';
    end if;
    if new.status = 'published'
       and (new.title, new.slug, new.description, new.address, new.location_lat, new.location_lng, new.destination_id, new.category_id)
           is distinct from
           (old.title, old.slug, old.description, old.address, old.location_lat, old.location_lng, old.destination_id, old.category_id) then
      new.status := 'pending';
    end if;
  end if;
  return new;
end $$;

-- Registra mudanças de papel, situação e destaque, sem copiar dados pessoais.
create function private.audit_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  antes jsonb;
  depois jsonb;
  campos text[] := array['role', 'status', 'featured', 'payment_status', 'plan_id', 'expiration_date'];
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

create trigger protect before update on public.profiles for each row execute function private.protect_profile();
create trigger protect before update on public.advertisers for each row execute function private.protect_advertiser();
create trigger protect before update on public.accommodations for each row execute function private.protect_accommodation();

do $$
declare t text;
begin
  foreach t in array array['profiles', 'advertisers', 'destinations', 'beaches', 'attractions', 'articles', 'accommodations'] loop
    execute format('create trigger touch before update on public.%I for each row execute function private.touch_updated_at()', t);
  end loop;
  foreach t in array array['profiles', 'advertisers', 'accommodations', 'subscriptions'] loop
    execute format('create trigger audit after insert or update or delete on public.%I for each row execute function private.audit_change()', t);
  end loop;
end $$;

-- Acesso às tabelas: começa tudo fechado -----------------------------------

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

revoke all on schema private from public;
revoke all on all functions in schema private from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.advertiser_visible(uuid) to anon, authenticated;
grant execute on function
  private.account_active(), private.has_role(public.user_role[]),
  private.my_advertiser_id(), private.can_edit_listing(uuid) to authenticated;

grant select on
  public.destinations, public.tourism_categories, public.beaches, public.beach_images,
  public.attractions, public.attraction_images, public.articles,
  public.accommodation_categories, public.amenities, public.accommodations,
  public.accommodation_images, public.accommodation_amenities, public.plans
  to anon, authenticated;
grant insert, update, delete on
  public.destinations, public.tourism_categories, public.beaches, public.beach_images,
  public.attractions, public.attraction_images, public.articles,
  public.accommodation_categories, public.amenities, public.accommodations,
  public.accommodation_images, public.accommodation_amenities, public.plans
  to authenticated;
grant select, update on public.profiles, public.advertisers to authenticated;
grant select, insert, update on public.subscriptions, public.subscription_payments to authenticated;
grant select, update on public.reports to authenticated;
grant select on public.analytics, public.audit_logs to authenticated;

-- Pessoas
create policy "ver perfil" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.has_role('admin', 'operator')));
create policy "editar perfil" on public.profiles for update to authenticated
  using ((id = (select auth.uid()) and (select private.account_active())) or (select private.has_role('admin')))
  with check (id = (select auth.uid()) or (select private.has_role('admin')));

create policy "ver anunciante" on public.advertisers for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_role('admin', 'operator')));
create policy "editar anunciante" on public.advertisers for update to authenticated
  using (id = (select private.my_advertiser_id()) or (select private.has_role('admin', 'operator')))
  with check (user_id = (select auth.uid()) or (select private.has_role('admin', 'operator')));

-- Conteúdo turístico: público vê o publicado; editor e administrador cuidam.
do $$
declare t text;
begin
  foreach t in array array['destinations', 'tourism_categories', 'beaches', 'attractions', 'articles'] loop
    execute format('create policy "publicado" on public.%I for select to anon, authenticated using (status = ''published'')', t);
    execute format('create policy "equipe" on public.%I for all to authenticated using ((select private.has_role(''admin'', ''editor''))) with check ((select private.has_role(''admin'', ''editor'')))', t);
  end loop;
  foreach t in array array['beach_images', 'attraction_images'] loop
    execute format('create policy "equipe" on public.%I for all to authenticated using ((select private.has_role(''admin'', ''editor''))) with check ((select private.has_role(''admin'', ''editor'')))', t);
  end loop;
end $$;
create policy "publicado" on public.beach_images for select to anon, authenticated
  using (exists (select 1 from public.beaches b where b.id = beach_id and b.status = 'published'));
create policy "publicado" on public.attraction_images for select to anon, authenticated
  using (exists (select 1 from public.attractions a where a.id = attraction_id and a.status = 'published'));

-- Listas usadas nos anúncios
create policy "publicado" on public.accommodation_categories for select to anon, authenticated using (status = 'published');
create policy "publicado" on public.amenities for select to anon, authenticated using (true);
create policy "publicado" on public.plans for select to anon, authenticated using (status = 'published');
do $$
declare t text;
begin
  foreach t in array array['accommodation_categories', 'amenities'] loop
    execute format('create policy "equipe" on public.%I for all to authenticated using ((select private.has_role(''admin'', ''operator''))) with check ((select private.has_role(''admin'', ''operator'')))', t);
  end loop;
end $$;
create policy "equipe" on public.plans for all to authenticated
  using ((select private.has_role('admin'))) with check ((select private.has_role('admin')));

-- Anúncios
create policy "publicado" on public.accommodations for select to anon, authenticated
  using (status = 'published' and private.advertiser_visible(advertiser_id));
create policy "ver os meus" on public.accommodations for select to authenticated
  using (advertiser_id in (select a.id from public.advertisers a where a.user_id = (select auth.uid())));
create policy "criar o meu" on public.accommodations for insert to authenticated
  with check (advertiser_id = (select private.my_advertiser_id()) and status in ('draft', 'pending') and not featured);
create policy "editar o meu" on public.accommodations for update to authenticated
  using (advertiser_id = (select private.my_advertiser_id()) and status <> 'suspended')
  with check (advertiser_id = (select private.my_advertiser_id()));
create policy "equipe" on public.accommodations for all to authenticated
  using ((select private.has_role('admin', 'operator'))) with check ((select private.has_role('admin', 'operator')));

do $$
declare t text;
begin
  foreach t in array array['accommodation_images', 'accommodation_amenities'] loop
    execute format('create policy "ver com o anuncio" on public.%I for select to anon, authenticated using (exists (select 1 from public.accommodations a where a.id = accommodation_id))', t);
    execute format('create policy "editar do meu" on public.%I for all to authenticated using (private.can_edit_listing(accommodation_id)) with check (private.can_edit_listing(accommodation_id))', t);
    execute format('create policy "equipe" on public.%I for all to authenticated using ((select private.has_role(''admin'', ''operator''))) with check ((select private.has_role(''admin'', ''operator'')))', t);
  end loop;
end $$;

-- Assinaturas: o anunciante consulta; só o administrador principal altera.
create policy "ver assinatura" on public.subscriptions for select to authenticated
  using ((select private.has_role('admin', 'operator'))
    or advertiser_id in (select a.id from public.advertisers a where a.user_id = (select auth.uid())));
create policy "criar assinatura" on public.subscriptions for insert to authenticated with check ((select private.has_role('admin')));
create policy "editar assinatura" on public.subscriptions for update to authenticated
  using ((select private.has_role('admin'))) with check ((select private.has_role('admin')));
create policy "ver pagamento" on public.subscription_payments for select to authenticated
  using (exists (select 1 from public.subscriptions s where s.id = subscription_id));
create policy "criar pagamento" on public.subscription_payments for insert to authenticated with check ((select private.has_role('admin')));
create policy "editar pagamento" on public.subscription_payments for update to authenticated
  using ((select private.has_role('admin'))) with check ((select private.has_role('admin')));

-- Operação. O envio de denúncias e a contagem de acessos entram na Etapa 4.
create policy "equipe ve" on public.reports for select to authenticated using ((select private.has_role('admin', 'operator')));
create policy "equipe edita" on public.reports for update to authenticated
  using ((select private.has_role('admin', 'operator'))) with check ((select private.has_role('admin', 'operator')));
create policy "ver acessos" on public.analytics for select to authenticated
  using ((select private.has_role('admin', 'operator')) or private.can_edit_listing(accommodation_id));
create policy "admin ve" on public.audit_logs for select to authenticated using ((select private.has_role('admin')));
