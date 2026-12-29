import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { GROUP_LABELS, TIME_ZONE } from '@/constants/study'
import { identify, type InstrumentContent } from '@/lib/instrument-schema'
import type { SurveyResponse } from '@/lib/responses'
import { formatMean, score } from '@/lib/scoring'

/** Everyone who answered, newest first. */
export const PeopleTable = ({ content, responses }: { content: InstrumentContent; responses: SurveyResponse[] }) => (
  <Card>
    <CardContent>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Group</TableHead>
            <TableHead>Answered</TableHead>
            <TableHead className='text-right'>Mean</TableHead>
            <TableHead>
              <span className='sr-only'>Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {responses.toReversed().map((response) => {
            const { name, email } = identify(content, response.profile)
            return (
              <TableRow key={response.id}>
                <TableCell className='font-medium'>{name ?? 'Not asked'}</TableCell>
                <TableCell>{email ?? 'Not asked'}</TableCell>
                <TableCell>{GROUP_LABELS[response.group]}</TableCell>
                <TableCell>
                  {response.submittedAt.toLocaleDateString('en-PH', { timeZone: TIME_ZONE, dateStyle: 'medium' })}
                </TableCell>
                <TableCell className='text-right font-medium tabular-nums'>
                  {formatMean(score(content, [response]).overall)}
                </TableCell>
                <TableCell className='text-right'>
                  <Button asChild size='sm' variant='outline'>
                    <Link href={`/admin/results/${response.id}`}>See answers</Link>
                  </Button>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </CardContent>
  </Card>
)
