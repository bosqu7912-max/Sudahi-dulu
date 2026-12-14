create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.multiplayer_rooms (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null unique,
  host_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'lobby' check (status in ('lobby', 'running', 'closed')),
  capacity smallint not null default 4 check (capacity between 2 and 4),
  allow_join_in_progress boolean not null default false,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '12 hours',
  started_at timestamptz
);

create table if not exists public.multiplayer_members (
  room_id uuid not null references public.multiplayer_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 24),
  rival_slot smallint not null check (rival_slot between 0 and 3),
  ready boolean not null default false,
  joined_at timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  left_at timestamptz,
  primary key (room_id, user_id)
);

create unique index if not exists multiplayer_members_active_slot
  on public.multiplayer_members(room_id, rival_slot) where left_at is null;
create unique index if not exists multiplayer_members_one_active_room
  on public.multiplayer_members(user_id) where left_at is null;
create index if not exists multiplayer_members_room_active
  on public.multiplayer_members(room_id, joined_at) where left_at is null;

create table if not exists public.multiplayer_room_messages (
  id bigint generated always as identity primary key,
  room_id uuid not null references public.multiplayer_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  message_key text not null check (message_key in (
    'good_game', 'ready', 'trade_offer', 'market_tip', 'nice_shop'
  )),
  created_at timestamptz not null default now()
);
create index if not exists multiplayer_room_messages_room_time
  on public.multiplayer_room_messages(room_id, created_at desc);

create table if not exists public.multiplayer_join_attempts (
  user_id uuid not null references auth.users(id) on delete cascade,
  attempted_at timestamptz not null default now()
);
create index if not exists multiplayer_join_attempts_user_time
  on public.multiplayer_join_attempts(user_id, attempted_at desc);

create or replace function public.multiplayer_is_member(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.multiplayer_members m
    where m.room_id = p_room_id
      and m.user_id = auth.uid()
      and m.left_at is null
  );
$$;

alter table public.multiplayer_rooms enable row level security;
alter table public.multiplayer_members enable row level security;
alter table public.multiplayer_room_messages enable row level security;
alter table public.multiplayer_join_attempts enable row level security;

drop policy if exists multiplayer_rooms_member_read on public.multiplayer_rooms;
create policy multiplayer_rooms_member_read on public.multiplayer_rooms
  for select to authenticated using (public.multiplayer_is_member(id));
drop policy if exists multiplayer_members_member_read on public.multiplayer_members;
create policy multiplayer_members_member_read on public.multiplayer_members
  for select to authenticated using (public.multiplayer_is_member(room_id));
drop policy if exists multiplayer_messages_member_read on public.multiplayer_room_messages;
create policy multiplayer_messages_member_read on public.multiplayer_room_messages
  for select to authenticated using (public.multiplayer_is_member(room_id));

revoke all on public.multiplayer_rooms, public.multiplayer_members,
  public.multiplayer_room_messages, public.multiplayer_join_attempts
  from anon, authenticated;
grant select on public.multiplayer_rooms, public.multiplayer_members,
  public.multiplayer_room_messages to authenticated;
grant usage, select on sequence public.multiplayer_room_messages_id_seq to authenticated;

