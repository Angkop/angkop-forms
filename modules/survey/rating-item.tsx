import type { RatingItem as Item } from '@/lib/instrument-schema'

type Props = { item: Item; scale: string[]; value: number | undefined; onChange: (value: number) => void }

/** One statement and its five choices. Every choice shows its label, so nobody has to remember
    which end of the scale means "agree". */
export const RatingItem = ({ item, scale, value, onChange }: Props) => (
  <fieldset id={`item-${item.code}`} tabIndex={-1} className='scroll-mt-24 outline-none'>
    <legend className='text-lg leading-snug font-medium text-pretty'>{item.statement}</legend>
    <div className='mt-3 grid grid-cols-5 overflow-hidden rounded-lg border border-input'>
      {scale.map((label, index) => (
        <label
          key={index}
          className='flex min-h-18 cursor-pointer flex-col items-center gap-1 border-l border-input px-0.5 py-2.5 text-center transition-colors first:border-l-0 hover:bg-accent has-checked:bg-primary has-checked:text-white has-focus-visible:outline-2 has-focus-visible:-outline-offset-4 has-focus-visible:outline-foreground has-checked:has-focus-visible:outline-white'
        >
          <input
            type='radio'
            className='sr-only'
            name={item.code}
            value={index + 1}
            checked={value === index + 1}
            onChange={() => onChange(index + 1)}
          />
          <span className='text-lg leading-6 font-semibold tabular-nums'>{index + 1}</span>
          <span className='text-2xs text-balance sm:text-xs'>{label}</span>
        </label>
      ))}
    </div>
  </fieldset>
)
