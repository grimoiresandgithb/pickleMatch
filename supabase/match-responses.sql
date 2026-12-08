-- Project: PickleMatch
-- Author: Alyssa DaCosta
-- Date: December 8, 2026
-- Course: Web Development II
-- File: supabase/match-responses.sql
--
-- This script defines the secure player response operation.
-- The function receives a match identifier and an acceptance or decline.
-- It verifies membership, locks the match record and validates the response state.
-- It records the response and recalculates match status based on the participant responses.
-- The output is the updated match status or an error when the response is not permitted.

begin;

create or replace function public.respond_to_match(
    p_match_id uuid,
    p_response text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_user_id uuid;
    v_match_status text;
    v_start_at timestamptz;
    v_current_response text;
    v_participant_count integer;
    v_accepted_count integer;
    v_declined_count integer;
    v_new_status text;
begin

    -- Require authentication
    v_user_id := auth.uid();

    if v_user_id is null then
        raise exception 'Authentication required'
            using errcode = '42501';
    end if;

    -- Validate the requested response
    if p_response is null
        or p_response not in ('accepted', 'declined')
    then
        raise exception 'Invalid match response'
            using errcode = '22023';
    end if;

    -- Verify that the user belongs to this match
    select response
    into v_current_response
    from public.match_participants
    where match_id = p_match_id
        and user_id = v_user_id;

    if not found then
        raise exception 'Match not found'
            using errcode = 'P1002';
    end if;

    -- Lock the match while processing a response
    select status, start_at
    into v_match_status, v_start_at
    from public.matches
    where id = p_match_id
    for update;

    if not found then
        raise exception 'Match not found'
            using errcode = 'P1002';
    end if;

    -- Only pending matches accept responses
    if v_match_status <> 'pending' then
        raise exception 'This match is no longer accepting responses'
            using errcode = 'P1003';
    end if;

    -- Prevent responses after the match starts
    if v_start_at <= clock_timestamp() then
        raise exception 'This match has already started'
            using errcode = 'P1003';
    end if;

    -- Recheck the player's response after acquiring the lock
    select response
    into v_current_response
    from public.match_participants
    where match_id = p_match_id
        and user_id = v_user_id;

    if v_current_response is distinct from 'pending' then
        raise exception 'You have already responded to this match'
            using errcode = 'P1003';
    end if;

    -- Save only the authenticated player's response
    update public.match_participants
    set
        response = p_response,
        responded_at = now()
    where match_id = p_match_id
        and user_id = v_user_id;

    -- Count all participant responses
    select
        count(*),
        count(*) filter (where response = 'accepted'),
        count(*) filter (where response = 'declined')
    into
        v_participant_count,
        v_accepted_count,
        v_declined_count
    from public.match_participants
    where match_id = p_match_id;

    -- Preserve the four-player match requirement
    if v_participant_count <> 4 then
        raise exception 'Invalid participant count';
    end if;

    -- Determine the updated match status
    if v_declined_count > 0 then

        v_new_status := 'needs_attention';

    elsif v_accepted_count = 4 then

        v_new_status := 'confirmed';

    else

        v_new_status := 'pending';

    end if;

    -- Update the match status
    update public.matches
    set status = v_new_status
    where id = p_match_id;

    return v_new_status;

end;
$$;

-- Restrict function execution
revoke all on function public.respond_to_match(uuid, text)
from public, anon, authenticated;

grant execute on function public.respond_to_match(uuid, text)
to authenticated;

commit;