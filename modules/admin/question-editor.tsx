'use client'

import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { useEffect, useState, useTransition } from 'react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input, Select, Textarea } from '@/components/ui/field'
import { ISO_25010_2011 } from '@/constants/instrument'
import {
  allItems,
  findProblems,
  forGroup,
  type Audience,
  type Criterion,
  type InstrumentContent,
  type ProfileField,
  type RatingItem
} from '@/lib/instrument-schema'
import { discardDraft, publishDraft, saveDraft, type DraftRef } from './question-actions'

type Props = { initial: InstrumentContent; initialDraft: DraftRef; liveVersion: number; answered: number }

const newId = () => `x${crypto.randomUUID().replaceAll('-', '').slice(0, 16)}`

/** The next free code in a criterion: FS1, FS2 → FS3. */
function nextCode(criterion: Criterion, content: InstrumentContent) {
  const initials = criterion.name.split(/\s+/).map((word) => word[0] ?? '')
  const fallback = (initials.length > 1 ? initials.join('') : criterion.name.slice(0, 2)).toUpperCase()
  const prefix = criterion.items[0]?.code.match(/^[A-Z]+/)?.[0] ?? (fallback.replace(/[^A-Z]/g, '') || 'Q')
  const used = new Set(allItems(content).map((item) => item.code))
  let number = 1
  while (used.has(`${prefix}${number}`)) number += 1
  return `${prefix}${number}`
}

