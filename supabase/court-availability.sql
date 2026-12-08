-- Project: PickleMatch
-- Author: Alyssa DaCosta
-- Date: December 8, 2026
-- Course: Web Development II
-- File: supabase/court-availability.sql
--
-- This script establishes recurring weekly court opening hours.
-- It defines seven weekday records, validation constraints and initial demonstration hours.
-- It configures administrator access and secure schedule updates.
-- It enforces court opening hours on reservations and protects existing bookings from conflicting changes.
-- The output is the database schema and operations supporting court availability.

begin;

-- ========================================
-- Court opening hours
-- ========================================

create table public.court_availability (
    day_of_week smallint primary key
        check (day_of_week between 1 and 7),

    is_open boolean not null default false,

    start_time time without time zone,
    end_time time without time zone,

    constraint valid_court_hours check (
        (
            is_open = false
            and start_time is null
            and end_time is null
        )
        or
        (
            is_open = true
            and start_time is not null
            and end_time is not null
            and end_time < time '24:00'
            and end_time >= start_time + interval '60 minutes'
            and end_time > start_time
            and extract(epoch from end_time)
                - extract(epoch from start_time) >= 3600
            and extract(second from start_time) = 0
            and extract(second from end_time) = 0
        )
    )
);


-- ========================================
-- Initial demonstration opening hours
-- ========================================

insert into public.court_availability (
    day_of_week,
    is_open,
    start_time,
    end_time
)
values
    (1, true, '08:00', '16:00'),
    (2, true, '08:00', '16:00'),
    (3, true, '08:00', '16:00'),
    (4, true, '08:00', '16:00'),
    (5, true, '08:00', '16:00'),
    (6, true, '09:00', '15:00'),
    (7, false, null, null);


-- ========================================
-- Administrator read permissions
-- ========================================

alter table public.court_availability
enable row level security;

create policy "Administrators can read court hours"
on public.court_availability
for select
to authenticated
using (public.is_admin());

revoke all on public.court_availability
from public, anon, authenticated;

grant select on public.court_availability
to authenticated;


-- ========================================
-- Check whether a match fits court hours
-- ========================================

create or replace function public.is_court_open(
    p_start_at timestamptz,
    p_end_at timestamptz
)
returns boolean
language sql
stable
set search_path = ''
as $$
    select exists (
        select 1
        from public.court_availability c
        where c.day_of_week = extract(
            isodow from
            p_start_at at time zone 'America/Edmonton'
        )
        and c.is_open = true
        and (
            p_start_at at time zone 'America/Edmonton'
        )::date = (
            p_end_at at time zone 'America/Edmonton'
        )::date
        and c.start_time <= (
            p_start_at at time zone 'America/Edmonton'
        )::time
        and c.end_time >= (
            p_end_at at time zone 'America/Edmonton'
        )::time
    );
$$;

revoke all on function public.is_court_open(
    timestamptz,
    timestamptz
)
from public, anon, authenticated;


-- ========================================
-- Protect new match reservations
-- ========================================

create or replace function public.enforce_court_hours()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin

    -- Cancelled matches do not reserve the court
    if new.status = 'cancelled' then
        return new;
    end if;

    -- Ordinary response/status updates do not
    -- need to revalidate an existing reservation
    if tg_op = 'UPDATE' then
        if old.start_at = new.start_at
            and old.end_at = new.end_at
            and old.status <> 'cancelled'
        then
            return new;
        end if;
    end if;

    -- Serialize reservations and opening hours changes
    perform pg_advisory_xact_lock(741802);

    if not public.is_court_open(
        new.start_at,
        new.end_at
    ) then
        raise exception
            'The court is closed during this match'
            using errcode = 'P1004';
    end if;

    return new;

end;
$$;

create trigger enforce_match_court_hours
before insert or update of start_at, end_at, status
on public.matches
for each row
execute function public.enforce_court_hours();

revoke all on function public.enforce_court_hours()
from public, anon, authenticated;


-- ========================================
-- Securely update the weekly opening hours
-- ========================================

create or replace function public.save_court_availability(
    p_hours jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin

    if not public.is_admin() then
        raise exception 'Administrator access required'
            using errcode = '42501';
    end if;

    if p_hours is null
        or jsonb_typeof(p_hours) <> 'array'
    then
        raise exception 'Invalid court hours'
            using errcode = '22023';
    end if;

    if jsonb_array_length(p_hours) <> 7 then
        raise exception 'Seven weekdays are required'
            using errcode = '22023';
    end if;

    if (
        select count(distinct day_of_week)
        from jsonb_to_recordset(p_hours) as h(
            day_of_week smallint
        )
    ) <> 7 then
        raise exception 'Each weekday must appear once'
            using errcode = '22023';
    end if;

    -- Use the same lock as match creation
    perform pg_advisory_xact_lock(741802);

    -- Save the complete weekly schedule
    insert into public.court_availability (
        day_of_week,
        is_open,
        start_time,
        end_time
    )
    select
        h.day_of_week,
        h.is_open,
        h.start_time,
        h.end_time
    from jsonb_to_recordset(p_hours) as h(
        day_of_week smallint,
        is_open boolean,
        start_time time,
        end_time time
    )
    on conflict (day_of_week)
    do update set
        is_open = excluded.is_open,
        start_time = excluded.start_time,
        end_time = excluded.end_time;

    -- Protect existing active reservations
    if exists (
        select 1
        from public.matches m
        where m.status <> 'cancelled'
            and m.end_at > clock_timestamp()
            and not public.is_court_open(
                m.start_at,
                m.end_at
            )
    ) then
        raise exception
            'These hours conflict with an existing reservation'
            using errcode = 'P1005';
    end if;

end;
$$;

revoke all on function public.save_court_availability(jsonb)
from public, anon, authenticated;

grant execute on function public.save_court_availability(jsonb)
to authenticated;

commit;