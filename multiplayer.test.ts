import { describe, expect, it } from 'vitest'
import { multiplayerCompetitors, type MultiplayerBusinessProjection } from './multiplayer'
import { defaultOperationsState, competitorPurchasePenalty, setMultiplayerRivalOverride } from './operations'

const business = (overrides: Partial<MultiplayerBusinessProjection> = {}): MultiplayerBusinessProjection => ({
  room_id: 'room-1',
  user_id: 'friend-user',
  business_name: 'Friend Market',
  cash: 480,
  total_revenue: 240,
  total_profit: 80,
  units_sold: 6,
  reputation: 75,
  shop_tier: 1,
  price_markup: 70,
  market_share: 25,
  rival_slot: 1,
  updated_at: '2026-12-14T00:00:00Z',
  ...overrides,
})

describe('multiplayer gameplay competitor mapping', () => {
  it("replaces only the joined friend slot with that friend's synchronized business data", () => {
    const offlineRivals = defaultOperationsState().rivals
    const room = {
      status: 'running' as const,
      viewer_user_id: 'host-user',
      businesses: [
        business({ user_id: 'host-user', business_name: 'Host Market', rival_slot: 0 }),
        business(),
      ],
    }
    const competitors = multiplayerCompetitors(room, offlineRivals)!

    expect(competitors[0]).toMatchObject({
      id: 'friend-friend-user',
      name: 'Friend Market',
      priceMarkup: 70,
      reputation: 75,
      marketShare: 25,
    })
    expect(competitors[1]).toEqual(offlineRivals[1])
    expect(competitors[2]).toEqual(offlineRivals[2])

    const localPenalty = competitorPurchasePenalty(defaultOperationsState(), 100)
    setMultiplayerRivalOverride(competitors)
    try {
      expect(competitorPurchasePenalty(defaultOperationsState(), 100)).toBeGreaterThan(localPenalty)
    } finally {
      setMultiplayerRivalOverride(null)
    }
  })

  it('does not replace AI rivals before the room starts', () => {
    const offlineRivals = defaultOperationsState().rivals
    expect(multiplayerCompetitors({
      status: 'lobby',
      viewer_user_id: 'host-user',
      businesses: [business({ user_id: 'host-user', rival_slot: 0 })],
    }, offlineRivals)).toBeNull()
  })

  it('does not expose the viewer business as a competitor', () => {
    const offlineRivals = defaultOperationsState().rivals
    const competitors = multiplayerCompetitors({
      status: 'running',
      viewer_user_id: 'host-user',
      businesses: [business({ user_id: 'host-user', business_name: 'Host Market', rival_slot: 0 })],
    }, offlineRivals)!

    expect(competitors).toEqual(offlineRivals)
    expect(competitors.some(rival => rival.id === 'friend-host-user')).toBe(false)
  })
})
