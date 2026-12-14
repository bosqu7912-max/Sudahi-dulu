create table if not exists public.multiplayer_business_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 24),
  business_name text not null check (char_length(business_name) between 2 and 40),
  cash bigint not null default 480 check (cash between 0 and 999999999),
  total_revenue bigint not null default 0 check (total_revenue between 0 and 999999999),
  total_profit bigint not null default 0 check (total_profit between -999999999 and 999999999),
  units_sold bigint not null default 0 check (units_sold between 0 and 999999999),
  reputation integer not null default 0 check (reputation between 0 and 100),
  shop_tier smallint not null default 1 check (shop_tier between 1 and 5),
  price_markup smallint not null default 100 check (price_markup between 70 and 160),
  inventory jsonb not null default '{}'::jsonb check (jsonb_typeof(inventory) = 'object'),
  updated_at timestamptz not null default now()
);

create table if not exists public.multiplayer_market_inventory (
  room_id uuid not null references public.multiplayer_rooms(id) on delete cascade,
  sku text not null check (sku in ('starter', 'basic', 'advanced', 'rare', 'premium')),
  wholesale_base integer not null check (wholesale_base > 0),
  retail_base integer not null check (retail_base > 0),
  available_units integer not null default 100 check (available_units between 0 and 100000),
  demand numeric(6,4) not null default 1 check (demand between 0.5 and 2),
  updated_at timestamptz not null default now(),
  primary key (room_id, sku)
);

create table if not exists public.multiplayer_business_projections (
  room_id uuid not null references public.multiplayer_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  business_name text not null,
  cash bigint not null,
  total_revenue bigint not null,
  total_profit bigint not null,
  units_sold bigint not null,
  reputation integer not null,
  shop_tier smallint not null,
  price_markup smallint not null,
  market_share numeric(6,2) not null default 0,
  updated_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

create table if not exists public.multiplayer_business_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  room_id uuid not null references public.multiplayer_rooms(id) on delete cascade,
  idempotency_key uuid not null,
  action text not null check (action in ('buy_stock', 'sell_stock', 'set_markup')),
  sku text,
  quantity integer not null default 0,
  requested_markup integer,
  amount bigint not null,
  result jsonb not null,
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);
create index if not exists multiplayer_business_ledger_user_time
  on public.multiplayer_business_ledger(user_id, created_at desc);

alter table public.multiplayer_business_accounts enable row level security;
alter table public.multiplayer_market_inventory enable row level security;
alter table public.multiplayer_business_projections enable row level security;
alter table public.multiplayer_business_ledger enable row level security;

drop policy if exists multiplayer_business_accounts_owner_read on public.multiplayer_business_accounts;
create policy multiplayer_business_accounts_owner_read on public.multiplayer_business_accounts
  for select to authenticated using (user_id = auth.uid());
drop policy if exists multiplayer_market_member_read on public.multiplayer_market_inventory;
create policy multiplayer_market_member_read on public.multiplayer_market_inventory
  for select to authenticated using (public.multiplayer_is_member(room_id));
drop policy if exists multiplayer_business_projection_member_read on public.multiplayer_business_projections;
create policy multiplayer_business_projection_member_read on public.multiplayer_business_projections
  for select to authenticated using (
    public.multiplayer_is_member(room_id)
    and exists (
      select 1 from public.multiplayer_members m
      where m.room_id = multiplayer_business_projections.room_id
        and m.user_id = multiplayer_business_projections.user_id
        and m.left_at is null
    )
  );
drop policy if exists multiplayer_business_projection_update on public.multiplayer_business_projections;
create policy multiplayer_business_projection_update on public.multiplayer_business_projections
  for update to authenticated using (false) with check (false);
drop policy if exists multiplayer_business_ledger_owner_read on public.multiplayer_business_ledger;
create policy multiplayer_business_ledger_owner_read on public.multiplayer_business_ledger
  for select to authenticated using (user_id = auth.uid());

revoke all on public.multiplayer_business_accounts, public.multiplayer_market_inventory,
  public.multiplayer_business_projections, public.multiplayer_business_ledger
  from anon, authenticated;
grant select on public.multiplayer_business_accounts, public.multiplayer_business_ledger to authenticated;
grant select on public.multiplayer_market_inventory, public.multiplayer_business_projections to authenticated;
grant usage, select on sequence public.multiplayer_business_ledger_id_seq to authenticated;

