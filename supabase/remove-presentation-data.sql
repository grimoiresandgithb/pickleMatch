-- Project: PickleMatch
-- Author: Alyssa DaCosta
-- Date: December 8, 2026
-- Course: Web Development II
-- File: supabase/remove-presentation-data.sql
--
-- This script removes designated demonstration records before real-world use.
-- It identifies the specified demonstration accounts and their associated matches.
-- It checks for reservations containing non-demo players and aborts if such a conflict exists.
-- It removes eligible demonstration records while preserving unrelated users and application structures.
-- The output is a cleaned demonstration dataset or an error if the safety check fails.

-- WARNING:
-- Run only when ready to remove all demonstration data.

do $$
declare
    demo_user_ids uuid[];
    demo_match_ids uuid[];
begin

    -- Identify demonstration accounts
    select coalesce(
        array_agg(id),
        array[]::uuid[]
    )
    into demo_user_ids
    from auth.users
    where email like '%@demo.picklematch.example'
    or email in (
        'picklealex@example.com',
        'picklejamie@example.com',
        'picklemorgan@example.com',
        'pickletaylor@example.com',
        'picklemax@pm.example.com'
    );

    -- Identify matches involving demonstration players
    select coalesce(
        array_agg(distinct match_id),
        array[]::uuid[]
    )
    into demo_match_ids
    from public.match_participants
    where user_id = any(demo_user_ids);

    -- Protect real player reservations
    if exists (
        select 1
        from public.match_participants
        where match_id = any(demo_match_ids)
        and not (user_id = any(demo_user_ids))
    ) then
        raise exception
            'Cleanup stopped: a demo match contains a real player.';
    end if;

    -- Remove demonstration match participants
    delete from public.match_participants
    where match_id = any(demo_match_ids);

    -- Remove demonstration matches
    delete from public.matches
    where id = any(demo_match_ids);

    -- Remove demonstration availability
    delete from public.availability
    where user_id = any(demo_user_ids);

    -- Remove demonstration profiles
    delete from public.profiles
    where user_id = any(demo_user_ids);

    -- Remove demonstration roles
    delete from public.user_roles
    where user_id = any(demo_user_ids);

    -- Remove demonstration Auth accounts
    delete from auth.users
    where id = any(demo_user_ids);

    raise notice
        'Removed % demo accounts and % demo matches.',
        cardinality(demo_user_ids),
        cardinality(demo_match_ids);

end;
$$;