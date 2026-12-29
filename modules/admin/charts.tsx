import { GROUP_LABELS, GROUPS } from '@/constants/study'
import type { Breakdown } from '@/lib/dashboard'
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

export const BreakdownChart = ({ data }: { data: Breakdown }) => {
  const peak = Math.max(1, ...data.choices.map((choice) => choice.count))
  return (
    <dl className='grid grid-cols-[minmax(6rem,auto)_1fr] items-center gap-x-3 gap-y-2.5 text-sm'>
      {data.choices.map((choice) => (
        <div key={choice.label} className='contents'>
          <dt>{choice.label}</dt>
          <dd className='flex items-center gap-2 tabular-nums'>
            <span
              className='h-4 rounded-r-md bg-wood'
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
            <span className='relative mx-2 block h-6'>
              <span className='absolute inset-x-0 top-1/2 h-px bg-border' />
              {GROUPS.map((group) => {
                const mean = row[group]
                if (mean === null) return null
                return (
                  <span
                    key={group}
                    title={`${GROUP_LABELS[group]}: ${formatMean(mean)}`}
                    className={cn(
                      'absolute size-3 -translate-1/2 ring-2 ring-card',
                      FILL[group],
                      group === 'EXPERT' ? 'top-[70%] rotate-45' : 'top-[30%] rounded-full'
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
