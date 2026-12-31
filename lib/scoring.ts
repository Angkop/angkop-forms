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

/** `frequency` holds how many times each rating from 1 to 5 was given. */
export function weightedMean(frequency: number[]): number | null {
  const total = frequency.reduce((sum, count) => sum + count, 0)
  return total === 0 ? null : frequency.reduce((sum, count, index) => sum + count * (index + 1), 0) / total
}

/** Rounds half up. The nudge corrects values such as 4.205 that binary stores just below the half. */
export const round2 = (value: number) => Math.round((value + 1e-9) * 100) / 100

export const formatMean = (value: number | null) => (value === null ? '–' : round2(value).toFixed(2))

/** Table 7 of the paper: the lowest rounded mean for each reading. See docs/scoring.md. */
export const INTERPRETATIONS = [
  { from: 4.21, label: 'Excellent' },
  { from: 3.4, label: 'Very Good' },
  { from: 2.61, label: 'Good' },
  { from: 1.81, label: 'Fair' },
  { from: 1, label: 'Poor' }
]

/** Reads the rounded mean, so nothing falls between two ranges. */
export function interpret(mean: number | null): string {
  if (mean === null) return '–'
  return INTERPRETATIONS.find(({ from }) => round2(mean) >= from)?.label ?? '–'
}

/** Each criterion gets the paper's weighted mean: Σ(frequency × rating) ÷ Σ(frequency) over all its ratings.
    The overall mean is the average of the criterion means, so a criterion with more items does not count more.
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
    const frequency = [1, 2, 3, 4, 5].map((_, index) => items.reduce((sum, item) => sum + item.counts[index], 0))
    const mean = weightedMean(frequency)
    return [{ id: criterion.id, name: criterion.name, mean, items }]
  })
  return {
    respondents: responses.length,
    overall: average(criteria.flatMap((criterion) => criterion.mean ?? [])),
    criteria
  }
}

/** How many times each rating from 1 to 5 was given, over every item. */
export const ratingCounts = ({ criteria }: Results) =>
  [0, 1, 2, 3, 4].map((index) =>
    criteria.reduce((sum, { items }) => sum + items.reduce((part, item) => part + item.counts[index], 0), 0)
  )
