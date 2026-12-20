-- Development only. Run against the synthetic catalog as an admin.
-- All inserts are rolled back. Sequence values may advance.
begin;
set local role anon;
do $$
declare
  slot record;
  item record;
  nonce uuid := gen_random_uuid();
  result jsonb;
  replay jsonb;
begin
  if has_table_privilege(current_user, 'public.bookings', 'select')
    or has_table_privilege(current_user, 'public.booking_items', 'select')
    or has_table_privilege(current_user, 'public.staff', 'select') then
    raise exception 'Private data is accessible anonymously';
  end if;
  select * into strict slot from public.available_slots() order by visit_date desc, visit_hour desc limit 1;
  select * into strict item from public.lab_catalog where kind='test' and code='CBC' and home;
  result := public.request_booking(nonce, array['test:'||item.id], slot.visit_date, slot.visit_hour,
    true, 'Booking regression', '01XXXXXXXXX', 'Example Street', item.price);
  if result->>'error' is distinct from 'price' then raise exception 'Missing visit fee accepted'; end if;

  result := public.request_booking(nonce, array['test:'||item.id], slot.visit_date, slot.visit_hour,
    true, 'Booking regression', '01XXXXXXXXX', 'Example Street', item.price+30);
  if result->>'status' is distinct from 'pending' or result->>'id' is null
    or (result->>'total')::numeric is distinct from item.price+30 then
    raise exception 'Expected pending request with one visit fee, got %', result->>'error';
  end if;

  replay := public.request_booking(nonce, array['test:'||item.id], slot.visit_date, slot.visit_hour,
    true, 'Booking regression', '01XXXXXXXXX', 'Example Street', item.price+30);
  if replay is distinct from result then raise exception 'Retry did not return the same receipt'; end if;
  if exists (select from public.available_slots()
      where visit_date=slot.visit_date and visit_hour=slot.visit_hour) then
    raise exception 'Occupied slot is still visible';
  end if;
  replay := public.request_booking(gen_random_uuid(), array['test:'||item.id], slot.visit_date, slot.visit_hour,
    true, 'Second booking', '01XXXXXXXXX', 'Example Street', item.price+30);
  if replay->>'error' is distinct from 'slot' then raise exception 'Double booking was not rejected'; end if;
end $$;

reset role;
set local role authenticated;
-- No staff membership is associated with this synthetic subject.
do $$
begin
  perform set_config('request.jwt.claim.sub', gen_random_uuid()::text, true);
  if exists (select from public.bookings) or exists (select from public.booking_items)
    or exists (select from public.staff) then raise exception 'Non-staff access to private rows'; end if;
end $$;
rollback;
