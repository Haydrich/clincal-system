-- NULL means no recovery. While locked, preserve a prior administrative suspension.
alter table public.staff add column recovery_was_active boolean,
  add constraint recovery_stays_closed check (
    recovery_was_active is null or (not active and mfa_approved)
  );

-- A challenge is bound to one caller session and one existing employee pairing.
-- Only the latest request per manager is retained. Never store the TOTP code.
create table private.recovery_requests (
  manager uuid primary key references public.staff(user_id) on delete cascade,
  employee uuid not null references public.staff(user_id) on delete cascade,
  employee_factor uuid not null,
  manager_session uuid not null,
  challenge uuid not null unique,
  requested_at timestamptz not null,
  claimed boolean not null default false
);
create index recovery_employee on private.recovery_requests(employee);
revoke all on private.recovery_requests from public, anon, authenticated;
alter table private.recovery_requests enable row level security;

-- Trusted administrator only. Never make an owner reset available via the Data API.
-- Between these two steps, remove the lost factors through Supabase Auth.
create function private.recover_lab_owner(p_user uuid, p_step text)
returns void language plpgsql security invoker set search_path = ''
as $$
begin
  if p_step = 'lock' then
    update public.staff set active=false, recovery_was_active=true
    where user_id=p_user and role='owner' and active and mfa_approved;
  elsif p_step = 'reopen' then
    update public.staff set active=true, recovery_was_active=null,
      mfa_since=clock_timestamp(), mfa_until=clock_timestamp()+interval '10 minutes',
      mfa_approved=false, mfa_factor=null, mfa_match=null
    where user_id=p_user and role='owner' and recovery_was_active is true
      and not exists (select 1 from auth.mfa_factors where user_id=p_user);
  else
    raise invalid_parameter_value;
  end if;
  if not found then raise exception 'Owner recovery not available'; end if;
end
$$;
revoke all on function private.recover_lab_owner(uuid,text) from public, anon, authenticated, service_role;

create function private.recover_reception(p_step text, p_employee uuid, p_challenge uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  sid uuid := (auth.jwt()->>'session_id')::uuid;
  manager_factor uuid;
  employee_factor_id uuid;
  req private.recovery_requests%rowtype;
begin
  if caller is null or caller=p_employee or sid is null then raise insufficient_privilege; end if;
  perform 1 from public.staff where user_id in (caller,p_employee) order by user_id for update;
  select mfa_factor into manager_factor from public.staff
    where user_id=caller and active and role='owner' and mfa_approved;
  if not found or private.current_staff_role() is distinct from 'owner' then
    raise insufficient_privilege;
  end if;
  select mfa_factor into employee_factor_id from public.staff
    where user_id=p_employee and role='receptionist' and mfa_approved;
  if not found then raise insufficient_privilege; end if;

  if p_step='prepare' then
    if not exists (select 1 from auth.mfa_challenges c
        where c.id=p_challenge and c.factor_id=manager_factor and c.verified_at is null
          and c.created_at > clock_timestamp()-interval '2 minutes') then
      raise insufficient_privilege;
    end if;
    insert into private.recovery_requests(manager,employee,employee_factor,manager_session,challenge,requested_at)
      values(caller,p_employee,employee_factor_id,sid,p_challenge,clock_timestamp())
      on conflict (manager) do update set employee=excluded.employee,
        employee_factor=excluded.employee_factor, manager_session=excluded.manager_session,
        challenge=excluded.challenge, requested_at=excluded.requested_at, claimed=false
        where private.recovery_requests.challenge <> excluded.challenge;
    if not found then raise insufficient_privilege; end if;
    return '{}'::jsonb;
  end if;

  select * into req from private.recovery_requests
    where manager=caller and employee=p_employee and employee_factor=employee_factor_id
      and manager_session=sid and challenge=p_challenge
      and requested_at > clock_timestamp()-interval '2 minutes' for update;
  if not found then raise insufficient_privilege; end if;

  if p_step='claim' and not req.claimed then
    if not exists (
      select 1 from auth.mfa_challenges c
      join auth.mfa_amr_claims a on a.session_id=sid and a.authentication_method='totp'
      where c.id=req.challenge and c.factor_id=manager_factor
        and c.verified_at >= req.requested_at and a.updated_at >= req.requested_at
    ) then raise insufficient_privilege; end if;

    update private.recovery_requests set claimed=true where manager=caller;
    update public.staff set recovery_was_active=coalesce(recovery_was_active,active), active=false
      where user_id=p_employee;
    -- Return only the approved factor belonging to this target. It may already
    -- have been removed during an earlier interrupted attempt.
    return jsonb_build_object('employee',p_employee,'factor',(
      select id from auth.mfa_factors
      where id=employee_factor_id and user_id=p_employee and factor_type='totp'
    ));
  elsif p_step='finish' and req.claimed then
    update public.staff set active=recovery_was_active, recovery_was_active=null,
      mfa_factor=null, mfa_match=null, mfa_approved=false, mfa_since=clock_timestamp(),
      mfa_until=clock_timestamp() + case when recovery_was_active
                                         then interval '10 minutes' else interval '0' end
    where user_id=p_employee and recovery_was_active is not null
      and not exists (select 1 from auth.mfa_factors where user_id=p_employee and id=employee_factor_id);
    if not found then raise insufficient_privilege; end if;
    delete from private.recovery_requests where manager=caller;
    return '{}'::jsonb;
  end if;
  raise insufficient_privilege;
end
$$;

create function public.recover_reception(p_step text, p_employee uuid, p_challenge uuid)
returns jsonb language sql security invoker set search_path = ''
as $$ select private.recover_reception(p_step,p_employee,p_challenge) $$;
revoke all on function private.recover_reception(text,uuid,uuid),
  public.recover_reception(text,uuid,uuid) from public, anon, authenticated;
grant execute on function private.recover_reception(text,uuid,uuid),
  public.recover_reception(text,uuid,uuid) to authenticated;
