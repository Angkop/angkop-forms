import { z } from 'zod'

export const GROUP_VALUES = ['JOB_SEEKER', 'EXPERT'] as const
export type RespondentGroup = (typeof GROUP_VALUES)[number]

const audience = z.enum(['BOTH', ...GROUP_VALUES])
export type Audience = z.infer<typeof audience>

const id = z.string().regex(/^[A-Za-z][A-Za-z0-9]{0,39}$/)
const line = z.string().trim().max(300)

const task = z.object({ id, text: line, audience })
const profileField = z.object({
  id,
  label: line,
  type: z.enum(['text', 'name', 'email', 'single', 'multi']),
  options: z.array(line).max(30),
  audience
})
const item = z.object({
  /** Stable while the wording is edited; the code is what the team sees and what the CSV uses. */
  id,
  code: z.string().trim().max(10),
  subCharacteristic: line,
  statement: z.string().trim().max(500),
  audience
})
const criterion = z.object({ id, name: line, items: z.array(item).max(50) })
const openQuestion = z.object({ id, label: line })

/** The shape of a questionnaire. Blank text is allowed here so an unfinished draft can be saved;
    `findProblems` decides whether it is ready to publish. */
export const instrumentContentSchema = z.object({
  title: line,
  welcome: z.string().trim().max(2000),
  consent: z.string().trim().max(5000),
  contact: line,
  retainUntil: line,
  appUrl: line,
  /** Labels for 1 to 5, in that order. */
  scale: z.array(line).length(5),
  tasks: z.array(task).max(50),
  profile: z.array(profileField).max(30),
  criteria: z.array(criterion).max(20),
  openQuestions: z.array(openQuestion).max(10)
})

export type InstrumentContent = z.infer<typeof instrumentContentSchema>
export type Criterion = InstrumentContent['criteria'][number]
export type RatingItem = Criterion['items'][number]
export type ProfileField = InstrumentContent['profile'][number]

/** Questions answered by typing rather than choosing. */
export const isTyped = (field: ProfileField) => field.type !== 'single' && field.type !== 'multi'

/** Questions whose answer says who the person is. Exports without names leave these out. */
export const isIdentifying = (field: ProfileField) => field.type === 'name' || field.type === 'email'

export type Identity = { name: string | null; email: string | null }

/** Who gave this response, as far as that version of the questions asked. */
export function identify(content: InstrumentContent, profile: Record<string, string | string[]>): Identity {
  const find = (type: 'name' | 'email') => {
    const field = content.profile.find((entry) => entry.type === type)
    const value = field && profile[field.id]
    return typeof value === 'string' ? value : null
  }
  return { name: find('name'), email: find('email') }
}

export const isFor = (entry: { audience: Audience }, group: RespondentGroup) =>
  entry.audience === 'BOTH' || entry.audience === group

/** The questionnaire one group sees. A criterion with nothing for that group disappears. */
export function forGroup(content: InstrumentContent, group: RespondentGroup): InstrumentContent {
  return {
    ...content,
    tasks: content.tasks.filter((entry) => isFor(entry, group)),
    profile: content.profile.filter((entry) => isFor(entry, group)),
    criteria: content.criteria
      .map((entry) => ({ ...entry, items: entry.items.filter((question) => isFor(question, group)) }))
      .filter((entry) => entry.items.length > 0)
  }
}

export const allItems = (content: InstrumentContent) => content.criteria.flatMap((entry) => entry.items)

