'use client'

import { ArrowLeftIcon, ArrowRightIcon, ExternalLinkIcon } from 'lucide-react'
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'motion/react'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from 'react'
import { BeaverMark } from '@/components/brand/beaver'
import { Lodge, LogRow } from '@/components/brand/lodge'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  allItems,
  buildSubmissionSchema,
  isAnswered,
  MAX_COMMENT,
  type InstrumentContent,
  type RespondentGroup
} from '@/lib/instrument-schema'
import { cn } from '@/lib/utils'
import { submitSurvey } from './actions'
import { clearDraft, loadDraft, saveDraft, type Values } from './draft'
import { ChoiceRow } from './choice-row'
import { ProfileField } from './profile-field'
import { RatingItem } from './rating-item'
import { RequiredMark } from './required-mark'
import { ThankYou } from './thank-you'

type Props = {
  code: string
  group: RespondentGroup
  revision: string
  /** Already narrowed to this group. */
  content: InstrumentContent
  isTest: boolean
  /** Runs the whole survey without a link. Nothing is sent or stored in the database. */
  isPreview?: boolean
}

type Step = { id: string; title: string }
type Missing = { id: string; step: string; label: string }

const subscribe = () => () => {}

/** Waits for the browser, because the saved draft lives there. */
export const Survey = (props: Props) => {
  const isBrowser = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )
  return isBrowser ? <SurveyForm {...props} /> : <div className='min-h-dvh bg-forest' aria-busy='true' />
}

