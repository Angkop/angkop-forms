'use client'

import { Cell, Pie, PieChart } from 'recharts'
import { ChartContainer, ChartTooltip } from '@/components/ui/chart'
import { RATING_COLORS } from '@/constants/study'
import { formatMean, interpret } from '@/lib/scoring'

type MeanRow = { id: string; label: string; mean: number | null }

/** One bar per row on a 0 to 5 scale, with the mean and its reading written beside it. */
export const MeansChart = ({ rows }: { rows: MeanRow[] }) => (
  <ul className='space-y-4'>
    {rows.map(({ id, label, mean }) => (
      <li key={id} title={`${label}: ${formatMean(mean)} out of 5, ${interpret(mean)}`}>
        <div className='flex items-baseline justify-between gap-4'>
          <span className='text-pretty'>{label}</span>
          <span className='shrink-0 whitespace-nowrap'>
            <span className='font-semibold tabular-nums'>{formatMean(mean)}</span>{' '}
            <span className='text-muted-foreground'>{interpret(mean)}</span>
          </span>
        </div>
        <div className='mt-1.5 h-3 rounded-r-sm bg-muted' aria-hidden='true'>
          <div className='h-full rounded-r-sm bg-primary' style={{ width: `${((mean ?? 0) / 5) * 100}%` }} />
        </div>
      </li>
    ))}
  </ul>
)

/** How the ratings split from 1 to 5. The list beside the pie carries the exact counts. */
export const RatingsPie = ({ counts, scale }: { counts: number[]; scale: string[] }) => {
  const total = counts.reduce((sum, count) => sum + count, 0)
  const share = (count: number) => `${total ? Math.round((count / total) * 100) : 0}%`
  const slices = counts.map((count, index) => ({ name: `${index + 1} ${scale[index]}`, count }))
  return (
    <div className='flex flex-wrap items-center justify-center gap-x-8 gap-y-4'>
      <ChartContainer config={{}} className='aspect-square h-52' aria-hidden='true'>
        <PieChart>
          <ChartTooltip
            content={({ active, payload }) =>
              active && payload?.[0] ? (
                <p className='rounded-lg border bg-popover px-3 py-2 text-sm shadow-md'>
                  {payload[0].name}: {payload[0].value} ({share(Number(payload[0].value))})
                </p>
              ) : null
            }
          />
          <Pie
            data={slices}
            dataKey='count'
            nameKey='name'
            outerRadius='100%'
            startAngle={90}
            endAngle={-270}
            stroke='var(--card)'
            strokeWidth={2}
            isAnimationActive={false}
          >
            {slices.map(({ name }, index) => (
              <Cell key={name} fill={RATING_COLORS[index]} />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>
      <ul className='space-y-2'>
        {slices
          .map(({ name, count }, index) => (
            <li key={name} className='grid grid-cols-[auto_7rem_3rem_3rem] items-center gap-2'>
              <span className='size-3 rounded-sm' style={{ background: RATING_COLORS[index] }} />
              {name}
              <span className='text-right font-semibold tabular-nums'>{share(count)}</span>
              <span className='text-muted-foreground tabular-nums'>({count})</span>
            </li>
          ))
          .toReversed()}
      </ul>
    </div>
  )
}
