import { describe, it, expect } from 'vitest'
import { applyRestoreTransaction } from './backup-transaction'

describe('atomic multi-domain backup restore', () => {
  it('commits all domains when every import succeeds', () => {
    const state = { market: 'old', auction: 'old', events: 'old' }
    const ok = applyRestoreTransaction([
      { apply: () => (state.market = 'new', true), rollback: () => { state.market = 'old' } },
      { apply: () => (state.auction = 'new', true), rollback: () => { state.auction = 'old' } },
      { apply: () => (state.events = 'new', true), rollback: () => { state.events = 'old' } },
    ])
    expect(ok).toBe(true)
    expect(state).toEqual({ market: 'new', auction: 'new', events: 'new' })
  })

  it('rolls back the failed step and every prior domain in reverse order', () => {
    const state = { market: 'old', auction: 'old', events: 'old' }
    const order: string[] = []
    const ok = applyRestoreTransaction([
      { apply: () => (state.market = 'new', true), rollback: () => { order.push('market'); state.market = 'old' } },
      { apply: () => (state.auction = 'new', true), rollback: () => { order.push('auction'); state.auction = 'old' } },
      { apply: () => (state.events = 'corrupt', false), rollback: () => { order.push('events'); state.events = 'old' } },
    ])
    expect(ok).toBe(false)
    expect(state).toEqual({ market: 'old', auction: 'old', events: 'old' })
    expect(order).toEqual(['events', 'auction', 'market'])
  })

  it('rolls back if an importer throws and continues after rollback errors', () => {
    const state = { market: 'old', auction: 'old' }
    const ok = applyRestoreTransaction([
      { apply: () => (state.market = 'new', true), rollback: () => { state.market = 'old' } },
      { apply: () => { state.auction = 'new'; throw new Error('storage failure') }, rollback: () => { state.auction = 'old'; throw new Error('rollback storage failure') } },
    ])
    expect(ok).toBe(false)
    expect(state.market).toBe('old')
    expect(state.auction).toBe('old')
  })
})
