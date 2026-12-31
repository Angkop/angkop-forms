import { describe as suite, expect, it } from 'vitest'
import { SEED_INSTRUMENT } from '@/constants/instrument'
import { allItems, forGroup, type InstrumentContent } from '@/lib/instrument-schema'
import { describe, interpret, score, weightedMean, type ScoredResponse } from '@/lib/scoring'

/** Maintainability is for experts only. PE2 is too here, to cover a characteristic that is only partly shared. */
const mixed: InstrumentContent = {
  ...SEED_INSTRUMENT,
  criteria: SEED_INSTRUMENT.criteria.map((criterion) => ({
    ...criterion,
    items: criterion.items.map((item) => (item.code === 'PE2' ? { ...item, audience: 'EXPERT' } : item))
  }))
}

function respond(group: ScoredResponse['group'], rate: (code: string) => number, content = mixed): ScoredResponse {
  return {
    group,
    answers: Object.fromEntries(allItems(forGroup(content, group)).map((item) => [item.code, rate(item.code)]))
  }
}

suite('describe', () => {
  it('gives the mean and sample standard deviation', () => {
    const result = describe([2, 4, 4, 4, 5, 5])
    expect(result.n).toBe(6)
    expect(result.mean).toBe(4)
    expect(result.sd).toBeCloseTo(Math.sqrt(6 / 5), 10)
  })

  it('has no standard deviation for one answer, and no mean for none', () => {
    expect(describe([3])).toEqual({ n: 1, mean: 3, sd: null })
    expect(describe([])).toEqual({ n: 0, mean: null, sd: null })
  })
})

suite('interpret', () => {
  // The ranges of Table 7 in the paper, at both ends.
  it.each([
    [5, 'Excellent'],
    [4.21, 'Excellent'],
    [4.205, 'Excellent'],
    [4.2, 'Very Good'],
    [3.4, 'Very Good'],
    [3.39, 'Good'],
    [2.61, 'Good'],
    [2.6, 'Fair'],
    [1.81, 'Fair'],
    [1.8, 'Poor'],
    [1, 'Poor']
  ])('reads %s as %s', (mean, label) => expect(interpret(mean)).toBe(label))
})

suite('weightedMean', () => {
  it('divides the sum of frequency × rating by the sum of frequencies', () => {
    // 1×3 + 4×4 + 5×5 = 44, over 10 ratings.
    expect(weightedMean([0, 0, 1, 4, 5])).toBeCloseTo(4.4, 10)
    expect(weightedMean([0, 0, 0, 0, 0])).toBeNull()
  })
})

suite('score', () => {
  it('averages criteria into the overall mean', () => {
    // Compatibility is 5 throughout and everything else 3, so criterion size must not weight the result.
    const results = score(mixed, [respond('JOB_SEEKER', (code) => (code.startsWith('CO') ? 5 : 3))])
    expect(results.criteria).toHaveLength(6)
    expect(results.criteria.find((entry) => entry.name === 'Compatibility')?.mean).toBe(5)
    expect(results.overall).toBeCloseTo((5 + 3 * 5) / 6, 10)
  })

  it('counts only the people who were asked an item', () => {
    const results = score(mixed, [respond('JOB_SEEKER', () => 2), respond('EXPERT', () => 4)])
    const items = results.criteria.flatMap((entry) => entry.items)
    expect(items.find((entry) => entry.item.code === 'FS1')).toMatchObject({ n: 2, mean: 3, counts: [0, 1, 0, 1, 0] })
    expect(items.find((entry) => entry.item.code === 'MA1')).toMatchObject({ n: 1, mean: 4 })
  })

  it('weights a criterion by its ratings when only experts rated some items', () => {
    // Three job seekers give 5 and one expert gives 1. Performance Efficiency: 1 shared item, 1 for experts.
    const seekers = [1, 2, 3].map(() => respond('JOB_SEEKER', () => 5))
    const results = score(mixed, [...seekers, respond('EXPERT', () => 1)])
    const performance = results.criteria.find((entry) => entry.name === 'Performance Efficiency')
    expect(performance?.mean).toBeCloseTo((3 * 5 + 2 * 1) / 5, 10)
  })

  it('leaves expert-only items out of a comparison', () => {
    const results = score(mixed, [respond('EXPERT', () => 4)], { sharedOnly: true })
    expect(results.criteria.flatMap((entry) => entry.items)).toHaveLength(11)
    expect(results.criteria.some((entry) => entry.name === 'Maintainability')).toBe(false)
  })
})
