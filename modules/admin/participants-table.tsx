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

type Participant = { id: string; name: string | null; email: string | null; answeredAt: string; score: number | null }
type Total = { label: string; count: number; mean: number | null }

const Score = ({ mean }: { mean: number | null }) => (
  <>
    <span className='font-medium tabular-nums'>{formatMean(mean)}</span>{' '}
    <span className='text-muted-foreground'>{interpret(mean)}</span>
  </>
)

export const ParticipantsTable = ({ participants, totals }: { participants: Participant[]; totals: Total[] }) => {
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
              <TableHead>Score</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {participants.map(({ id, name, email, answeredAt, score }) => {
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
                  <TableCell>
                    <Score mean={score} />
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
          <TableFooter className='border-t-0 bg-transparent'>
            {/* The gap that sets the means apart from the people. */}
            <tr aria-hidden='true'>
              <td colSpan={5} className='h-5 p-0' />
            </tr>
            {totals.map(({ label, count, mean }) => (
              <TableRow key={label} className='bg-muted/50'>
                <TableCell colSpan={4} className='px-3 py-4'>
                  {label} <span className='font-normal text-muted-foreground'>(n = {count})</span>
                </TableCell>
                <TableCell className='py-4'>
                  <Score mean={mean} />
                </TableCell>
              </TableRow>
            ))}
          </TableFooter>
        </Table>
      </CardContent>
    </Card>
  )
}
