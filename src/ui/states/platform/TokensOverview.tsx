import React, { useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Badge, Button, Dialog, Text } from 'dash-ui-kit/react'
import { PLATFORM_EXPLORER_URLS } from '../../../constants'
import { BalanceActions, Skeleton } from '../../components/common'
import { ShieldedTokenLookup } from '../../components/addresses'
import { useOpenSendToken, type WalletIdentityData } from '../../hooks'
import type { OutletContext } from '../../types'
import { IncomingGate } from './IncomingGate'
import { PlatformTokenRow } from './PlatformTokenRow'
import type { PlatformIncoming } from './usePlatformIncoming'
import type { UsePlatformOverviewResult } from './usePlatformOverview'

interface TokensOverviewProps {
  hide: boolean
  onToggleHide: () => void
  overview: UsePlatformOverviewResult
  identities: WalletIdentityData[]
  loading: boolean
  incoming: PlatformIncoming | null
  shieldedError: string | null
}

export function TokensOverview ({ hide, onToggleHide, overview, identities, loading, incoming, shieldedError }: TokensOverviewProps): React.JSX.Element {
  const { currentNetwork } = useOutletContext<OutletContext>()
  const explorerBase = PLATFORM_EXPLORER_URLS[currentNetwork ?? 'testnet'].explorer
  const openSendToken = useOpenSendToken()
  const [expanded, setExpanded] = useState<string | null>(null)
  const [form, setForm] = useState<'incoming' | 'lookup' | null>(null)
  const lookupTrigger = useRef<HTMLButtonElement | null>(null)
  const { tokens, tokensIncomplete, reloadTokens } = overview
  const names = new Map(identities.map(identity => [identity.identifier, identity.names[0] ?? identity.label]))
  const close = (): void => {
    setForm(null)
    if (form === 'lookup') requestAnimationFrame(() => lookupTrigger.current?.focus())
  }
  const refresh = (): void => {
    if (incoming?.busy === true || (incoming == null && loading)) return
    if (incoming == null) reloadTokens()
    else setForm(form === 'incoming' ? null : 'incoming')
  }

  return (
    <section className='flex flex-col gap-3' aria-label='Tokens'>
      <div className='flex items-center justify-between gap-2'>
        <div className='flex items-center gap-2'>
          <Text size='lg' weight='medium' className='!text-dash-primary-dark-blue/48 !tracking-[-0.03em]'>Tokens</Text>
          {tokens.length > 0 && <Badge size='counter' color='gray' variant='flat'>{tokens.length}</Badge>}
        </div>
        <BalanceActions
          variant='subtle'
          hide={hide}
          onToggleHide={onToggleHide}
          onRefresh={refresh}
          loading={incoming?.busy ?? loading}
          refreshLabel={incoming == null ? 'Refresh tokens' : 'Check incoming shielded Dash and tokens'}
        />
      </div>
      {incoming != null && form === 'incoming' && <IncomingGate incoming={incoming} onClose={close} />}
      {tokensIncomplete && (
        <Text size='xs' color='red'>
          Some token balances are missing.{' '}
          <button type='button' disabled={loading} className='cursor-pointer underline' onClick={reloadTokens}>Retry</button>
        </Text>
      )}
      {incoming != null && form !== 'incoming' && (
        <Text size='xs' dim className='!text-xs'>
          {incoming.tokenError
            ? 'Check incoming again to update shielded tokens.'
            : incoming.checkedAt == null
              ? 'Refresh to include saved shielded balances.'
              : `Saved shielded tokens checked at ${incoming.checkedAt.toLocaleTimeString()}.`}
        </Text>
      )}
      {incoming != null && shieldedError != null && <Text size='xs' color='red'>Retry the shielded Dash check. {shieldedError}</Text>}
      {loading && tokens.length === 0 && <Skeleton className='h-16 w-full !rounded-[14px]' />}
      {!loading && tokens.length === 0 && !tokensIncomplete && incoming?.tokenError !== true && (
        <Text size='sm' dim>{incoming != null && incoming.checkedAt == null ? 'No tokens on your identities.' : 'No positive token balances found.'}</Text>
      )}
      <div className='flex flex-col gap-2.5 empty:hidden'>
        {tokens.map(row => (
          <PlatformTokenRow
            key={row.token.identifier}
            row={row}
            explorerUrl={`${explorerBase}/token/${row.token.identifier}`}
            onSend={identityId => openSendToken(identityId, row.token.identifier)}
            names={names}
            hide={hide}
            expanded={expanded === row.token.identifier}
            onToggle={() => setExpanded(expanded === row.token.identifier ? null : row.token.identifier)}
          />
        ))}
      </div>
      {incoming != null && form !== 'incoming' && (
        <>
          {incoming.lookupEmpty && !incoming.tokenError && <Text size='xs' dim>{hide ? 'Token saved.' : 'Token saved. Its shielded balance is zero.'}</Text>}
          <Button
            type='button'
            colorScheme='lightBlue'
            className='!h-auto !min-h-0 !rounded-xl !py-2 !px-6 !normal-case'
            disabled={incoming.busy}
            onClick={event => {
              lookupTrigger.current = event.currentTarget
              setForm('lookup')
            }}
          >
            <Text size='sm' weight='medium' className='!text-dash-brand'>Find shielded token by ID</Text>
          </Button>
          <Dialog
            open={form === 'lookup'}
            onOpenChange={open => { if (!open && !incoming.busy) close() }}
            title='Find shielded token'
            maxWidth='390px'
            horizontalMargin={15}
            className='max-h-[90vh] overflow-y-auto border-0'
            showCloseButton={!incoming.busy}
          >
            <ShieldedTokenLookup isLoading={incoming.busy} onLoad={async (password, id) => await incoming.load(password, id)} onClose={close} />
          </Dialog>
        </>
      )}
    </section>
  )
}
