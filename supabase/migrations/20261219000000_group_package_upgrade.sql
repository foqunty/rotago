-- 16.12: the second package is now "Grup Rotası" (160 TL, id still 'tam-takvim'); the calendar comes with Tam Rota.
-- Upgrade from Tam costs 60 TL (PACKAGES["tam-takvim"] - PACKAGES.tam in src/lib/packages.ts). Same grant_order as 20261218 otherwise.
begin;
create or replace function public.grant_order(p_order_id uuid, p_payment_id text, p_event_key text)
returns text language plpgsql security definer set search_path = public as $$
declare o public.payment_orders; cur text;
  -- The calendar upgrade price (PACKAGES["tam-takvim"] - PACKAGES.tam in src/lib/packages.ts); keep in step.
  upgrade constant numeric := 60;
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
  -- Already open, or Tam opened meanwhile and this is a FULL calendar purchase (not the 60 TL upgrade): second charge.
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
