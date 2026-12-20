-- Private invalidation only. The existing booking policies protect the actual records.
create policy reception_receive_booking_changes
on realtime.messages for select to authenticated
using (
  extension = 'broadcast'
  and (select realtime.topic()) = 'staff:bookings'
  and (select exists (
    select 1 from public.staff
    where user_id = (select auth.uid()) and active
  ))
);

-- Browser clients have no send policy. Only this trigger emits the fixed, empty signal.
create function private.notify_booking_change()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    perform realtime.send('{}'::jsonb, 'bookings_changed', 'staff:bookings', true);
  end if;
  return null;
end;
$$;

revoke all on function private.notify_booking_change() from public, anon, authenticated;

create trigger reception_booking_changed
after insert or update of status on public.bookings
for each row execute function private.notify_booking_change();
