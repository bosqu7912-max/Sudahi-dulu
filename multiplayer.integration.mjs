import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_ANON_KEY
if (!url || !key) throw new Error('Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY for a deployed or local Supabase project.')

function client() {
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
}

async function rpc(db, name, args = {}) {
  const { data, error } = await db.rpc(name, args)
  if (error) throw error
  return data
}

async function expectRpcError(db, name, args, fragment) {
  const { error } = await db.rpc(name, args)
  assert.ok(error, `${name} should reject this request`)
  assert.match(error.message, new RegExp(fragment))
}

async function waitForRealtimeReplication() {
  const container = process.env.SUPABASE_TEST_DB_CONTAINER
  if (!container) return
  for (let attempt = 0; attempt < 60; attempt++) {
    const active = execFileSync('docker', [
      'exec', container, 'psql', '-U', 'postgres', '-d', 'postgres', '-tAc',
      "select exists (select 1 from pg_replication_slots where slot_name like 'supabase_realtime_replication_slot%' and slot_type = 'logical' and active);",
    ], { encoding: 'utf8' }).trim()
    if (active === 't') return
    await new Promise(resolve => setTimeout(resolve, 1_000))
  }
  throw new Error('Realtime subscription did not activate logical replication within 60 seconds')
}

const players = Array.from({ length: 5 }, () => client())
let activeRoomId
let activeChannel
try {
  for (const [index, player] of players.entries()) {
    const { error } = await player.auth.signInAnonymously()
    if (error) throw error
    const { data } = await player.auth.getUser()
    assert.ok(data.user?.id, `Player ${index + 1} must have an independent guest identity`)
  }
  const identities = await Promise.all(players.map(async player => (await player.auth.getUser()).data.user.id))
  assert.equal(new Set(identities).size, players.length, 'Clients must use distinct authenticated identities')

  const created = await rpc(players[0], 'create_multiplayer_room', { p_display_name: 'Host Player' })
  activeRoomId = created.room_id
  assert.match(created.code, /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{10}$/)
  const joined = await rpc(players[1], 'join_multiplayer_room', { p_code: created.code.toLowerCase(), p_display_name: 'Friend One' })
  assert.equal(joined.room_id, created.room_id)
  assert.equal(joined.rival_slot, 1)
  await expectRpcError(players[2], 'join_multiplayer_room', { p_code: '0000000000', p_display_name: 'Invalid Friend' }, 'invalid_room_code')

  const third = await rpc(players[2], 'join_multiplayer_room', { p_code: created.code, p_display_name: 'Friend Two' })
  const fourth = await rpc(players[3], 'join_multiplayer_room', { p_code: created.code, p_display_name: 'Friend Three' })
  assert.deepEqual([third.rival_slot, fourth.rival_slot], [2, 3])
  await expectRpcError(players[4], 'join_multiplayer_room', { p_code: created.code, p_display_name: 'Friend Four' }, 'room_full')

  await rpc(players[0], 'set_multiplayer_ready', { p_room_id: created.room_id, p_ready: true })
  await expectRpcError(players[0], 'start_multiplayer_room', { p_room_id: created.room_id }, 'all_players_must_be_ready')
  for (const player of players.slice(1, 4)) {
    await rpc(player, 'set_multiplayer_ready', { p_room_id: created.room_id, p_ready: true })
  }
  await rpc(players[0], 'start_multiplayer_room', { p_room_id: created.room_id })
  const snapshots = await Promise.all(players.slice(0, 4).map(async player => {
    const { data, error } = await player.from('multiplayer_members')
      .select('user_id,rival_slot,ready').eq('room_id', created.room_id).is('left_at', null)
    if (error) throw error
    return data
  }))
  assert.ok(snapshots.every(rows => rows.length === 4), 'Each independent client should see the same room roster')
  assert.ok(snapshots.every(rows => rows.every(row => row.ready)), 'Ready state should be synchronized from PostgreSQL')

  const [hostBusiness, friendBusiness] = await Promise.all(players.slice(0, 2).map(async player => {
    const { data, error } = await player.rpc('current_multiplayer_business')
    if (error) throw error
    return data
  }))
  assert.equal(hostBusiness.cash, 480)
  assert.equal(friendBusiness.cash, 480, 'Each multiplayer business starts independently from the legacy offline save')
  assert.deepEqual(hostBusiness.inventory, {})
  assert.deepEqual(friendBusiness.inventory, {})

  const { data: privateBusinessLeak, error: privateReadError } = await players[0].from('multiplayer_business_accounts')
    .select('user_id,cash,inventory').eq('user_id', identities[1])
  if (privateReadError) throw privateReadError
  assert.deepEqual(privateBusinessLeak, [], 'RLS must keep another player private inventory hidden')
  const { error: forgedMoneyError } = await players[1].from('multiplayer_business_accounts')
    .update({ cash: 999999 }).eq('user_id', identities[1])
  assert.ok(forgedMoneyError, 'Clients must not be able to write their own money directly')

  const purchaseArgs = {
    p_room_id: created.room_id,
    p_action: 'buy_stock',
    p_sku: 'starter',
    p_quantity: 5,
    p_idempotency_key: randomUUID(),
    p_markup: null,
  }
  const purchase = await rpc(players[1], 'multiplayer_room_business_action', purchaseArgs)
  assert.equal(purchase.cash, 440)
  assert.equal(purchase.inventory.starter, 5)
  assert.deepEqual(await rpc(players[1], 'multiplayer_room_business_action', purchaseArgs), purchase,
    'Replaying a transaction key must return the original result without charging twice')
  await expectRpcError(players[1], 'multiplayer_room_business_action',
    { ...purchaseArgs, p_quantity: 6 }, 'idempotency_key_reused')
  await expectRpcError(players[0], 'multiplayer_room_business_action', {
    p_room_id: created.room_id,
    p_action: 'sell_stock',
    p_sku: 'starter',
    p_quantity: 1,
    p_idempotency_key: randomUUID(),
    p_markup: null,
  }, 'business_stock_insufficient')
  const sold = await rpc(players[1], 'multiplayer_room_business_action', {
    p_room_id: created.room_id,
    p_action: 'sell_stock',
    p_sku: 'starter',
    p_quantity: 2,
    p_idempotency_key: randomUUID(),
    p_markup: null,
  })
  assert.equal(sold.inventory.starter, 3)
  assert.equal(sold.total_revenue, 40)
  const { data: synchronizedBusinesses, error: projectionError } = await players[0]
    .from('multiplayer_business_projections').select('user_id,cash,total_revenue')
    .eq('room_id', created.room_id)
  if (projectionError) throw projectionError
  const friendProjection = synchronizedBusinesses.find(row => row.user_id === identities[1])
  assert.equal(friendProjection.cash, sold.cash)
  assert.equal(friendProjection.total_revenue, 40)
  const { data: sharedMarket, error: sharedMarketError } = await players[2]
    .from('multiplayer_market_inventory').select('sku,available_units,demand')
    .eq('room_id', created.room_id).eq('sku', 'starter').single()
  if (sharedMarketError) throw sharedMarketError
  assert.equal(sharedMarket.available_units, 95, 'Wholesale stock must be shared between room members')
  assert.ok(sharedMarket.demand > 1, 'Business actions must update shared demand')

  let receiveMessage
  const messageReceived = new Promise(resolve => { receiveMessage = resolve })
  let unfilteredReceived = false
  const channel = players[0].channel(`integration-messages:${created.room_id}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'multiplayer_room_messages', filter: `room_id=eq.${created.room_id}` }, payload => {
      console.log('Room-filtered Realtime message delivered.')
      receiveMessage(payload.new)
    })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'multiplayer_room_messages' }, payload => {
      console.log('Unfiltered Realtime message delivered.')
      unfilteredReceived = true
    })
  activeChannel = channel
  const channelReady = new Promise((resolve, reject) => {
    channel.subscribe(status => {
      console.log(`Realtime subscription status: ${status}`)
      if (status === 'SUBSCRIBED') resolve()
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') reject(new Error(`Realtime subscription ${status}`))
    })
  })
  await channelReady
  await waitForRealtimeReplication()
  await rpc(players[1], 'send_multiplayer_message', { p_room_id: created.room_id, p_message_key: 'good_game' })
  let realtimeTimer
  const realtimeMessage = await Promise.race([
    messageReceived,
    new Promise((_, reject) => { realtimeTimer = setTimeout(() => reject(new Error(
      `Room-filtered Realtime message was not delivered within 8 seconds (unfiltered received: ${unfilteredReceived})`,
    )), 8_000) }),
  ])
  clearTimeout(realtimeTimer)
  assert.equal(realtimeMessage.message_key, 'good_game')
  await players[0].removeChannel(channel)
  const { data: messages, error: messageError } = await players[0].from('multiplayer_room_messages')
    .select('user_id,message_key').eq('room_id', created.room_id)
  if (messageError) throw messageError
  assert.ok(messages.some(message => message.user_id === identities[1] && message.message_key === 'good_game'))

  await rpc(players[0], 'leave_multiplayer_room', { p_room_id: created.room_id })
  const migrated = await rpc(players[1], 'current_multiplayer_room')
  assert.equal(migrated.room_id, created.room_id, 'Room membership must survive host disconnect')
  const { data: room, error: roomError } = await players[1].from('multiplayer_rooms')
    .select('host_id,status').eq('id', created.room_id).single()
  if (roomError) throw roomError
  assert.equal(room.host_id, identities[1], 'Host ownership should migrate to an active member')
  assert.equal(room.status, 'running')

  await rpc(players[1], 'leave_multiplayer_room', { p_room_id: created.room_id })
  await rpc(players[2], 'leave_multiplayer_room', { p_room_id: created.room_id })
  await rpc(players[3], 'leave_multiplayer_room', { p_room_id: created.room_id })
  assert.equal(await rpc(players[3], 'current_multiplayer_room'), null, 'Room termination must clear its active memberships')
  activeRoomId = undefined
  await players[0].removeChannel(channel)
  activeChannel = undefined
  console.log('Supabase integration passed: 5 independent guest clients, room lifecycle, private businesses, server-validated trades, idempotency, market synchronization, realtime, and host migration.')
} finally {
  if (activeChannel) await players[0].removeChannel(activeChannel).catch(() => undefined)
  if (activeRoomId) {
    for (const player of players) {
      await rpc(player, 'leave_multiplayer_room', { p_room_id: activeRoomId }).catch(() => undefined)
    }
  }
  await Promise.all(players.map(player => player.auth.signOut()))
}
