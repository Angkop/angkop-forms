'use client'

import { ArrowDownIcon, ArrowUpIcon, EyeIcon, GripVerticalIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { Reorder, useDragControls } from 'motion/react'
import { useEffect, useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { ISO_25010_2011 } from '@/constants/instrument'
import {
  allItems,
  findProblems,
  forGroup,
  isTyped,
  type Audience,
  type Criterion,
  type InstrumentContent,
  type ProfileField,
  type RatingItem
} from '@/lib/instrument-schema'
import { cn } from '@/lib/utils'
import { ConfirmButton } from './confirm-button'
import { OptionSelect } from './option-select'
import { PageHeading } from './page-heading'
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
      toast.error(result.message)
      return null
    }
    setSaved(content)
    setDraft(result.draft)
    return result.draft
  }

  const run = (action: () => Promise<void>) =>
    start(async () => {
      try {
        await action()
      } catch {
        toast.error('That did not go through. Your edits are still on this page. Check your connection and try again.')
      }
    })

  const publish = () =>
    run(async () => {
      const ref = await save()
      if (!ref) return
      const problem = await publishDraft(ref)
      if (problem) toast.error(problem)
      else toast.success(`Version ${liveVersion + 1} is live`)
    })

  return (
    <div className='space-y-6'>
      <PageHeading
        title='Questions'
        actions={
          <div className='flex flex-wrap gap-2'>
            {(['JOB_SEEKER', 'EXPERT'] as const).map((group) => (
              <Button key={group} asChild variant='outline'>
                <a href={`/admin/preview?group=${group}`} target='_blank'>
                  <EyeIcon />
                  Preview as {group === 'EXPERT' ? 'expert' : 'job seeker'}
                </a>
              </Button>
            ))}
          </div>
        }
      >
        Respondents see version {liveVersion}. Your edits stay in a draft until you publish them.
      </PageHeading>
      {answered > 0 && (
        <p className='rounded-lg bg-warning-surface px-4 py-2.5 text-sm text-warning'>
          {answered} real {answered === 1 ? 'response has' : 'responses have'} come in for this version. Publishing
          changes now splits your results across two versions.
        </p>
      )}

      <Tabs defaultValue='items' className='gap-6'>
        <div className='-mx-4 overflow-x-auto px-4'>
          <TabsList className='h-11!'>
            <TabsTrigger value='items' className='px-4'>
              Rating items
            </TabsTrigger>
            <TabsTrigger value='intro' className='px-4'>
              Introduction
            </TabsTrigger>
            <TabsTrigger value='tasks' className='px-4'>
              Tasks
            </TabsTrigger>
            <TabsTrigger value='background' className='px-4'>
              Background
            </TabsTrigger>
            <TabsTrigger value='comments' className='px-4'>
              Comments
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value='items' className='space-y-6'>
          <Section
            title='Criteria and items'
            note={`Each criterion is one screen of the survey. Job seekers rate ${allItems(forGroup(content, 'JOB_SEEKER')).length} items and experts rate ${allItems(forGroup(content, 'EXPERT')).length}.`}
          >
            <datalist id='criterion-names'>
              {Object.keys(ISO_25010_2011).map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
            <Accordion type='single' collapsible defaultValue={content.criteria[0]?.id}>
              <List
                entries={content.criteria}
                onChange={(criteria) => set({ criteria })}
                name='criterion'
                isCollapsible
                add={(): Criterion => ({ id: newId(), name: '', items: [] })}
                render={(criterion, update) => (
                  <AccordionItem value={criterion.id} className='border-none'>
                    <AccordionTrigger className='min-h-11 items-center rounded-lg py-2.5 pr-3 pl-3 text-base font-semibold [&>span]:pr-28 sm:[&>span]:pr-40 hover:bg-muted hover:no-underline'>
                      <span>
                        {criterion.name || 'New criterion'}
                        <span className='ml-3 text-sm font-normal text-muted-foreground'>
                          {criterion.items.length} {criterion.items.length === 1 ? 'item' : 'items'}
                        </span>
                      </span>
                    </AccordionTrigger>
                    <AccordionContent className='space-y-5 px-3 pt-3 pb-5'>
                      <Labelled label='Criterion name'>
                        <Input
                          list='criterion-names'
                          value={criterion.name}
                          maxLength={300}
                          onChange={(event) => update({ name: event.target.value })}
                        />
                      </Labelled>
                      <datalist id={`subs-${criterion.id}`}>
                        {(ISO_25010_2011[criterion.name] ?? Object.values(ISO_25010_2011).flat()).map((name) => (
                          <option key={name} value={name} />
                        ))}
                      </datalist>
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
                          <div className='space-y-2 rounded-xl bg-muted p-3'>
                            <Textarea
                              aria-label='Statement'
                              placeholder='Statement to agree or disagree with'
                              className='min-h-10 font-medium'
                              value={item.statement}
                              maxLength={500}
                              onChange={(event) => updateItem({ statement: event.target.value })}
                            />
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
                                className='w-auto min-w-48 flex-1'
                                value={item.subCharacteristic}
                                maxLength={300}
                                onChange={(event) => updateItem({ subCharacteristic: event.target.value })}
                              />
                              <AudienceSelect value={item.audience} onChange={(audience) => updateItem({ audience })} />
                            </div>
                          </div>
                        )}
                      />
                    </AccordionContent>
                  </AccordionItem>
                )}
              />
            </Accordion>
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
        </TabsContent>
        <TabsContent value='intro' className='space-y-6'>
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
        </TabsContent>
        <TabsContent value='tasks' className='space-y-6'>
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
                    className='w-auto min-w-56 flex-1'
                    value={task.text}
                    maxLength={300}
                    onChange={(event) => update({ text: event.target.value })}
                  />
                  <AudienceSelect value={task.audience} onChange={(audience) => update({ audience })} />
                </div>
              )}
            />
          </Section>
        </TabsContent>
        <TabsContent value='background' className='space-y-6'>
          <Section
            title='Background questions'
            note='Only the team sees names and email addresses. Exports without names leave both out.'
          >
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
                      className='w-auto min-w-56 flex-1'
                      value={field.label}
                      maxLength={300}
                      onChange={(event) => update({ label: event.target.value })}
                    />
                    <OptionSelect
                      label='Answer type'
                      className='w-40'
                      value={field.type}
                      options={ANSWER_TYPES}
                      onChange={(type) => update({ type })}
                    />
                    <AudienceSelect value={field.audience} onChange={(audience) => update({ audience })} />
                  </div>
                  {!isTyped(field) && (
                    <Labelled label='Choices, one per line'>
                      <Textarea
                        value={field.options.join('\n')}
                        onChange={(event) =>
                          update({
                            options: event.target.value === '' ? [] : event.target.value.split('\n').slice(0, 30)
                          })
                        }
                      />
                    </Labelled>
                  )}
                </div>
              )}
            />
          </Section>
        </TabsContent>
        <TabsContent value='comments' className='space-y-6'>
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
        </TabsContent>
      </Tabs>

      <div className='sticky bottom-4 z-10 rounded-2xl border bg-card p-3 shadow-lg shadow-forest/10'>
        {problems.length > 0 && (
          <details className='px-2 pt-1 pb-3 text-sm text-warning'>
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
          <span className='mr-auto px-2 text-sm text-muted-foreground'>
            {isPending
              ? 'Working…'
              : isDirty
                ? 'Unsaved edits. Preview shows the last saved draft.'
                : draft
                  ? 'Draft saved'
                  : 'No changes'}
          </span>
          {draft && (
            <ConfirmButton
              variant='ghost'
              disabled={isPending}
              title='Discard this draft?'
              description={`Your edits are dropped and the editor goes back to version ${liveVersion}.`}
              action='Discard draft'
              onConfirm={() =>
                run(async () => {
                  await discardDraft(draft)
                  toast.success('Draft discarded')
                })
              }
            >
              Discard draft
            </ConfirmButton>
          )}
          <Button
            variant='outline'
            disabled={isPending || !isDirty}
            onClick={() =>
              run(async () => {
                if (await save()) toast.success('Draft saved')
              })
            }
          >
            Save draft
          </Button>
          <ConfirmButton
            disabled={isPending || problems.length > 0 || (!isDirty && !draft)}
            title={`Publish version ${liveVersion + 1}?`}
            description={
              answered
                ? `${answered} real ${answered === 1 ? 'person has' : 'people have'} already answered version ${liveVersion}. Their answers will not be combined with answers to version ${liveVersion + 1}.`
                : 'Everyone who opens a link from now on will see it.'
            }
            action='Publish'
            isDestructive={false}
            onConfirm={publish}
          >
            Publish version {liveVersion + 1}
          </ConfirmButton>
        </div>
      </div>
    </div>
  )
}

