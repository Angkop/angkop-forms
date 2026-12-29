import { CheckIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

type Props = Omit<React.ComponentProps<'input'>, 'type'> & { type: 'radio' | 'checkbox'; children: React.ReactNode }

/** A whole-row radio button or checkbox, easy to hit with a thumb. */
export const ChoiceRow = ({ type, children, className, ...input }: Props) => (
  <label
    className={cn(
      'group flex min-h-13 cursor-pointer items-center gap-3 rounded-xl border border-input bg-card px-4 py-3 leading-snug transition-colors duration-150 select-none hover:border-primary hover:bg-accent has-checked:border-primary has-checked:bg-accent has-checked:text-accent-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/60',
      className
    )}
  >
    <input type={type} className='peer sr-only' {...input} />
    <span
      aria-hidden='true'
      className={cn(
        'grid size-5 shrink-0 place-items-center border-2 border-input bg-card text-transparent transition-colors duration-150 peer-checked:border-primary peer-checked:bg-primary peer-checked:text-white',
        type === 'radio' ? 'rounded-full' : 'rounded-[5px]'
      )}
    >
      <CheckIcon className='size-3.5 stroke-3' />
    </span>
    {children}
  </label>
)
