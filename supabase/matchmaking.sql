-- Project: PickleMatch
-- Author: Alyssa DaCosta
-- Date: December 8, 2026
-- Course: Web Development II
-- File: supabase/matchmaking.sql
--
-- This script establishes the database structures for match reservations.
-- It defines match and participant records, status values and relationships.
-- It configures access policies and helper functions for administrator and participant visibility.
-- It applies database constraints to prevent overlapping active court reservations.
-- The output is the database foundation for matchmaking and reservation management.

begin;

-- ============================
--  Administrator authorization
-- ============================

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists(
        select 1
        from public.user_roles
        where user_id = auth.uid()
            and role = 'admin'
    );
$$;

revoke all on function public.is_admin()
from public, anon, authenticated;

grant execute on function public.is_admin()
to authenticated;

-- ========================================
-- Matches
-- ========================================

create table public.matches(
    id uuid primary key default gen_random_uuid(),

    start_at timestamptz not null,
    end_at timestamptz not null,

    status text not null default 'pending'
        check (
            status in (
                'pending',
                'confirmed',
                'needs_attention',
                'cancelled'
            )
        ),

    created_by uuid
        references auth.users(id)
        on delete set null,
    
    created_at timestamptz not null default now(),

    constraint valid_match_duration
        check (
            end_at = start_at + interval '60 minutes'
        ),
    
    constraint no_court_booking_overlap
        exclude using gist (tstzrange(start_at, end_at, '[)') with && )
        where (status <> 'cancelled')
);

-- ========================================
-- Match participants
-- ========================================

create table public.match_participants (
    match_id uuid not null 
        references public.matches(id)
        on delete cascade,

    user_id uuid not null 
        references public.profiles(user_id),

    response text not null default 'pending'
        check (
            response in (
                'pending',
                'accepted',
                'declined'
            )
        ),

    responded_at timestamptz,

    primary key (match_id, user_id)
);

create index match_participants_user_id_idx
on public.match_participants(user_id);

create index matches_start_at_idx
on public.matches(start_at);

-- ========================================
-- Administrator read access
-- ========================================

create policy "Administrators can read user roles"
on public.user_roles
for select 
to authenticated
using (public.is_admin());

create policy 'Administrators can read profiles'
on public.profiles
for select
to authenticated
using (public.is_admin());

create policy "Administrators can read availability"
on public.availability
for select 
to authenticated
using (public.is_admin());

-- ========================================
-- Match membership authorization
-- ========================================

create or replace function public.is_match_participant(
    p_match_id uuid 
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    selects exists (
        select 1
        from public.match_participants
        where match_id = p_match_id
            and user_id = auth.uid()
    );
$$;

revoke all on function public.is_match_participant(uuid)
from public, anon, authenticated;

grant execute on function 
public.is_match_participant(uuid)
to authenticated;

-- ========================================
-- Match row-level security
-- ========================================

alter table public.matches
enable row level security;

alter table public.match_participants
enable row level security;

create policy 'Players can view their matches'
on public.matches 
for select
to authenticated
using (
    public.is_match_participant(id)
    or public.is_admin()
);

-- ========================================
-- Table permissions
-- ========================================

revoke all on public.matches 
from anon, authenticated;

revoke all on public.match_participants
from anon, authenticated;

grant select on public.matches 
to authenticated;

grant select on public.match_participants
to authenticated;

commit;