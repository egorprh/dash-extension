import type { SelectableToken } from '../../components/controls'

export interface IdentityTokens {
  identityId: string
  tokens: SelectableToken[] | null
}

export interface PlatformToken {
  token: SelectableToken
  holders: Map<string, bigint>
  shielded: bigint
  total: bigint
}

// Each identity and the wallet's shielded pool contribute at most once per token.
export function collectPlatformTokens (identities: IdentityTokens[], shielded: SelectableToken[]): { rows: PlatformToken[], incomplete: boolean } {
  const byId = new Map<string, PlatformToken>()
  let incomplete = false

  const add = (token: SelectableToken, identityId?: string): void => {
    if (!/^\d+$/.test(token.balance) || !Number.isInteger(token.decimals) || token.decimals < 0 || token.decimals > 255) {
      incomplete = true
      return
    }
    const balance = BigInt(token.balance)
    if (balance === 0n) return
    const row = byId.get(token.identifier) ?? { token, holders: new Map<string, bigint>(), shielded: 0n, total: 0n }
    if (row.token.decimals !== token.decimals) {
      incomplete = true
      return
    }
    if (identityId != null) {
      if (row.holders.has(identityId)) return
      row.holders.set(identityId, balance)
    } else {
      if (row.shielded > 0n) return
      row.shielded = balance
    }
    row.total += balance
    byId.set(token.identifier, row)
  }

  for (const { identityId, tokens } of identities) {
    if (tokens == null) incomplete = true
    else tokens.forEach(token => add(token, identityId))
  }
  shielded.forEach(token => add(token))

  return { rows: [...byId.values()], incomplete }
}
