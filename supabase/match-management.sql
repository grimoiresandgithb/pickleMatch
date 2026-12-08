begin;

-- Secure administrator match cancellation
create or replace function public.cancel_match(
    p_match_id uuid
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_status text;
    v_start_at timestamptz;
begin

    -- Only administrators may cancel matches
    if not public.is_admin() then
        raise exception 'Administrator access required'
            using errcode = '42501';
    end if;

    -- Lock the match to prevent conflicting responses
    select status, start_at
    into v_status, v_start_at
    from public.matches
    where id = p_match_id
    for update;

    if not found then
        raise exception 'Match not found'
            using errcode = 'P1002';
    end if;

    -- Prevent duplicate cancellations
    if v_status = 'cancelled' then
        raise exception 'This match is already cancelled'
            using errcode = 'P1003';
    end if;

    -- Preserve completed and historical reservations
    if v_start_at <= clock_timestamp() then
        raise exception 'This match has already started'
            using errcode = 'P1003';
    end if;

    -- Preserve the match and participant history
    update public.matches
    set status = 'cancelled'
    where id = p_match_id;

    return 'cancelled';

end;
$$;

-- Restrict function execution
revoke all on function public.cancel_match(uuid)
from public, anon, authenticated;

grant execute on function public.cancel_match(uuid)
to authenticated;

commit;