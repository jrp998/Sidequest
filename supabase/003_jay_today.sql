begin;

create table if not exists public.sidequest_editions (
  user_id uuid not null references public.sidequest_members(user_id) on delete cascade,
  edition_date date not null,
  edition jsonb not null check (
    jsonb_typeof(edition) = 'object' and octet_length(edition::text) <= 64000
  ),
  primary key (user_id, edition_date)
);

alter table public.sidequest_editions enable row level security;
revoke all on public.sidequest_editions from public, anon, authenticated;
grant select on public.sidequest_editions to authenticated;
drop policy if exists sidequest_editions_owner on public.sidequest_editions;
create policy sidequest_editions_owner on public.sidequest_editions
  for select to authenticated using (user_id = (select auth.uid()));

commit;