export const QuestionEditor = ({ initial, initialDraft, liveVersion, answered }: Props) => {
  const [content, setContent] = useState(initial)
  const [saved, setSaved] = useState(initial)
  const [draft, setDraft] = useState(initialDraft)
  const [message, setMessage] = useState<string | null>(null)
  const [isPending, start] = useTransition()

  const isDirty = content !== saved
  const problems = findProblems(content)
  const set = (change: Partial<InstrumentContent>) => setContent((current) => ({ ...current, ...change }))

  useEffect(() => {
    if (!isDirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [isDirty])

  const save = async (): Promise<DraftRef> => {
    if (!isDirty) return draft
    const result = await saveDraft(content, draft)
    if (!result.ok) {
      setMessage(result.message)
      return null
    }
    setSaved(content)
    setDraft(result.draft)
    return result.draft
  }

  const run = (action: () => Promise<void>) =>
    start(async () => {
      setMessage(null)
      try {
        await action()
      } catch {
        setMessage('That did not go through. Your edits are still on this page. Check your connection and try again.')
      }
    })

  const publish = () => {
    const warning = answered
      ? `${answered} real ${answered === 1 ? 'person has' : 'people have'} already answered version ${liveVersion}. Their answers will not be combined with answers to version ${liveVersion + 1}. Publish anyway?`
      : `Publish as version ${liveVersion + 1}? Everyone who opens a link from now on will see it.`
    if (!window.confirm(warning)) return
    run(async () => {
      const ref = await save()
      if (ref) setMessage(await publishDraft(ref))
    })
  }

  return (
    <div className='space-y-12'>
      <div>
        <h1 className='text-3xl font-semibold tracking-tight'>Questions</h1>
        <p className='mt-2 max-w-prose text-muted-foreground'>
          Respondents see version {liveVersion}. Your edits stay in a draft until you publish them. Job seekers rate{' '}
          {allItems(forGroup(content, 'JOB_SEEKER')).length} items and experts rate{' '}
          {allItems(forGroup(content, 'EXPERT')).length}.
        </p>
        {answered > 0 && (
          <p className='mt-4 max-w-prose rounded-md bg-warning-surface px-3 py-2 text-sm text-warning'>
            {answered} real {answered === 1 ? 'response has' : 'responses have'} come in for this version. Publishing
            changes now splits your results across two versions.
          </p>
        )}
      </div>

      <Section title='Introduction and consent'>
        <Labelled label='Survey title'>
          <Input value={content.title} maxLength={300} onChange={(event) => set({ title: event.target.value })} />
        </Labelled>
        <Labelled label='Welcome message'>
          <Textarea
            value={content.welcome}
            maxLength={2000}
            onChange={(event) => set({ welcome: event.target.value })}
          />
        </Labelled>
        <Labelled label='Consent text'>
          <Textarea
            value={content.consent}
            maxLength={5000}
            onChange={(event) => set({ consent: event.target.value })}
          />
        </Labelled>
        <div className='grid gap-4 sm:grid-cols-3'>
          <Labelled label='Team contact'>
            <Input
              value={content.contact}
              maxLength={300}
              placeholder='Email or phone number'
              onChange={(event) => set({ contact: event.target.value })}
            />
          </Labelled>
          <Labelled label='Responses kept until'>
            <Input
              value={content.retainUntil}
              maxLength={300}
              placeholder='June 30, 2027'
              onChange={(event) => set({ retainUntil: event.target.value })}
            />
          </Labelled>
          <Labelled label='Link to Angkop'>
            <Input
              type='url'
              value={content.appUrl}
              maxLength={300}
              placeholder='https://'
              onChange={(event) => set({ appUrl: event.target.value })}
            />
          </Labelled>
        </div>
      </Section>

      <Section title='Tasks before rating'>
        <List
          entries={content.tasks}
          onChange={(tasks) => set({ tasks })}
          name='task'
          add={(): InstrumentContent['tasks'][number] => ({ id: newId(), text: '', audience: 'BOTH' })}
          render={(task, update) => (
            <div className='flex flex-wrap gap-2'>
              <Input
                aria-label='Task'
                className='min-w-56 flex-1'
                value={task.text}
                maxLength={300}
                onChange={(event) => update({ text: event.target.value })}
              />
              <AudienceSelect value={task.audience} onChange={(audience) => update({ audience })} />
            </div>
          )}
        />
      </Section>

      <Section title='Background questions'>
        <List
          entries={content.profile}
          onChange={(profile) => set({ profile })}
          name='background question'
          add={(): ProfileField => ({ id: newId(), label: '', type: 'single', options: [], audience: 'BOTH' })}
          render={(field, update) => (
            <div className='space-y-2'>
              <div className='flex flex-wrap gap-2'>
                <Input
                  aria-label='Question'
                  className='min-w-56 flex-1'
                  value={field.label}
                  maxLength={300}
                  onChange={(event) => update({ label: event.target.value })}
                />
                <Select
                  aria-label='Answer type'
                  className='w-44'
                  value={field.type}
                  onChange={(event) => update({ type: event.target.value as ProfileField['type'] })}
                >
                  <option value='single'>Choose one</option>
                  <option value='multi'>Choose several</option>
                  <option value='text'>Short text</option>
                </Select>
                <AudienceSelect value={field.audience} onChange={(audience) => update({ audience })} />
              </div>
              {field.type !== 'text' && (
                <Labelled label='Choices, one per line'>
                  <Textarea
                    value={field.options.join('\n')}
                    onChange={(event) =>
                      update({ options: event.target.value === '' ? [] : event.target.value.split('\n').slice(0, 30) })
                    }
                  />
                </Labelled>
              )}
            </div>
          )}
        />
      </Section>

      <Section title='Rating scale'>
        <div className='grid gap-3 sm:grid-cols-5'>
          {content.scale.map((label, index) => (
            <Labelled key={index} label={String(index + 1)}>
              <Input
                value={label}
                maxLength={300}
                onChange={(event) =>
                  set({ scale: content.scale.map((entry, at) => (at === index ? event.target.value : entry)) })
                }
              />
            </Labelled>
          ))}
        </div>
      </Section>

      <Section
        title='Rating items'
        note='Each criterion is one screen of the survey. The seeded items cover the sub-characteristics of ISO/IEC 25010:2011; the wording is the team’s own.'
      >
        <datalist id='criterion-names'>
          {Object.keys(ISO_25010_2011).map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        <List
          entries={content.criteria}
          onChange={(criteria) => set({ criteria })}
          name='criterion'
          add={(): Criterion => ({ id: newId(), name: '', items: [] })}
          render={(criterion, update) => (
            <div>
              <Input
                aria-label='Criterion name'
                list='criterion-names'
                className='text-base font-semibold sm:text-base'
                placeholder='Criterion name'
                value={criterion.name}
                maxLength={300}
                onChange={(event) => update({ name: event.target.value })}
              />
              <datalist id={`subs-${criterion.id}`}>
                {(ISO_25010_2011[criterion.name] ?? Object.values(ISO_25010_2011).flat()).map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
              <div className='mt-3 border-l-2 pl-3 sm:pl-5'>
                <List
                  entries={criterion.items}
                  onChange={(items) => update({ items })}
                  name='item'
                  add={(): RatingItem => ({
                    id: newId(),
                    code: nextCode(criterion, content),
                    subCharacteristic: '',
                    statement: '',
                    audience: 'BOTH'
                  })}
                  render={(item, updateItem) => (
                    <div className='space-y-2'>
                      <div className='flex flex-wrap gap-2'>
                        <Input
                          aria-label='Item code'
                          className='w-20'
                          value={item.code}
                          maxLength={10}
                          onChange={(event) => updateItem({ code: event.target.value.toUpperCase() })}
                        />
                        <Input
                          aria-label='Sub-characteristic'
                          placeholder='Sub-characteristic'
                          list={`subs-${criterion.id}`}
                          className='min-w-48 flex-1'
                          value={item.subCharacteristic}
                          maxLength={300}
                          onChange={(event) => updateItem({ subCharacteristic: event.target.value })}
                        />
                        <AudienceSelect value={item.audience} onChange={(audience) => updateItem({ audience })} />
                      </div>
                      <Textarea
                        aria-label='Statement'
                        placeholder='Statement to agree or disagree with'
                        className='min-h-10'
                        value={item.statement}
                        maxLength={500}
                        onChange={(event) => updateItem({ statement: event.target.value })}
                      />
                    </div>
                  )}
                />
              </div>
            </div>
          )}
        />
      </Section>

      <Section title='Comment questions' note='Always optional for the respondent.'>
        <List
          entries={content.openQuestions}
          onChange={(openQuestions) => set({ openQuestions })}
          name='comment question'
          add={() => ({ id: newId(), label: '' })}
          render={(question, update) => (
            <Input
              aria-label='Comment question'
              value={question.label}
              maxLength={300}
              onChange={(event) => update({ label: event.target.value })}
            />
          )}
        />
      </Section>

      <div className='sticky bottom-0 -mx-4 space-y-3 border-t bg-background px-4 py-4 sm:-mx-6 sm:px-6'>
        <p role='alert' className='text-sm text-destructive empty:hidden'>
          {message}
        </p>
        {problems.length > 0 && (
          <details className='text-sm text-warning'>
            <summary>
              {problems.length} {problems.length === 1 ? 'thing' : 'things'} to fix before publishing
            </summary>
            <ul className='mt-1 max-h-40 list-disc overflow-y-auto pl-5'>
              {problems.map((problem, index) => (
                <li key={index}>{problem}</li>
              ))}
            </ul>
          </details>
        )}
        <div className='flex flex-wrap items-center gap-2'>
          <Button disabled={isPending || problems.length > 0 || (!isDirty && !draft)} onClick={publish}>
            Publish version {liveVersion + 1}
          </Button>
          <Button
            variant='outline'
            disabled={isPending || !isDirty}
            onClick={() => run(async () => void (await save()))}
          >
            Save draft
          </Button>
          <span className='text-sm text-muted-foreground'>
            {isPending ? 'Working…' : isDirty ? 'Unsaved edits' : draft ? 'Draft saved' : 'No changes'}
          </span>
          <span className='flex flex-wrap gap-2 sm:ml-auto'>
            {(['JOB_SEEKER', 'EXPERT'] as const).map((group) => (
              <a
                key={group}
                href={`/admin/preview?group=${group}`}
                target='_blank'
                className={buttonVariants({ variant: 'ghost', size: 'sm' })}
              >
                Preview as {group === 'EXPERT' ? 'expert' : 'job seeker'}
              </a>
            ))}
            {draft && (
              <Button
                variant='destructive'
                size='sm'
                disabled={isPending}
                onClick={() => {
                  if (window.confirm(`Discard this draft and go back to version ${liveVersion}?`)) {
                    run(() => discardDraft(draft))
                  }
                }}
              >
                Discard draft
              </Button>
            )}
          </span>
        </div>
        {isDirty && <p className='text-xs text-muted-foreground'>Preview shows the last saved draft.</p>}
      </div>
    </div>
  )
}

const Section = ({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) => (
  <section>
    <h2 className='text-xl font-semibold'>{title}</h2>
    {note && <p className='mt-1 max-w-prose text-sm text-muted-foreground'>{note}</p>}
    <div className='mt-4 space-y-4'>{children}</div>
  </section>
)

const Labelled = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className='block space-y-1.5 text-sm font-medium'>
    <span>{label}</span>
    {children}
  </label>
)

const AudienceSelect = ({ value, onChange }: { value: Audience; onChange: (value: Audience) => void }) => (
  <Select
    aria-label='Who is asked'
    className='w-44'
    value={value}
    onChange={(event) => onChange(event.target.value as Audience)}
  >
    <option value='BOTH'>Everyone</option>
    <option value='JOB_SEEKER'>Job seekers only</option>
    <option value='EXPERT'>Experts only</option>
  </Select>
)

type ListProps<T extends { id: string }> = {
  entries: T[]
  onChange: (entries: T[]) => void
  /** What one entry is called, as in "Add task". */
  name: string
  add: () => T
  render: (entry: T, update: (change: Partial<T>) => void) => React.ReactNode
}

/** Entries that can be added, edited, moved and removed. */
const List = <T extends { id: string }>({ entries, onChange, name, add, render }: ListProps<T>) => {
  const move = (from: number, to: number) => {
    const next = [...entries]
    next.splice(to, 0, ...next.splice(from, 1))
    onChange(next)
  }
  return (
    <div className='space-y-3'>
      <ul className='space-y-4'>
        {entries.map((entry, index) => (
          <li key={entry.id} className='flex flex-col gap-1 sm:flex-row sm:gap-2'>
            <div className='min-w-0 flex-1'>
              {render(entry, (change) =>
                onChange(
                  entries.map((candidate) => (candidate.id === entry.id ? { ...candidate, ...change } : candidate))
                )
              )}
            </div>
            <div className='flex h-10 items-center'>
              <Button
                variant='ghost'
                size='icon'
                aria-label={`Move ${name} ${index + 1} up`}
                disabled={index === 0}
                onClick={() => move(index, index - 1)}
              >
                <ArrowUp />
              </Button>
              <Button
                variant='ghost'
                size='icon'
                aria-label={`Move ${name} ${index + 1} down`}
                disabled={index === entries.length - 1}
                onClick={() => move(index, index + 1)}
              >
                <ArrowDown />
              </Button>
              <Button
                variant='destructive'
                size='icon'
                aria-label={`Remove ${name} ${index + 1}`}
                onClick={() => {
                  if (window.confirm(`Remove this ${name}?`)) onChange(entries.filter((_, at) => at !== index))
                }}
              >
                <Trash2 />
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <Button variant='outline' size='sm' onClick={() => onChange([...entries, add()])}>
        Add {name}
      </Button>
    </div>
  )
}
