import { collectPlatformTokens } from './platformTokens'
import type { SelectableToken } from '../../components/controls'

const token = (identifier: string, balance: string, decimals = 2): SelectableToken => ({ identifier, balance, decimals, localizations: {} })

describe('Platform token balances', () => {
  it('sums base units exactly once per holder and separates tokens with the same name', () => {
    const { rows, incomplete } = collectPlatformTokens([
      { identityId: 'A', tokens: [token('one', '9007199254740993'), token('one', '9007199254740993')] },
      { identityId: 'B', tokens: [token('one', '20'), token('two', '50')] }
    ], [token('one', '3'), token('three', '8')])
    expect(incomplete).toBe(false)
    expect(rows.map(row => row.total)).toEqual([9007199254741016n, 50n, 8n])
    expect([...rows[0].holders.keys()]).toEqual(['A', 'B'])
    expect(rows[0].shielded).toBe(3n)
    expect(rows[2].holders.size).toBe(0)
  })

  it('omits empty pools and zero holders and keeps shielded-only funds', () => {
    expect(collectPlatformTokens([], [token('empty', '0')]).rows).toEqual([])
    const { rows } = collectPlatformTokens([{ identityId: 'A', tokens: [token('one', '0')] }], [token('one', '9')])
    expect(rows[0].holders.size).toBe(0)
    expect(rows[0].total).toBe(9n)
  })

  it('marks missing, malformed or inconsistent amounts as partial', () => {
    for (const tokens of [null, [token('one', 'bad')], [token('one', '7', 3)]]) {
      const result = collectPlatformTokens([{ identityId: 'A', tokens: [token('one', '4')] }, { identityId: 'B', tokens }], [])
      expect(result.incomplete).toBe(true)
      expect(result.rows[0].total).toBe(4n)
    }
  })
})
