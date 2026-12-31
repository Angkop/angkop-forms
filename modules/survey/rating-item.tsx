import { CheckIcon } from 'lucide-react'
import { motion } from 'motion/react'
import { useRef } from 'react'
import type { RatingItem as Item } from '@/lib/instrument-schema'
import { cn } from '@/lib/utils'
import { RequiredMark } from './required-mark'

type Props = {
  item: Item
  scale: string[]
  value: number | undefined
  /** `byPointer` is false for the keyboard, where moving through the choices also selects them. */
  onChange: (value: number, byPointer: boolean) => void
}

/** One statement and its five choices. Every choice shows its label, so nobody has to remember
    which end of the scale is the best. */
export const RatingItem = ({ item, scale, value, onChange }: Props) => {
  const byPointer = useRef(false)
  return (
    <fieldset
      id={`item-${item.code}`}
      tabIndex={-1}
      className='scroll-mt-28 outline-none'
      onPointerDown={() => (byPointer.current = true)}
      onKeyDown={() => (byPointer.current = false)}
    >
      <legend className='flex w-full items-start justify-between gap-4 text-lg leading-snug font-medium text-pretty sm:text-xl sm:leading-snug'>
        <span>
          {item.statement}
          <RequiredMark />
        </span>
        <CheckIcon
          aria-hidden='true'
          className={cn(
            'mt-0.5 size-6 shrink-0 rounded-full bg-accent p-1 text-primary transition duration-200',
            value ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
          )}
        />
      </legend>
      <div className='mt-4 grid grid-cols-5 gap-1.5 sm:gap-2'>
        {scale.map((label, index) => {
          const isChosen = value === index + 1
          return (
            <label
              key={index}
              className={cn(
                'relative flex min-h-20 cursor-pointer flex-col items-center gap-1 rounded-xl border border-input bg-card px-0.5 py-3 text-center transition-colors duration-200 select-none has-focus-visible:ring-3 has-focus-visible:ring-ring/60 active:scale-[0.97] sm:min-h-24 sm:py-4',
                isChosen ? 'border-primary text-white' : 'hover:border-primary hover:bg-accent'
              )}
            >
              <input
                type='radio'
                className='sr-only'
                name={item.code}
                value={index + 1}
                checked={isChosen}
                onChange={() => onChange(index + 1, byPointer.current)}
              />
              {isChosen && (
                <motion.span
                  layoutId={`choice-${item.code}`}
                  className='absolute -inset-px rounded-xl bg-primary'
                  transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                />
              )}
              <span className='relative font-heading text-2xl leading-7 font-semibold tabular-nums'>{index + 1}</span>
              <span className='relative text-2xs text-balance sm:px-2 sm:text-xs'>{label}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
