-- Keep enrollment state independent of the user's editable Auth profile.
-- The existing column grant allows only active to be updated directly.
alter table public.staff
  add column mfa_since timestamptz,
  add column mfa_until timestamptz,
  add column mfa_factor uuid,
  add column mfa_match text,
  add column mfa_approved boolean not null default false,
  add constraint staff_mfa_state check (
    (mfa_since is null and mfa_until is null and mfa_factor is null and mfa_match is null and not mfa_approved)
    or (mfa_since is not null and mfa_until is not null and not mfa_approved and
        (mfa_factor is null) = (mfa_match is null))
    or (mfa_since is not null and mfa_until is null and mfa_factor is not null and mfa_match is null and mfa_approved)
  );

-- A disabled account cannot resume a pending approval after reactivation.
create function private.expire_staff_pairing()
returns trigger language plpgsql security invoker set search_path = ''
as $$
begin
  new.mfa_until := clock_timestamp();
  new.mfa_match := null;
  new.mfa_factor := null;
  return new;
end
$$;
revoke all on function private.expire_staff_pairing() from public, anon, authenticated;
create trigger staff_pairing_disabled before update of active on public.staff
  for each row when (not new.active and old.mfa_until is not null)
  execute function private.expire_staff_pairing();

-- Only a ready result contains a role. The login flow can see its next step
-- without granting any access to the staff, booking or Realtime policies.
create function private.staff_access()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  s public.staff%rowtype;
  session_factor uuid;
  factor uuid;
  verified boolean;
begin
  select * into s from public.staff where user_id = auth.uid() and active;
  if not found then return null; end if;
  select a.factor_id, a.aal = 'aal2' and (auth.jwt()->>'aal') = 'aal2'
    into session_factor, verified from auth.sessions a
    where a.id = (auth.jwt()->>'session_id')::uuid and a.user_id = s.user_id
      and a.created_at >= s.active_since;
  if not found then return null; end if;

  if s.mfa_since is null then
    return jsonb_build_object('state','ready','role',s.role);
  end if;
  if not s.mfa_approved and s.mfa_until <= statement_timestamp() then
    return jsonb_build_object('state',case when s.role='owner' then 'renew' else 'expired' end);
  end if;

  select f.id into factor from auth.mfa_factors f
    where f.user_id = s.user_id and f.factor_type = 'totp' and f.status = 'verified'
      and f.created_at >= s.mfa_since and (s.mfa_factor is null or f.id = s.mfa_factor)
    order by (f.id = session_factor) desc, f.created_at desc limit 1;
  if factor is null then
    if s.mfa_factor is not null then return jsonb_build_object('state','recovery'); end if;
    return jsonb_build_object('state','setup','until',s.mfa_until);
  end if;
  if verified is not true or session_factor is distinct from factor then
    return jsonb_build_object('state','challenge','factor',factor,'until',s.mfa_until);
  end if;
  if s.mfa_approved then
    return jsonb_build_object('state','ready','role',s.role);
  end if;
  if s.mfa_factor is null then
    return jsonb_build_object('state','submit','factor',factor);
  end if;
  return jsonb_build_object('state','pending','match',s.mfa_match,'until',s.mfa_until);
end
$$;

create or replace function private.current_staff_role()
returns text language sql stable security definer set search_path = ''
as $$ select private.staff_access()->>'role' $$;

create function public.staff_access()
returns jsonb language sql stable security invoker set search_path = ''
as $$ select private.staff_access() $$;

-- The browser never supplies the identity of the approver or the factor to trust.
create function private.pair_staff(p_action text, p_user uuid, p_match text)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  target uuid := coalesce(p_user, caller);
  gate jsonb;
begin
  if caller is null then raise insufficient_privilege; end if;
  perform 1 from public.staff where user_id in (caller,target) order by user_id for update;
  gate := private.staff_access();
  if p_action = 'open' and ((gate->>'role') = 'owner'
      or (target = caller and gate->>'state' = 'renew')) then
    update public.staff
    set mfa_since = coalesce(mfa_since, clock_timestamp()),
        mfa_until = clock_timestamp() + interval '10 minutes',
        mfa_factor = null, mfa_match = null
    where user_id = target and active and not mfa_approved
      and (mfa_until is null or mfa_until <= clock_timestamp())
      and (role = 'receptionist' or user_id = caller);
  elsif p_action = 'submit' and target = caller and gate->>'state' = 'submit' then
    update public.staff set mfa_factor = (gate->>'factor')::uuid,
      mfa_match = case when role='receptionist' then upper(left(gen_random_uuid()::text,8)) end,
      mfa_approved = (role = 'owner'),
      mfa_until = case when role='receptionist' then mfa_until end
    where user_id = caller and active and mfa_until > clock_timestamp() and mfa_factor is null;
  elsif p_action = 'approve' and gate->>'role' = 'owner' and caller <> target then
    update public.staff s set mfa_approved = true, mfa_until = null, mfa_match = null
    where s.user_id = target and s.active and s.role = 'receptionist'
      and s.mfa_until > clock_timestamp() and s.mfa_match = upper(btrim(p_match))
      and exists (select 1 from auth.mfa_factors f where f.id = s.mfa_factor
        and f.user_id = target and f.factor_type = 'totp' and f.status = 'verified');
  else
    raise insufficient_privilege;
  end if;
  if not found then raise exception 'Pairing unavailable'; end if;
end
$$;
create function public.pair_staff(p_action text, p_user uuid default null, p_match text default null)
returns void language sql security invoker set search_path = ''
as $$ select private.pair_staff(p_action,p_user,p_match) $$;

revoke all on function private.staff_access(), public.staff_access(),
  private.pair_staff(text,uuid,text), public.pair_staff(text,uuid,text) from public, anon, authenticated;
grant execute on function private.staff_access(), public.staff_access(),
  private.pair_staff(text,uuid,text), public.pair_staff(text,uuid,text) to authenticated;