create or replace function public.publish_multiplayer_business(p_room_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_account public.multiplayer_business_accounts%rowtype;
  v_total_revenue numeric;
begin
  select * into v_account from public.multiplayer_business_accounts where user_id = p_user_id;
  if not found then return; end if;
  insert into public.multiplayer_business_projections(
    room_id, user_id, business_name, cash, total_revenue, total_profit,
    units_sold, reputation, shop_tier, price_markup, updated_at
  ) values (
    p_room_id, p_user_id, v_account.business_name, v_account.cash, v_account.total_revenue,
    v_account.total_profit, v_account.units_sold, v_account.reputation, v_account.shop_tier,
    v_account.price_markup, now()
  )
  on conflict (room_id, user_id) do update set
    business_name = excluded.business_name, cash = excluded.cash,
    total_revenue = excluded.total_revenue, total_profit = excluded.total_profit,
    units_sold = excluded.units_sold, reputation = excluded.reputation,
    shop_tier = excluded.shop_tier, price_markup = excluded.price_markup,
    updated_at = excluded.updated_at;

  select coalesce(sum(p.total_revenue), 0) into v_total_revenue
  from public.multiplayer_business_projections p
  where p.room_id = p_room_id and exists (
    select 1 from public.multiplayer_members m
    where m.room_id = p.room_id and m.user_id = p.user_id and m.left_at is null
  );
  update public.multiplayer_business_projections p
  set market_share = case when v_total_revenue = 0 then 0
    else round((p.total_revenue::numeric * 100 / v_total_revenue), 2) end,
    updated_at = now()
  where p.room_id = p_room_id and exists (
    select 1 from public.multiplayer_members m
    where m.room_id = p.room_id and m.user_id = p.user_id and m.left_at is null
  );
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
  v_member record;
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

  for v_member in
    select user_id, display_name from public.multiplayer_members
    where room_id = p_room_id and left_at is null
  loop
    insert into public.multiplayer_business_accounts(user_id, display_name, business_name)
    values (v_member.user_id, v_member.display_name, left(v_member.display_name || ' Card Market', 40))
    on conflict (user_id) do update set
      display_name = excluded.display_name,
      business_name = left(excluded.display_name || ' Card Market', 40),
      updated_at = now();
    perform public.publish_multiplayer_business(p_room_id, v_member.user_id);
  end loop;

  insert into public.multiplayer_market_inventory(room_id, sku, wholesale_base, retail_base)
  values
    (p_room_id, 'starter', 8, 20),
    (p_room_id, 'basic', 13, 32),
    (p_room_id, 'advanced', 22, 55),
    (p_room_id, 'rare', 33, 80),
    (p_room_id, 'premium', 52, 125)
  on conflict (room_id, sku) do nothing;

  update public.multiplayer_rooms set status = 'running', started_at = now(),
    expires_at = now() + interval '24 hours' where id = p_room_id;
end;
$$;

create or replace function public.multiplayer_room_business_action(
  p_room_id uuid,
  p_action text,
  p_sku text,
  p_quantity integer,
  p_idempotency_key uuid,
  p_markup integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_room public.multiplayer_rooms%rowtype;
  v_business public.multiplayer_business_accounts%rowtype;
  v_market public.multiplayer_market_inventory%rowtype;
  v_existing record;
  v_inventory integer;
  v_unit_price integer;
  v_amount bigint;
  v_result jsonb;
begin
  if v_user is null then raise exception 'authentication_required'; end if;
  if p_idempotency_key is null then raise exception 'idempotency_key_required'; end if;
  if p_action not in ('buy_stock', 'sell_stock', 'set_markup') then raise exception 'business_action_invalid'; end if;
  if p_action in ('buy_stock', 'sell_stock') and
    (p_sku not in ('starter', 'basic', 'advanced', 'rare', 'premium')
      or p_quantity is null or p_quantity < 1 or p_quantity > 20) then
    raise exception 'business_quantity_or_sku_invalid';
  end if;
  if p_action = 'set_markup' and (p_markup is null or p_markup < 70 or p_markup > 160) then
    raise exception 'business_markup_invalid';
  end if;
  if not public.multiplayer_is_member(p_room_id) then raise exception 'room_membership_missing'; end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user::text || ':' || p_idempotency_key::text, 0)
  );
  select room_id, action, sku, quantity, requested_markup, result into v_existing
  from public.multiplayer_business_ledger
  where user_id = v_user and idempotency_key = p_idempotency_key;
  if found then
    if v_existing.room_id <> p_room_id or v_existing.action <> p_action
      or v_existing.sku is distinct from p_sku
      or v_existing.quantity <> coalesce(p_quantity, 0)
      or v_existing.requested_markup is distinct from p_markup then
      raise exception 'idempotency_key_reused';
    end if;
    return v_existing.result;
  end if;
  if (select count(*) from public.multiplayer_business_ledger
      where user_id = v_user and created_at > now() - interval '1 minute') >= 60 then
    raise exception 'business_action_rate_limited';
  end if;

  select * into v_room from public.multiplayer_rooms where id = p_room_id;
  if not found or v_room.status <> 'running' or v_room.expires_at <= now() then
    raise exception 'room_not_running';
  end if;
  if p_action in ('buy_stock', 'sell_stock') then
    select * into v_market from public.multiplayer_market_inventory
    where room_id = p_room_id and sku = p_sku for update;
    if not found then raise exception 'market_sku_not_found'; end if;
  end if;
  select * into v_business from public.multiplayer_business_accounts
  where user_id = v_user for update;
  if not found then raise exception 'business_account_not_initialized'; end if;

  if p_action = 'buy_stock' then
    if v_market.available_units < p_quantity then raise exception 'market_stock_insufficient'; end if;
    v_unit_price := greatest(1, round(v_market.wholesale_base * (0.8 + v_market.demand * 0.2))::integer);
    v_amount := v_unit_price::bigint * p_quantity;
    if v_business.cash < v_amount then raise exception 'business_funds_insufficient'; end if;
    if v_business.cash + v_amount > 999999999 then raise exception 'business_wallet_limit'; end if;
    v_inventory := coalesce((v_business.inventory ->> p_sku)::integer, 0);
    update public.multiplayer_business_accounts set
      cash = cash - v_amount,
      total_profit = total_profit - v_amount,
      inventory = jsonb_set(inventory, array[p_sku], to_jsonb(v_inventory + p_quantity), true),
      updated_at = now()
    where user_id = v_user returning * into v_business;
    update public.multiplayer_market_inventory set available_units = available_units - p_quantity,
        demand = least(2, demand + p_quantity * 0.001), updated_at = now()
    where room_id = p_room_id and sku = p_sku;
  elsif p_action = 'sell_stock' then
    v_inventory := coalesce((v_business.inventory ->> p_sku)::integer, 0);
    if v_inventory < p_quantity then raise exception 'business_stock_insufficient'; end if;
    v_unit_price := greatest(1, round(v_market.retail_base * (0.75 + v_market.demand * 0.25)
      * v_business.price_markup / 100.0)::integer);
    v_amount := v_unit_price::bigint * p_quantity;
    if v_business.cash + v_amount > 999999999 then raise exception 'business_wallet_limit'; end if;
    update public.multiplayer_business_accounts set
      cash = cash + v_amount,
      total_revenue = least(999999999, total_revenue + v_amount),
      total_profit = least(999999999, total_profit + v_amount),
      units_sold = least(999999999, units_sold + p_quantity),
      reputation = least(100, reputation + greatest(1, p_quantity / 5)),
      inventory = jsonb_set(inventory, array[p_sku], to_jsonb(v_inventory - p_quantity), true),
      updated_at = now()
    where user_id = v_user returning * into v_business;
    update public.multiplayer_market_inventory set
      demand = least(2, demand + p_quantity * 0.005), updated_at = now()
    where room_id = p_room_id and sku = p_sku;
  else
    update public.multiplayer_business_accounts set price_markup = p_markup,
      updated_at = now()
    where user_id = v_user returning * into v_business;
    v_amount := 0;
  end if;

  perform public.publish_multiplayer_business(p_room_id, v_user);
  v_result := jsonb_build_object(
    'action', p_action, 'sku', p_sku, 'quantity', p_quantity, 'amount', v_amount,
    'unit_price', coalesce(v_unit_price, 0), 'cash', v_business.cash,
    'inventory', v_business.inventory, 'total_revenue', v_business.total_revenue,
    'total_profit', v_business.total_profit, 'units_sold', v_business.units_sold,
    'reputation', v_business.reputation, 'shop_tier', v_business.shop_tier,
    'price_markup', v_business.price_markup
  );
  insert into public.multiplayer_business_ledger(
    user_id, room_id, idempotency_key, action, sku, quantity, requested_markup, amount, result
  ) values (
    v_user, p_room_id, p_idempotency_key, p_action, p_sku,
    coalesce(p_quantity, 0), p_markup, v_amount, v_result
  );
  return v_result;
end;
$$;

create or replace function public.current_multiplayer_business()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_business public.multiplayer_business_accounts%rowtype;
begin
  select * into v_business from public.multiplayer_business_accounts
  where user_id = auth.uid();
  if not found then return null; end if;
  return to_jsonb(v_business) - 'user_id';
end;
$$;

revoke all on function public.publish_multiplayer_business(uuid, uuid) from public, anon, authenticated;
revoke all on function public.start_multiplayer_room(uuid) from public, anon;
revoke all on function public.multiplayer_room_business_action(uuid, text, text, integer, uuid, integer) from public, anon;
revoke all on function public.current_multiplayer_business() from public, anon;
grant execute on function public.start_multiplayer_room(uuid) to authenticated;
grant execute on function public.multiplayer_room_business_action(uuid, text, text, integer, uuid, integer) to authenticated;
grant execute on function public.current_multiplayer_business() to authenticated;

do $$
begin
  alter publication supabase_realtime add table public.multiplayer_market_inventory;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.multiplayer_business_projections;
exception when duplicate_object then null;
end $$;
