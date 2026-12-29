import { isTyped, type InstrumentContent, type RespondentGroup } from './instrument-schema'

type Submitted = { group: RespondentGroup; submittedAt: Date; profile: Record<string, string | string[]> }

const dayKey = (date: Date, timeZone: string) => new Intl.DateTimeFormat('en-CA', { timeZone }).format(date)

export type Day = { date: string; JOB_SEEKER: number; EXPERT: number }

/** Responses per calendar day up to today, including the days with none. At most `limit` days. */
export function countByDay(responses: Submitted[], now: Date, timeZone: string, limit = 30): Day[] {
  if (responses.length === 0) return []
  const first = responses.map((response) => dayKey(response.submittedAt, timeZone)).sort()[0]
  const days: Day[] = []
  // Steps through plain dates in UTC, so a clock change can never skip or repeat a day.
  const cursor = new Date(`${dayKey(now, timeZone)}T00:00:00Z`)
  while (days.length < limit) {
    const date = cursor.toISOString().slice(0, 10)
    if (date < first) break
    days.unshift({ date, JOB_SEEKER: 0, EXPERT: 0 })
    cursor.setUTCDate(cursor.getUTCDate() - 1)
  }
  for (const response of responses) {
    const day = days.find((entry) => entry.date === dayKey(response.submittedAt, timeZone))
    if (day) day[response.group] += 1
  }
  return days
}

export type Breakdown = {
  id: string
  label: string
  isMulti: boolean
  asked: number
  choices: { label: string; count: number }[]
}

/** How many people picked each choice. A choice since removed from the question still shows if it was used. */
export function breakdowns(content: InstrumentContent, responses: Submitted[]): Breakdown[] {
  return content.profile
    .filter((field) => !isTyped(field))
    .map((field) => {
      const answered = responses.filter((response) => response.profile[field.id] !== undefined)
      const picked = answered.flatMap((response) => response.profile[field.id])
      const labels = [...new Set([...field.options, ...picked])]
      return {
        id: field.id,
        label: field.label,
        isMulti: field.type === 'multi',
        asked: answered.length,
        choices: labels.map((label) => ({ label, count: picked.filter((entry) => entry === label).length }))
      }
    })
}
