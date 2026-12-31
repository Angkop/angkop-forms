'use client'

import { Trash2Icon } from 'lucide-react'
import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatMean, interpret } from '@/lib/scoring'
import { ConfirmButton } from './confirm-button'
import { removeResponses } from './invite-actions'

/** One mean per characteristic, then the overall mean. */
type Means = (number | null)[]
type Participant = { id: string; name: string | null; email: string | null; answeredAt: string; means: Means }
type Total = { label: string; count: number; means: Means }

type Props = { characteristics: string[]; participants: Participant[]; totals: Total[] }

export const ParticipantsTable = ({ characteristics, participants, totals }: Props) => {
  const [picked, setPicked] = useState<string[]>([])
  const [isPending, start] = useTransition()

  // Only rows still in the table, in case someone else on the team removed one.
  const chosen = participants.filter(({ id }) => picked.includes(id))
  const isAll = chosen.length === participants.length
  const people = chosen.length === 1 ? '1 participant' : `${chosen.length} participants`

  const remove = () =>
    start(async () => {
      try {
        await removeResponses(chosen.map(({ id }) => id))
        setPicked([])
        toast.success(`${people} removed`)
      } catch {
        toast.error('That did not go through. Check your connection and try again.')
      }
    })

  return (
    <Card>
      <CardContent className='space-y-4'>
        <div className='flex min-h-9 flex-wrap items-center justify-between gap-3'>
          <p className='text-sm text-muted-foreground'>
            {chosen.length > 0 ? `${people} selected` : 'Tick people to remove them.'}
          </p>
          <ConfirmButton
            size='sm'
            variant='destructive'
            disabled={isPending || chosen.length === 0}
            title={`Remove ${people}?`}
            description='Their answers leave the scores, the results and the exports. Their links stay used, so send a new link to anyone who should answer again.'
            action={`Remove ${people}`}
            onConfirm={remove}
          >
            <Trash2Icon />
            Remove
          </ConfirmButton>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className='w-10'>
                <Checkbox
                  aria-label='Select everyone'
                  checked={isAll}
                  onCheckedChange={(checked) => setPicked(checked === true ? participants.map(({ id }) => id) : [])}
                />
              </TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Time answered</TableHead>
              {[...characteristics, 'Overall'].map((name) => (
                <TableHead key={name} className='h-auto min-w-24 py-2 text-right text-xs whitespace-normal'>
                  {name}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {participants.map(({ id, name, email, answeredAt, means }) => {
              const isPicked = picked.includes(id)
              return (
                <TableRow key={id} data-state={isPicked ? 'selected' : undefined}>
                  <TableCell>
                    <Checkbox
                      aria-label={`Select ${name ?? 'participant without a name'}`}
                      checked={isPicked}
                      onCheckedChange={(checked) =>
                        setPicked((current) =>
                          checked === true ? [...current, id] : current.filter((entry) => entry !== id)
                        )
                      }
                    />
                  </TableCell>
                  <TableCell className='font-medium'>{name ?? 'Not asked'}</TableCell>
                  <TableCell>{email ?? 'Not asked'}</TableCell>
                  <TableCell>{answeredAt}</TableCell>
                  {means.map((mean, index) => (
                    <TableCell key={index} className='text-right tabular-nums'>
                      {formatMean(mean)}
                    </TableCell>
                  ))}
                </TableRow>
              )
            })}
          </TableBody>
          <TableFooter className='border-t-0 bg-transparent'>
            {/* The gap that sets the means apart from the people. */}
            <tr aria-hidden='true'>
              <td colSpan={5 + characteristics.length} className='h-5 p-0' />
            </tr>
            {totals.map(({ label, count, means }) => (
              <TableRow key={label} className='bg-muted/50'>
                <TableCell colSpan={4} className='px-3 py-4'>
                  {label} mean <span className='font-normal text-muted-foreground'>(n = {count})</span>
                </TableCell>
                {means.map((mean, index) => (
                  <TableCell key={index} className='py-4 text-right tabular-nums'>
                    {formatMean(mean)}
                    <span className='block text-xs font-normal text-muted-foreground'>{interpret(mean)}</span>
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableFooter>
        </Table>
      </CardContent>
    </Card>
  )
}
