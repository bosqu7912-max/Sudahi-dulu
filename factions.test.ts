import { describe, expect, it } from 'vitest'
import { claimFactionArcStep, getFactionArcs } from './factions'
import { defaultMarketState } from './market'

describe('offline faction storylines', () => {
  it('keeps each story sequential and prevents duplicate chapter rewards', () => {
    const state = defaultMarketState()
    expect(getFactionArcs(state).find(x => x.id === 'neon-syndicate')?.completed).toBe(0)
    expect(claimFactionArcStep(state, 'neon-syndicate').ok).toBe(false)
    state.stats.wins = 1
    expect(claimFactionArcStep(state, 'neon-syndicate').ok).toBe(true)
    expect(claimFactionArcStep(state, 'neon-syndicate').ok).toBe(false)
    expect(getFactionArcs(state).find(x => x.id === 'neon-syndicate')?.completed).toBe(1)
  })

  it('tracks the archive authentication objective from persisted research data', () => {
    const state = defaultMarketState()
    state.cardResearch['cyber-agent'] = { scans: 3, authenticated: true, lastScan: 1 }
    expect(getFactionArcs(state).find(x => x.id === 'archive-keepers')?.step?.progress).toBe(1)
  })
})
