create extension if not exists pgcrypto;

-- PROFILES (one row per authenticated user)
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'user' check (role in ('user','admin')),
  subscription_status text not null default 'free' check (subscription_status in ('free','premium','temporary_premium')),
  subscription_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from profiles where id = auth.uid() and role = 'admin'
  );
$$;

-- BUSINESS PROFILES
create table if not exists business_profiles (
  id serial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  business_name text not null default '',
  owner_name text not null default '',
  vat_number text not null default '',
  tax_code text not null default '',
  address text not null default '',
  city text not null default '',
  postal_code text not null default '',
  province text not null default '',
  phone text not null default '',
  email text not null default '',
  website text not null default '',
  logo_url text,
  default_vat numeric(5,2) not null default 22,
  default_payment_terms text not null default 'Pagamento a 30 giorni',
  default_notes text not null default '',
  primary_color text not null default '#0B6B63',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists business_profiles_user_id_key on business_profiles(user_id);

-- CLIENTS
create table if not exists clients (
  id serial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  company_name text not null default '',
  vat_number text not null default '',
  tax_code text not null default '',
  address text not null default '',
  city text not null default '',
  postal_code text not null default '',
  province text not null default '',
  email text not null default '',
  phone text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- QUOTES
create table if not exists quotes (
  id serial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id integer not null references clients(id) on delete restrict,
  quote_number text not null unique,
  date date not null,
  valid_until date not null,
  status text not null default 'draft',
  subtotal numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0,
  taxable_amount numeric(12,2) not null default 0,
  vat numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  notes text not null default '',
  terms text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- QUOTE ITEMS
create table if not exists quote_items (
  id serial primary key,
  quote_id integer not null references quotes(id) on delete cascade,
  description text not null,
  quantity numeric(10,2) not null,
  unit text not null default 'pz',
  unit_price numeric(12,2) not null,
  discount numeric(5,2) not null default 0,
  vat_rate numeric(5,2) not null default 22,
  total numeric(12,2) not null,
  sort_order integer not null default 0
);

-- TEMPORARY PREMIUM SESSIONS
create table if not exists temporary_premium_sessions (
  id serial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  source text not null default 'rewarded_ad',
  created_at timestamptz not null default now()
);

-- AD REWARD EVENTS
create table if not exists ad_reward_events (
  id serial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null default 'test',
  provider_reward_id text not null unique,
  rewarded_at timestamptz not null default now(),
  reward_date date not null,
  duration_seconds integer not null default 900,
  status text not null default 'completed',
  created_at timestamptz not null default now()
);

-- GLOBAL SETTINGS (singleton, admin-controlled)
create table if not exists global_settings (
  id integer primary key default 1,
  primary_color text not null default '#0B6B63',
  secondary_color text not null default '#F2A65A',
  menu_labels jsonb not null default '{}'::jsonb,
  menu_order jsonb not null default '[]'::jsonb,
  menu_visibility jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint global_settings_singleton check (id = 1)
);
insert into global_settings (id) values (1) on conflict (id) do nothing;

-- APP USERS (gestione admin)
create table if not exists app_users (
  id uuid primary key references auth.users(id) on delete cascade,
  user_key text unique,
  name text not null default '',
  email text not null default '',
  role text not null default 'user' check (role in ('user','admin')),
  status text not null default 'active' check (status in ('active','disabled')),
  subscription_status text not null default 'free',
  advanced_flags jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- FORM DEFINITIONS
create table if not exists form_definitions (
  id serial primary key,
  form_key text not null unique,
  label text not null default '',
  fields jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- RLS
alter table profiles enable row level security;
alter table business_profiles enable row level security;
alter table clients enable row level security;
alter table quotes enable row level security;
alter table quote_items enable row level security;
alter table temporary_premium_sessions enable row level security;
alter table ad_reward_events enable row level security;
alter table global_settings enable row level security;
alter table app_users enable row level security;
alter table form_definitions enable row level security;

create policy profiles_select_own on profiles for select using (auth.uid() = id or is_admin());
create policy profiles_update_own on profiles for update using (auth.uid() = id or is_admin());
create policy profiles_insert_own on profiles for insert with check (auth.uid() = id);

create policy business_profiles_all_own on business_profiles for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy clients_all_own on clients for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy quotes_all_own on quotes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy quote_items_all_own on quote_items for all
  using (exists (select 1 from quotes q where q.id = quote_items.quote_id and q.user_id = auth.uid()))
  with check (exists (select 1 from quotes q where q.id = quote_items.quote_id and q.user_id = auth.uid()));

create policy tps_all_own on temporary_premium_sessions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy are_all_own on ad_reward_events for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy global_settings_select_all on global_settings for select using (auth.role() = 'authenticated');
create policy global_settings_admin_write on global_settings for update using (is_admin()) with check (is_admin());

create policy app_users_admin_all on app_users for all using (is_admin()) with check (is_admin());
create policy app_users_select_own on app_users for select using (auth.uid() = id);

create policy form_definitions_select_all on form_definitions for select using (auth.role() = 'authenticated');
create policy form_definitions_admin_write on form_definitions for insert with check (is_admin());
create policy form_definitions_admin_update on form_definitions for update using (is_admin()) with check (is_admin());
create policy form_definitions_admin_delete on form_definitions for delete using (is_admin());

notify pgrst, 'reload schema';
