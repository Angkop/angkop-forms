import type { Metadata } from 'next'
import { Card, CardContent } from '@/components/ui/card'
import { GROUP_LABELS, GROUPS, TIME_ZONE } from '@/constants/study'
import { requireAdmin } from '@/lib/auth'
import { allItems, identify } from '@/lib/instrument-schema'
import { getLiveInstrument } from '@/lib/instruments'
import { getResponses } from '@/lib/responses'
import { score } from '@/lib/scoring'
import { PageHeading } from '@/modules/admin/page-heading'
import { ParticipantsTable } from '@/modules/admin/participants-table'

export const metadata: Metadata = { title: 'Participants' }

/** Everyone who really answered, newest first, with the same means as the results page. */
export default async function ParticipantsPage() {
  await requireAdmin()
  const [live, responses] = await Promise.all([getLiveInstrument(), getResponses({ isTest: false })])
  if (!live) return <p>There is no questionnaire yet.</p>
  const { content } = live

  const participants = responses.toReversed().map((response) => ({
    id: response.id,
    ...identify(content, response.profile),
    answeredAt: response.submittedAt.toLocaleString('en-PH', {
      timeZone: TIME_ZONE,
      dateStyle: 'medium',
      timeStyle: 'short'
    }),
    score: score(content, [response]).overall
  }))

  const byGroup = GROUPS.map((group) => {
    const own = responses.filter((response) => response.group === group)
    return { label: `${GROUP_LABELS[group]} mean`, count: own.length, mean: score(content, own).overall }
  }).filter(({ count }) => count > 0)
  const hasBoth = byGroup.length > 1
  const isUneven = hasBoth && allItems(content).some((item) => item.audience !== 'BOTH')
  const grand = { label: 'Grand mean', count: responses.length, mean: score(content, responses).overall }

  return (
    <div className='space-y-6'>
      <PageHeading title='Participants'>
        Everyone who answered the survey, with a score from 1 to 5. Test responses are left out.
      </PageHeading>
      {participants.length === 0 ? (
        <Card>
          <CardContent className='py-10 text-center text-base text-muted-foreground'>
            No one has answered yet.
          </CardContent>
        </Card>
      ) : (
        <ParticipantsTable participants={participants} totals={hasBoth ? [...byGroup, grand] : [grand]} />
      )}
      {isUneven && (
        <p className='max-w-prose text-sm text-muted-foreground'>
          The grand mean is worked out from all the ratings, the same as Everyone in Results. It can differ a little
          from a plain average of the scores above, because some items are rated by one group only.
        </p>
      )}
    </div>
  )
}
