import type { NextRequest } from 'next/server'
import { getTeamEmail } from '@/lib/auth'
import { toCsv } from '@/lib/csv'
import { allItems } from '@/lib/instrument-schema'
import { loadResults } from '@/lib/results-query'

export async function GET(request: NextRequest) {
  if (!(await getTeamEmail())) return new Response('Sign in at /admin/login first.', { status: 401 })
  const loaded = await loadResults(Object.fromEntries(request.nextUrl.searchParams))
  if (!loaded) return new Response('There is no published questionnaire yet.', { status: 404 })
  const { selected, isTest, responses } = loaded
  const { profile, openQuestions } = selected.content
  const items = allItems(selected.content)

  // Numbered R1, R2… rather than by link, so the file alone cannot be traced to a person.
  const rows = responses.map((response, index) => [
    `R${index + 1}`,
    response.group,
    selected.version,
    response.submittedAt.toISOString(),
    ...profile.map((field) => [response.profile[field.id] ?? ''].flat().join('; ')),
    ...items.map((item) => response.answers[item.code] ?? ''),
    ...openQuestions.map((question) => response.comments[question.id] ?? '')
  ])
  const header = [
    'respondent',
    'group',
    'questions_version',
    'submitted_at',
    ...profile.map((field) => field.label),
    ...items.map((item) => item.code),
    ...openQuestions.map((question) => question.label)
  ]
  return new Response(toCsv([header, ...rows]), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="angkop-survey-v${selected.version}${isTest ? '-test' : ''}.csv"`,
      'Cache-Control': 'no-store'
    }
  })
}
