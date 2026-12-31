import type { Metadata } from 'next'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { TIME_ZONE } from '@/constants/study'
import { requireAdmin } from '@/lib/auth'
import { identify } from '@/lib/instrument-schema'
import { getLiveInstrument } from '@/lib/instruments'
import { getResponses } from '@/lib/responses'
import { PageHeading } from '@/modules/admin/page-heading'

export const metadata: Metadata = { title: 'Participants' }

/** Everyone who really answered, newest first. */
export default async function ParticipantsPage() {
  await requireAdmin()
  const [live, responses] = await Promise.all([getLiveInstrument(), getResponses({ isTest: false })])
  if (!live) return <p>There is no questionnaire yet.</p>
  const participants = responses.toReversed().map(({ id, profile, submittedAt }) => ({
    id,
    submittedAt,
    ...identify(live.content, profile)
  }))

  return (
    <div className='space-y-6'>
      <PageHeading title='Participants'>Everyone who answered the survey. Test responses are left out.</PageHeading>
      <Card>
        {participants.length === 0 ? (
          <CardContent className='py-10 text-center text-base text-muted-foreground'>
            No one has answered yet.
          </CardContent>
        ) : (
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Time answered</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {participants.map(({ id, name, email, submittedAt }) => (
                  <TableRow key={id}>
                    <TableCell className='font-medium'>{name ?? 'Not asked'}</TableCell>
                    <TableCell>{email ?? 'Not asked'}</TableCell>
                    <TableCell>
                      {submittedAt.toLocaleString('en-PH', {
                        timeZone: TIME_ZONE,
                        dateStyle: 'medium',
                        timeStyle: 'short'
                      })}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        )}
      </Card>
    </div>
  )
}
