import { cn } from '@/lib/utils'

/** One hue from light to dark for 1 to 5. */
const SHADES = ['bg-emerald-200', 'bg-emerald-400', 'bg-emerald-600', 'bg-emerald-800', 'bg-emerald-950']

export const SpreadLegend = ({ scale }: { scale: string[] }) => (
  <ul className='flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground'>
    {scale.map((label, index) => (
      <li key={index} className='flex items-center gap-1.5'>
        <span className={cn('size-3 rounded-sm', SHADES[index])} />
        {index + 1} {label}
      </li>
    ))}
  </ul>
)

export const RatingSpread = ({ counts, scale }: { counts: number[]; scale: string[] }) => {
  const detail = counts.map((count, index) => `${scale[index]}: ${count}`).join(', ')
  return (
    <div role='img' aria-label={detail} title={detail} className='flex h-4 gap-0.5 overflow-hidden rounded-sm'>
      {counts.map(
        (count, index) => count > 0 && <span key={index} className={SHADES[index]} style={{ flexGrow: count }} />
      )}
    </div>
  )
}
