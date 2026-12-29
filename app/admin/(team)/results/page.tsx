import type { Metadata } from 'next'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { GROUP_LABELS, GROUPS } from '@/constants/study'
import { requireAdmin } from '@/lib/auth'
import { identify } from '@/lib/instrument-schema'
import { loadResults } from '@/lib/results-query'
import { formatMean, interpret, score } from '@/lib/scoring'
import { ExportMenu } from '@/modules/admin/export-menu'
import { PageHeading } from '@/modules/admin/page-heading'
import { PeopleTable } from '@/modules/admin/people-table'
import { SegmentedLinks } from '@/modules/admin/segmented-links'
import { RatingSpread, SpreadLegend } from '@/modules/admin/rating-spread'

export const metadata: Metadata = { title: 'Results' }

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function ResultsPage({ searchParams }: Props) {
  await requireAdmin()
  const query = await searchParams
  const loaded = await loadResults(query)
  if (!loaded) return <p>There is no published questionnaire yet.</p>
  const { versions, selected, isTest, responses } = loaded
  const { content } = selected

  const view = query.group === 'EXPERT' || query.group === 'ALL' ? query.group : 'JOB_SEEKER'
  const shown = view === 'ALL' ? responses : responses.filter((response) => response.group === view)
  const results = score(content, shown)

  const isPeople = query.show === 'people'

  const href = (change: Record<string, string>) =>
    `?${new URLSearchParams({
      group: view,
      version: String(selected.version),
      data: isTest ? 'test' : 'real',
      show: isPeople ? 'people' : 'scores',
      ...change
    })}`
  return (
    <div className='space-y-6'>
      <PageHeading title='Results' actions={<ExportMenu version={selected.version} isTest={isTest} />}>
        {isTest ? 'Test responses' : 'Real responses'} to version {selected.version} of the questions.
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
        {versions.length > 1 && (
          <SegmentedLinks
            label='Version of the questions'
            links={versions.map(({ version }) => ({
              href: href({ version: String(version) }),
              label: `Version ${version}`,
              isActive: version === selected.version
            }))}
          />
        )}
      </div>

      {view === 'ALL' && !isPeople && (
        <p className='rounded-lg bg-warning-surface px-4 py-2.5 text-sm text-warning'>
          This combines both groups, so it leans toward the larger one. Label it as combined if you report it. Items
          only experts rated have a smaller n.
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
          <section className='rounded-2xl bg-forest p-6 text-white sm:p-8'>
            <h2 className='text-emerald-50/85'>Overall mean</h2>
            <p className='mt-1 flex flex-wrap items-baseline gap-x-4'>
              <span className='font-heading text-6xl font-semibold tabular-nums' data-testid='overall'>
                {formatMean(results.overall)}
              </span>
              <span className='text-xl'>{interpret(results.overall, content.scale)}</span>
            </p>
            <p className='mt-3 max-w-prose text-sm text-emerald-50/85'>
              The average of the criterion means below. Each criterion mean is the average of its item means. SD is the
              sample standard deviation (n − 1).
            </p>
          </section>
          <SpreadLegend scale={content.scale} />

          {results.criteria.map((criterion) => (
            <Card key={criterion.id}>
              <CardHeader>
                <CardTitle className='text-xl font-semibold'>
                  <h2>{criterion.name}</h2>
                </CardTitle>
                <CardAction className='text-base'>
                  <span className='font-heading text-xl font-semibold tabular-nums'>{formatMean(criterion.mean)}</span>{' '}
                  {interpret(criterion.mean, content.scale)}
                </CardAction>
              </CardHeader>
              <CardContent className='overflow-x-auto'>
                <table className='w-full min-w-2xl text-sm'>
                  <thead className='text-left text-muted-foreground'>
                    <tr className='border-b [&>th]:pb-2 [&>th]:font-normal'>
                      <th className='w-14'>Code</th>
                      <th>Statement</th>
                      <th className='w-36 pl-4'>Ratings</th>
                      <th className='w-12 text-right'>n</th>
                      <th className='w-16 text-right'>Mean</th>
                      <th className='w-14 text-right'>SD</th>
                      <th className='w-36 pl-4'>Interpretation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {criterion.items.map(({ item, n, mean, sd, counts }) => (
                      <tr key={item.id} className='border-b align-top last:border-b-0 [&>td]:py-2.5'>
                        <td className='font-medium'>{item.code}</td>
                        <td>
                          {item.statement}
                          <span className='block text-muted-foreground'>{item.subCharacteristic}</span>
                        </td>
                        <td className='pl-4'>
                          <RatingSpread counts={counts} scale={content.scale} />
                        </td>
                        <td className='text-right tabular-nums'>{n}</td>
                        <td className='text-right font-medium tabular-nums'>{formatMean(mean)}</td>
                        <td className='text-right tabular-nums'>{formatMean(sd)}</td>
                        <td className='pl-4'>{interpret(mean, content.scale)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          ))}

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
