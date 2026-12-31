import { describe, expect, it } from 'vitest'
import { ISO_25010_2011, SEED_INSTRUMENT } from '@/constants/instrument'
import { toCsv } from '@/lib/csv'
import { toPrintable } from '@/lib/printable-text'
import {
  allItems,
  buildSubmissionSchema,
  findProblems,
  forGroup,
  instrumentContentSchema,
  type InstrumentContent
} from '@/lib/instrument-schema'

const ready: InstrumentContent = {
  ...SEED_INSTRUMENT,
  contact: 'team@example.com',
  retainUntil: 'June 2027',
  appUrl: 'https://example.com'
}

const valid = {
  revision: 'v1',
  consentedAt: new Date().toISOString(),
  profile: {
    name: 'Ana Cruz',
    email: 'ana@example.com',
    ageRange: '21–23',
    status: 'Student',
    field: 'Nursing',
    platforms: ['Indeed']
  },
  answers: Object.fromEntries(allItems(forGroup(ready, 'JOB_SEEKER')).map((item) => [item.code, 4])),
  comments: { mostUseful: 'The match scores', improvements: 'Loading time' }
}

describe('seed questionnaire', () => {
  it('asks experts all 14 statements, and job seekers all but Maintainability', () => {
    const [seekers, experts] = (['JOB_SEEKER', 'EXPERT'] as const).map((group) => forGroup(SEED_INSTRUMENT, group))
    expect(allItems(experts)).toHaveLength(14)
    expect(allItems(seekers)).toHaveLength(12)
    expect(seekers.criteria).toEqual(experts.criteria.filter(({ name }) => name !== 'Maintainability'))
    expect(SEED_INSTRUMENT.criteria).toHaveLength(7)
    for (const criterion of SEED_INSTRUMENT.criteria) {
      expect(criterion.items).toHaveLength(2)
      expect(ISO_25010_2011).toHaveProperty(criterion.name)
    }
  })

  it('needs only the study details before it can be published', () => {
    expect(instrumentContentSchema.safeParse(SEED_INSTRUMENT).success).toBe(true)
    expect(findProblems(SEED_INSTRUMENT)).toHaveLength(3)
    expect(findProblems(ready)).toEqual([])
  })
})

describe('findProblems', () => {
  it('reports repeated codes and empty statements', () => {
    const [first, ...rest] = ready.criteria
    const items = [...first.items, { ...first.items[0], id: 'extra', statement: '' }]
    const problems = findProblems({ ...ready, criteria: [{ ...first, items }, ...rest] })
    expect(problems).toEqual(['Item code FS1 is used twice.', 'Item FS1 has no statement.'])
  })
})

describe('submission', () => {
  const schema = buildSubmissionSchema(ready, 'JOB_SEEKER')
  const accepts = (change: object) => schema.safeParse({ ...valid, ...change }).success

  it('accepts a complete response', () => expect(accepts({})).toBe(true))

  it('rejects missing, extra, fractional and out-of-range ratings', () => {
    const missing: Record<string, number> = { ...valid.answers }
    delete missing.FS1
    expect(accepts({ answers: missing })).toBe(false)
    expect(accepts({ answers: { ...valid.answers, XX1: 4 } })).toBe(false)
    expect(accepts({ answers: { ...valid.answers, FS1: 4.5 } })).toBe(false)
    expect(accepts({ answers: { ...valid.answers, FS1: 6 } })).toBe(false)
  })

  it('rejects missing consent, unknown choices and long comments', () => {
    expect(accepts({ consentedAt: undefined })).toBe(false)
    expect(accepts({ profile: { ...valid.profile, status: 'Retired' } })).toBe(false)
    expect(accepts({ comments: { ...valid.comments, mostUseful: 'x'.repeat(2001) } })).toBe(false)
  })

  it('requires every comment question', () => {
    expect(accepts({ comments: { mostUseful: 'The match scores' } })).toBe(false)
    expect(accepts({ comments: { ...valid.comments, improvements: '  ' } })).toBe(false)
  })
})

describe('email question', () => {
  const schema = buildSubmissionSchema(ready, 'JOB_SEEKER')
  const send = (email: string) => schema.safeParse({ ...valid, profile: { ...valid.profile, email } })

  it('tidies a valid address and rejects an incomplete one', () => {
    expect(send(' Ana@Example.com ').data?.profile.email).toBe('ana@example.com')
    expect(send('ana@example').success).toBe(false)
    expect(send('').success).toBe(false)
  })

  it('blocks publishing while the consent text denies it', () => {
    const consent = 'We do not ask for your name or email address in this survey.'
    expect(findProblems({ ...ready, consent })).toHaveLength(1)
  })
})

describe('toCsv', () => {
  it('quotes text and disarms formulas', () => {
    expect(toCsv([['a,b', 'say "hi"', '=1+1', '-2', 5]])).toBe(`\uFEFF"a,b","say ""hi""",'=1+1,'-2,5\r\n`)
  })
})

describe('toPrintable', () => {
  it('keeps Filipino names, and drops emoji instead of printing wrong letters', () => {
    expect(toPrintable('Niño Dela Peña 👍 “ok”')).toBe('Niño Dela Peña  “ok”')
  })
})
