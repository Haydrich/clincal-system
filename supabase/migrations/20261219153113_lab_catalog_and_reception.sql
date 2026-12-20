-- Single lab. Prices are in EGP. Appointments use Cairo calendar dates and local hours.
create schema private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to anon, authenticated;

create table public.tests (
  id bigint generated always as identity primary key,
  code text not null unique check (code ~ '^[A-Z0-9][A-Z0-9-]{0,30}$'),
  name_ar text not null check (btrim(name_ar) <> ''),
  name_en text not null check (btrim(name_en) <> ''),
  price numeric(10,2) not null check (price > 0 and price < 'Infinity'),
  icon text not null default 'tube',
  prep text not null default 'ask' check (prep in ('none','fast','ask')),
  prep_ar text, prep_en text,
  home_visit_available boolean not null default false,
  active boolean not null default true
);
create table public.packages (
  id bigint generated always as identity primary key,
  code text not null unique check (code ~ '^[A-Z0-9][A-Z0-9-]{0,30}$'),
  name_ar text not null check (btrim(name_ar) <> ''),
  name_en text not null check (btrim(name_en) <> ''),
  price numeric(10,2) not null check (price > 0 and price < 'Infinity'),
  active boolean not null default true
);
create table public.package_items (
  package_id bigint not null references public.packages,
  test_id bigint not null references public.tests,
  primary key (package_id, test_id)
);
create index package_items_by_test on public.package_items(test_id);

create table public.staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','receptionist')),
  active boolean not null default true
);
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique,
  created_at timestamptz not null default now(),
  visit_date date not null,
  visit_hour smallint not null check (visit_hour in (9,11,13,15,17,19)),
  home_visit boolean not null,
  patient_name text not null check (length(btrim(patient_name)) between 2 and 60),
  phone text not null check (phone ~ '^01[0125][0-9]{8}$' or phone='01XXXXXXXXX'),
  address text,
  visit_fee numeric(10,2) not null,
  total numeric(12,2) not null check (total > visit_fee and total < 'Infinity'),
  status text not null default 'pending' check (status in ('pending','confirmed','cancelled')),
  check ((home_visit and address is not null and length(btrim(address)) between 5 and 140 and visit_fee >= 0)
      or (not home_visit and address is null and visit_fee=0))
);
create unique index bookings_active_slot on public.bookings(visit_date,visit_hour) where status <> 'cancelled';
create index bookings_recent on public.bookings(created_at desc, id);
create index bookings_by_phone on public.bookings(phone,created_at desc);
create table public.booking_items (
  id bigint generated always as identity primary key,
  booking_id uuid not null references public.bookings on delete cascade,
  test_id bigint references public.tests,
  package_id bigint references public.packages,
  name_ar text not null,
  name_en text not null,
  price numeric(10,2) not null check (price>0 and price < 'Infinity'),
  check (num_nonnulls(test_id,package_id)=1)
);
create index booking_items_by_booking on public.booking_items(booking_id);
create index booking_items_by_test on public.booking_items(test_id);
create index booking_items_by_package on public.booking_items(package_id);

alter table public.tests enable row level security;
alter table public.packages enable row level security;
alter table public.package_items enable row level security;
alter table public.staff enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_items enable row level security;

revoke all on public.tests, public.packages, public.package_items, public.staff,
  public.bookings, public.booking_items from public, anon, authenticated;
revoke all on sequence public.tests_id_seq, public.packages_id_seq, public.booking_items_id_seq
  from public, anon, authenticated;
grant select on public.tests,public.packages,public.package_items to anon,authenticated;
create policy visible_tests on public.tests for select to anon,authenticated using(active);
create policy visible_packages on public.packages for select to anon,authenticated using(active);
create policy visible_members on public.package_items for select to anon,authenticated
  using (exists (select 1 from public.packages p where p.id=package_id and p.active));

grant select on public.staff,public.bookings,public.booking_items to authenticated;
grant update(status) on public.bookings to authenticated;
create policy own_staff_membership on public.staff for select to authenticated
  using (user_id=(select auth.uid()) and active);
create policy staff_read_bookings on public.bookings for select to authenticated
  using ((select exists(select from public.staff)));
create policy staff_read_items on public.booking_items for select to authenticated
  using ((select exists(select from public.staff)));
create policy staff_change_status on public.bookings for update to authenticated
  using (status in ('pending','confirmed') and (select exists(select from public.staff)))
  with check (status in ('confirmed','cancelled') and (select exists(select from public.staff)));

-- Synthetic development catalog. No patient or staff records.
insert into public.tests(code,name_ar,name_en,price,icon,prep,home_visit_available) values
 ('CBC','صورة دم كاملة','Complete Blood Count',150,'drop','none',true),
 ('VIT-D','فيتامين د','Vitamin D',450,'sun','none',true),
 ('FBS','سكر صائم','Fasting Blood Sugar',80,'sugar','fast',true),
 ('TSH','هرمون الغدة الدرقية','Thyroid Stimulating Hormone',250,'thyroid','ask',true),
 ('HBA1C','السكر التراكمي','Glycated Hemoglobin',200,'pulse','none',true),
 ('UA','تحليل بول كامل','Urinalysis',100,'tube','ask',false);
insert into public.packages(code,name_ar,name_en,price) values
 ('CHECK','باقة الاطمئنان','Wellness panel',600),
 ('GLU','باقة متابعة السكر','Blood sugar panel',240);
insert into public.package_items(package_id,test_id)
select p.id,t.id from public.packages p cross join public.tests t
where (p.code='CHECK' and t.code in ('CBC','VIT-D','FBS'))
   or (p.code='GLU' and t.code in ('FBS','HBA1C'));
