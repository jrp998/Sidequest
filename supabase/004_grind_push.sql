begin;

create extension if not exists pg_net;
create extension if not exists pg_cron;

create table public.sidequest_push_devices (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.sidequest_members(user_id) on delete cascade,
  endpoint text not null check (length(endpoint) between 12 and 2048),
  subscription jsonb not null check (jsonb_typeof(subscription) = 'object' and octet_length(subscription::text) <= 4096),
  unique (user_id, endpoint)
);
create table public.sidequest_push_queue (
  id bigint generated always as identity primary key,
  device_id bigint not null references public.sidequest_push_devices(id) on delete cascade,
  edition_date date not null,
  expires_at timestamptz not null default (now() + interval '6 hours'),
  next_attempt_at timestamptz not null default now(),
  attempts integer not null default 0,
  unique (device_id, edition_date)
);
create index sidequest_push_queue_pending on public.sidequest_push_queue (next_attempt_at);
alter table public.sidequest_push_devices enable row level security;
alter table public.sidequest_push_queue enable row level security;
revoke all on public.sidequest_push_devices, public.sidequest_push_queue from public, anon, authenticated;

do $$
begin
  if not exists (select 1 from vault.secrets where name = 'sidequest_grind_hook') then
    perform vault.create_secret(gen_random_uuid()::text || gen_random_uuid()::text, 'sidequest_grind_hook');
  end if;
end;
$$;

create function public.sidequest_push_public_key()
returns text
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.sidequest_members where user_id = auth.uid()) then
    raise insufficient_privilege;
  end if;
  return (select decrypted_secret::jsonb ->> 'publicKey' from vault.decrypted_secrets
          where name = 'sidequest_grind_vapid');
end;
$$;

create function public.sidequest_push_subscribe(device jsonb)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  member uuid := auth.uid();
  device_endpoint text := device ->> 'endpoint';
begin
  if not exists (select 1 from public.sidequest_members where user_id = member) then
    raise insufficient_privilege;
  end if;
  if device_endpoint is null or length(device_endpoint) > 2048
     or device_endpoint !~ '^https://([a-zA-Z0-9-]+\.)*(push\.apple\.com|notify\.windows\.com)/.+$'
       and device_endpoint !~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com)/.+$'
     or not coalesce(device #>> '{keys,p256dh}' ~ '^[A-Za-z0-9_-]{87}$', false)
     or not coalesce(device #>> '{keys,auth}' ~ '^[A-Za-z0-9_-]{22}$', false) then
    raise invalid_parameter_value;
  end if;
  insert into public.sidequest_push_devices(user_id, endpoint, subscription)
    values (member, device_endpoint, device)
  on conflict (user_id, endpoint) do update set subscription = excluded.subscription;
end;
$$;

create function public.sidequest_push_unsubscribe(device_endpoint text)
returns void
language sql security definer set search_path = ''
as $$
  delete from public.sidequest_push_devices where user_id = auth.uid() and endpoint = device_endpoint;
$$;

create function public.sidequest_push_enqueue()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.edition_date = (now() at time zone 'Australia/Sydney')::date then
    insert into public.sidequest_push_queue(device_id, edition_date)
      select id, new.edition_date from public.sidequest_push_devices where user_id = new.user_id
    on conflict (device_id, edition_date) do nothing;
  end if;
  return new;
end;
$$;

create trigger sidequest_grind_edition_ready
  after insert on public.sidequest_editions
  for each row execute function public.sidequest_push_enqueue();

create function public.sidequest_push_dispatch()
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.sidequest_push_queue where expires_at <= now() or attempts >= 5 and next_attempt_at <= now();
  if exists (select 1 from public.sidequest_push_queue where next_attempt_at <= now() and attempts < 5) then
    perform net.http_post(
      url := 'https://sufrojtwepekkzyhrrec.supabase.co/functions/v1/sidequest-grind-push',
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-sidequest-hook',
        (select decrypted_secret from vault.decrypted_secrets where name = 'sidequest_grind_hook')),
      body := '{}'::jsonb,
      timeout_milliseconds := 25000
    );
  end if;
end;
$$;

create function public.sidequest_push_claim(hook text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  expected_hook text := (select decrypted_secret from vault.decrypted_secrets where name = 'sidequest_grind_hook');
  vapid jsonb := (select decrypted_secret::jsonb from vault.decrypted_secrets where name = 'sidequest_grind_vapid');
  deliveries jsonb;
begin
  if hook is null or expected_hook is null or hook <> expected_hook then
    raise insufficient_privilege;
  end if;
  if vapid is null then return null; end if;
  with due as (
    select id from public.sidequest_push_queue
    where expires_at > now() and next_attempt_at <= now() and attempts < 5
    order by next_attempt_at limit 10 for update skip locked
  ), claimed as (
    update public.sidequest_push_queue q
    set attempts = attempts + 1, next_attempt_at = now() + make_interval(mins => (1 << q.attempts))
    from due where q.id = due.id
    returning q.id, q.device_id, q.edition_date, q.attempts
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'attempt', c.attempts, 'date', c.edition_date,
    'subscription', d.subscription)), '[]'::jsonb)
  into deliveries from claimed c join public.sidequest_push_devices d on d.id = c.device_id;
  return jsonb_build_object('vapid', vapid, 'deliveries', deliveries);
end;
$$;

create function public.sidequest_push_finish(delivery_id bigint, attempt_number integer, expired boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if expired then
    delete from public.sidequest_push_devices where id = (
      select device_id from public.sidequest_push_queue where id = delivery_id and attempts = attempt_number
    );
  else
    delete from public.sidequest_push_queue where id = delivery_id and attempts = attempt_number;
  end if;
end;
$$;

revoke all on function public.sidequest_push_public_key(), public.sidequest_push_subscribe(jsonb),
  public.sidequest_push_unsubscribe(text), public.sidequest_push_enqueue(), public.sidequest_push_dispatch(),
  public.sidequest_push_claim(text), public.sidequest_push_finish(bigint, integer, boolean)
  from public, anon, authenticated;

grant execute on function public.sidequest_push_public_key(), public.sidequest_push_subscribe(jsonb),
  public.sidequest_push_unsubscribe(text) to authenticated;
grant execute on function public.sidequest_push_claim(text), public.sidequest_push_finish(bigint, integer, boolean)
  to service_role;

select cron.schedule('sidequest-grind-push', '* * * * *', 'select public.sidequest_push_dispatch()');
commit;
