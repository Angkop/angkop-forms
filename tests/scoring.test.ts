import { describe as suite, expect, it } from 'vitest'
import { SEED_INSTRUMENT } from '@/constants/instrument'
import { allItems, forGroup } from '@/lib/instrument-schema'
import { describe, interpret, score, type ScoredResponse } from '@/lib/scoring'

const scale = SEED_INSTRUMENT.scale

function respond(group: ScoredResponse['group'], rate: (code: string) => number): ScoredResponse {
  const items = allItems(forGroup(SEED_INSTRUMENT, group))
  return { group, answers: Object.fromEntries(items.map((item) => [item.code, rate(item.code)])) }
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
  it.each([
    [5, 'Strongly Agree'],
    [4.21, 'Strongly Agree'],
    [4.205, 'Strongly Agree'],
    [4.204, 'Agree'],
    [3.41, 'Agree'],
    [3.4, 'Neutral'],
    [2.61, 'Neutral'],
    [2.6, 'Disagree'],
    [1.81, 'Disagree'],
    [1.8, 'Strongly Disagree'],
    [1, 'Strongly Disagree']
  ])('reads %s as %s', (mean, label) => expect(interpret(mean, scale)).toBe(label))
})

suite('score', () => {
  it('averages item means into criteria, and criteria into the overall mean', () => {
    // Compatibility is 5 throughout and everything else 3, so criterion size must not weight the result.
    const results = score(SEED_INSTRUMENT, [respond('JOB_SEEKER', (code) => (code.startsWith('CO') ? 5 : 3))])
    expect(results.criteria).toHaveLength(6)
    expect(results.criteria.find((entry) => entry.name === 'Compatibility')?.mean).toBe(5)
    expect(results.overall).toBeCloseTo((5 + 3 * 5) / 6, 10)
  })

  it('counts only the people who were asked an item', () => {
    const results = score(SEED_INSTRUMENT, [respond('JOB_SEEKER', () => 2), respond('EXPERT', () => 4)])
    const items = results.criteria.flatMap((entry) => entry.items)
    expect(items.find((entry) => entry.item.code === 'FS1')).toMatchObject({ n: 2, mean: 3, counts: [0, 1, 0, 1, 0] })
    expect(items.find((entry) => entry.item.code === 'MA1')).toMatchObject({ n: 1, mean: 4 })
  })

  it('leaves expert-only items out of a comparison', () => {
    const results = score(SEED_INSTRUMENT, [respond('EXPERT', () => 4)], { sharedOnly: true })
    expect(results.criteria.flatMap((entry) => entry.items)).toHaveLength(24)
    expect(results.criteria.some((entry) => entry.name === 'Maintainability')).toBe(false)
  })
})
