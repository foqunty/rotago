-- One pending checkout per trip, whatever the package (Codex P1: two tabs, Tam + Tam+Takvim, could both open a
-- payment page and charge 220 TL for a 120 TL plan). The app catches the conflict (unique_violation) and answers 409.
-- Apply once in the Supabase SQL editor. Safe to re-run.
begin;
-- No checkout may slip in between the cleanup and the index (reads still work while this runs).
lock table public.payment_orders in share row exclusive mode;
-- First: an earlier copy of the index would reject the case/duplicate fixes below (and may lack the 'silindi' exclusion).
drop index if exists public.orders_one_pending_per_trip;

-- Trip ids are lower-case UUIDs; an order saved with an upper-case copy would dodge the per-trip index.
update public.payment_orders set trip_id = lower(trip_id) where trip_id <> lower(trip_id) and trip_id <> 'silindi';

-- Older duplicate pending orders of the same trip are closed first (newest kept), or the index can't be built.
-- A closed order whose payment later succeeds still reaches "review" (markReview accepts failed), so no charge is lost.
update public.payment_orders o set status = 'failed'
where o.status = 'pending' and o.trip_id <> 'silindi' and exists (
  select 1 from public.payment_orders n
  where n.trip_id = o.trip_id and n.status = 'pending' and (n.created_at, n.id) > (o.created_at, o.id)
);

-- 'silindi': delete_owner anonymises every deleted guest's orders to that one trip id; they must not collide.
create unique index orders_one_pending_per_trip on public.payment_orders (trip_id)
  where status = 'pending' and trip_id <> 'silindi';

-- Two different orders of one trip confirmed at the same moment: the trip row lock makes the second one see the
-- package already open and go to review (refund) instead of silently becoming a second paid order.
create or replace function public.grant_order(p_order_id uuid, p_payment_id text, p_event_key text)
returns text language plpgsql security definer set search_path = public as $$
declare o public.payment_orders; cur text;
  -- The calendar upgrade price (PACKAGES["tam-takvim"] - PACKAGES.tam in src/lib/packages.ts); keep in step.
  upgrade constant numeric := 20;
begin
  select * into o from payment_orders where id = p_order_id for update;
  if not found then return 'none'; end if;
  if o.status = 'paid' then return 'already'; end if;
  select package_id into cur from trips where id::text = o.trip_id for update;
  -- Already open, or Tam opened meanwhile and this is a FULL calendar purchase (not the 20 TL upgrade): second charge.
  if found and (cur = o.package_id or cur = 'tam-takvim' or (cur = 'tam' and o.package_id = 'tam-takvim' and o.amount_try <> upgrade)) then
    update payment_orders set status = 'review', payment_id = p_payment_id where id = p_order_id;
    return 'duplicate';
  end if;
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

-- Same lock order as grant_order (orders first, then trips), so a deletion and a payment can't deadlock.
create or replace function public.delete_owner(p_owner text, p_sid text)
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  perform 1 from payment_orders where owner_hash = p_owner order by id for update;
  delete from trips where owner_hash = p_owner;
  get diagnostics n = row_count;
  update payment_orders set owner_hash = 'silindi', trip_id = 'silindi', token = null, payment_page_url = null
    where owner_hash = p_owner;
  if p_sid is not null then delete from analytics_events where sid = p_sid; end if;
  return n;
end $$;
revoke all on function public.delete_owner(text, text) from public, anon, authenticated;
grant execute on function public.delete_owner(text, text) to service_role;
commit;
