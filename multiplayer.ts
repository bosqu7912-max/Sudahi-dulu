/// <reference types="vite/client" />
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { RivalStore } from './operations'

export type MultiplayerMember = {
  user_id: string
  display_name: string
  rival_slot: number
  ready: boolean
  last_seen: string
  joined_at: string
}

export type MultiplayerMessage = {
  id: number
  user_id: string
  message_key: keyof typeof ROOM_CHAT
  created_at: string
}

export type MultiplayerBusinessProjection = {
  room_id: string
  user_id: string
  business_name: string
  cash: number
  total_revenue: number
  total_profit: number
  units_sold: number
  reputation: number
  shop_tier: number
  price_markup: number
  market_share: number
  rival_slot: number
  updated_at: string
}

export type MultiplayerMarketItem = {
  sku: string
  wholesale_base: number
  retail_base: number
  available_units: number
  demand: number
  updated_at: string
}

export type MultiplayerPrivateBusiness = {
  display_name: string
  business_name: string
  cash: number
  total_revenue: number
  total_profit: number
  units_sold: number
  reputation: number
  shop_tier: number
  price_markup: number
  inventory: Record<string, number>
}

export type MultiplayerRoom = {
  id: string
  host_id: string
  status: 'lobby' | 'running' | 'closed'
  capacity: number
  expires_at: string
  started_at: string | null
  viewer_user_id: string
  members: MultiplayerMember[]
  messages: MultiplayerMessage[]
  businesses: MultiplayerBusinessProjection[]
  market: MultiplayerMarketItem[]
  own_business: MultiplayerPrivateBusiness | null
  code?: string
}

export function multiplayerCompetitors(
  room: Pick<MultiplayerRoom, 'status' | 'viewer_user_id' | 'businesses'>,
  offlineRivals: RivalStore[],
): RivalStore[] | null {
  if (room.status !== 'running') return null

  const businessesBySlot = new Map(
    room.businesses
      .filter(business => business.user_id !== room.viewer_user_id)
      .map(business => [business.rival_slot, business]),
  )

  return Array.from({ length: 3 }, (_, index) => {
    const slot = index + 1
    const business = businessesBySlot.get(slot)
    if (!business) {
      return offlineRivals[index] ?? {
        id: `disabled-ai-${slot}`,
        name: `AI Rival ${slot}`,
        priceMarkup: 100,
        reputation: 0,
        promotionSeconds: 0,
        promotionDiscount: 0,
        marketShare: 0,
        lastMove: 'Tidak aktif',
        closed: true,
      }
    }

    return {
      id: `friend-${business.user_id}`,
      name: business.business_name,
      priceMarkup: business.price_markup,
      reputation: business.reputation,
      promotionSeconds: 0,
      promotionDiscount: 0,
      marketShare: Number(business.market_share),
      lastMove: `Omzet $${business.total_revenue} · laba $${business.total_profit}`,
    }
  })
}

export const ROOM_CHAT: Record<string, string> = {
  good_game: 'Good game!',
  ready: 'I am ready.',
  trade_offer: 'I would like to discuss a trade.',
  market_tip: 'Check the market before your next move.',
  nice_shop: 'Nice shop!',
}

const DISPLAY_NAME_PATTERN = /^[\p{L}\p{N} _.-]{2,24}$/u

export function multiplayerConfiguration(env: ImportMetaEnv = import.meta.env) {
  const url = env.VITE_SUPABASE_URL?.trim()
  const key = env.VITE_SUPABASE_ANON_KEY?.trim()
  if (!url && !key) return null
  if (!url || !key) throw new Error('Both VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are required.')
  return { url, key }
}

export class MultiplayerClient {
  private constructor(private readonly client: SupabaseClient) {}

  static configured(): boolean {
    return multiplayerConfiguration() !== null
  }

  static fromEnvironment(): MultiplayerClient | null {
    const config = multiplayerConfiguration()
    return config ? new MultiplayerClient(createClient(config.url, config.key, {
      auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
    })) : null
  }

  async createRoom(displayName: string): Promise<MultiplayerRoom> {
    this.validateName(displayName)
    await this.ensureGuestSession()
    const data = await this.rpc<{ room_id: string; code: string }>('create_multiplayer_room', {
      p_display_name: displayName.trim(),
    })
    const room = await this.loadRoom(data.room_id)
    return { ...room, code: data.code }
  }

  async joinRoom(code: string, displayName: string): Promise<MultiplayerRoom> {
    this.validateName(displayName)
    await this.ensureGuestSession()
    const data = await this.rpc<{ room_id: string; rival_slot: number }>('join_multiplayer_room', {
      p_code: code.trim().toUpperCase(),
      p_display_name: displayName.trim(),
    })
    return this.loadRoom(data.room_id)
  }

  async reconnect(): Promise<MultiplayerRoom | null> {
    await this.ensureGuestSession()
    const result = await this.rpc<{ room_id: string; status: string } | null>('current_multiplayer_room', {})
    if (!result) return null
    return this.loadRoom(result.room_id)
  }

  async setReady(roomId: string, ready: boolean): Promise<void> {
    await this.rpc('set_multiplayer_ready', { p_room_id: roomId, p_ready: ready })
  }

  async startRoom(roomId: string): Promise<void> {
    await this.rpc('start_multiplayer_room', { p_room_id: roomId })
  }

