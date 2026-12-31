import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { isAnswered, isTyped, MAX_SHORT_TEXT, type ProfileField as Field } from '@/lib/instrument-schema'
import { ChoiceRow } from './choice-row'
import { RequiredMark } from './required-mark'

type Props = { field: Field; value: string | string[] | undefined; onChange: (value: string | string[]) => void }

const heading = 'text-lg font-medium sm:text-xl'

export const ProfileField = ({ field, value, onChange }: Props) => {
  const id = `field-${field.id}`
  const [hasLeft, setHasLeft] = useState(false)

  if (isTyped(field)) {
    const text = typeof value === 'string' ? value : ''
    const isEmail = field.type === 'email'
    // Waits until the person leaves the box, so it never complains about a half-typed address.
    const isInvalid = isEmail && hasLeft && text.trim() !== '' && !isAnswered(field, text)
    return (
      <div>
        <label htmlFor={id} className={heading}>
          {field.label}
          <RequiredMark />
        </label>
        <Input
          id={id}
          type={isEmail ? 'email' : 'text'}
          autoComplete={isEmail ? 'email' : field.type === 'name' ? 'name' : undefined}
          placeholder={isEmail ? 'name@example.com' : undefined}
          className='mt-4 h-13 scroll-mt-32 rounded-xl px-4 md:text-base'
          maxLength={MAX_SHORT_TEXT}
          value={text}
          aria-invalid={isInvalid}
          aria-describedby={isInvalid ? `${id}-problem` : undefined}
          onBlur={() => setHasLeft(true)}
          onChange={(event) => onChange(event.target.value)}
        />
        {isInvalid && (
          <p id={`${id}-problem`} role='alert' className='mt-2 text-sm text-destructive'>
            Enter a full email address, like name@example.com.
          </p>
        )}
      </div>
    )
  }

  const chosen = Array.isArray(value) ? value : value ? [value] : []
  const toggle = (option: string) => {
    if (field.type === 'single') return onChange(option)
    onChange(chosen.includes(option) ? chosen.filter((entry) => entry !== option) : [...chosen, option])
  }
  return (
    <fieldset id={id} tabIndex={-1} className='scroll-mt-28 outline-none'>
      <legend className={heading}>
        {field.label}
        <RequiredMark />
      </legend>
      {field.type === 'multi' && <p className='mt-1 text-muted-foreground'>Choose all that apply.</p>}
      <div className='mt-4 grid gap-2 sm:grid-cols-2'>
        {field.options.map((option) => (
          <ChoiceRow
            key={option}
            type={field.type === 'single' ? 'radio' : 'checkbox'}
            name={field.id}
            checked={chosen.includes(option)}
            onChange={() => toggle(option)}
          >
            {option}
          </ChoiceRow>
        ))}
      </div>
    </fieldset>
  )
}
