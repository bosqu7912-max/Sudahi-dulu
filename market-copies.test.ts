import { describe, expect, it } from 'vitest'
import { consumeCardCopies, defaultMarketState, parseMarketSave, recordCardAcquisition } from './market'

describe('individual card provenance', () => {
  it('creates a distinct serial for every newly acquired copy', () => {
    const state = defaultMarketState()
    const before = state.cardCopies['cyber-agent'].length
    recordCardAcquisition(state, 'cyber-agent', 'TEST PACK', 88)
    state.collection['cyber-agent'] += 1
    expect(state.cardCopies['cyber-agent']).toHaveLength(before + 1)
    expect(new Set(state.cardCopies['cyber-agent'].map(copy => copy.serial)).size).toBe(before + 1)
    expect(state.cardCopies['cyber-agent'].at(-1)?.provenance).toBe('TEST PACK')
  })

  it('backfills individual records for legacy version 3 saves', () => {
    const legacy = { ...defaultMarketState(), cardCopies: undefined, cardCopySerial: undefined, cardMeta: { 'cyber-agent': { condition: 83, provenance: 'OLD PACK', acquiredAt: 123 } } }
    const migrated = parseMarketSave(JSON.stringify(legacy))
    expect(migrated.cardCopies['cyber-agent']).toHaveLength(migrated.collection['cyber-agent'])
    expect(migrated.cardCopies['cyber-agent'][0]).toMatchObject({ condition: 83, provenance: 'OLD PACK', acquiredAt: 123 })
    expect(migrated.cardCopies['cyber-agent'][0].serial).toContain('LEGACY-')
  })


  it('repairs duplicate serials across cards during save migration', () => {
    const state = defaultMarketState()
    const raw = { ...state, collection: { ...state.collection, 'cyber-agent': 2, 'firewall-soldier': 2 }, cardCopies: {
      'cyber-agent': [
        { serial: 'DUPLICATE-SERIAL', condition: 90, provenance: 'A', acquiredAt: 1 },
        { serial: 'DUPLICATE-SERIAL', condition: 80, provenance: 'A', acquiredAt: 2 },
      ],
      'firewall-soldier': [
        { serial: 'DUPLICATE-SERIAL', condition: 70, provenance: 'B', acquiredAt: 3 },
        { serial: 'LEGACY-cyber-agent-2', condition: 60, provenance: 'B', acquiredAt: 4 },
      ],
    } }
    const migrated = parseMarketSave(JSON.stringify(raw))
    const serials = Object.values(migrated.cardCopies).flat().map(copy => copy.serial)
    expect(new Set(serials).size).toBe(serials.length)
    expect(serials).toContain('DUPLICATE-SERIAL')
    expect(serials).toContain('LEGACY-cyber-agent-2')
  })

  it('removes exactly the consumed copy records and keeps remaining metadata', () => {
    const state = defaultMarketState()
    state.collection['cyber-agent'] += 1
    recordCardAcquisition(state, 'cyber-agent', 'MARKET EXCHANGE', 91)
    state.collection['cyber-agent'] -= 1
    const removed = consumeCardCopies(state, 'cyber-agent', 1)
    expect(removed).toHaveLength(1)
    expect(state.cardCopies['cyber-agent']).toHaveLength(state.collection['cyber-agent'])
    expect(state.cardMeta['cyber-agent'].condition).toBe(96)
  })
})
