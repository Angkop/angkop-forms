'use client'

import Link from 'next/link'
import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { Input, Select } from '@/components/ui/field'
import { GROUP_LABELS } from '@/constants/study'
import type { RespondentGroup } from '@/lib/instrument-schema'
import { closeInvite, createInvites, removeResponse } from './invite-actions'

type Invite = {
  id: string
  number: number
  code: string
  group: RespondentGroup
  isTest: boolean
  status: 'waiting' | 'answered' | 'removed'
  answeredOn: string | undefined
}

const linkFor = (invite: Invite) => `${window.location.origin}/s/${invite.code}`

export const InviteManager = ({ invites, missing }: { invites: Invite[]; missing: string[] }) => {
  const [group, setGroup] = useState<RespondentGroup>('JOB_SEEKER')
  const [count, setCount] = useState('1')
  const [isTest, setIsTest] = useState(missing.length > 0)
  const [shown, setShown] = useState<'real' | 'test'>(missing.length > 0 ? 'test' : 'real')
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const [isPending, start] = useTransition()

  const visible = invites.filter((invite) => invite.isTest === (shown === 'test'))
  const unused = visible.filter((invite) => invite.status === 'waiting')

  const copy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(id)
      setError(null)
    } catch {
      setError('The browser blocked copying. Select the link and copy it yourself.')
    }
  }

  const run = (action: () => Promise<string | null | void>) =>
    start(async () => {
      try {
        setError((await action()) ?? null)
      } catch {
        setError('That did not go through. Check your connection and try again.')
      }
    })

  return (
    <div className='space-y-8'>
      <div>
        <h1 className='text-3xl font-semibold tracking-tight'>Links</h1>
        <p className='mt-2 max-w-prose text-muted-foreground'>
          Each link works once. Keep your own private list of which link number went to whom; names are not stored here.
        </p>
      </div>

      {missing.length > 0 && (
        <div className='rounded-md bg-warning-surface px-4 py-3 text-sm text-warning'>
          <p className='font-medium'>You can create test links now. Before real links:</p>
          <ul className='mt-1 list-disc pl-5'>
            {missing.map((entry) => (
              <li key={entry}>{entry}</li>
            ))}
          </ul>
          <Link href='/admin/questions' className='mt-2 inline-block underline underline-offset-4'>
            Edit in Questions
          </Link>
        </div>
      )}

      <form
        className='flex flex-wrap items-end gap-4'
        onSubmit={(event) => {
          event.preventDefault()
          run(async () => {
            const message = await createInvites({ group, count: Number(count), isTest })
            if (!message) setShown(isTest ? 'test' : 'real')
            return message
          })
        }}
      >
        <label className='space-y-1.5 text-sm font-medium'>
          <span className='block'>Group</span>
          <Select
            className='w-44'
            value={group}
            onChange={(event) => setGroup(event.target.value === 'EXPERT' ? 'EXPERT' : 'JOB_SEEKER')}
          >
            <option value='JOB_SEEKER'>{GROUP_LABELS.JOB_SEEKER}</option>
            <option value='EXPERT'>{GROUP_LABELS.EXPERT}</option>
          </Select>
        </label>
        <label className='space-y-1.5 text-sm font-medium'>
          <span className='block'>How many</span>
          <Input
            className='w-24'
            type='number'
            min={1}
            max={50}
            required
            value={count}
            onChange={(event) => setCount(event.target.value)}
          />
        </label>
        <label className='flex h-10 items-center gap-2 text-sm font-medium'>
          <input
            type='checkbox'
            className='size-4 accent-primary'
            checked={isTest}
            onChange={(event) => setIsTest(event.target.checked)}
          />
          Test links, not counted
        </label>
        <Button type='submit' disabled={isPending}>
          Create links
        </Button>
      </form>
      <p role='alert' className='text-sm text-destructive empty:hidden'>
        {error}
      </p>

      <section>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div role='group' aria-label='Which links to show' className='flex gap-1'>
            {(['real', 'test'] as const).map((kind) => (
              <Button
                key={kind}
                size='sm'
                variant={shown === kind ? 'default' : 'ghost'}
                aria-pressed={shown === kind}
                onClick={() => setShown(kind)}
              >
                {kind === 'real' ? 'Real' : 'Test'} (
                {invites.filter((invite) => invite.isTest === (kind === 'test')).length})
              </Button>
            ))}
          </div>
          {unused.length > 0 && (
            <Button
              size='sm'
              variant='outline'
              onClick={() =>
                copy(
                  'all',
                  [...unused]
                    .reverse()
                    .map((invite) => [invite.number, GROUP_LABELS[invite.group], linkFor(invite)].join('\t'))
                    .join('\n')
                )
              }
            >
              {copied === 'all' ? 'Copied' : `Copy ${unused.length} unanswered for a spreadsheet`}
            </Button>
          )}
        </div>

        {visible.length === 0 ? (
          <p className='mt-6 text-muted-foreground'>No {shown} links yet. Create some above.</p>
        ) : (
          <ul className='mt-4 divide-y border-y'>
            {visible.map((invite) => (
              <li key={invite.id} className='flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-sm'>
                <span className='w-10 font-medium tabular-nums'>{invite.number}</span>
                <span className='w-28'>{GROUP_LABELS[invite.group]}</span>
                <span className='min-w-40 flex-1 text-muted-foreground'>
                  {invite.status === 'waiting' && 'Not answered yet'}
                  {invite.status === 'answered' && `Answered ${invite.answeredOn}`}
                  {invite.status === 'removed' && 'Response removed from the results'}
                </span>
                {invite.status === 'waiting' && (
                  <>
                    <Button size='sm' variant='outline' onClick={() => copy(invite.id, linkFor(invite))}>
                      {copied === invite.id ? 'Copied' : 'Copy link'}
                    </Button>
                    <Button
                      size='sm'
                      variant='destructive'
                      disabled={isPending}
                      onClick={() => {
                        if (window.confirm(`Close link ${invite.number}? Whoever has it can no longer answer.`)) {
                          run(() => closeInvite(invite.id))
                        }
                      }}
                    >
                      Close link
                    </Button>
                  </>
                )}
                {invite.status === 'answered' && (
                  <Button
                    size='sm'
                    variant='destructive'
                    disabled={isPending}
                    onClick={() => {
                      const warning = `Remove the response from link ${invite.number}? It leaves the results and the export. To let this person answer again, send them a new link.`
                      if (window.confirm(warning)) run(() => removeResponse(invite.id))
                    }}
                  >
                    Remove response
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
