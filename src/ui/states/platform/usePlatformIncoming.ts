import { useRef, useState } from 'react'
import type { RepositoryScope } from '../../../types'
import type { SelectableToken } from '../../components/controls'
import { useShieldedTokenBalances, type UseShieldedAddressesResult } from '../../hooks'

export interface PlatformIncoming {
  tokens: SelectableToken[] | null
  checkedAt: Date | null
  busy: boolean
  tokenError: boolean
  lookupEmpty: boolean
  load: (password: string, tokenId?: string) => Promise<string | null>
}

// Shared by Overview and Addresses for the lifetime of this wallet's dashboard.
export function usePlatformIncoming (scope: RepositoryScope | null, shielded: UseShieldedAddressesResult): PlatformIncoming {
  const tokens = useShieldedTokenBalances(scope)
  const [checkedAt, setCheckedAt] = useState<Date | null>(null)
  const [lookupId, setLookupId] = useState<string | null>(null)
  const [tokenError, setTokenError] = useState(false)
  const running = useRef(false)
  const busy = tokens.isLoading || shielded.isSyncing || shielded.isGenerating

  const load = async (password: string, tokenId = ''): Promise<string | null> => {
    if (scope == null) return 'Select a wallet to check incoming shielded funds.'
    if (busy || running.current) return 'Wait for the current check to finish.'
    running.current = true
    try {
      const [tokenIssue, addressIssue] = await Promise.all([
        tokens.load(password, tokenId),
        tokenId === '' ? shielded.sync(password) : null
      ])
      if (tokenId === '' && tokenIssue !== 'Invalid password') {
        setTokenError(tokenIssue != null)
        if (tokenIssue == null) setCheckedAt(new Date())
      }
      if (tokenIssue == null) setLookupId(tokenId === '' ? null : tokenId)
      return addressIssue ?? tokenIssue
    } finally {
      running.current = false
    }
  }

  return {
    tokens: tokens.data,
    checkedAt,
    busy,
    load,
    tokenError,
    lookupEmpty: tokens.data?.some(token => token.identifier === lookupId && token.balance === '0') === true
  }
}
