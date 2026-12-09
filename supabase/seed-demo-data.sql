begin;

-- Temporary presentation data
create temporary table presentation_players (
    email text primary key,
    display_name text not null,
    skill_rating numeric not null,
    start_time time not null,
    end_time time not null
) on commit drop;

insert into presentation_players values
    ('betty@demo.picklematch.example',
     'Betty Wilson', 2.300, '09:00', '12:00'),

    ('frank@demo.picklematch.example',
     'Frank Miller', 2.400, '09:00', '12:00'),

    ('susan@demo.picklematch.example',
     'Susan Clark', 2.500, '09:00', '12:00'),

    ('george@demo.picklematch.example',
     'George Martin', 2.600, '09:00', '12:00'),

    ('linda@demo.picklematch.example',
     'Linda Thompson', 3.200, '10:00', '14:00'),

    ('robert@demo.picklematch.example',
     'Robert Davis', 3.300, '10:00', '14:00'),

    ('carol@demo.picklematch.example',
     'Carol Anderson', 3.400, '10:00', '14:00'),

    ('david@demo.picklematch.example',
     'David Moore', 3.500, '10:00', '14:00'),

    ('nancy@demo.picklematch.example',
     'Nancy Lewis', 4.100, '13:00', '15:00'),

    ('richard@demo.picklematch.example',
     'Richard Hall', 4.200, '13:00', '15:00'),

    ('patricia@demo.picklematch.example',
     'Patricia Young', 4.300, '13:00', '15:00'),

    ('james@demo.picklematch.example',
     'James Walker', 4.400, '13:00', '15:00');


-- Create fictional Auth user records.
-- No passwords or login identities are created.
insert into auth.users (
    id,
    email,
    aud,
    role,
    raw_user_meta_data,
    raw_app_meta_data,
    created_at,
    updated_at
)
select
    gen_random_uuid(),
    p.email,
    'authenticated',
    'authenticated',
    jsonb_build_object('name', p.display_name),
    '{}'::jsonb,
    now(),
    now()
from presentation_players p
where not exists (
    select 1
    from auth.users u
    where u.email = p.email
);


-- Assign player roles
insert into public.user_roles (
    user_id,
    role
)
select
    u.id,
    'player'
from auth.users u
join presentation_players p
    on p.email = u.email
on conflict (user_id)
do update set role = 'player';


-- Create player profiles
insert into public.profiles (
    user_id,
    display_name,
    bio,
    skill_rating,
    rating_source
)
select
    u.id,
    p.display_name,
    'Fictional presentation demonstration player.',
    p.skill_rating,
    'dupr'
from auth.users u
join presentation_players p
    on p.email = u.email
on conflict (user_id)
do update set
    display_name = excluded.display_name,
    bio = excluded.bio,
    skill_rating = excluded.skill_rating,
    rating_source = excluded.rating_source;


-- Remove previous availability for these
-- specific presentation players only
delete from public.availability
where user_id in (
    select u.id
    from auth.users u
    join presentation_players p
        on p.email = u.email
);


-- Add availability Monday through Saturday
insert into public.availability (
    user_id,
    day_of_week,
    start_time,
    end_time
)
select
    u.id,
    d.day_of_week,
    p.start_time,
    p.end_time
from presentation_players p
join auth.users u
    on u.email = p.email
cross join generate_series(1, 6)
    as d(day_of_week);

commit;