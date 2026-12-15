-- RotaGo demo schema: mirrors src/lib/store.ts.
-- Guests are identified by an HMAC of an httpOnly cookie (owner_hash), not by Supabase Auth,
-- so every table has RLS ON and NO anon/authenticated policies: only the server (secret key) reads or writes.

create table if not exists public.trips (
  id uuid primary key,
  owner_hash text not null,
  answers jsonb not null,
  plan jsonb not null,
  plan_en jsonb,
  package_id text check (package_id in ('tam', 'tam-takvim')),
  consent jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists trips_owner_created on public.trips (owner_hash, created_at desc);
create index if not exists trips_created on public.trips (created_at);

create table if not exists public.payment_orders (
  id uuid primary key,
  trip_id text not null,            -- text, not FK: deleted trips leave orders anonymised as 'silindi'
  owner_hash text not null,
  package_id text not null check (package_id in ('tam', 'tam-takvim')),
  amount_try numeric(10, 2) not null check (amount_try > 0),
  status text not null check (status in ('pending', 'review', 'paid', 'failed')),
  provider text not null default 'iyzico',
  payment_id text,
  token text unique,
  payment_page_url text,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  updated_at timestamptz not null default now()
);
create index if not exists orders_trip on public.payment_orders (trip_id);
create index if not exists orders_owner on public.payment_orders (owner_hash);

-- Idempotency keys for payment events (one row per verified iyzico payment).
create table if not exists public.payment_events (
  event_key text primary key,
  order_id uuid not null references public.payment_orders (id),
  processed_at timestamptz not null default now()
);

create table if not exists public.analytics_events (
  id bigint generated always as identity primary key,
  name text not null check (length(name) <= 64),
  sid text not null check (length(sid) <= 80),
  props jsonb,
  at timestamptz not null default now()
);
create index if not exists events_at on public.analytics_events (at desc);
create index if not exists events_sid on public.analytics_events (sid);

create table if not exists public.feedback (
  id bigint generated always as identity primary key,
  message text not null check (length(message) between 2 and 2000),
  at timestamptz not null default now()
);

alter table public.trips enable row level security;
alter table public.payment_orders enable row level security;
alter table public.payment_events enable row level security;
alter table public.analytics_events enable row level security;
alter table public.feedback enable row level security;

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists trips_touch on public.trips;
create trigger trips_touch before update on public.trips for each row execute function public.touch_updated_at();
drop trigger if exists orders_touch on public.payment_orders;
create trigger orders_touch before update on public.payment_orders for each row execute function public.touch_updated_at();

-- Marks the order paid and unlocks the trip exactly once, in one transaction.
-- Callback and webhook can run at the same moment on different servers; the row lock and the
-- event_key primary key make the second caller see 'already'.
create or replace function public.grant_order(p_order_id uuid, p_payment_id text, p_event_key text)
returns text language plpgsql security definer set search_path = public as $$
declare o public.payment_orders;
begin
  select * into o from payment_orders where id = p_order_id for update;
  if not found then return 'none'; end if;
  if o.status = 'paid' then return 'already'; end if;
  insert into payment_events (event_key, order_id) values (p_event_key, p_order_id) on conflict do nothing;
  if not found then return 'none'; end if;   -- same payment already used for another order
  update payment_orders set status = 'paid', payment_id = p_payment_id, paid_at = now() where id = p_order_id;
  perform 1 from trips where id::text = o.trip_id;
  if not found then return 'none'; end if;   -- trip deleted: order stays paid for accounting
  update trips set package_id = o.package_id
    where id::text = o.trip_id and package_id is distinct from 'tam-takvim';  -- never downgrade
  return 'new';
end $$;
revoke all on function public.grant_order(uuid, text, text) from public, anon, authenticated;
grant execute on function public.grant_order(uuid, text, text) to service_role;

-- Guest data deletion: trips gone, orders kept for accounting but unlinked, that browser's analytics gone.
create or replace function public.delete_owner(p_owner text, p_sid text)
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  delete from trips where owner_hash = p_owner;
  get diagnostics n = row_count;
  update payment_orders set owner_hash = 'silindi', trip_id = 'silindi', token = null, payment_page_url = null
    where owner_hash = p_owner;
  if p_sid is not null then delete from analytics_events where sid = p_sid; end if;
  return n;
end $$;
revoke all on function public.delete_owner(text, text) from public, anon, authenticated;
grant execute on function public.delete_owner(text, text) to service_role;
