-- 1) Free-plan quota: two parallel "create plan" requests from one browser could both pass the count and make a 4th plan.
--    Check and insert now run under one per-browser advisory lock.
-- 2) A plan deleted while its payment was being confirmed: the order went to 'paid' with nothing to open. It now goes to
--    'review' (refund), keeping the payment id. Same as grant_order in 20261216 otherwise.
begin;
create or replace function public.insert_trip_capped(p_row jsonb, p_max integer)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext('trip-quota:' || (p_row->>'owner_hash')));
  if (select count(*) from trips where owner_hash = p_row->>'owner_hash' and created_at >= now() - interval '24 hours') >= p_max then
    return false;
  end if;
  insert into trips (id, owner_hash, answers, plan, plan_en, package_id, consent, created_at)
  values ((p_row->>'id')::uuid, p_row->>'owner_hash', p_row->'answers', p_row->'plan', nullif(p_row->'plan_en', 'null'::jsonb),
          p_row->>'package_id', nullif(p_row->'consent', 'null'::jsonb), (p_row->>'created_at')::timestamptz);
  return true;
end $$;
revoke all on function public.insert_trip_capped(jsonb, integer) from public, anon, authenticated;
grant execute on function public.insert_trip_capped(jsonb, integer) to service_role;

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
  if not found then
    -- Plan deleted while paying (the row lock above keeps it from going after this point): refund review.
    insert into payment_events (event_key, order_id) values (p_event_key, p_order_id) on conflict do nothing;
    update payment_orders set status = 'review', payment_id = p_payment_id where id = p_order_id;
    return 'none';
  end if;
  -- Already open, or Tam opened meanwhile and this is a FULL calendar purchase (not the 20 TL upgrade): second charge.
  if cur = o.package_id or cur = 'tam-takvim' or (cur = 'tam' and o.package_id = 'tam-takvim' and o.amount_try <> upgrade) then
    update payment_orders set status = 'review', payment_id = p_payment_id where id = p_order_id;
    return 'duplicate';
  end if;
  insert into payment_events (event_key, order_id) values (p_event_key, p_order_id) on conflict do nothing;
  if not found then return 'none'; end if;   -- same payment already used for another order
  update payment_orders set status = 'paid', payment_id = p_payment_id, paid_at = now() where id = p_order_id;
  update trips set package_id = o.package_id
    where id::text = o.trip_id and package_id is distinct from 'tam-takvim';  -- never downgrade
  return 'new';
end $$;
revoke all on function public.grant_order(uuid, text, text) from public, anon, authenticated;
grant execute on function public.grant_order(uuid, text, text) to service_role;
commit;
