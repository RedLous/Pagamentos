alter table public.events
    add column if not exists event_name text,
    add column if not exists feedback text;

update public.events
set event_name = 'Evento'
where event_name is null;

alter table public.events alter column event_name set not null;

do $$
begin
    if not exists (
        select 1
        from pg_constraint
        where conname = 'events_event_name_length_check'
          and conrelid = 'public.events'::regclass
    ) then
        alter table public.events
            add constraint events_event_name_length_check
            check (length(trim(event_name)) between 1 and 120);
    end if;

    if not exists (
        select 1
        from pg_constraint
        where conname = 'events_feedback_length_check'
          and conrelid = 'public.events'::regclass
    ) then
        alter table public.events
            add constraint events_feedback_length_check
            check (feedback is null or length(feedback) <= 2000);
    end if;
end;
$$;

grant update (event_name, feedback, event_date, amount) on public.events to authenticated;

drop policy if exists "events_update_animator_pending" on public.events;
create policy "events_update_animator_pending"
    on public.events for update to authenticated
    using (animator_id = (select auth.uid()) and status = 'pending')
    with check (animator_id = (select auth.uid()) and status = 'pending');
