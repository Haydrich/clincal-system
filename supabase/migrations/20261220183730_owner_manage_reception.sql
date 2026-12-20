alter table public.staff
  add column display_name text check (char_length(btrim(display_name)) between 1 and 80),
  add column active_since timestamptz not null default '-infinity';

-- Resolve only the caller's role without recursing through the staff read policy.
-- Sessions predating reactivation must never regain access.
create function private.current_staff_role()
returns text
language sql stable security definer set search_path = ''
as $$
  select s.role
  from public.staff s
  join auth.sessions a on a.user_id = s.user_id
  where s.user_id = auth.uid() and s.active
    and a.id = (auth.jwt() ->> 'session_id')::uuid
    and a.created_at >= s.active_since
$$;
revoke all on function private.current_staff_role() from public, anon, authenticated;
grant execute on function private.current_staff_role() to authenticated;

create function private.require_fresh_staff_login()
returns trigger
language plpgsql security invoker set search_path = ''
as $$
begin
  new.active_since := clock_timestamp();
  return new;
end
$$;
revoke all on function private.require_fresh_staff_login() from public, anon, authenticated;
create trigger receptionist_reactivated before update of active on public.staff
  for each row when (new.active and not old.active)
  execute function private.require_fresh_staff_login();

-- Never infer access to patient data from visibility of another staff member.
alter policy staff_read_bookings on public.bookings
  using ((select private.current_staff_role()) in ('owner','receptionist'));
alter policy staff_read_items on public.booking_items
  using ((select private.current_staff_role()) in ('owner','receptionist'));
alter policy staff_change_status on public.bookings
  using (status in ('pending','confirmed') and
         (select private.current_staff_role()) in ('owner','receptionist'))
  with check (status in ('confirmed','cancelled') and
              (select private.current_staff_role()) in ('owner','receptionist'));

alter policy own_staff_membership on public.staff
  using (
    (user_id = (select auth.uid()) and active and (select private.current_staff_role()) is not null)
    or (role = 'receptionist' and (select private.current_staff_role()) = 'owner')
  );
alter policy own_staff_membership on public.staff rename to staff_membership_visibility;

grant update (active) on public.staff to authenticated;
create policy owner_manage_reception on public.staff for update to authenticated
  using (role = 'receptionist' and (select private.current_staff_role()) = 'owner')
  with check (role = 'receptionist' and (select private.current_staff_role()) = 'owner');
