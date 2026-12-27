-- Etapa 4: fotos, aprovação com recado, contato, denúncias e acessos.

-- Recado da equipe ao devolver ou suspender um anúncio. Só o dono e a equipe
-- leem: ao publicar, ele é apagado.
alter table public.accommodations add column review_note text check (char_length(review_note) <= 1000);

alter policy "criar o meu" on public.accommodations
  with check (advertiser_id = (select private.my_advertiser_id()) and status in ('draft', 'pending') and not featured and review_note is null);

create or replace function private.protect_accommodation() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' and not private.has_role('admin', 'operator') then
    if new.id <> old.id or new.advertiser_id <> old.advertiser_id
       or new.featured <> old.featured or new.created_at <> old.created_at
       or new.review_note is distinct from old.review_note then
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
  if new.status = 'published' then
    new.review_note := null;
  end if;
  return new;
end $$;

-- Fotos ----------------------------------------------------------------------
-- image_url guarda o caminho no armazenamento: <anúncio>/<foto>.webp
alter table public.accommodation_images add constraint accommodation_images_path check (
  split_part(image_url, '/', 1) = accommodation_id::text
  and split_part(image_url, '/', 2) ~ '^[0-9a-f-]{36}\.(webp|jpg)$'
  and split_part(image_url, '/', 3) = ''
);
alter table public.accommodation_images add constraint accommodation_images_unique unique (image_url);

-- Limite técnico de 15 fotos por anúncio. Os limites por plano entram na Etapa 7.
create function private.limit_images() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.accommodations where id = new.accommodation_id for update;
  if (select count(*) from public.accommodation_images where accommodation_id = new.accommodation_id) >= 15 then
    raise exception 'image limit reached' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger limit_images before insert on public.accommodation_images
  for each row execute function private.limit_images();

-- Trocar foto de anúncio publicado também pede nova aprovação. Em qualquer
-- caso a data muda, para a equipe não aprovar uma versão que não viu.
create function private.images_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  anuncio uuid := case when tg_op = 'DELETE' then old.accommodation_id else new.accommodation_id end;
begin
  update public.accommodations
  set status = case
    when status = 'published' and (select auth.uid()) is not null and not private.has_role('admin', 'operator')
    then 'pending'::public.listing_status else status end
  where id = anuncio;
  return null;
end $$;
create trigger images_changed after insert or update or delete on public.accommodation_images
  for each row execute function private.images_changed();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('anuncios', 'anuncios', true, 3145728, array['image/webp', 'image/jpeg']);

create function private.can_edit_photo(caminho text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case
    when caminho ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/[0-9a-f-]{36}\.(webp|jpg)$'
    then private.can_edit_listing(split_part(caminho, '/', 1)::uuid)
      or (private.has_role('admin', 'operator')
        and exists (select 1 from public.accommodations where id = split_part(caminho, '/', 1)::uuid))
    else false end;
$$;

-- A folga acima de 15 cobre envios interrompidos antes de a foto ser registrada.
create function private.can_add_photo(caminho text) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.can_edit_photo(caminho) and (
    select count(*) from storage.objects
    where bucket_id = 'anuncios' and name like split_part(caminho, '/', 1) || '/%'
  ) < 30;
$$;

create policy "anuncios: ver as minhas" on storage.objects for select to authenticated
  using (bucket_id = 'anuncios' and private.can_edit_photo(name));
create policy "anuncios: enviar" on storage.objects for insert to authenticated
  with check (bucket_id = 'anuncios' and private.can_add_photo(name));
create policy "anuncios: apagar" on storage.objects for delete to authenticated
  using (bucket_id = 'anuncios' and private.can_edit_photo(name));

-- Contato, acessos e denúncias -------------------------------------------------
-- O visitante recebe só o nome comercial e o WhatsApp, e só de anúncio no ar.

create function private.listing_public(listing uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.accommodations
    where id = listing and status = 'published' and private.advertiser_visible(advertiser_id)
  );
$$;

create function public.listing_contact(listing uuid)
returns table (business_name text, whatsapp text)
language sql stable security definer set search_path = '' as $$
  select a.business_name, a.whatsapp
  from public.accommodations h join public.advertisers a on a.id = h.advertiser_id
  where h.id = listing
    and (private.listing_public(h.id) or a.user_id = (select auth.uid()) or private.has_role('admin', 'operator'));
$$;

-- Conta acessos sem guardar nada sobre quem visitou. Dono e equipe não contam.
create function public.track_listing(listing uuid, event text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if event in ('view', 'whatsapp_click') and private.listing_public(listing)
     and not private.has_role('admin', 'operator')
     and not exists (
       select 1 from public.accommodations h join public.advertisers a on a.id = h.advertiser_id
       where h.id = listing and a.user_id = (select auth.uid())
     ) then
    insert into public.analytics (accommodation_id, event_type) values (listing, event);
  end if;
end $$;

create function public.report_listing(listing uuid, reason text, description text, contact text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.listing_public(listing) then
    raise exception 'listing not found' using errcode = 'P0002';
  end if;
  if reason is null or reason not in ('informacao_falsa', 'fotos', 'golpe', 'outro')
     or char_length(coalesce(description, '')) not between 10 and 2000
     or char_length(coalesce(contact, '')) > 254 then
    raise exception 'invalid report' using errcode = '22023';
  end if;
  -- Freio contra envios em massa.
  perform 1 from public.accommodations where id = listing for update;
  if (select count(*) from public.reports r where r.accommodation_id = listing and r.created_at > now() - interval '1 hour') >= 10 then
    raise exception 'too many reports' using errcode = '54000';
  end if;
  insert into public.reports (accommodation_id, reason, description, user_contact)
  values (listing, reason, trim(description), nullif(trim(contact), ''));
end $$;

revoke all on all functions in schema private from public;
grant execute on function private.can_edit_photo(text), private.can_add_photo(text) to authenticated;
revoke all on function public.listing_contact(uuid), public.track_listing(uuid, text),
  public.report_listing(uuid, text, text, text) from public;
grant execute on function public.listing_contact(uuid), public.track_listing(uuid, text),
  public.report_listing(uuid, text, text, text) to anon, authenticated;

-- Filtros iguais aos do site anterior: mesmas localidades e mesmos tipos.
insert into public.destinations (name, slug, status, display_order) values
  ('Coroa Vermelha', 'coroa-vermelha', 'published', 5),
  ('Mogiquiçaba', 'mogiquicaba', 'published', 6),
  ('Mutari', 'mutari', 'published', 7),
  ('Santa Cruz Cabrália', 'santa-cruz-cabralia', 'published', 8),
  ('Santo André', 'santo-andre', 'published', 9),
  ('Santo Antônio', 'santo-antonio', 'published', 10);

update public.accommodation_categories c set name = n.name, slug = n.novo, display_order = n.ordem
from (values
  ('casas-de-temporada', 'casa', 'Casa', 1), ('pousadas', 'pousada', 'Pousada', 3),
  ('hoteis', 'hotel', 'Hotel', 4), ('resorts', 'resort', 'Resort', 5)
) as n (atual, novo, name, ordem) where c.slug = n.atual;
insert into public.accommodation_categories (name, slug, display_order) values
  ('Quarto', 'quarto', 2), ('Residencial', 'residencial', 6);
-- Os outros tipos ficam guardados e podem voltar.
update public.accommodation_categories set status = 'archived'
where slug in ('apartamentos', 'flats', 'chales', 'villas');