const SurveyForm = ({ code, group, revision, content, isTest, isPreview = false }: Props) => {
  const router = useRouter()
  const [draft] = useState(() => loadDraft(code, content))
  const [values, setValues] = useState<Values>(draft.values)

  const steps = useMemo<Step[]>(
    () => [
      { id: 'welcome', title: content.title },
      ...(content.tasks.length ? [{ id: 'tasks', title: 'Try Angkop first' }] : []),
      ...(content.profile.length ? [{ id: 'profile', title: 'About you' }] : []),
      ...content.criteria.map((criterion) => ({ id: `criterion-${criterion.id}`, title: criterion.name })),
      ...(content.openQuestions.length ? [{ id: 'comments', title: 'Your comments' }] : []),
      { id: 'review', title: 'Review and submit' }
    ],
    [content]
  )
  const [position, setPosition] = useState(() => ({
    index: Math.max(
      0,
      steps.findIndex((entry) => entry.id === draft.step)
    ),
    direction: 1,
    focusId: null as string | null
  }))
  const step = steps[position.index]
  const [error, setError] = useState<string | null>(null)
  const [isSending, startSending] = useTransition()
  const [isPreviewDone, setIsPreviewDone] = useState(false)
  const shouldReduceMotion = useReducedMotion()

  useEffect(() => saveDraft(code, content, values, step.id), [code, content, values, step.id])

  const missing = useMemo<Missing[]>(
    () => [
      ...content.profile
        .filter((field) => !isAnswered(field, values.profile[field.id]))
        .map((field) => ({ id: `field-${field.id}`, step: 'profile', label: field.label })),
      ...content.criteria.flatMap((criterion) =>
        criterion.items
          .filter((item) => !values.answers[item.code])
          .map((item) => ({ id: `item-${item.code}`, step: `criterion-${criterion.id}`, label: item.statement }))
      ),
      ...content.openQuestions
        .filter((question) => !values.comments[question.id]?.trim())
        .map((question) => ({ id: question.id, step: 'comments', label: question.label }))
    ],
    [content, values]
  )

  const goTo = (index: number, focusId: string | null = null) => {
    setError(null)
    setPosition({ index, direction: index > position.index ? 1 : -1, focusId })
  }

  const set = <K extends 'profile' | 'answers' | 'comments'>(section: K, key: string, value: Values[K][string]) =>
    setValues((current) => ({ ...current, [section]: { ...current[section], [key]: value } }))

  const send = () => {
    const { consentedAt, profile, answers, comments } = values
    const parsed = buildSubmissionSchema(content, group).safeParse({
      revision,
      consentedAt,
      profile,
      answers,
      comments
    })
    if (!parsed.success) {
      setError('Some answers are missing or not valid. Go back and check them, then submit again.')
      return
    }
    if (isPreview) {
      clearDraft(code)
      setIsPreviewDone(true)
      return
    }
    startSending(async () => {
      try {
        const result = await submitSurvey(code, parsed.data)
        if (result === 'saved' || result === 'used') {
          clearDraft(code)
          router.replace(`/s/${code}/done`)
        } else if (result === 'changed') {
          setError(
            'The team updated the questions while you were answering. Reload this page to see what changed. Answers to unchanged questions are kept.'
          )
        } else {
          setError('This response was not accepted. Reload the page and try again, or contact the Angkop team.')
        }
      } catch {
        setError(
          'Your answers were not sent. They are still saved on this device. Check your connection, then submit again.'
        )
      }
    })
  }

  /** After a tap, brings the next unanswered statement into view. */
  const rate = (itemCode: string, value: number, byPointer: boolean) => {
    const isFirstAnswer = !values.answers[itemCode]
    set('answers', itemCode, value)
    if (!byPointer || !isFirstAnswer || !criterion) return
    const at = criterion.items.findIndex((item) => item.code === itemCode)
    const next = criterion.items.slice(at + 1).find((item) => !values.answers[item.code])
    if (!next) return
    setTimeout(
      () =>
        document
          .getElementById(`item-${next.code}`)
          ?.scrollIntoView({ block: 'center', behavior: shouldReduceMotion ? 'auto' : 'smooth' }),
      280
    )
  }

  const criterion = content.criteria.find((entry) => `criterion-${entry.id}` === step.id)
  const isLast = position.index === steps.length - 1
  const isWelcome = position.index === 0
  const leftHere = missing.filter((entry) => entry.step === step.id).length
  const total = allItems(content).length
  const rated = total - missing.filter((entry) => entry.id.startsWith('item-')).length

  // One log per section. Tasks are a checklist and are never sent, so passing them is enough.
  const sections = steps.slice(1, -1)
  const isBuilt = (section: Step, index: number) =>
    section.id === 'tasks' ? position.index > index + 1 : !missing.some((entry) => entry.step === section.id)
  const built = sections.filter(isBuilt).length

  if (isPreviewDone) return <ThankYou />

  return (
    <MotionConfig reducedMotion='user'>
      <div className='lg:grid lg:grid-cols-[minmax(22rem,38%)_1fr]'>
        <aside
          className={cn(
            'relative flex-col overflow-hidden bg-forest text-white lg:sticky lg:top-0 lg:flex lg:h-dvh',
            isWelcome ? 'flex' : 'hidden'
          )}
        >
          <div className='flex items-center gap-3 px-6 pt-6 lg:px-10 lg:pt-10'>
            <BeaverMark />
            <span className='font-heading text-xl font-semibold'>Angkop</span>
          </div>
          <div className='hidden px-10 pt-[9vh] lg:block'>
            <p className='font-heading text-4xl leading-[1.1] font-semibold text-balance xl:text-5xl'>
              {isWelcome
                ? 'Help our beaver build'
                : built === sections.length
                  ? 'The lodge is finished'
                  : `${built} of ${sections.length} logs in place`}
            </p>
            <p className='mt-4 max-w-sm text-lg text-emerald-50/85'>
              {built === sections.length
                ? 'Submit your answers to send them to the team.'
                : 'Every section you complete adds a log to the lodge.'}
            </p>
          </div>
          <Lodge
            total={sections.length}
            built={built}
            className='mx-auto mt-2 max-w-64 lg:mt-auto lg:max-w-none lg:px-4'
          />
        </aside>

        <div className='mx-auto flex w-full max-w-2xl flex-col px-5 sm:px-8 lg:min-h-dvh lg:px-12'>
          {!isWelcome && (
            <header className='sticky top-0 z-10 -mx-1 flex items-center justify-between gap-4 bg-background px-1 py-4 lg:hidden'>
              <LogRow total={sections.length} built={built} />
              <span className='text-sm whitespace-nowrap text-muted-foreground tabular-nums'>
                {rated} of {total} rated
              </span>
            </header>
          )}

          {(isTest || isPreview) && (
            <p className='mt-4 rounded-lg bg-warning-surface px-4 py-2.5 text-sm text-warning lg:mt-8'>
              {isPreview
                ? 'Preview. You can go all the way through, and nothing is saved.'
                : 'Test link. This response will not count in the results.'}
            </p>
          )}

          <main className='flex-1 overflow-x-clip py-8 lg:py-14'>
            <AnimatePresence mode='wait' initial={false} custom={position.direction}>
              <StepPane
                key={step.id}
                title={step.title}
                position={isWelcome ? null : `Step ${position.index} of ${steps.length - 1}`}
                direction={position.direction}
                focusId={position.focusId}
              >
                {step.id === 'welcome' && (
                  <div className='space-y-7'>
                    <p className='text-lg leading-relaxed text-pretty whitespace-pre-line'>{content.welcome}</p>
                    <div className='space-y-3 rounded-2xl bg-muted p-5 leading-relaxed text-pretty sm:p-6'>
                      <h2 className='text-lg font-semibold'>Before you agree</h2>
                      <p className='text-[0.9375rem] whitespace-pre-line'>{content.consent}</p>
                      <dl className='grid gap-3 border-t pt-4 text-[0.9375rem] sm:grid-cols-2'>
                        <div>
                          <dt className='text-muted-foreground'>Contact</dt>
                          <dd className='font-medium break-words'>{content.contact || '[team contact]'}</dd>
                        </div>
                        <div>
                          <dt className='text-muted-foreground'>Responses kept until</dt>
                          <dd className='font-medium'>{content.retainUntil || '[date]'}</dd>
                        </div>
                      </dl>
                    </div>
                    <ChoiceRow
                      type='checkbox'
                      className='font-medium'
                      checked={values.consentedAt !== null}
                      onChange={(event) => {
                        const consentedAt = event.target.checked ? new Date().toISOString() : null
                        setValues((current) => ({ ...current, consentedAt }))
                      }}
                    >
                      <span>
                        I agree to participate
                        <RequiredMark />
                      </span>
                    </ChoiceRow>
                  </div>
                )}

                {step.id === 'tasks' && (
                  <div className='space-y-6'>
                    <p className='text-lg leading-relaxed text-pretty'>
                      Do these in Angkop before you rate it, and tick them off as you go. Your answers stay on this
                      device, so you can close this page and come back.
                    </p>
                    {content.appUrl && (
                      <Button asChild size='lg' variant='outline'>
                        <a href={content.appUrl} target='_blank' rel='noopener noreferrer'>
                          Open Angkop in a new tab
                          <ExternalLinkIcon />
                        </a>
                      </Button>
                    )}
                    <ul className='space-y-2'>
                      {content.tasks.map((task) => (
                        <li key={task.id}>
                          <ChoiceRow
                            type='checkbox'
                            checked={values.tasks.includes(task.id)}
                            onChange={(event) => {
                              const isDone = event.target.checked
                              setValues((current) => ({
                                ...current,
                                tasks: isDone
                                  ? [...current.tasks, task.id]
                                  : current.tasks.filter((entry) => entry !== task.id)
                              }))
                            }}
                          >
                            {task.text}
                          </ChoiceRow>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {step.id === 'profile' && (
                  <div className='space-y-12'>
                    {content.profile.map((field) => (
                      <ProfileField
                        key={field.id}
                        field={field}
                        value={values.profile[field.id]}
                        onChange={(value) => set('profile', field.id, value)}
                      />
                    ))}
                  </div>
                )}

                {criterion && (
                  <div className='space-y-14'>
                    <p className='text-lg text-muted-foreground'>
                      Rate each statement about Angkop, from 1 ({content.scale[0]}) to 5 ({content.scale[4]}).
                    </p>
                    {criterion.items.map((item) => (
                      <RatingItem
                        key={item.id}
                        item={item}
                        scale={content.scale}
                        value={values.answers[item.code]}
                        onChange={(value, byPointer) => rate(item.code, value, byPointer)}
                      />
                    ))}
                  </div>
                )}

                {step.id === 'comments' && (
                  <div className='space-y-10'>
                    <p className='text-lg text-muted-foreground'>A sentence or two for each is enough.</p>
                    {content.openQuestions.map((question) => (
                      <div key={question.id}>
                        <label htmlFor={question.id} className='text-lg font-medium sm:text-xl'>
                          {question.label}
                          <RequiredMark />
                        </label>
                        <Textarea
                          id={question.id}
                          className='mt-4 min-h-32 rounded-xl px-4 py-3 leading-relaxed md:text-base'
                          maxLength={MAX_COMMENT}
                          value={values.comments[question.id] ?? ''}
                          onChange={(event) => set('comments', question.id, event.target.value)}
                        />
                      </div>
                    ))}
                  </div>
                )}

                {step.id === 'review' &&
                  (missing.length > 0 ? (
                    <>
                      <p className='text-lg'>
                        {missing.length === 1 ? 'One question still needs' : `${missing.length} questions still need`}{' '}
                        an answer. Choose one to go to it.
                      </p>
                      <ul className='mt-6 space-y-2'>
                        {missing.map((entry) => (
                          <li key={entry.id}>
                            <button
                              type='button'
                              className='group flex w-full items-center justify-between gap-4 rounded-xl border border-input px-4 py-3.5 text-left leading-snug transition-colors outline-none hover:border-primary hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/60'
                              onClick={() =>
                                goTo(
                                  steps.findIndex((candidate) => candidate.id === entry.step),
                                  entry.id
                                )
                              }
                            >
                              {entry.label}
                              <ArrowRightIcon className='size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5' />
                            </button>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <p className='text-lg leading-relaxed text-pretty'>
                      You answered every question. You can still go back and change an answer. After you submit, this
                      link closes and your answers are final.
                    </p>
                  ))}
              </StepPane>
            </AnimatePresence>
          </main>

          {/* On the first screen the footer stays in the page, so it never covers the consent checkbox. */}
          <footer
            className={cn(
              'border-t bg-background py-4 pb-[max(1rem,env(safe-area-inset-bottom))]',
              !isWelcome && 'sticky bottom-0'
            )}
          >
            <p role='alert' className='text-sm text-destructive not-empty:pb-3'>
              {error}
            </p>
            {leftHere > 0 && (
              <p className='pb-3 text-sm text-muted-foreground'>
                {leftHere === 1 ? '1 required question' : `${leftHere} required questions`} left on this page.
              </p>
            )}
            <div className='flex items-center justify-between gap-3'>
              {!isWelcome && (
                <Button variant='ghost' size='lg' disabled={isSending} onClick={() => goTo(position.index - 1)}>
                  <ArrowLeftIcon />
                  Back
                </Button>
              )}
              {!isWelcome && (
                <span className='hidden text-sm text-muted-foreground tabular-nums lg:block'>
                  {rated} of {total} rated
                </span>
              )}
              {isLast ? (
                <Button size='lg' disabled={missing.length > 0 || isSending} onClick={send}>
                  {isSending ? 'Submitting…' : 'Submit answers'}
                </Button>
              ) : (
                <Button
                  size='lg'
                  className={cn(isWelcome && 'w-full sm:ml-auto sm:w-auto sm:min-w-40')}
                  disabled={values.consentedAt === null || leftHere > 0}
                  onClick={() => goTo(position.index + 1)}
                >
                  {isWelcome ? 'Start' : 'Next'}
                </Button>
              )}
            </div>
          </footer>
        </div>
      </div>
    </MotionConfig>
  )
}

const pane = {
  enter: (direction: number) => ({ opacity: 0, x: direction * 24 }),
  center: { opacity: 1, x: 0 },
  exit: (direction: number) => ({ opacity: 0, x: direction * -24 })
}

type StepPaneProps = {
  title: string
  position: string | null
  direction: number
  focusId: string | null
  children: React.ReactNode
}

const StepPane = ({ title, position, direction, focusId, children }: StepPaneProps) => {
  const heading = useRef<HTMLHeadingElement>(null)

  // Each step mounts fresh: start at its top, or at the question chosen on the review step.
  useEffect(() => {
    const target = focusId ? document.getElementById(focusId) : null
    if (target) {
      target.scrollIntoView({ block: 'center' })
      target.focus({ preventScroll: true })
    } else {
      window.scrollTo(0, 0)
      heading.current?.focus({ preventScroll: true })
    }
  }, [focusId])

  return (
    <motion.div
      variants={pane}
      custom={direction}
      initial='enter'
      animate='center'
      exit='exit'
      transition={{ duration: 0.16, ease: 'easeOut' }}
    >
      <h1
        ref={heading}
        tabIndex={-1}
        className='text-4xl leading-[1.08] font-semibold tracking-tight text-balance sm:text-5xl'
      >
        {title}
      </h1>
      <p className='mt-2 mb-8 text-muted-foreground'>{position}</p>
      {children}
    </motion.div>
  )
}
