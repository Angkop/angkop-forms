import { GROUP_LABELS, GROUPS } from '@/constants/study'
import type { Breakdown, Day } from '@/lib/dashboard'
import type { RespondentGroup } from '@/lib/instrument-schema'
import { formatMean } from '@/lib/scoring'
import { cn } from '@/lib/utils'

const FILL: Record<RespondentGroup, string> = { JOB_SEEKER: 'bg-seekers', EXPERT: 'bg-experts' }

export const GroupLegend = () => (
  <ul className='flex gap-4 text-sm text-muted-foreground'>
    {GROUPS.map((group) => (
      <li key={group} className='flex items-center gap-1.5'>
        <span className={cn('size-2.5', FILL[group], group === 'EXPERT' ? 'rotate-45' : 'rounded-full')} />
        {GROUP_LABELS[group]}
      </li>
    ))}
  </ul>
)

const shortDate = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', timeZone: 'UTC' })

export const DailyChart = ({ days }: { days: Day[] }) => {
  const peak = Math.max(1, ...days.map((day) => day.JOB_SEEKER + day.EXPERT))
  // With many days, only some dates are written out. The hover text always has them.
  const every = Math.ceil(days.length / 7)
  return (
    <ol className='flex h-52 items-stretch gap-1'>
      {days.map((day, index) => {
        const total = day.JOB_SEEKER + day.EXPERT
        const detail = `${shortDate(day.date)}: ${day.JOB_SEEKER} job seekers, ${day.EXPERT} experts`
        return (
          <li key={day.date} tabIndex={0} aria-label={detail} className='group relative flex max-w-16 flex-1 flex-col'>
            <div className='flex flex-1 flex-col items-center justify-end gap-0.5 border-b group-hover:bg-muted'>
              {total > 0 && <span className='text-xs font-medium tabular-nums'>{total}</span>}
              {(['EXPERT', 'JOB_SEEKER'] as const).map(
                (group) =>
                  day[group] > 0 && (
                    <span
                      key={group}
                      className={cn('w-full max-w-6 first-of-type:rounded-t-sm', FILL[group])}
                      style={{ height: `${(day[group] / peak) * 80}%` }}
                    />
                  )
              )}
            </div>
            <span className='h-5 pt-1 text-center text-2xs whitespace-nowrap text-muted-foreground'>
              {(days.length - 1 - index) % every === 0 && shortDate(day.date)}
            </span>
            <span
              aria-hidden='true'
              className={cn(
                'pointer-events-none absolute top-0 z-10 hidden rounded-md bg-foreground px-2 py-1 text-xs whitespace-nowrap text-white group-hover:block group-focus:block',
                index < days.length / 2 ? 'left-0' : 'right-0'
              )}
            >
              {detail}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

export const BreakdownChart = ({ data }: { data: Breakdown }) => {
  const peak = Math.max(1, ...data.choices.map((choice) => choice.count))
  return (
    <section>
      <h3 className='font-medium'>{data.label}</h3>
      <p className='text-sm text-muted-foreground'>
        {data.asked} {data.asked === 1 ? 'person' : 'people'}
        {data.isMulti && ', each could choose several'}
      </p>
      <dl className='mt-3 grid grid-cols-[minmax(6rem,auto)_1fr] items-center gap-x-3 gap-y-1.5 text-sm'>
        {data.choices.map((choice) => (
          <div key={choice.label} className='contents'>
            <dt>{choice.label}</dt>
            <dd className='flex items-center gap-2 tabular-nums'>
              <span
                className='h-3 rounded-r-sm bg-foreground/60'
                style={{ width: `${(choice.count / peak) * 70}%`, minWidth: choice.count ? 2 : 0 }}
              />
              {choice.count}
              {choice.count > 0 && (
                <span className='text-muted-foreground'>{Math.round((choice.count / data.asked) * 100)}%</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export type ComparisonRow = { name: string } & Record<RespondentGroup, number | null>

/** Each criterion on the 1 to 5 scale, with one mark per group and the exact means beside it. */
export const ComparisonChart = ({ rows }: { rows: ComparisonRow[] }) => (
  <table className='w-full text-sm'>
    <thead className='text-left text-muted-foreground'>
      <tr>
        <th className='pb-2 font-normal'>Criterion</th>
        <th className='hidden w-1/2 pb-2 font-normal sm:table-cell' aria-hidden='true'>
          <span className='mx-2 flex justify-between tabular-nums'>
            {[1, 2, 3, 4, 5].map((point) => (
              <span key={point} className='w-0 text-center'>
                <span className='-ml-1'>{point}</span>
              </span>
            ))}
          </span>
        </th>
        {GROUPS.map((group) => (
          <th key={group} className='pb-2 pl-3 text-right font-normal'>
            {GROUP_LABELS[group]}
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {rows.map((row) => (
        <tr key={row.name} className='border-t'>
          <th className='py-2.5 pr-3 text-left font-medium'>{row.name}</th>
          <td className='hidden sm:table-cell' aria-hidden='true'>
            <span className='relative mx-2 block h-5'>
              <span className='absolute inset-x-0 top-1/2 h-px bg-border' />
              {GROUPS.map((group) => {
                const mean = row[group]
                if (mean === null) return null
                return (
                  <span
                    key={group}
                    title={`${GROUP_LABELS[group]}: ${formatMean(mean)}`}
                    className={cn(
                      'absolute top-1/2 size-3 -translate-1/2 ring-2 ring-background',
                      FILL[group],
                      group === 'EXPERT' ? 'rotate-45' : 'rounded-full'
                    )}
                    style={{ left: `${((mean - 1) / 4) * 100}%` }}
                  />
                )
              })}
            </span>
          </td>
          {GROUPS.map((group) => (
            <td key={group} className='pl-3 text-right tabular-nums'>
              {formatMean(row[group])}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
)