  async leaveRoom(roomId: string): Promise<void> {
    await this.rpc('leave_multiplayer_room', { p_room_id: roomId })
  }

  async kickMember(roomId: string, userId: string): Promise<void> {
    await this.rpc('kick_multiplayer_member', { p_room_id: roomId, p_user_id: userId })
  }

  async sendMessage(roomId: string, messageKey: keyof typeof ROOM_CHAT): Promise<void> {
    await this.rpc('send_multiplayer_message', { p_room_id: roomId, p_message_key: messageKey })
  }

  async businessAction(
    roomId: string,
    action: 'buy_stock' | 'sell_stock' | 'set_markup',
    options: { sku?: string; quantity?: number; markup?: number; idempotencyKey: string },
  ): Promise<void> {
    await this.rpc('multiplayer_room_business_action', {
      p_room_id: roomId,
      p_action: action,
      p_sku: options.sku ?? null,
      p_quantity: options.quantity ?? null,
      p_idempotency_key: options.idempotencyKey,
      p_markup: options.markup ?? null,
    })
  }

  watchRoom(roomId: string, onUpdate: (room: MultiplayerRoom) => void, onError: (error: Error) => void): () => void {
    let active = true
    let busy = false
    const refresh = async () => {
      if (!active || busy) return
      busy = true
      try {
        await this.rpc('heartbeat_multiplayer_room', { p_room_id: roomId })
        const room = await this.loadRoom(roomId)
        if (active) onUpdate(room)
      } catch (error) {
        if (active) onError(this.asError(error))
      } finally {
        busy = false
      }
    }

    void refresh()
    const channel = this.client.channel(`multiplayer-room:${roomId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'multiplayer_rooms', filter: `id=eq.${roomId}` }, () => void refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'multiplayer_members', filter: `room_id=eq.${roomId}` }, () => void refresh())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'multiplayer_room_messages', filter: `room_id=eq.${roomId}` }, () => void refresh())
      .subscribe((status, error) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          onError(error instanceof Error ? error : new Error(`Realtime connection ${status.toLowerCase()}.`))
        }
      })
    const heartbeat = window.setInterval(() => void refresh(), 30_000)

    return () => {
      active = false
      window.clearInterval(heartbeat)
      void this.client.removeChannel(channel)
    }
  }

  private async ensureGuestSession(): Promise<void> {
    const { data, error } = await this.client.auth.getSession()
    if (error) throw error
    if (data.session) return
    const signedIn = await this.client.auth.signInAnonymously()
    if (signedIn.error) throw signedIn.error
  }

  private async loadRoom(roomId: string): Promise<MultiplayerRoom> {
    const [roomResult, memberResult, messageResult, userResult, businessesResult, marketResult, ownBusinessResult] = await Promise.all([
      this.client.from('multiplayer_rooms').select('id,host_id,status,capacity,expires_at,started_at').eq('id', roomId).single(),
      this.client.from('multiplayer_members').select('user_id,display_name,rival_slot,ready,last_seen,joined_at').eq('room_id', roomId).is('left_at', null).order('joined_at'),
      this.client.from('multiplayer_room_messages').select('id,user_id,message_key,created_at').eq('room_id', roomId).order('created_at', { ascending: false }).limit(20),
      this.client.auth.getUser(),
      this.client.from('multiplayer_business_projections').select('room_id,user_id,business_name,cash,total_revenue,total_profit,units_sold,reputation,shop_tier,price_markup,market_share,updated_at').eq('room_id', roomId),
      this.client.from('multiplayer_market_inventory').select('sku,wholesale_base,retail_base,available_units,demand,updated_at').eq('room_id', roomId),
      this.client.rpc('current_multiplayer_business'),
    ])
    if (roomResult.error) throw roomResult.error
    if (memberResult.error) throw memberResult.error
    if (messageResult.error) throw messageResult.error
    if (userResult.error) throw userResult.error
    if (businessesResult.error) throw businessesResult.error
    if (marketResult.error) throw marketResult.error
    if (ownBusinessResult.error) throw ownBusinessResult.error
    const membersById = new Map(memberResult.data.map(member => [member.user_id, member]))
    const businesses = businessesResult.data.map(business => ({
      ...business,
      rival_slot: membersById.get(business.user_id)?.rival_slot ?? -1,
    })) as MultiplayerBusinessProjection[]
    return {
      ...roomResult.data,
      viewer_user_id: userResult.data.user.id,
      members: memberResult.data,
      messages: messageResult.data.reverse(),
      businesses,
      market: marketResult.data as MultiplayerMarketItem[],
      own_business: ownBusinessResult.data as MultiplayerPrivateBusiness | null,
    } as MultiplayerRoom
  }

  private async rpc<T = void>(name: string, args: Record<string, unknown>): Promise<T> {
    const { data, error } = await this.client.rpc(name, args)
    if (error) throw error
    return data as T
  }

  private validateName(name: string): void {
    if (!DISPLAY_NAME_PATTERN.test(name.trim())) {
      throw new Error('Display name must be 2–24 letters, numbers, spaces, periods, underscores, or hyphens.')
    }
  }

  private asError(error: unknown): Error {
    return error instanceof Error ? error : new Error(String(error))
  }
}