function isHttpsUrl(value: string) {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

/** What respondents must be told before a real link goes out. */
export function findMissingStudyDetails(content: InstrumentContent): string[] {
  const missing: string[] = []
  if (!content.contact) missing.push('Add the team contact shown on the consent screen.')
  if (!content.retainUntil) missing.push('Add the date responses are kept until.')
  if (!isHttpsUrl(content.appUrl)) missing.push('Add the link to Angkop, starting with https://.')
  return missing
}

/** Everything that stops a draft from being published. Empty means ready. */
export function findProblems(content: InstrumentContent): string[] {
  const problems = findMissingStudyDetails(content)
  if (!content.title) problems.push('Add a survey title.')
  if (!content.consent) problems.push('Add the consent text.')
  if (content.scale.some((label) => !label)) problems.push('Label all five points of the rating scale.')
  if (content.tasks.some((entry) => !entry.text)) problems.push('A task has no text.')
  if (content.openQuestions.some((entry) => !entry.label)) problems.push('A comment question has no text.')

  for (const field of content.profile) {
    const name = field.label || 'without a label'
    if (!field.label) problems.push('A background question has no label.')
    if (isTyped(field)) continue
    const options = field.options.filter(Boolean)
    if (options.length < 2) problems.push(`Background question "${name}" needs at least two choices.`)
    if (new Set(options).size !== options.length) problems.push(`Background question "${name}" repeats a choice.`)
  }

  if (content.profile.some(isIdentifying) && /not ask for your (name|email)/i.test(content.consent)) {
    problems.push('The consent text says you do not ask for a name or email address, but a background question does.')
  }

  const codes = new Set<string>()
  for (const entry of content.criteria) {
    const name = entry.name || 'without a name'
    if (!entry.name) problems.push('A criterion has no name.')
    if (entry.items.length === 0) problems.push(`Criterion "${name}" has no items.`)
    for (const question of entry.items) {
      if (!/^[A-Z][A-Z0-9]*$/.test(question.code)) {
        problems.push(`Item code "${question.code}" in "${name}" must be capital letters and numbers, like FS1.`)
      } else if (codes.has(question.code)) {
        problems.push(`Item code ${question.code} is used twice.`)
      }
      codes.add(question.code)
      if (!question.statement) problems.push(`Item ${question.code || 'without a code'} has no statement.`)
    }
  }

  const ids = [
    ...content.tasks,
    ...content.profile,
    ...content.openQuestions,
    ...content.criteria,
    ...allItems(content)
  ].map((entry) => entry.id)
  if (new Set(ids).size !== ids.length) problems.push('Two entries share an internal id. Remove one and add it again.')

  for (const group of GROUP_VALUES) {
    if (forGroup(content, group).criteria.length === 0) {
      problems.push(group === 'EXPERT' ? 'Experts have no items to rate.' : 'Job seekers have no items to rate.')
    }
  }
  return problems
}

export const MAX_SHORT_TEXT = 200
export const MAX_COMMENT = 2000

const emailAddress = z.string().trim().toLowerCase().max(MAX_SHORT_TEXT).pipe(z.email())

/** Whether a background question has an answer that can be submitted. */
export function isAnswered(field: ProfileField, value: string | string[] | undefined) {
  if (value === undefined) return false
  if (field.type === 'email') return emailAddress.safeParse(value).success
  return typeof value === 'string' ? value.trim() !== '' : value.length > 0
}

/** Validates one respondent's submission. Built from the questionnaire, so it accepts exactly the
    items and choices that group was asked, in the browser and again on the server. */
export function buildSubmissionSchema(content: InstrumentContent, group: RespondentGroup) {
  const view = forGroup(content, group)

  const profile = Object.fromEntries(
    view.profile.map((field) => {
      const choice = z.string().refine((value) => field.options.includes(value))
      if (field.type === 'email') return [field.id, emailAddress]
      if (field.type === 'text' || field.type === 'name')
        return [field.id, z.string().trim().min(1).max(MAX_SHORT_TEXT)]
      if (field.type === 'single') return [field.id, choice]
      const unique = (values: string[]) => new Set(values).size === values.length
      return [field.id, z.array(choice).min(1).refine(unique)]
    })
  )
  const answers = Object.fromEntries(allItems(view).map((entry) => [entry.code, z.number().int().min(1).max(5)]))
  const comments = Object.fromEntries(
    view.openQuestions.map((entry) => [entry.id, z.string().trim().max(MAX_COMMENT).optional()])
  )

  return z.strictObject({
    instrumentId: z.string().max(40),
    consentedAt: z.iso.datetime(),
    profile: z.strictObject(profile as Record<string, z.ZodType<string | string[]>>),
    answers: z.strictObject(answers),
    comments: z.strictObject(comments)
  })
}

export type Submission = z.infer<ReturnType<typeof buildSubmissionSchema>>
