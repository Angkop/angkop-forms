import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { GROUP_LABELS, GROUPS, TARGETS, TIME_ZONE } from '@/constants/study'
import { requireTeam } from '@/lib/auth'
import { breakdowns, countByDay } from '@/lib/dashboard'
import { getLiveInstrument } from '@/lib/instruments'
import { prisma } from '@/lib/prisma'
import { getResponses } from '@/lib/responses'
import { formatMean, interpret, score } from '@/lib/scoring'
import { cn } from '@/lib/utils'
import { AutoRefresh } from '@/modules/admin/auto-refresh'
import { BreakdownChart, ComparisonChart, DailyChart, GroupLegend } from '@/modules/admin/charts'

export default async function DashboardPage() {
  await requireTeam()
  const [live, responses, waiting, testCount] = await Promise.all([
    getLiveInstrument(),
    getResponses({ isTest: false }),
    prisma.invite.groupBy({
      by: ['group'],
      where: { isTest: false, deleted: false, response: null },
      _count: true
    }),
    prisma.response.count({ where: { deleted: false, invite: { isTest: true, deleted: false } } })
  ])
  if (!live) {
    return <p>There is no published questionnaire yet. Run `pnpm db:seed` to add the ISO/IEC 25010:2011 questions.</p>
  }

  const target = TARGETS.JOB_SEEKER + TARGETS.EXPERT
  const current = responses.filter((response) => response.instrumentId === live.id)
  const older = responses.length - current.length
  const days = countByDay(responses, new Date(), TIME_ZONE)
  const latest = responses.at(-1)

  const byGroup = GROUPS.map((group) => ({
    group,
    submitted: responses.filter((response) => response.group === group).length,
    unanswered: waiting.find((entry) => entry.group === group)?._count ?? 0,
    results: score(
      live.content,
      current.filter((response) => response.group === group)
    ),
    shared: score(
      live.content,
      current.filter((response) => response.group === group),
      { sharedOnly: true }
    )
  }))
  const comparison = byGroup[0].shared.criteria.map((criterion, index) => ({
    name: criterion.name,
    JOB_SEEKER: criterion.mean,
    EXPERT: byGroup[1].shared.criteria[index].mean
  }))

  return (
    <div className='space-y-12'>
      <AutoRefresh />
      <section>
        <h1 className='text-3xl font-semibold tracking-tight'>
          {responses.length} of {target} people have answered
        </h1>
        <p className='mt-2 text-muted-foreground'>
          {latest
            ? `Latest response: ${latest.submittedAt.toLocaleString('en-PH', { timeZone: TIME_ZONE, dateStyle: 'medium', timeStyle: 'short' })}.`
            : 'Responses appear here as people submit them.'}
          {testCount > 0 && ` ${testCount} test ${testCount === 1 ? 'response is' : 'responses are'} not counted.`}
        </p>
        <div className='mt-6 grid gap-8 sm:grid-cols-2'>
          {byGroup.map(({ group, submitted, unanswered }) => (
            <div key={group}>
              <p className='flex items-baseline justify-between'>
                <span className='font-medium'>{GROUP_LABELS[group]}</span>
                <span className='tabular-nums'>
                  <span className='text-2xl font-semibold'>{submitted}</span> of {TARGETS[group]}
                </span>
              </p>
              <div className='mt-2 h-3 overflow-hidden rounded-full bg-muted'>
                <div
                  className={cn('h-full rounded-full', group === 'EXPERT' ? 'bg-experts' : 'bg-seekers')}
                  style={{ width: `${Math.min(100, (submitted / TARGETS[group]) * 100)}%` }}
                />
              </div>
              <p className='mt-2 text-sm text-muted-foreground'>
                {unanswered} {unanswered === 1 ? 'link' : 'links'} not answered yet.{' '}
                {submitted >= TARGETS[group]
                  ? 'Target reached.'
                  : `${TARGETS[group] - submitted} more responses needed.`}
              </p>
            </div>
          ))}
        </div>
      </section>

      {responses.length === 0 ? (
        <section className='rounded-lg bg-muted p-6'>
          <h2 className='text-lg font-semibold'>No responses yet</h2>
          <p className='mt-1 max-w-prose text-muted-foreground'>
            Create links and send one to each participant. Daily counts, participant backgrounds and scores show here
            after the first response.
          </p>
          <Link href='/admin/invites' className={cn(buttonVariants(), 'mt-4')}>
            Create links
          </Link>
        </section>
      ) : (
        <>
          <section>
            <div className='mb-4 flex flex-wrap items-center justify-between gap-2'>
              <h2 className='text-xl font-semibold'>Responses per day</h2>
              <GroupLegend />
            </div>
            <DailyChart days={days} />
          </section>

          <section>
            <h2 className='text-xl font-semibold'>Scores so far</h2>
            {older > 0 && (
              <p className='mt-2 rounded-md bg-warning-surface px-3 py-2 text-sm text-warning'>
                These scores use version {live.version} of the questions only. {older}{' '}
                {older === 1 ? 'response' : 'responses'} to an earlier version can be seen in Results.
              </p>
            )}
            <dl className='mt-4 grid gap-6 sm:grid-cols-2'>
              {byGroup.map(({ group, results }) => (
                <div key={group}>
                  <dt className='text-muted-foreground'>{GROUP_LABELS[group]}, overall mean</dt>
                  <dd className='mt-1'>
                    <span className='text-3xl font-semibold'>{formatMean(results.overall)}</span>{' '}
                    {results.overall !== null && interpret(results.overall, live.content.scale)}
                    <span className='block text-sm text-muted-foreground'>
                      From {results.respondents} {results.respondents === 1 ? 'response' : 'responses'}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
            <div className='mt-8 mb-3 flex flex-wrap items-center justify-between gap-2'>
              <h3 className='font-medium'>Items both groups rated</h3>
              <GroupLegend />
            </div>
            <ComparisonChart rows={comparison} />
            <Link href='/admin/results' className={cn(buttonVariants({ variant: 'outline' }), 'mt-5')}>
              See every item and comment
            </Link>
          </section>

          <section>
            <h2 className='text-xl font-semibold'>Who answered</h2>
            <div className='mt-4 grid gap-10 sm:grid-cols-2'>
              {breakdowns(live.content, responses).map((entry) => (
                <BreakdownChart key={entry.id} data={entry} />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  )
}
