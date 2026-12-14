import React, { useState } from 'react'
import { Button, Input, Text } from 'dash-ui-kit/react'
import { PasswordGate } from '../forms'

interface ShieldedTokenLookupProps {
  isLoading: boolean
  onLoad: (password: string, tokenId: string) => Promise<string | null>
}

export function ShieldedTokenLookup ({ isLoading, onLoad }: ShieldedTokenLookupProps): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(false)
  const [tokenId, setTokenId] = useState('')

  if (!isOpen) {
    return (
      <Button
        type='button'
        colorScheme='lightBlue'
        className='!h-auto !min-h-0 !rounded-xl !py-2 !px-6'
        onClick={() => setIsOpen(true)}
      >
        <Text size='sm' weight='medium' className='!text-dash-brand'>
          Find Shielded Tokens
        </Text>
      </Button>
    )
  }

  return (
    <div className='flex flex-col gap-2'>
      <Text size='sm' dim>Enter the token ID from the sender to find incoming tokens. Leave it blank to check known tokens.</Text>
      <Input
        size='md'
        className='min-h-14'
        aria-label='Token ID'
        placeholder='Token ID (optional)'
        value={tokenId}
        disabled={isLoading}
        onChange={event => setTokenId(event.target.value)}
      />
      <PasswordGate
        compact
        submitLabel='Check balances'
        isPending={isLoading}
        onCancel={() => setIsOpen(false)}
        onSubmit={async password => {
          const error = await onLoad(password, tokenId.trim())
          if (error == null) {
            setTokenId('')
            setIsOpen(false)
          }
          return error
        }}
      />
    </div>
  )
}
