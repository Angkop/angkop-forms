import type { Metadata } from 'next'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { GROUP_LABELS, GROUPS } from '@/constants/study'
import { requireAdmin } from '@/lib/auth'
import { identify } from '@/lib/instrument-schema'
import { loadResults } from '@/lib/results-query'
import { formatMean, interpret, ratingCounts, score } from '@/lib/scoring'
import { ExportMenu } from '@/modules/admin/export-menu'
import { PageHeading } from '@/modules/admin/page-heading'
import { PeopleTable } from '@/modules/admin/people-table'
import { SegmentedLinks } from '@/modules/admin/segmented-links'
import { MeansChart, RatingsPie } from '@/modules/admin/result-charts'

export const metadata: Metadata = { title: 'Results' }

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function ResultsPage({ searchParams }: Props) {
  await requireAdmin()
  const query = await searchParams
  const loaded = await loadResults(query)
  if (!loaded) return <p>There is no questionnaire yet.</p>
  const { content, isTest, view, responses, shown } = loaded
  const results = score(content, shown)

  const isPeople = query.show === 'people'

  const href = (change: Record<string, string>) =>
    `?${new URLSearchParams({
      group: view,
      data: isTest ? 'test' : 'real',
      show: isPeople ? 'people' : 'scores',
      ...change
    })}`
  return (
    <div className='space-y-6'>
      <PageHeading title='Results' actions={<ExportMenu group={view} isTest={isTest} />}>
        {isTest ? 'Test responses, which never count.' : 'Real responses. Test responses are kept apart.'}
      </PageHeading>

      <div className='flex flex-wrap gap-3'>
        <SegmentedLinks
          label='What to show'
          links={[
            { href: href({ show: 'scores' }), label: 'Scores', isActive: !isPeople },
            { href: href({ show: 'people' }), label: 'People', isActive: isPeople }
          ]}
        />
        <SegmentedLinks
          label='Group'
          links={[
            ...GROUPS.map((group) => ({
              href: href({ group }),
              label: `${GROUP_LABELS[group]} (${responses.filter((response) => response.group === group).length})`,
              isActive: view === group
            })),
            { href: href({ group: 'ALL' }), label: `Everyone (${responses.length})`, isActive: view === 'ALL' }
          ]}
        />
        <SegmentedLinks
          label='Kind of response'
          links={[
            { href: href({ data: 'real' }), label: 'Real', isActive: !isTest },
            { href: href({ data: 'test' }), label: 'Test', isActive: isTest }
          ]}
        />
      </div>

      {view === 'ALL' && !isPeople && (
        <p className='rounded-lg bg-warning-surface px-4 py-2.5 text-sm text-warning'>
          This combines both groups, so it leans toward the larger one. Label it as combined if you report it.
          {content.criteria.some((entry) => entry.items.some((item) => item.audience !== 'BOTH')) &&
            ' Items only one group rated have a smaller n.'}
        </p>
      )}

      {shown.length === 0 ? (
        <Card>
          <CardContent className='py-10 text-center text-base text-muted-foreground'>
            No {isTest ? 'test' : 'real'} responses from this group yet.
          </CardContent>
        </Card>
      ) : isPeople ? (
        <PeopleTable content={content} responses={shown} />
      ) : (
        <>
          <div className='grid gap-6 lg:grid-cols-2'>
            <section className='flex flex-col justify-center rounded-2xl bg-forest p-6 text-white sm:p-8'>
              <h2 className='text-emerald-50/85'>Overall mean</h2>
              <p className='mt-1 flex flex-wrap items-baseline gap-x-4'>
                <span className='font-heading text-6xl font-semibold tabular-nums' data-testid='overall'>
                  {formatMean(results.overall)}
                </span>
                <span className='text-xl'>{interpret(results.overall)}</span>
              </p>
              <p className='mt-3 text-sm text-emerald-50/85'>
                Out of 5, from {shown.length} {shown.length === 1 ? 'person' : 'people'}.
              </p>
            </section>
            <Card>
              <CardHeader>
                <CardTitle className='text-xl font-semibold'>
                  <h2>Ratings given</h2>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <RatingsPie counts={ratingCounts(results)} scale={content.scale} />
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className='text-xl font-semibold'>
                <h2>Mean for each characteristic</h2>
              </CardTitle>
            </CardHeader>
            <CardContent className='text-base'>
              <MeansChart rows={results.criteria.map(({ id, name, mean }) => ({ id, label: name, mean }))} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className='text-xl font-semibold'>
                <h2>Mean for each statement</h2>
              </CardTitle>
            </CardHeader>
            <CardContent className='space-y-8 text-sm'>
              {results.criteria.map((criterion) => (
                <section key={criterion.id}>
                  <h3 className='mb-3 text-base font-semibold'>{criterion.name}</h3>
                  <MeansChart
                    rows={criterion.items.map(({ item, mean }) => ({ id: item.id, label: item.statement, mean }))}
                  />
                </section>
              ))}
            </CardContent>
          </Card>

          {content.openQuestions.map((question) => {
            const comments = shown.filter((response) => response.comments[question.id])
            return (
              <Card key={question.id}>
                <CardHeader>
                  <CardTitle className='text-xl font-semibold'>
                    <h2>{question.label}</h2>
                  </CardTitle>
                </CardHeader>
                <CardContent className='text-base'>
                  {comments.length === 0 ? (
                    <p className='text-muted-foreground'>No comments yet.</p>
                  ) : (
                    <ul className='divide-y'>
                      {comments.map((response) => (
                        <li key={response.id} className='max-w-prose py-3 leading-relaxed whitespace-pre-line'>
                          {response.comments[question.id]}
                          <span className='block text-sm text-muted-foreground'>
                            {[identify(content, response.profile).name, GROUP_LABELS[response.group]]
                              .filter(Boolean)
                              .join(', ')}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </>
      )}
    </div>
  )
}
