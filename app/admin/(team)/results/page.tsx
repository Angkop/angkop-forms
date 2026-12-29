import type { Metadata } from 'next'
import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { GROUP_LABELS, GROUPS } from '@/constants/study'
import { requireTeam } from '@/lib/auth'
import { loadResults } from '@/lib/results-query'
import { formatMean, interpret, score } from '@/lib/scoring'
import { cn } from '@/lib/utils'
import { RatingSpread, SpreadLegend } from '@/modules/admin/rating-spread'

export const metadata: Metadata = { title: 'Results' }

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function ResultsPage({ searchParams }: Props) {
  await requireTeam()
  const query = await searchParams
  const loaded = await loadResults(query)
  if (!loaded) return <p>There is no published questionnaire yet.</p>
  const { versions, selected, isTest, responses } = loaded
  const { content } = selected

  const view = query.group === 'EXPERT' || query.group === 'ALL' ? query.group : 'JOB_SEEKER'
  const shown = view === 'ALL' ? responses : responses.filter((response) => response.group === view)
  const results = score(content, shown)

  const href = (change: Record<string, string>) =>
    `?${new URLSearchParams({ group: view, version: String(selected.version), data: isTest ? 'test' : 'real', ...change })}`
  const tab = (isActive: boolean) => buttonVariants({ size: 'sm', variant: isActive ? 'default' : 'ghost' })

  return (
    <div className='space-y-8'>
      <div className='flex flex-wrap items-start justify-between gap-4'>
        <div>
          <h1 className='text-3xl font-semibold tracking-tight'>Results</h1>
          <p className='mt-2 text-muted-foreground'>
            {isTest ? 'Test responses' : 'Real responses'} to version {selected.version} of the questions.
          </p>
        </div>
        <a
          href={`/admin/export?version=${selected.version}&data=${isTest ? 'test' : 'real'}`}
          className={buttonVariants({ variant: 'outline' })}
          download
        >
          Download CSV
        </a>
      </div>

      <div className='flex flex-wrap gap-x-8 gap-y-3'>
        <nav aria-label='Group' className='flex gap-1'>
          {GROUPS.map((group) => (
            <Link key={group} href={href({ group })} className={tab(view === group)}>
              {GROUP_LABELS[group]} ({responses.filter((response) => response.group === group).length})
            </Link>
          ))}
          <Link href={href({ group: 'ALL' })} className={tab(view === 'ALL')}>
            Everyone ({responses.length})
          </Link>
        </nav>
        <nav aria-label='Kind of response' className='flex gap-1'>
          <Link href={href({ data: 'real' })} className={tab(!isTest)}>
            Real
          </Link>
          <Link href={href({ data: 'test' })} className={tab(isTest)}>
            Test
          </Link>
        </nav>
        {versions.length > 1 && (
          <nav aria-label='Version of the questions' className='flex flex-wrap gap-1'>
            {versions.map(({ version }) => (
              <Link
                key={version}
                href={href({ version: String(version) })}
                className={tab(version === selected.version)}
              >
                Version {version}
              </Link>
            ))}
          </nav>
        )}
      </div>

      {view === 'ALL' && (
        <p className='max-w-prose rounded-md bg-warning-surface px-3 py-2 text-sm text-warning'>
          This combines both groups, so it leans toward the larger one. Label it as combined if you report it. Items
          only experts rated have a smaller n.
        </p>
      )}

      {shown.length === 0 ? (
        <p className='text-muted-foreground'>No {isTest ? 'test' : 'real'} responses from this group yet.</p>
      ) : (
        <>
          <section>
            <p className='text-muted-foreground'>Overall mean</p>
            <p>
              <span className='text-4xl font-semibold'>{formatMean(results.overall)}</span>{' '}
              <span className='text-lg'>{interpret(results.overall, content.scale)}</span>
            </p>
            <p className='mt-1 max-w-prose text-sm text-muted-foreground'>
              The average of the criterion means below. Each criterion mean is the average of its item means. SD is the
              sample standard deviation (n − 1).
            </p>
            <div className='mt-4'>
              <SpreadLegend scale={content.scale} />
            </div>
          </section>

          {results.criteria.map((criterion) => (
            <section key={criterion.id}>
              <h2 className='flex flex-wrap items-baseline justify-between gap-x-4 text-xl font-semibold'>
                {criterion.name}
                <span className='text-base font-normal'>
                  <span className='font-semibold tabular-nums'>{formatMean(criterion.mean)}</span>{' '}
                  {interpret(criterion.mean, content.scale)}
                </span>
              </h2>
              <div className='mt-3 overflow-x-auto'>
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
                      <tr key={item.id} className='border-b align-top [&>td]:py-2.5'>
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
              </div>
            </section>
          ))}

          {content.openQuestions.map((question) => {
            const comments = shown.filter((response) => response.comments[question.id])
            return (
              <section key={question.id}>
                <h2 className='text-xl font-semibold'>{question.label}</h2>
                {comments.length === 0 ? (
                  <p className='mt-2 text-muted-foreground'>No comments yet.</p>
                ) : (
                  <ul className='mt-3 divide-y border-y'>
                    {comments.map((response) => (
                      <li key={response.id} className='max-w-prose py-3 leading-relaxed whitespace-pre-line'>
                        {response.comments[question.id]}
                        <span className={cn('block text-sm text-muted-foreground', view !== 'ALL' && 'hidden')}>
                          {GROUP_LABELS[response.group]}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )
          })}
        </>
      )}
    </div>
  )
}
