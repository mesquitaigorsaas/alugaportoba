-- Aluga Porto, Etapa 3: tabelas do Documento Mestre (seção 12).
-- Senhas ficam só no serviço de autenticação (auth.users), nunca aqui.

create schema if not exists private;

create type public.user_role as enum ('advertiser', 'editor', 'operator', 'admin');
create type public.account_status as enum ('active', 'suspended', 'blocked');
create type public.content_status as enum ('draft', 'published', 'archived');
create type public.listing_status as enum ('draft', 'pending', 'published', 'suspended', 'archived');
create type public.price_type as enum ('nightly', 'from', 'on_request');
create type public.subscription_status as enum ('active', 'expired', 'cancelled');
create type public.payment_status as enum ('pending', 'paid', 'overdue', 'refunded');
create type public.report_status as enum ('open', 'reviewing', 'closed');

-- Pessoas
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  phone text check (phone ~ '^[0-9]{10,13}$'),
  role public.user_role not null default 'advertiser',
  status public.account_status not null default 'active',
  terms_version text,
  terms_accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.advertisers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  business_name text not null check (char_length(business_name) between 2 and 120),
  legal_name text check (char_length(legal_name) <= 160),
  document text check (document ~ '^([0-9]{11}|[0-9A-Z]{12}[0-9]{2})$'),
  whatsapp text not null check (whatsapp ~ '^[0-9]{10,13}$'),
  contact_email text check (char_length(contact_email) <= 254),
  status public.account_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on column public.advertisers.document is 'CPF ou CNPJ. Dado pessoal: nunca mostrar em página pública.';

-- Destinos e turismo
create table public.destinations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text,
  cover_image text,
  status public.content_status not null default 'draft',
  display_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tourism_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  status public.content_status not null default 'published',
  display_order int not null default 0
);

create table public.beaches (
  id uuid primary key default gen_random_uuid(),
  destination_id uuid not null references public.destinations (id) on delete restrict,
  name text not null,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text,
  location text,
  characteristics text,
  how_to_get_there text,
  source text,
  reviewed_at timestamptz,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (destination_id, slug),
  constraint beaches_published_reviewed check (status <> 'published' or reviewed_at is not null)
);

create table public.attractions (
  id uuid primary key default gen_random_uuid(),
  destination_id uuid not null references public.destinations (id) on delete restrict,
  category_id uuid not null references public.tourism_categories (id) on delete restrict,
  name text not null,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text,
  location text,
  visiting_info text,
  source text,
  reviewed_at timestamptz,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (destination_id, slug),
  constraint attractions_published_reviewed check (status <> 'published' or reviewed_at is not null)
);

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  destination_id uuid references public.destinations (id) on delete set null,
  title text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  body text,
  cover_image text,
  source text,
  reviewed_at timestamptz,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint articles_published_reviewed check (status <> 'published' or reviewed_at is not null)
);

create table public.beach_images (
  id uuid primary key default gen_random_uuid(),
  beach_id uuid not null references public.beaches (id) on delete cascade,
  image_url text not null,
  alt_text text not null,
  credit text not null,
  display_order int not null default 0
);

create table public.attraction_images (
  id uuid primary key default gen_random_uuid(),
  attraction_id uuid not null references public.attractions (id) on delete cascade,
  image_url text not null,
  alt_text text not null,
  credit text not null,
  display_order int not null default 0
);

-- Hospedagens
create table public.accommodation_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text,
  status public.content_status not null default 'published',
  display_order int not null default 0
);

create table public.amenities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  display_order int not null default 0
);

create table public.accommodations (
  id uuid primary key default gen_random_uuid(),
  advertiser_id uuid not null references public.advertisers (id) on delete restrict,
  destination_id uuid not null references public.destinations (id) on delete restrict,
  category_id uuid not null references public.accommodation_categories (id) on delete restrict,
  title text not null check (char_length(title) between 3 and 120),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text check (char_length(description) <= 6000),
  address text,
  location_lat numeric(9, 6) check (location_lat between -90 and 90),
  location_lng numeric(9, 6) check (location_lng between -180 and 180),
  guest_capacity int check (guest_capacity > 0),
  bedrooms int check (bedrooms >= 0),
  bathrooms int check (bathrooms >= 0),
  nightly_price numeric(10, 2) check (nightly_price > 0),
  price_type public.price_type not null default 'on_request',
  status public.listing_status not null default 'draft',
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (destination_id, slug),
  check (price_type = 'on_request' or nightly_price is not null)
);
comment on column public.accommodations.address is 'Texto visível ao público: endereço ou localização aproximada, à escolha do anunciante.';

create table public.accommodation_images (
  id uuid primary key default gen_random_uuid(),
  accommodation_id uuid not null references public.accommodations (id) on delete cascade,
  image_url text not null,
  alt_text text,
  display_order int not null default 0
);

create table public.accommodation_amenities (
  accommodation_id uuid not null references public.accommodations (id) on delete cascade,
  amenity_id uuid not null references public.amenities (id) on delete restrict,
  primary key (accommodation_id, amenity_id)
);

-- Planos (regras e preços entram na Etapa 7)
create table public.plans (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price numeric(10, 2) not null check (price >= 0),
  benefits text[] not null default '{}',
  listing_limit int check (listing_limit > 0),
  image_limit int check (image_limit > 0),
  status public.content_status not null default 'draft'
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  advertiser_id uuid not null references public.advertisers (id) on delete restrict,
  plan_id uuid not null references public.plans (id) on delete restrict,
  start_date date not null,
  expiration_date date not null,
  status public.subscription_status not null default 'active',
  payment_status public.payment_status not null default 'pending',
  created_at timestamptz not null default now(),
  check (expiration_date >= start_date)
);

create table public.subscription_payments (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.subscriptions (id) on delete restrict,
  amount numeric(10, 2) not null check (amount >= 0),
  due_date date not null,
  paid_at timestamptz,
  status public.payment_status not null default 'pending',
  created_at timestamptz not null default now()
);

-- Operação
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  accommodation_id uuid references public.accommodations (id) on delete set null,
  user_contact text,
  reason text not null,
  description text,
  status public.report_status not null default 'open',
  created_at timestamptz not null default now()
);

create table public.analytics (
  id bigint generated always as identity primary key,
  accommodation_id uuid not null references public.accommodations (id) on delete cascade,
  event_type text not null check (event_type in ('view', 'whatsapp_click')),
  event_date timestamptz not null default now()
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,
  table_name text not null,
  record_id uuid not null,
  action text not null,
  old_values jsonb,
  new_values jsonb,
  created_at timestamptz not null default now()
);

create index on public.accommodations (advertiser_id);
create index on public.accommodations (category_id);
create index on public.accommodations (status, destination_id);
create index on public.accommodation_images (accommodation_id);
create index on public.accommodation_amenities (amenity_id);
create index on public.attractions (category_id);
create index on public.articles (destination_id);
create index on public.beach_images (beach_id);
create index on public.attraction_images (attraction_id);
create index on public.subscriptions (advertiser_id);
create index on public.subscriptions (plan_id);
create index on public.subscription_payments (subscription_id);
create index on public.reports (accommodation_id);
create index on public.analytics (accommodation_id, event_date);
