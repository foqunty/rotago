-- One pending checkout per trip, whatever the package (Codex P1: two tabs, Tam + Tam+Takvim, could both open a
-- payment page and charge 220 TL for a 120 TL plan). The app catches the conflict (unique_violation) and answers 409.
-- Apply once in the Supabase SQL editor. Safe to re-run.
begin;
-- No checkout may slip in between the cleanup and the index (reads still work while this runs).
lock table public.payment_orders in share row exclusive mode;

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
drop index if exists public.orders_one_pending_per_trip; -- an earlier copy may lack the 'silindi' exclusion
create unique index orders_one_pending_per_trip on public.payment_orders (trip_id)
  where status = 'pending' and trip_id <> 'silindi';
commit;