const ANSWER_TYPES: Record<ProfileField['type'], string> = {
  single: 'Choose one',
  multi: 'Choose several',
  text: 'Short text',
  name: 'Name',
  email: 'Email address'
}

const AUDIENCES: Record<Audience, string> = {
  BOTH: 'Everyone',
  JOB_SEEKER: 'Job seekers only',
  EXPERT: 'Experts only'
}

const Section = ({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) => (
  <Card>
    <CardHeader>
      <CardTitle className='text-lg font-semibold'>
        <h2>{title}</h2>
      </CardTitle>
      {note && <CardDescription>{note}</CardDescription>}
    </CardHeader>
    <CardContent className='space-y-5'>{children}</CardContent>
  </Card>
)

const Labelled = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className='block space-y-2 text-sm font-medium'>
    <span>{label}</span>
    {children}
  </label>
)

const AudienceSelect = ({ value, onChange }: { value: Audience; onChange: (value: Audience) => void }) => (
  <OptionSelect label='Who is asked' className='w-44' value={value} options={AUDIENCES} onChange={onChange} />
)

type ListProps<T extends { id: string }> = {
  entries: T[]
  onChange: (entries: T[]) => void
  /** What one entry is called, as in "Add task". */
  name: string
  add: () => T
  /** Entries open and close, so their buttons sit over the header and the content gets the full width. */
  isCollapsible?: boolean
  render: (entry: T, update: (change: Partial<T>) => void) => React.ReactNode
}

