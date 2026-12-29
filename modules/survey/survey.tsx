'use client'

import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from 'react'
import icon from '@/assets/angkop.svg'
import { Button, buttonVariants } from '@/components/ui/button'
import { Textarea } from '@/components/ui/field'
import {
  allItems,
  buildSubmissionSchema,
  MAX_COMMENT,
  type InstrumentContent,
  type RespondentGroup
} from '@/lib/instrument-schema'
import { cn } from '@/lib/utils'
import { submitSurvey } from './actions'
import { clearDraft, loadDraft, saveDraft, type Values } from './draft'
import { ProfileField } from './profile-field'
import { RatingItem } from './rating-item'

type Props = {
  code: string
  group: RespondentGroup
  instrumentId: string
  /** Already narrowed to this group. */
  content: InstrumentContent
  isTest: boolean
  /** Shows the survey to the team without a link. Nothing can be sent. */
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
  return isBrowser ? <SurveyForm {...props} /> : <div className='min-h-dvh' aria-busy='true' />
}

const isBlank = (value: string | string[] | undefined) =>
  value === undefined || (typeof value === 'string' ? value.trim() === '' : value.length === 0)

const SurveyForm = ({ code, group, instrumentId, content, isTest, isPreview = false }: Props) => {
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

  useEffect(() => saveDraft(code, content, values, step.id), [code, content, values, step.id])

  const missing = useMemo<Missing[]>(
    () => [
      ...content.profile
        .filter((field) => isBlank(values.profile[field.id]))
        .map((field) => ({ id: `field-${field.id}`, step: 'profile', label: field.label })),
      ...content.criteria.flatMap((criterion) =>
        criterion.items
          .filter((item) => !values.answers[item.code])
          .map((item) => ({ id: `item-${item.code}`, step: `criterion-${criterion.id}`, label: item.statement }))
      )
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
      instrumentId,
      consentedAt,
      profile,
      answers,
      comments
    })
    if (!parsed.success) {
      setError('Some answers are missing or not valid. Go back and check them, then submit again.')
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

  const criterion = content.criteria.find((entry) => `criterion-${entry.id}` === step.id)
  const isLast = position.index === steps.length - 1
  const total = allItems(content).length

  return (
    <MotionConfig reducedMotion='user'>
      <div className='mx-auto flex min-h-dvh max-w-xl flex-col px-4 sm:px-6'>
        {position.index > 0 && (
          <header className='sticky top-0 z-10 bg-background pt-4 pb-3'>
            <p className='flex justify-between text-sm text-muted-foreground'>
              <span>
                Step {position.index + 1} of {steps.length}
              </span>
              <span className='tabular-nums'>
                {total - missing.filter((entry) => entry.id.startsWith('item-')).length} of {total} rated
              </span>
            </p>
            <div
              role='progressbar'
              aria-label='Survey progress'
              aria-valuemin={1}
              aria-valuemax={steps.length}
              aria-valuenow={position.index + 1}
              className='mt-2 h-1.5 overflow-hidden rounded-full bg-muted'
            >
              <motion.div
                className='h-full origin-left rounded-full bg-primary'
                initial={false}
                animate={{ scaleX: (position.index + 1) / steps.length }}
                transition={{ duration: 0.2 }}
              />
            </div>
          </header>
        )}

        {(isTest || isPreview) && (
          <p className='mt-4 rounded-md bg-warning-surface px-3 py-2 text-sm text-warning'>
            {isPreview
              ? 'Preview. Answers here cannot be submitted.'
              : 'Test link. This response will not count in the results.'}
          </p>
        )}

        <main className='flex-1 overflow-x-clip py-6'>
          <AnimatePresence mode='wait' initial={false} custom={position.direction}>
            <StepPane key={step.id} title={step.title} direction={position.direction} focusId={position.focusId}>
              {step.id === 'welcome' && (
                <div className='space-y-5'>
                  <p className='text-lg leading-relaxed whitespace-pre-line'>{content.welcome}</p>
                  <div className='space-y-3 rounded-lg bg-muted p-4 text-sm leading-relaxed'>
                    <p className='whitespace-pre-line'>{content.consent}</p>
                    <p>
                      Contact: {content.contact || '[team contact]'}
                      <br />
                      Responses kept until: {content.retainUntil || '[date]'}
                    </p>
                  </div>
                  <label className='flex min-h-12 cursor-pointer items-center gap-3 text-base font-medium'>
                    <input
                      type='checkbox'
                      className='size-5 accent-primary'
                      checked={values.consentedAt !== null}
                      onChange={(event) =>
                        setValues((current) => ({
                          ...current,
                          consentedAt: event.target.checked ? new Date().toISOString() : null
                        }))
                      }
                    />
                    I agree to participate
                  </label>
                </div>
              )}

              {step.id === 'tasks' && (
                <div className='space-y-5'>
                  <p className='leading-relaxed'>
                    Do these in Angkop before you rate it. Tick them off as you go. Your answers stay on this device, so
                    you can close this page and come back.
                  </p>
                  {content.appUrl && (
                    <a
                      href={content.appUrl}
                      target='_blank'
                      rel='noopener noreferrer'
                      className={buttonVariants({ variant: 'outline', size: 'lg' })}
                    >
                      Open Angkop in a new tab
                    </a>
                  )}
                  <ul className='divide-y'>
                    {content.tasks.map((task) => (
                      <li key={task.id}>
                        <label className='flex min-h-14 cursor-pointer items-center gap-3 py-2 has-checked:text-muted-foreground'>
                          <input
                            type='checkbox'
                            className='size-5 shrink-0 accent-primary'
                            checked={values.tasks.includes(task.id)}
                            onChange={(event) =>
                              setValues((current) => ({
                                ...current,
                                tasks: event.target.checked
                                  ? [...current.tasks, task.id]
                                  : current.tasks.filter((entry) => entry !== task.id)
                              }))
                            }
                          />
                          {task.text}
                        </label>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {step.id === 'profile' && (
                <div className='space-y-9'>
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
                <div className='space-y-10'>
                  <p className='text-muted-foreground'>How much do you agree with each statement?</p>
                  {criterion.items.map((item) => (
                    <RatingItem
                      key={item.id}
                      item={item}
                      scale={content.scale}
                      value={values.answers[item.code]}
                      onChange={(value) => set('answers', item.code, value)}
                    />
                  ))}
                </div>
              )}

              {step.id === 'comments' && (
                <div className='space-y-8'>
                  <p className='text-muted-foreground'>These are optional.</p>
                  {content.openQuestions.map((question) => (
                    <div key={question.id}>
                      <label htmlFor={question.id} className='text-lg font-medium'>
                        {question.label}
                      </label>
                      <Textarea
                        id={question.id}
                        className='mt-3 min-h-28 sm:text-base'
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
                      {missing.length === 1 ? 'One question still needs' : `${missing.length} questions still need`} an
                      answer. Choose one to go to it.
                    </p>
                    <ul className='mt-4 divide-y border-y'>
                      {missing.map((entry) => (
                        <li key={entry.id}>
                          <button
                            type='button'
                            className='w-full py-3 text-left leading-snug underline decoration-border underline-offset-4 hover:decoration-primary'
                            onClick={() =>
                              goTo(
                                steps.findIndex((candidate) => candidate.id === entry.step),
                                entry.id
                              )
                            }
                          >
                            {entry.label}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className='text-lg leading-relaxed'>
                    You answered every question. You can still go back and change an answer. After you submit, this link
                    closes and your answers are final.
                  </p>
                ))}
            </StepPane>
          </AnimatePresence>
        </main>

        {/* On the first screen the footer stays in the page, so it never covers the consent checkbox. */}
        <footer
          className={cn(
            'border-t bg-background py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]',
            position.index > 0 && 'sticky bottom-0'
          )}
        >
          <p role='alert' className='text-sm text-destructive not-empty:pb-3'>
            {error}
          </p>
          <div className='flex justify-between gap-3'>
            {position.index > 0 ? (
              <Button variant='outline' size='lg' disabled={isSending} onClick={() => goTo(position.index - 1)}>
                Back
              </Button>
            ) : (
              <Image src={icon} alt='Angkop' width={48} height={48} unoptimized />
            )}
            {isLast ? (
              <Button size='lg' disabled={missing.length > 0 || isSending || isPreview} onClick={send}>
                {isSending ? 'Submitting…' : 'Submit answers'}
              </Button>
            ) : (
              <Button size='lg' disabled={values.consentedAt === null} onClick={() => goTo(position.index + 1)}>
                {position.index === 0 ? 'Start' : 'Next'}
              </Button>
            )}
          </div>
        </footer>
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
  direction: number
  focusId: string | null
  children: React.ReactNode
}

const StepPane = ({ title, direction, focusId, children }: StepPaneProps) => {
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
      transition={{ duration: 0.12 }}
    >
      <h1 ref={heading} tabIndex={-1} className='mb-5 text-3xl font-semibold tracking-tight text-balance'>
        {title}
      </h1>
      {children}
    </motion.div>
  )
}
