import { expect, it } from 'vitest'
import { SEED_INSTRUMENT } from '@/constants/instrument'
import { breakdowns, countByDay } from '@/lib/dashboard'

const at = (iso: string, group: 'JOB_SEEKER' | 'EXPERT' = 'JOB_SEEKER') => ({
  group,
  submittedAt: new Date(iso),
  profile: { ageRange: '21–23', platforms: ['Indeed', 'LinkedIn'] }
})

it('counts days in Manila time and keeps the empty ones', () => {
  // 17:00 UTC on the 1st is already the 2nd in Manila.
  const responses = [at('2027-01-01T17:00:00Z'), at('2027-01-04T01:00:00Z', 'EXPERT')]
  expect(countByDay(responses, new Date('2027-01-04T10:00:00Z'), 'Asia/Manila')).toEqual([
    { date: '2027-01-02', JOB_SEEKER: 1, EXPERT: 0 },
    { date: '2027-01-03', JOB_SEEKER: 0, EXPERT: 0 },
    { date: '2027-01-04', JOB_SEEKER: 0, EXPERT: 1 }
  ])
})

it('counts each choice, and people rather than ticks for a multiple-choice question', () => {
  const result = breakdowns(SEED_INSTRUMENT, [at('2027-01-01T00:00:00Z'), at('2027-01-01T00:00:00Z')])
  const platforms = result.find((entry) => entry.id === 'platforms')
  expect(platforms?.asked).toBe(2)
  expect(platforms?.choices.find((choice) => choice.label === 'Indeed')?.count).toBe(2)
})