/** Entries that can be added, edited, dragged into order and removed. */
const List = <T extends { id: string }>({
  entries,
  onChange,
  name,
  add,
  render,
  isCollapsible = false
}: ListProps<T>) => {
  const move = (from: number, to: number) => {
    const next = [...entries]
    next.splice(to, 0, ...next.splice(from, 1))
    onChange(next)
  }
  const ids = entries.map((entry) => entry.id)
  return (
    <div className='space-y-3'>
      <Reorder.Group
        axis='y'
        values={ids}
        onReorder={(order: string[]) => onChange(order.flatMap((id) => entries.find((entry) => entry.id === id) ?? []))}
        className='space-y-3'
      >
        {entries.map((entry, index) => (
          <Row
            key={entry.id}
            id={entry.id}
            label={`${name} ${index + 1}`}
            name={name}
            isCollapsible={isCollapsible}
            onUp={index > 0 ? () => move(index, index - 1) : undefined}
            onDown={index < entries.length - 1 ? () => move(index, index + 1) : undefined}
            onRemove={() => onChange(entries.filter((_, at) => at !== index))}
          >
            {render(entry, (change) =>
              onChange(
                entries.map((candidate) => (candidate.id === entry.id ? { ...candidate, ...change } : candidate))
              )
            )}
          </Row>
        ))}
      </Reorder.Group>
      <Button variant='outline' size='sm' onClick={() => onChange([...entries, add()])}>
        <PlusIcon />
        Add {name}
      </Button>
    </div>
  )
}

type RowProps = {
  id: string
  label: string
  name: string
  isCollapsible: boolean
  onUp: (() => void) | undefined
  onDown: (() => void) | undefined
  onRemove: () => void
  children: React.ReactNode
}

const Row = ({ id, label, name, isCollapsible, onUp, onDown, onRemove, children }: RowProps) => {
  const drag = useDragControls()
  return (
    <Reorder.Item
      value={id}
      dragListener={false}
      dragControls={drag}
      layout='position'
      className={cn('relative rounded-xl bg-card', !isCollapsible && 'flex flex-col gap-1 sm:flex-row sm:gap-2')}
    >
      <div className='min-w-0 flex-1'>{children}</div>
      <div
        className={cn(
          'flex h-11 items-center text-muted-foreground',
          isCollapsible ? 'absolute top-0 right-10' : 'self-end sm:self-start'
        )}
      >
        {/* Dragging is for the mouse. The arrows do the same for touch and keyboard. */}
        <span
          aria-hidden='true'
          className='hidden cursor-grab touch-none p-2 active:cursor-grabbing sm:block'
          onPointerDown={(event) => drag.start(event)}
        >
          <GripVerticalIcon className='size-4' />
        </span>
        <Button variant='ghost' size='icon-sm' aria-label={`Move ${label} up`} disabled={!onUp} onClick={onUp}>
          <ArrowUpIcon />
        </Button>
        <Button variant='ghost' size='icon-sm' aria-label={`Move ${label} down`} disabled={!onDown} onClick={onDown}>
          <ArrowDownIcon />
        </Button>
        <ConfirmButton
          variant='ghost'
          size='icon-sm'
          aria-label={`Remove ${label}`}
          title={`Remove this ${name}?`}
          description='It leaves the draft. Published versions and their results keep it.'
          action='Remove'
          onConfirm={onRemove}
        >
          <Trash2Icon />
        </ConfirmButton>
      </div>
    </Reorder.Item>
  )
}
