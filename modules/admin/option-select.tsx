'use client'

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

type Props<T extends string> = {
  label: string
  value: T
  options: Record<T, string>
  onChange: (value: T) => void
  className?: string
}

export const OptionSelect = <T extends string>({ label, value, options, onChange, className }: Props<T>) => (
  <Select value={value} onValueChange={(next) => onChange(next as T)}>
    <SelectTrigger aria-label={label} className={className}>
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      {Object.entries<string>(options).map(([key, text]) => (
        <SelectItem key={key} value={key}>
          {text}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
)
