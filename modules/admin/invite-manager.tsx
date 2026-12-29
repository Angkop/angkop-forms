'use client'

import { CheckIcon, CopyIcon, TriangleAlertIcon } from 'lucide-react'
import Link from 'next/link'
import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { GROUP_LABELS } from '@/constants/study'
import type { Identity, RespondentGroup } from '@/lib/instrument-schema'
import { ConfirmButton } from './confirm-button'
import { closeInvite, createInvites, removeResponse } from './invite-actions'
import { OptionSelect } from './option-select'
import { PageHeading } from './page-heading'

type Invite = {
  id: string
  number: number
  code: string
  group: RespondentGroup
  isTest: boolean
  status: 'waiting' | 'answered' | 'removed'
  answeredOn: string | undefined
  person: Identity | null
}

const linkFor = (invite: Invite) => `${window.location.origin}/s/${invite.code}`

export const InviteManager = ({ invites, missing }: { invites: Invite[]; missing: string[] }) => {
  const [group, setGroup] = useState<RespondentGroup>('JOB_SEEKER')
  const [count, setCount] = useState('1')
  const [isTest, setIsTest] = useState(missing.length > 0)
  const [shown, setShown] = useState<'real' | 'test'>(missing.length > 0 ? 'test' : 'real')
  const [copied, setCopied] = useState<string | null>(null)
  const [isPending, start] = useTransition()

  const visible = invites.filter((invite) => invite.isTest === (shown === 'test'))
  const unused = visible.filter((invite) => invite.status === 'waiting')
  const countOf = (kind: 'real' | 'test') => invites.filter((invite) => invite.isTest === (kind === 'test')).length

  const copy = async (id: string, text: string, message: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(id)
      toast.success(message)
    } catch {
      toast.error('The browser blocked copying. Allow clipboard access and try again.')
    }
  }

  const run = (action: () => Promise<string | null | void>, message: string) =>
    start(async () => {
      try {
        const problem = await action()
        if (problem) toast.error(problem)
        else toast.success(message)
      } catch {
        toast.error('That did not go through. Check your connection and try again.')
      }
    })

  return (
    <div className='space-y-6'>
      <PageHeading title='Links'>
        Each link works once. Until someone answers, only your own list says which link number went to whom.
      </PageHeading>

      {missing.length > 0 && (
        <div className='flex gap-3 rounded-xl bg-warning-surface p-5 text-sm text-warning'>
          <TriangleAlertIcon className='size-5 shrink-0' />
          <div>
            <p className='font-medium'>You can create test links now. Before real links:</p>
            <ul className='mt-1 list-disc pl-5'>
              {missing.map((entry) => (
                <li key={entry}>{entry}</li>
              ))}
            </ul>
            <Link href='/admin/questions' className='mt-2 inline-block font-medium underline underline-offset-4'>
              Edit in Questions
            </Link>
          </div>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className='text-lg font-semibold'>New links</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className='flex flex-wrap items-end gap-4'
            onSubmit={(event) => {
              event.preventDefault()
              run(
                async () => {
                  const problem = await createInvites({ group, count: Number(count), isTest })
                  if (!problem) setShown(isTest ? 'test' : 'real')
                  return problem
                },
                count === '1' ? 'Link created' : `${count} links created`
              )
            }}
          >
            <div className='flex flex-col gap-2'>
              <Label>Group</Label>
              <OptionSelect label='Group' className='w-44' value={group} options={GROUP_LABELS} onChange={setGroup} />
            </div>
            <div className='flex flex-col gap-2'>
              <Label htmlFor='count'>How many</Label>
              <Input
                id='count'
                className='w-24'
                type='number'
                min={1}
                max={50}
                required
                value={count}
                onChange={(event) => setCount(event.target.value)}
              />
            </div>
            <Label className='h-10 cursor-pointer'>
              <Checkbox checked={isTest} onCheckedChange={(checked) => setIsTest(checked === true)} />
              Test links, not counted
            </Label>
            <Button type='submit' className='h-10' disabled={isPending}>
              Create links
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <Tabs value={shown} onValueChange={(value) => setShown(value === 'test' ? 'test' : 'real')}>
            <TabsList>
              <TabsTrigger value='real'>Real ({countOf('real')})</TabsTrigger>
              <TabsTrigger value='test'>Test ({countOf('test')})</TabsTrigger>
            </TabsList>
          </Tabs>
          {unused.length > 0 && (
            <CardAction>
              <Button
                size='sm'
                variant='outline'
                onClick={() =>
                  copy(
                    'all',
                    [...unused]
                      .reverse()
                      .map((invite) => [invite.number, GROUP_LABELS[invite.group], linkFor(invite)].join('\t'))
                      .join('\n'),
                    'Copied. Paste into a spreadsheet.'
                  )
                }
              >
                <CopyIcon />
                Copy {unused.length} unanswered
              </Button>
            </CardAction>
          )}
        </CardHeader>
        <CardContent>
          {visible.length === 0 ? (
            <p className='py-10 text-center text-base text-muted-foreground'>
              No {shown} links yet. Create some above.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className='w-16'>Link</TableHead>
                  <TableHead>Group</TableHead>
                  <TableHead>Person</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>
                    <span className='sr-only'>Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((invite) => (
                  <TableRow key={invite.id}>
                    <TableCell className='font-medium tabular-nums'>{invite.number}</TableCell>
                    <TableCell>{GROUP_LABELS[invite.group]}</TableCell>
                    <TableCell>
                      {invite.person?.name}
                      <span className='block text-muted-foreground'>{invite.person?.email}</span>
                    </TableCell>
                    <TableCell>
                      {invite.status === 'waiting' && <Badge variant='secondary'>Not answered yet</Badge>}
                      {invite.status === 'answered' && (
                        <Badge className='bg-accent text-accent-foreground'>
                          <CheckIcon />
                          Answered {invite.answeredOn}
                        </Badge>
                      )}
                      {invite.status === 'removed' && <Badge variant='outline'>Response removed</Badge>}
                    </TableCell>
                    <TableCell className='flex justify-end gap-2'>
                      {invite.status === 'waiting' && (
                        <>
                          <Button
                            size='sm'
                            variant='outline'
                            onClick={() => copy(invite.id, linkFor(invite), `Link ${invite.number} copied`)}
                          >
                            {copied === invite.id ? <CheckIcon /> : <CopyIcon />}
                            Copy link
                          </Button>
                          <ConfirmButton
                            size='sm'
                            variant='ghost'
                            disabled={isPending}
                            title={`Close link ${invite.number}?`}
                            description='Whoever has it can no longer answer.'
                            action='Close link'
                            onConfirm={() => run(() => closeInvite(invite.id), `Link ${invite.number} closed`)}
                          >
                            Close link
                          </ConfirmButton>
                        </>
                      )}
                      {invite.status === 'answered' && (
                        <ConfirmButton
                          size='sm'
                          variant='ghost'
                          disabled={isPending}
                          title={`Remove the response from link ${invite.number}?`}
                          description='It leaves the results and the export. To let this person answer again, send them a new link.'
                          action='Remove response'
                          onConfirm={() => run(() => removeResponse(invite.id), 'Response removed')}
                        >
                          Remove response
                        </ConfirmButton>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
