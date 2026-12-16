-- One pending checkout per trip, whatever the package (Codex P1: two tabs, Tam + Tam+Takvim, could both open a
-- payment page and charge 220 TL for a 120 TL plan). The app catches the conflict (unique_violation) and answers 409.
-- Apply once in the Supabase SQL editor. Safe to re-run.

-- Older duplicate pending orders of the same trip are closed first (newest kept), or the index can't be built.
-- A closed order whose payment later succeeds still reaches "review" (markReview accepts failed), so no charge is lost.
update public.payment_orders o set status = 'failed'
where o.status = 'pending' and exists (
  select 1 from public.payment_orders n
  where n.trip_id = o.trip_id and n.status = 'pending' and (n.created_at, n.id) > (o.created_at, o.id)
);

create unique index if not exists orders_one_pending_per_trip on public.payment_orders (trip_id) where status = 'pending';
