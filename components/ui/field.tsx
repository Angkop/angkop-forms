import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

const base =
  'w-full rounded-md border border-input bg-background px-3 text-base font-normal sm:text-sm placeholder:text-muted-foreground disabled:opacity-60'

export const Input = ({ className, ...props }: ComponentProps<'input'>) => (
  <input className={cn(base, 'h-10', className)} {...props} />
)

export const Textarea = ({ className, ...props }: ComponentProps<'textarea'>) => (
  <textarea className={cn(base, 'field-sizing-content min-h-20 py-2 leading-relaxed', className)} {...props} />
)

export const Select = ({ className, ...props }: ComponentProps<'select'>) => (
  <select className={cn(base, 'h-10 pr-8', className)} {...props} />
)
