import type { Metadata } from 'next'
import { Card, CardContent } from '@/components/ui/card'
import { GROUP_LABELS, GROUPS, TIME_ZONE } from '@/constants/study'
import { requireAdmin } from '@/lib/auth'
import { identify } from '@/lib/instrument-schema'
import type { SurveyResponse } from '@/lib/responses'
import { loadResults } from '@/lib/results-query'
import { score } from '@/lib/scoring'
import { PageHeading } from '@/modules/admin/page-heading'
import { ParticipantsTable } from '@/modules/admin/participants-table'
import { SegmentedLinks } from '@/modules/admin/segmented-links'

export const metadata: Metadata = { title: 'Participants' }

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

/** Everyone who answered, newest first, with the same means as the results page. */
export default async function ParticipantsPage({ searchParams }: Props) {
  await requireAdmin()
  const loaded = await loadResults(await searchParams)
  if (!loaded) return <p>There is no questionnaire yet.</p>
  const { content, isTest, responses } = loaded

  /** The mean of every characteristic in the questionnaire's order, then the overall mean. */
  const meansOf = (own: SurveyResponse[]) => {
    const { criteria, overall } = score(content, own)
    return [...content.criteria.map(({ id }) => criteria.find((entry) => entry.id === id)?.mean ?? null), overall]
  }

  const participants = responses.toReversed().map((response) => ({
    id: response.id,
    ...identify(content, response.profile),
    answeredAt: response.submittedAt.toLocaleString('en-PH', {
      timeZone: TIME_ZONE,
      dateStyle: 'medium',
      timeStyle: 'short'
    }),
    means: meansOf([response])
  }))

  const byGroup = GROUPS.map((group) => {
    const own = responses.filter((response) => response.group === group)
    return { label: GROUP_LABELS[group], count: own.length, means: meansOf(own) }
  }).filter(({ count }) => count > 0)
  const everyone = { label: 'Everyone', count: responses.length, means: meansOf(responses) }

  return (
    <div className='space-y-6'>
      <PageHeading title='Participants'>
        {isTest ? 'Test responses, which never count.' : 'Everyone who answered the survey.'} Each number is a mean from
        1 to 5.
      </PageHeading>
      <div className='flex'>
        <SegmentedLinks
          label='Kind of response'
          links={[
            { href: '?data=real', label: 'Real', isActive: !isTest },
            { href: '?data=test', label: 'Test', isActive: isTest }
          ]}
        />
      </div>
      {participants.length === 0 ? (
        <Card>
          <CardContent className='py-10 text-center text-base text-muted-foreground'>
            {isTest ? 'No test responses yet.' : 'No one has answered yet.'}
          </CardContent>
        </Card>
      ) : (
        <ParticipantsTable
          key={String(isTest)}
          characteristics={content.criteria.map(({ name }) => name)}
          participants={participants}
          totals={byGroup.length > 1 ? [...byGroup, everyone] : byGroup}
        />
      )}
    </div>
  )
}
