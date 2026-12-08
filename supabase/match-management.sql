-- Project: PickleMatch
-- Author: Alyssa DaCosta
-- Date: December 8, 2026
-- Course: Web Development II
-- File: supabase/match-management.sql
--
-- This script defines the secure match cancellation operation.
-- The function receives the identifier of the reservation to cancel.
-- It verifies administrator access and locks the match record before checking its status and time.
-- It marks eligible reservations as cancelled while retaining participant history.
-- The output is the cancelled status or an error when cancellation is not permitted.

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