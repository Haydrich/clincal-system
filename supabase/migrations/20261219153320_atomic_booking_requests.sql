-- Public callers can see free slots, never the people who booked them.
create function private.open_slots() returns table(visit_date date, visit_hour integer)
language sql stable security definer set search_path = '' as $$
  select d.day,h.hour
  from (select (now() at time zone 'Africa/Cairo')::date + i as day from generate_series(1,7) i) d
  cross join unnest(array[9,11,13,15,17,19]) h(hour)
  where not exists (select 1 from public.bookings b
    where b.status <> 'cancelled' and b.visit_date=d.day and b.visit_hour=h.hour)
  order by 1,2;
$$;
create function public.available_slots() returns table(visit_date date, visit_hour integer)
language sql stable security invoker set search_path = '' as $$ select * from private.open_slots(); $$;

-- A single call validates, quotes and saves all lines. No client-supplied prices are stored.
create function private.accept_request(
  p_request uuid, p_items text[], p_day date, p_hour integer, p_home boolean,
  p_name text, p_phone text, p_address text, p_expected numeric
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Africa/Cairo')::date;
  fee numeric := case when p_home then 30 else 0 end;
  previous public.bookings%rowtype;
  lines jsonb;
  subtotal numeric;
  eligible boolean;
  repeated boolean;
  result_id uuid;
begin
  if p_request is null or p_home is null or p_expected is null or p_day is null or p_hour is null
    or coalesce(cardinality(p_items),0) not between 1 and 40 or array_ndims(p_items)<>1
    or exists (select from unnest(p_items) k where k is null or k !~ '^(test|package):[1-9][0-9]{0,18}$')
    or coalesce(length(btrim(p_name)),0) not between 2 and 60
    or p_phone is null or (p_phone <> '01XXXXXXXXX' and p_phone !~ '^01[0125][0-9]{8}$')
    or (p_home and coalesce(length(btrim(p_address)),0) not between 5 and 140)
    or (not p_home and p_address is not null)
  then return '{"error":"invalid"}'; end if;

  perform pg_advisory_xact_lock(hashtextextended(p_request::text,1));
  select * into previous from public.bookings where request_id=p_request;
  if found then
    if previous.visit_date<>p_day or previous.visit_hour<>p_hour or previous.phone<>p_phone
      or previous.home_visit<>p_home or previous.total<>p_expected or previous.patient_name<>btrim(p_name)
      or previous.address is distinct from btrim(p_address)
      or (select array_agg(case when test_id is null then 'package:'||package_id else 'test:'||test_id end order by id)
          from public.booking_items where booking_id=previous.id) is distinct from p_items
    then return '{"error":"changed"}'; end if;
    return jsonb_build_object('id',previous.id,'total',previous.total,'status',previous.status);
  end if;
  if p_day not between today+1 and today+7 or p_hour not in (9,11,13,15,17,19)
    then return '{"error":"slot"}'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_phone,2));
  if (select count(*) from public.bookings where phone=p_phone and created_at>now()-interval '10 minutes') >= 6
    then return '{"error":"limit"}'; end if;

  with selected as (
    select c.*,s.ord from unnest(p_items) with ordinality s(k,ord)
    join public.lab_catalog c on c.kind||':'||c.id=s.k
  )
  select jsonb_agg(jsonb_build_object('kind',kind,'id',id,'ar',ar,'en',en,'price',price) order by ord),
    sum(price),bool_and(home),
    (select count(*)<>count(distinct t) from selected cross join lateral unnest(test_ids) t)
  into lines,subtotal,eligible,repeated from selected;
  if lines is null or jsonb_array_length(lines)<>cardinality(p_items) or repeated or (p_home and not eligible)
    then return '{"error":"items"}'; end if;
  if subtotal+fee<>p_expected then return '{"error":"price"}'; end if;

  insert into public.bookings(request_id,visit_date,visit_hour,home_visit,patient_name,phone,address,visit_fee,total)
  values (p_request,p_day,p_hour,p_home,btrim(p_name),p_phone,btrim(p_address),fee,subtotal+fee)
  on conflict (visit_date,visit_hour) where status <> 'cancelled' do nothing returning id into result_id;
  if result_id is null then return '{"error":"slot"}'; end if;
  insert into public.booking_items(booking_id,test_id,package_id,name_ar,name_en,price)
    select result_id,case when line->>'kind'='test' then (line->>'id')::bigint end,
      case when line->>'kind'='package' then (line->>'id')::bigint end,
      line->>'ar',line->>'en',(line->>'price')::numeric
    from jsonb_array_elements(lines) with ordinality s(line,ord) order by ord;
  return jsonb_build_object('id',result_id,'total',subtotal+fee,'status','pending');
end $$;

create function public.request_booking(
  p_request uuid, p_items text[], p_day date, p_hour integer, p_home boolean,
  p_name text, p_phone text, p_address text, p_expected numeric
) returns jsonb language sql security invoker set search_path='' as $$
  select private.accept_request(p_request,p_items,p_day,p_hour,p_home,p_name,p_phone,p_address,p_expected);
$$;
revoke all on function private.open_slots(), public.available_slots(),
  private.accept_request(uuid,text[],date,integer,boolean,text,text,text,numeric),
  public.request_booking(uuid,text[],date,integer,boolean,text,text,text,numeric)
  from public,anon,authenticated;
grant execute on function private.open_slots(), public.available_slots(),
  private.accept_request(uuid,text[],date,integer,boolean,text,text,text,numeric),
  public.request_booking(uuid,text[],date,integer,boolean,text,text,text,numeric)
  to anon, authenticated;