create or replace function public.create_multiplayer_room(p_display_name text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_name text := btrim(p_display_name);
  v_alphabet constant text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  v_bytes bytea;
  v_code text;
  v_room_id uuid;
  i integer;
begin
  if v_user is null then raise exception 'authentication_required'; end if;
  if char_length(v_name) < 2 or char_length(v_name) > 24 then
    raise exception 'display_name_invalid';
  end if;
  if v_name !~ '^[[:alnum:] _.-]+$' then raise exception 'display_name_invalid'; end if;
  update public.multiplayer_rooms set status = 'closed'
    where expires_at <= now() and status <> 'closed';
  update public.multiplayer_members set left_at = now()
    where left_at is null and room_id in (select id from public.multiplayer_rooms where status = 'closed');
  if exists (select 1 from public.multiplayer_members where user_id = v_user and left_at is null) then
    raise exception 'already_in_room';
  end if;
  if (select count(*) from public.multiplayer_rooms
      where host_id = v_user and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'room_creation_rate_limited';
  end if;

  loop
    v_bytes := extensions.gen_random_bytes(10);
    v_code := '';
    for i in 0..9 loop
      v_code := v_code || substr(v_alphabet, (get_byte(v_bytes, i) % 32) + 1, 1);
    end loop;
    exit when not exists (
      select 1 from public.multiplayer_rooms
      where code_hash = encode(extensions.digest(v_code, 'sha256'), 'hex')
    );
  end loop;

  insert into public.multiplayer_rooms(code_hash, host_id)
  values (encode(extensions.digest(v_code, 'sha256'), 'hex'), v_user)
  returning id into v_room_id;
  insert into public.multiplayer_members(room_id, user_id, display_name, rival_slot)
  values (v_room_id, v_user, v_name, 0);

  return jsonb_build_object('room_id', v_room_id, 'code', v_code);
end;
$$;

create or replace function public.join_multiplayer_room(p_code text, p_display_name text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_name text := btrim(p_display_name);
  v_code text := regexp_replace(upper(coalesce(p_code, '')), '[^A-Z0-9]', '', 'g');
  v_room public.multiplayer_rooms%rowtype;
  v_slot smallint;
begin
  if v_user is null then raise exception 'authentication_required'; end if;
  if char_length(v_name) < 2 or char_length(v_name) > 24
     or v_name !~ '^[[:alnum:] _.-]+$' then
    raise exception 'display_name_invalid';
  end if;
  if char_length(v_code) <> 10 then raise exception 'invalid_room_code'; end if;
  update public.multiplayer_rooms set status = 'closed'
    where expires_at <= now() and status <> 'closed';
  update public.multiplayer_members set left_at = now()
    where left_at is null and room_id in (select id from public.multiplayer_rooms where status = 'closed');
  if exists (
    select 1 from public.multiplayer_join_attempts
    where user_id = v_user and attempted_at > now() - interval '1 minute'
    group by user_id having count(*) >= 20
  ) then raise exception 'join_rate_limited'; end if;
  insert into public.multiplayer_join_attempts(user_id) values (v_user);
  delete from public.multiplayer_join_attempts where attempted_at < now() - interval '10 minutes';

  select * into v_room from public.multiplayer_rooms
  where code_hash = encode(extensions.digest(v_code, 'sha256'), 'hex')
  for update;
  if not found then raise exception 'invalid_room_code'; end if;
  if v_room.expires_at <= now() then
    update public.multiplayer_rooms set status = 'closed' where id = v_room.id;
    raise exception 'room_expired';
  end if;
  if v_room.status <> 'lobby' and not v_room.allow_join_in_progress then
    raise exception 'room_not_joinable';
  end if;
  if exists (select 1 from public.multiplayer_members where user_id = v_user and left_at is null) then
    raise exception 'already_in_room';
  end if;
  if (select count(*) from public.multiplayer_members
      where room_id = v_room.id and left_at is null) >= v_room.capacity then
    raise exception 'room_full';
  end if;
  select slot into v_slot
  from generate_series(1, 3) as slot
  where not exists (
    select 1 from public.multiplayer_members m
    where m.room_id = v_room.id and m.rival_slot = slot and m.left_at is null
  )
  order by slot limit 1;
  if v_slot is null then raise exception 'room_full'; end if;

  insert into public.multiplayer_members(room_id, user_id, display_name, rival_slot)
  values (v_room.id, v_user, v_name, v_slot);
  update public.multiplayer_rooms set expires_at = now() + interval '12 hours'
  where id = v_room.id;
  return jsonb_build_object('room_id', v_room.id, 'rival_slot', v_slot);
end;
$$;

create or replace function public.current_multiplayer_room()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_room public.multiplayer_rooms%rowtype;
begin
  select r.* into v_room
  from public.multiplayer_members m
  join public.multiplayer_rooms r on r.id = m.room_id
  where m.user_id = auth.uid() and m.left_at is null
  order by m.joined_at desc limit 1;
  if not found then return null; end if;
  if v_room.status = 'closed' then
    update public.multiplayer_members set left_at = coalesce(left_at, now())
      where room_id = v_room.id and left_at is null;
    return null;
  end if;
  if v_room.expires_at <= now() then
    update public.multiplayer_rooms set status = 'closed' where id = v_room.id;
    update public.multiplayer_members set left_at = now()
      where room_id = v_room.id and left_at is null;
    return null;
  end if;
  return jsonb_build_object('room_id', v_room.id, 'status', v_room.status);
end;
$$;

create or replace function public.set_multiplayer_ready(p_room_id uuid, p_ready boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.multiplayer_members m set ready = p_ready, last_seen = now()
  where m.room_id = p_room_id and m.user_id = auth.uid() and m.left_at is null
    and exists (select 1 from public.multiplayer_rooms r where r.id = p_room_id and r.status = 'lobby');
  if not found then raise exception 'room_member_or_state_invalid'; end if;
end;
$$;

create or replace function public.start_multiplayer_room(p_room_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_room public.multiplayer_rooms%rowtype;
begin
  select * into v_room from public.multiplayer_rooms where id = p_room_id for update;
  if not found or v_room.host_id <> auth.uid() then raise exception 'host_required'; end if;
  if v_room.status <> 'lobby' or v_room.expires_at <= now() then raise exception 'room_not_startable'; end if;
  if (select count(*) from public.multiplayer_members where room_id = p_room_id and left_at is null) < 2 then
    raise exception 'at_least_two_players_required';
  end if;
  if exists (select 1 from public.multiplayer_members where room_id = p_room_id and left_at is null and not ready) then
    raise exception 'all_players_must_be_ready';
  end if;
  update public.multiplayer_rooms set status = 'running', started_at = now(),
    expires_at = now() + interval '24 hours' where id = p_room_id;
end;
$$;

create or replace function public.heartbeat_multiplayer_room(p_room_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_host uuid;
  v_candidate uuid;
begin
  update public.multiplayer_members set last_seen = now()
  where room_id = p_room_id and user_id = auth.uid() and left_at is null;
  if not found then raise exception 'room_membership_missing'; end if;

  update public.multiplayer_rooms set status = 'closed'
  where id = p_room_id and expires_at <= now() and status <> 'closed';
  if exists (select 1 from public.multiplayer_rooms where id = p_room_id and status = 'closed') then
    update public.multiplayer_members set left_at = coalesce(left_at, now())
    where room_id = p_room_id and left_at is null;
    return 'closed';
  end if;

  select r.host_id into v_host from public.multiplayer_rooms r where r.id = p_room_id for update;
  if not exists (
    select 1 from public.multiplayer_members
    where room_id = p_room_id and user_id = v_host and left_at is null
      and last_seen > now() - interval '90 seconds'
  ) then
    select user_id into v_candidate from public.multiplayer_members
    where room_id = p_room_id and left_at is null and last_seen > now() - interval '90 seconds'
    order by joined_at, user_id limit 1;
    if v_candidate is null then
      update public.multiplayer_rooms set status = 'closed' where id = p_room_id;
      update public.multiplayer_members set left_at = coalesce(left_at, now())
        where room_id = p_room_id and left_at is null;
      return 'closed';
    end if;
    update public.multiplayer_members set rival_slot = 0, ready = true
    where room_id = p_room_id and user_id = v_candidate;
    update public.multiplayer_rooms set host_id = v_candidate where id = p_room_id;
  end if;
  update public.multiplayer_rooms set expires_at = greatest(expires_at, now() + interval '12 hours')
  where id = p_room_id;
  return 'active';
end;
$$;

create or replace function public.leave_multiplayer_room(p_room_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_room public.multiplayer_rooms%rowtype;
  v_candidate uuid;
begin
  select * into v_room from public.multiplayer_rooms where id = p_room_id for update;
  if not found then raise exception 'room_not_found'; end if;
  update public.multiplayer_members set left_at = now(), ready = false
  where room_id = p_room_id and user_id = auth.uid() and left_at is null;
  if not found then raise exception 'room_membership_missing'; end if;
  if v_room.host_id = auth.uid() then
    select user_id into v_candidate from public.multiplayer_members
    where room_id = p_room_id and left_at is null
    order by last_seen > now() - interval '90 seconds' desc, joined_at, user_id limit 1;
    if v_candidate is null then
      update public.multiplayer_rooms set status = 'closed' where id = p_room_id;
      return 'closed';
    end if;
    update public.multiplayer_members set rival_slot = 0, ready = true
    where room_id = p_room_id and user_id = v_candidate;
    update public.multiplayer_rooms set host_id = v_candidate where id = p_room_id;
  end if;
  return 'left';
end;
$$;

create or replace function public.kick_multiplayer_member(p_room_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.multiplayer_rooms where id = p_room_id and host_id = auth.uid()) then
    raise exception 'host_required';
  end if;
  update public.multiplayer_members set left_at = now(), ready = false
  where room_id = p_room_id and user_id = p_user_id and left_at is null and user_id <> auth.uid();
  if not found then raise exception 'kick_target_not_found'; end if;
end;
$$;

create or replace function public.send_multiplayer_message(p_room_id uuid, p_message_key text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_message_key not in ('good_game', 'ready', 'trade_offer', 'market_tip', 'nice_shop') then
    raise exception 'message_not_allowed';
  end if;
  if not public.multiplayer_is_member(p_room_id) then raise exception 'room_membership_missing'; end if;
  if (select count(*) from public.multiplayer_room_messages
      where user_id = auth.uid() and created_at > now() - interval '1 minute') >= 8 then
    raise exception 'message_rate_limited';
  end if;
  insert into public.multiplayer_room_messages(room_id, user_id, message_key)
  values (p_room_id, auth.uid(), p_message_key);
end;
$$;

revoke all on function public.multiplayer_is_member(uuid) from public, anon;
revoke all on function public.create_multiplayer_room(text) from public, anon;
revoke all on function public.join_multiplayer_room(text, text) from public, anon;
revoke all on function public.current_multiplayer_room() from public, anon;
revoke all on function public.set_multiplayer_ready(uuid, boolean) from public, anon;
revoke all on function public.start_multiplayer_room(uuid) from public, anon;
revoke all on function public.heartbeat_multiplayer_room(uuid) from public, anon;
revoke all on function public.leave_multiplayer_room(uuid) from public, anon;
revoke all on function public.kick_multiplayer_member(uuid, uuid) from public, anon;
revoke all on function public.send_multiplayer_message(uuid, text) from public, anon;
grant execute on function public.multiplayer_is_member(uuid) to authenticated;
grant execute on function public.create_multiplayer_room(text) to authenticated;
grant execute on function public.join_multiplayer_room(text, text) to authenticated;
grant execute on function public.current_multiplayer_room() to authenticated;
grant execute on function public.set_multiplayer_ready(uuid, boolean) to authenticated;
grant execute on function public.start_multiplayer_room(uuid) to authenticated;
grant execute on function public.heartbeat_multiplayer_room(uuid) to authenticated;
grant execute on function public.leave_multiplayer_room(uuid) to authenticated;
grant execute on function public.kick_multiplayer_member(uuid, uuid) to authenticated;
grant execute on function public.send_multiplayer_message(uuid, text) to authenticated;

do $$
begin
  alter publication supabase_realtime add table public.multiplayer_rooms;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.multiplayer_members;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.multiplayer_room_messages;
exception when duplicate_object then null;
end $$;
