'use client'

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { GROUP_LABELS } from '@/constants/study'
import type { Day } from '@/lib/dashboard'

const config = {
  JOB_SEEKER: { label: GROUP_LABELS.JOB_SEEKER, color: 'var(--seekers)' },
  EXPERT: { label: GROUP_LABELS.EXPERT, color: 'var(--experts)' }
} satisfies ChartConfig

const shortDate = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', timeZone: 'UTC' })

export const DailyChart = ({ days }: { days: Day[] }) => (
  <>
    <ChartContainer config={config} className='aspect-auto h-60 w-full' aria-hidden='true'>
      <BarChart data={days} margin={{ left: -24, right: 4, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey='date'
          tickFormatter={shortDate}
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          minTickGap={24}
        />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} tickMargin={8} />
        <ChartTooltip
          content={<ChartTooltipContent labelFormatter={(_, payload) => shortDate(payload[0]?.payload.date)} />}
        />
        {(['JOB_SEEKER', 'EXPERT'] as const).map((group) => (
          <Bar
            key={group}
            dataKey={group}
            stackId='day'
            fill={`var(--color-${group})`}
            stroke='var(--card)'
            strokeWidth={2}
            radius={4}
            maxBarSize={36}
            isAnimationActive={false}
          />
        ))}
      </BarChart>
    </ChartContainer>
    <table className='sr-only'>
      <caption>Responses per day</caption>
      <thead>
        <tr>
          <th>Day</th>
          <th>{GROUP_LABELS.JOB_SEEKER}</th>
          <th>{GROUP_LABELS.EXPERT}</th>
        </tr>
      </thead>
      <tbody>
        {days.map((day) => (
          <tr key={day.date}>
            <th>{shortDate(day.date)}</th>
            <td>{day.JOB_SEEKER}</td>
            <td>{day.EXPERT}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </>
)
