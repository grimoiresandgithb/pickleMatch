-- Project: PickleMatch
-- Author: Alyssa DaCosta
-- Date: December 8, 2026
-- Course: Web Development II
-- File: supabase/schema.sql
--
-- This script establishes the core PickleMatch database schema.
-- It defines application roles, player profiles and recurring availability records.
-- It configures relationships, validation rules and access policies for those records.
-- It provides the database foundation used by authenticated player workflows.
-- The output is the initial relational schema and associated security configuration.

-- ========================================
-- PickleMatch Database Schema
-- ========================================

-- Support exclusion constraints for availability
create extension if not exists btree_gist;

-- ========================================
-- User Roles
-- ========================================

create table public.user_roles (
    user_id uuid primary key
        references auth.users(id)
        on delete cascade,

    role text not null default 'player'
        check (role in ('player', 'admin')),

    created_at timestamptz not null default now()
);

alter table public.user_roles
    enable row level security;

grant select on public.user_roles to authenticated;

-- Players can read their own role
create policy "Users can read their own role"
on public.user_roles
for select
to authenticated
using ((select auth.uid()) = user_id);

-- Automatically assign the player role at signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    insert into public.user_roles (
        user_id,
        role
    )
    values (
        new.id,
        'player'
    );

    return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

-- ========================================
-- Player Profiles
-- ========================================

create table public.profiles (
    id uuid primary key default gen_random_uuid(),

    user_id uuid not null unique
        references auth.users(id)
        on delete cascade,

    display_name text not null
        check (
            char_length(trim(display_name))
            between 2 and 100
        ),

    bio text not null default ''
        check (char_length(bio) <= 500),

    skill_rating numeric not null
        check (
            skill_rating between 2.000 and 8.000
            and skill_rating = round(skill_rating, 3)
        ),

    rating_source text not null
        check (rating_source in ('self', 'dupr')),

    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

alter table public.profiles
    enable row level security;

grant select, insert, update
on public.profiles to authenticated;

-- Read own profile
create policy "Users can read their own profile"
on public.profiles
for select
to authenticated
using ((select auth.uid()) = user_id);

-- Create own profile
create policy "Users can create their own profile"
on public.profiles
for insert
to authenticated
with check ((select auth.uid()) = user_id);

-- Update own profile
create policy "Users can update their own profile"
on public.profiles
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

-- ========================================
-- Weekly Availability
-- ========================================

create table public.availability (
    id uuid primary key default gen_random_uuid(),

    user_id uuid not null
        references auth.users(id)
        on delete cascade,

    day_of_week smallint not null
        check (day_of_week between 1 and 7),

    start_time time without time zone not null,
    end_time time without time zone not null,

    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    -- Availability must use whole minutes
    constraint availability_minute_precision
        check (
            extract(second from start_time) = 0
            and extract(second from end_time) = 0
            and start_time < time '24:00'
            and end_time < time '24:00'
        ),

    -- Require a minimum of 30 minutes
    constraint valid_availability_duration
        check (
            end_time - start_time
            >= interval '30 minutes'
        ),

    -- Prevent overlapping windows
    constraint no_overlapping_availability
        exclude using gist (
            user_id with =,
            day_of_week with =,
            (
                int4range(
                    (
                        extract(epoch from start_time) / 60
                    )::integer,
                    (
                        extract(epoch from end_time) / 60
                    )::integer,
                    '[)'
                )
            ) with &&
        )
);

alter table public.availability
    enable row level security;

grant select, insert, update, delete
on public.availability to authenticated;

-- Availability lookup index
create index availability_user_id_idx
on public.availability(user_id);

-- Read own availability
create policy "Users can read their own availability"
on public.availability
for select
to authenticated
using ((select auth.uid()) = user_id);

-- Create own availability
create policy "Users can create their own availability"
on public.availability
for insert
to authenticated
with check ((select auth.uid()) = user_id);

-- Update own availability
create policy "Users can update their own availability"
on public.availability
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

-- Delete own availability
create policy "Users can delete their own availability"
on public.availability
for delete
to authenticated
using ((select auth.uid()) = user_id);

-- ========================================
-- Automatic Updated At Timestamps
-- ========================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

create trigger profiles_updated_at
before update on public.profiles
for each row
execute function public.set_updated_at();

create trigger availability_updated_at
before update on public.availability
for each row
execute function public.set_updated_at();