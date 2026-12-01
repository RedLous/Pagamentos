alter table public.profiles add column if not exists username text;

do $$
declare
    profile_row record;
    base_username text;
    candidate_username text;
begin
    for profile_row in
        select id, first_name, last_name
        from public.profiles
        where username is null
        order by id
    loop
        base_username := lower(trim(both '.' from regexp_replace(
            coalesce(profile_row.first_name, '') || '.' || coalesce(profile_row.last_name, ''),
            '[^a-zA-Z0-9._-]+',
            '.',
            'g'
        )));
        base_username := left(coalesce(nullif(base_username, ''), 'user'), 50);
        if length(base_username) < 3 then
            base_username := 'user';
        end if;

        candidate_username := base_username;
        if exists (select 1 from public.profiles where username = candidate_username) then
            candidate_username := 'user-' || profile_row.id::text;
        end if;
        update public.profiles
        set username = candidate_username
        where id = profile_row.id;
    end loop;
end;
$$;

alter table public.profiles alter column username set not null;
create unique index if not exists profiles_username_unique_idx
    on public.profiles (username);

do $$
begin
    if not exists (
        select 1
        from pg_constraint
        where conname = 'profiles_username_format_check'
          and conrelid = 'public.profiles'::regclass
    ) then
        alter table public.profiles
            add constraint profiles_username_format_check
            check (username ~ '^[a-z0-9._-]{3,50}$');
    end if;
end;
$$;

create or replace function public.create_animator_profile()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
    profile_username text;
begin
    profile_username := lower(trim(new.raw_user_meta_data ->> 'username'));
    if profile_username is null or profile_username = '' then
        profile_username := 'user-' || new.id::text;
    end if;
    if profile_username !~ '^[a-z0-9._-]{3,50}$' then
        raise exception 'Invalid username format';
    end if;

    insert into public.profiles (id, first_name, last_name, username, email, role)
    values (
        new.id,
        coalesce(nullif(trim(new.raw_user_meta_data ->> 'first_name'), ''), 'Animador'),
        coalesce(nullif(trim(new.raw_user_meta_data ->> 'last_name'), ''), 'Novo'),
        profile_username,
        new.email,
        'animator'
    )
    on conflict (id) do nothing;
    return new;
end;
$$;

grant update (username) on public.profiles to authenticated;
grant select (username, email) on public.profiles to service_role;
