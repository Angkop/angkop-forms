import { allItems, isIdentifying, type InstrumentContent } from './instrument-schema'
import type { SurveyResponse } from './responses'

type Options = { content: InstrumentContent; version: number; responses: SurveyResponse[]; hasNames: boolean }

/** The raw answers as a table: a header, then one row per person. Shared by the CSV and the Excel file. */
export function responseRows({ content, version, responses, hasNames }: Options): (string | number)[][] {
  const profile = content.profile.filter((field) => hasNames || !isIdentifying(field))
  const items = allItems(content)
  const header = [
    'respondent',
    'group',
    'questions_version',
    'submitted_at',
    ...profile.map((field) => field.label),
    ...items.map((item) => item.code),
    ...content.openQuestions.map((question) => question.label)
  ]
  // Numbered R1, R2… rather than by link, so a file without names cannot be traced to a person.
  const rows = responses.map((response, index) => [
    `R${index + 1}`,
    response.group,
    version,
    response.submittedAt.toISOString(),
    ...profile.map((field) => [response.profile[field.id] ?? ''].flat().join('; ')),
    ...items.map((item) => response.answers[item.code] ?? ''),
    ...content.openQuestions.map((question) => response.comments[question.id] ?? '')
  ])
  return [header, ...rows]
}
