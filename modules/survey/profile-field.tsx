import { Input } from '@/components/ui/field'
import { MAX_SHORT_TEXT, type ProfileField as Field } from '@/lib/instrument-schema'

type Props = { field: Field; value: string | string[] | undefined; onChange: (value: string | string[]) => void }

export const ProfileField = ({ field, value, onChange }: Props) => {
  const id = `field-${field.id}`
  if (field.type === 'text') {
    return (
      <div>
        <label htmlFor={id} className='text-lg font-medium'>
          {field.label}
        </label>
        <Input
          id={id}
          className='mt-3 h-12 scroll-mt-32 sm:text-base'
          maxLength={MAX_SHORT_TEXT}
          value={typeof value === 'string' ? value : ''}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    )
  }

  const chosen = Array.isArray(value) ? value : value ? [value] : []
  const toggle = (option: string) => {
    if (field.type === 'single') return onChange(option)
    onChange(chosen.includes(option) ? chosen.filter((entry) => entry !== option) : [...chosen, option])
  }
  return (
    <fieldset id={id} tabIndex={-1} className='scroll-mt-24 outline-none'>
      <legend className='text-lg font-medium'>{field.label}</legend>
      {field.type === 'multi' && <p className='text-sm text-muted-foreground'>Choose all that apply.</p>}
      <div className='mt-3 grid gap-2 sm:grid-cols-2'>
        {field.options.map((option) => (
          <label
            key={option}
            className='flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-input px-4 py-2 hover:bg-accent has-checked:border-primary has-checked:bg-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary'
          >
            <input
              type={field.type === 'single' ? 'radio' : 'checkbox'}
              className='size-4 shrink-0 accent-primary outline-none'
              name={field.id}
              checked={chosen.includes(option)}
              onChange={() => toggle(option)}
            />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
