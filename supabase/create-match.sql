-- Project: PickleMatch
-- Author: Alyssa DaCosta
-- Date: December 8, 2026
-- Course: Web Development II
-- File: supabase/create-match.sql
--
-- This script defines the secure proposed match creation function.
-- The function receives a match date, start time and four player identifiers.
-- It checks administrator access, player eligibility, rating compatibility and shared availability.
-- It creates the match and its participant records as one transactional operation.
-- The output is a new match identifier or a database error when a scheduling rule fails.

begin;

create or replace function public.create_proposed_match(
    p_match_date date,
    p_start_time time without time zone,
    p_player_ids uuid[]
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_match_id uuid;
    v_start_at timestamptz;
    v_end_at timestamptz;
    v_day_of_week integer;
    v_start_minutes integer;
    v_end_minutes integer;
    v_player_count integer;
    v_rating_spread numeric;
    v_player_id uuid;
    v_available boolean;
begin

    -- Only administrators may generate matches
    if not public.is_admin() then
        raise exception 'Administrator access required'
            using errcode = '42501';
    end if;

    -- Exactly four distinct players
    if p_player_ids is null
        or cardinality(p_player_ids) <> 4
        or (
            select count(distinct player_id)
            from unnest(p_player_ids) as p(player_id)
        ) <> 4
    then
        raise exception 'Exactly four distinct players are required';
    end if;

    -- Validate the supplied date and time
    if p_match_date is null or p_start_time is null then
        raise exception 'A match date and start time are required';
    end if;

    if extract(second from p_start_time) <> 0 then
        raise exception 'Match times must use whole minutes';
    end if;

    -- Convert Calgary local time into a real timestamp
    v_start_at :=
        (p_match_date + p_start_time)
        at time zone 'America/Edmonton';

    v_end_at := v_start_at + interval '60 minutes';

    -- Reject invalid local times around clock changes
    if (v_start_at at time zone 'America/Edmonton')
        <> (p_match_date + p_start_time)
    then
        raise exception 'Invalid local match time';
    end if;

    if (v_end_at at time zone 'America/Edmonton')
        <> (p_match_date + p_start_time + interval '60 minutes')
    then
        raise exception 'Match crosses a daylight saving transition';
    end if;

    -- Do not create matches in the past
    if v_start_at <= now() then
        raise exception 'Matches must be scheduled in the future'
            using errcode = 'P1001';
    end if;

    -- Monday = 1, Sunday = 7
    v_day_of_week :=
        extract(isodow from p_match_date)::integer;

    v_start_minutes :=
        (extract(epoch from p_start_time) / 60)::integer;

    v_end_minutes := v_start_minutes + 60;

    -- Overnight matches are not supported
    if v_end_minutes >= 1440 then
        raise exception 'Matches must finish on the same day';
    end if;

    -- Verify profiles, roles and skill compatibility
    select
        count(*),
        max(p.skill_rating) - min(p.skill_rating)
    into
        v_player_count,
        v_rating_spread
    from public.profiles p
    join public.user_roles r
        on r.user_id = p.user_id
    where p.user_id = any(p_player_ids)
        and r.role = 'player';

    if v_player_count <> 4 then
        raise exception 'All participants must be eligible players';
    end if;

    if v_rating_spread > 0.500 then
        raise exception 'Player skill ratings are incompatible';
    end if;

    -- Independently verify each player's availability
    foreach v_player_id in array p_player_ids
    loop

        select coalesce(
            range_agg(
                int4range(
                    (extract(epoch from a.start_time) / 60)::integer,
                    (extract(epoch from a.end_time) / 60)::integer,
                    '[)'
                )
            ) @> int4range(
                v_start_minutes,
                v_end_minutes,
                '[)'
            ),
            false
        )
        into v_available
        from public.availability a
        where a.user_id = v_player_id
            and a.day_of_week = v_day_of_week;

        if not v_available then
            raise exception 'A participant is no longer available';
        end if;

    end loop;

    -- Create the pending match
    insert into public.matches (
        start_at,
        end_at,
        status,
        created_by
    )
    values (
        v_start_at,
        v_end_at,
        'pending',
        auth.uid()
    )
    returning id into v_match_id;

    -- Assign all four participants
    insert into public.match_participants (
        match_id,
        user_id,
        response
    )
    select
        v_match_id,
        player_id,
        'pending'
    from unnest(p_player_ids) as p(player_id);

    return v_match_id;

end;
$$;

-- Restrict function execution
revoke all on function public.create_proposed_match(
    date,
    time without time zone,
    uuid[]
)
from public, anon, authenticated;

grant execute on function public.create_proposed_match(
    date,
    time without time zone,
    uuid[]
)
to authenticated;

commit;