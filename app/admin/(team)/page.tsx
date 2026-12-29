import Link from 'next/link'
import { SendIcon } from 'lucide-react'
import { Lodge } from '@/components/brand/lodge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { GROUP_LABELS, GROUPS, TARGETS, TIME_ZONE } from '@/constants/study'
import { requireAdmin } from '@/lib/auth'
import { breakdowns, countByDay } from '@/lib/dashboard'
import { getLiveInstrument } from '@/lib/instruments'
import { prisma } from '@/lib/prisma'
import { getResponses } from '@/lib/responses'
import { formatMean, interpret, score } from '@/lib/scoring'
import { AutoRefresh } from '@/modules/admin/auto-refresh'
import { BreakdownChart, ComparisonChart, GroupLegend } from '@/modules/admin/charts'
import { DailyChart } from '@/modules/admin/daily-chart'
import { PageHeading } from '@/modules/admin/page-heading'

export default async function DashboardPage() {
  await requireAdmin()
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
    <div className='space-y-6'>
      <AutoRefresh />
      <PageHeading title='Dashboard'>
        {latest
          ? `Latest response: ${latest.submittedAt.toLocaleString('en-PH', { timeZone: TIME_ZONE, dateStyle: 'medium', timeStyle: 'short' })}.`
          : 'Responses appear here as people submit them.'}
        {testCount > 0 && ` ${testCount} test ${testCount === 1 ? 'response is' : 'responses are'} not counted.`}
      </PageHeading>

      <section className='grid overflow-hidden rounded-2xl bg-forest text-white md:grid-cols-[1fr_minmax(0,24rem)]'>
        <div className='relative p-6 sm:p-9 md:pb-24'>
          <h2 className='text-4xl leading-[1.08] font-semibold tracking-tight text-balance sm:text-5xl'>
            {responses.length} of {target} people have answered
          </h2>
          <dl className='mt-9 grid max-w-xl gap-7 sm:grid-cols-2'>
            {byGroup.map(({ group, submitted, unanswered }) => (
              <div key={group}>
                <dt className='text-emerald-50/85'>{GROUP_LABELS[group]}</dt>
                <dd>
                  <span className='font-heading text-3xl font-semibold tabular-nums'>{submitted}</span> of{' '}
                  {TARGETS[group]}
                  <div className='mt-2 h-2 overflow-hidden rounded-full bg-white/15'>
                    <div
                      className='h-full rounded-full bg-wood-grain'
                      style={{ width: `${Math.min(100, (submitted / TARGETS[group]) * 100)}%` }}
                    />
                  </div>
                  <p className='mt-2.5 text-sm text-emerald-50/85'>
                    {submitted >= TARGETS[group] ? 'Target reached. ' : `${TARGETS[group] - submitted} more needed. `}
                    {unanswered} {unanswered === 1 ? 'link' : 'links'} still unanswered.
                  </p>
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <Lodge total={target} built={Math.min(target, responses.length)} className='mx-auto max-w-sm self-end pt-4' />
      </section>

      {responses.length === 0 ? (
        <Card>
          <CardContent>
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant='icon'>
                  <SendIcon />
                </EmptyMedia>
                <EmptyTitle>No responses yet</EmptyTitle>
                <EmptyDescription>
                  Create links and send one to each participant. Daily counts, scores and backgrounds show here after
                  the first response.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button asChild>
                  <Link href='/admin/invites'>Create links</Link>
                </Button>
              </EmptyContent>
            </Empty>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className='grid gap-6 lg:grid-cols-[1fr_20rem]'>
            <Card>
              <CardHeader>
                <CardTitle className='text-lg font-semibold'>Responses per day</CardTitle>
                <CardAction>
                  <GroupLegend />
                </CardAction>
              </CardHeader>
              <CardContent>
                <DailyChart days={days} />
              </CardContent>
            </Card>
            <div className='grid gap-6 sm:grid-cols-2 lg:grid-cols-1'>
              {byGroup.map(({ group, results }) => (
                <Card key={group}>
                  <CardHeader>
                    <CardTitle className='text-lg font-semibold'>{GROUP_LABELS[group]}</CardTitle>
                    <CardDescription>
                      Overall mean from {results.respondents} {results.respondents === 1 ? 'response' : 'responses'}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className='mt-auto flex items-baseline gap-3'>
                    <span className='font-heading text-5xl font-semibold'>{formatMean(results.overall)}</span>
                    {results.overall !== null && (
                      <span className='text-base'>{interpret(results.overall, live.content.scale)}</span>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className='text-lg font-semibold'>Scores by criterion</CardTitle>
              <CardDescription>Only the items both groups rated, so the two can be compared.</CardDescription>
              <CardAction>
                <Button asChild variant='outline' size='sm'>
                  <Link href='/admin/results'>See every item</Link>
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent className='space-y-5'>
              {older > 0 && (
                <p className='rounded-lg bg-warning-surface px-4 py-2.5 text-warning'>
                  All scores on this page use version {live.version} of the questions. {older}{' '}
                  {older === 1 ? 'response' : 'responses'} to an earlier version can be seen in Results.
                </p>
              )}
              <GroupLegend />
              <ComparisonChart rows={comparison} />
            </CardContent>
          </Card>

          <h2 className='pt-4 text-2xl font-semibold tracking-tight'>Who answered</h2>
          <div className='grid gap-6 md:grid-cols-2'>
            {breakdowns(live.content, responses).map((entry) => (
              <Card key={entry.id}>
                <CardHeader>
                  <CardTitle className='text-lg font-semibold'>{entry.label}</CardTitle>
                  <CardDescription>
                    {entry.asked} {entry.asked === 1 ? 'person' : 'people'}
                    {entry.isMulti && ', each could choose several'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <BreakdownChart data={entry} />
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
