import type { InstrumentContent, RatingItem, RespondentGroup } from './instrument-schema'

export type ScoredResponse = { group: RespondentGroup; answers: Record<string, number> }

/** How many responses, their mean and their sample standard deviation (n − 1). */
export type Stats = { n: number; mean: number | null; sd: number | null }

export type ItemResult = Stats & { item: RatingItem; counts: number[] }
export type CriterionResult = { id: string; name: string; mean: number | null; items: ItemResult[] }
export type Results = { respondents: number; overall: number | null; criteria: CriterionResult[] }

const average = (values: number[]) =>
  values.length === 0 ? null : values.reduce((sum, value) => sum + value, 0) / values.length

export function describe(values: number[]): Stats {
  const mean = average(values)
  if (mean === null || values.length < 2) return { n: values.length, mean, sd: null }
  const squares = values.reduce((sum, value) => sum + (value - mean) ** 2, 0)
  return { n: values.length, mean, sd: Math.sqrt(squares / (values.length - 1)) }
}

/** Rounds half up. The nudge corrects values such as 4.205 that binary stores just below the half. */
export const round2 = (value: number) => Math.round((value + 1e-9) * 100) / 100

export const formatMean = (value: number | null) => (value === null ? '–' : round2(value).toFixed(2))

/** Lowest rounded mean for each scale point, from 5 down to 1. */
const FLOORS = [4.21, 3.41, 2.61, 1.81, 1]

/** Reads the rounded mean, so nothing falls between two ranges. `scale` holds the labels for 1 to 5. */
export function interpret(mean: number | null, scale: string[]): string {
  if (mean === null) return '–'
  const index = FLOORS.findIndex((floor) => round2(mean) >= floor)
  return scale[4 - index] ?? '–'
}

/** Item mean → criterion mean (average of item means) → overall mean (average of criterion means).
    `sharedOnly` keeps just the items both groups answered, which is the only fair comparison. */
export function score(
  content: InstrumentContent,
  responses: ScoredResponse[],
  { sharedOnly = false }: { sharedOnly?: boolean } = {}
): Results {
  const groups = new Set(responses.map((response) => response.group))
  const criteria = content.criteria.flatMap((criterion) => {
    const items = criterion.items
      .filter((item) => item.audience === 'BOTH' || (!sharedOnly && groups.has(item.audience)))
      .map((item) => {
        const values = responses.flatMap((response) => response.answers[item.code] ?? [])
        const counts = [1, 2, 3, 4, 5].map((point) => values.filter((value) => value === point).length)
        return { item, counts, ...describe(values) }
      })
    if (items.length === 0) return []
    const mean = average(items.flatMap((item) => item.mean ?? []))
    return [{ id: criterion.id, name: criterion.name, mean, items }]
  })
  return {
    respondents: responses.length,
    overall: average(criteria.flatMap((criterion) => criterion.mean ?? [])),
    criteria
  }
}
