-- Project: PickleMatch
-- Author: Alyssa DaCosta
-- Date: December 8, 2026
-- Course: Web Development II
-- File: supabase/match-visibility.sql
--
-- This script defines the secure visible match retrieval function.
-- The function receives an optional match identifier and uses the authenticated user context.
-- It restricts results to administrators or participants in the relevant matches.
-- It assembles match details and limited participant information into JSON without exposing private profile fields.
-- The output is a chronologically ordered JSON array of visible matches.

CREATE OR REPLACE FUNCTION public.get_visible_matches(p_match_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
    v_matches jsonb;
begin

    -- Require an authenticated user
    if auth.uid() is null then
        raise exception 'Authentication required'
            using errcode = '42501';
    end if;

    select coalesce(
        jsonb_agg(
            jsonb_build_object(
                'id', m.id,
                'startAt', m.start_at,
                'endAt', m.end_at,
                'status', m.status,
                'createdAt', m.created_at,
                'participants', (
                    select coalesce(
                        jsonb_agg(
                            jsonb_build_object(
                                'userId', mp.user_id,
                                'displayName', p.display_name,
                                'skillTier',
                                    case
                                        when p.skill_rating < 3
                                            then 'Novice / Beginner'
                                        when p.skill_rating < 4
                                            then 'Intermediate'
                                        when p.skill_rating < 5
                                            then 'Advanced'
                                        else 'Elite / Professional'
                                    end,
                                'response', mp.response,
                                'respondedAt', mp.responded_at
                            )
                            order by p.display_name
                        ),
                        '[]'::jsonb
                    )
                    from public.match_participants mp
                    join public.profiles p
                        on p.user_id = mp.user_id
                    where mp.match_id = m.id
                )
            )
            order by m.start_at
        ),
        '[]'::jsonb
    )
    into v_matches
    from public.matches m
    where
        (
            p_match_id is null
            or m.id = p_match_id
        )
        and (
            public.is_admin()
            or public.is_match_participant(m.id)
        );

    return v_matches;

end;
$function$;

-- Restrict match visibility function execution
revoke all on function public.get_visible_matches(uuid)
from public, anon, authenticated;

grant execute on function public.get_visible_matches(uuid)
to authenticated;
