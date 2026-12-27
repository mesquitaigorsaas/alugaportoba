-- Avaliações do guia: qualquer visitante envia; só aparece depois que a equipe aprova.
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  beach_id uuid references public.beaches (id) on delete cascade,
  attraction_id uuid references public.attractions (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  author_name text not null check (char_length(author_name) between 2 and 60),
  comment text not null check (char_length(comment) between 10 and 1000),
  status text not null default 'pending' check (status in ('pending', 'published', 'rejected')),
  created_at timestamptz not null default now(),
  check (num_nonnulls(beach_id, attraction_id) = 1)
);
create index on public.reviews (beach_id, created_at);
create index on public.reviews (attraction_id, created_at);
create index on public.reviews (status, created_at);

create trigger audit after update or delete on public.reviews
  for each row execute function private.audit_change();

alter table public.reviews enable row level security;
revoke all on public.reviews from anon, authenticated;
grant all on public.reviews to service_role;
grant select on public.reviews to anon, authenticated;
-- A equipe decide se aparece, mas não muda a nota nem o texto de quem avaliou.
grant update (status) on public.reviews to authenticated;

create policy "publicado" on public.reviews for select to anon, authenticated using (status = 'published');
create policy "equipe ve" on public.reviews for select to authenticated
  using ((select private.has_role('admin', 'editor', 'operator')));
create policy "equipe decide" on public.reviews for update to authenticated
  using ((select private.has_role('admin', 'editor', 'operator')))
  with check ((select private.has_role('admin', 'editor', 'operator')));

create function public.submit_review(place_type text, place uuid, stars integer, author text, message text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if place_type = 'beach' then
    perform 1 from public.beaches where id = place and status = 'published' for update;
  elsif place_type = 'attraction' then
    perform 1 from public.attractions where id = place and status = 'published' for update;
  else
    raise exception 'invalid review' using errcode = '22023';
  end if;
  if not found then
    raise exception 'place not found' using errcode = 'P0002';
  end if;
  if stars is null or stars not between 1 and 5
     or char_length(trim(coalesce(author, ''))) not between 2 and 60
     or char_length(trim(coalesce(message, ''))) not between 10 and 1000 then
    raise exception 'invalid review' using errcode = '22023';
  end if;
  -- Freio contra envios em massa, por lugar e no site todo.
  if (select count(*) from public.reviews r where place in (r.beach_id, r.attraction_id) and r.created_at > now() - interval '1 hour') >= 10
     or (select count(*) from public.reviews r where r.created_at > now() - interval '1 hour') >= 60 then
    raise exception 'too many reviews' using errcode = '54000';
  end if;
  insert into public.reviews (beach_id, attraction_id, rating, author_name, comment)
  values (
    case when place_type = 'beach' then place end,
    case when place_type = 'attraction' then place end,
    stars, trim(author), trim(message)
  );
end $$;

revoke all on function public.submit_review(text, uuid, integer, text, text) from public;
grant execute on function public.submit_review(text, uuid, integer, text, text) to anon, authenticated;
