-- Codex #4: deleting your data while a payment is still open must not orphan it. iyzico's callback finds the order only
-- by its checkout token, so an unfinished order (pending or under review) keeps that opaque token until it settles;
-- the plan and every link to the person still go at once. The open payment page link goes too.
begin;
create or replace function public.delete_owner(p_owner text, p_sid text)
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  perform 1 from payment_orders where owner_hash = p_owner order by id for update;
  delete from trips where owner_hash = p_owner;
  get diagnostics n = row_count;
  update payment_orders set owner_hash = 'silindi', trip_id = 'silindi', payment_page_url = null,
    token = case when status in ('pending', 'review') then token else null end
    where owner_hash = p_owner;
  if p_sid is not null then delete from analytics_events where sid = p_sid; end if;
  return n;
end $$;
revoke all on function public.delete_owner(text, text) from public, anon, authenticated;
grant execute on function public.delete_owner(text, text) to service_role;
commit;
