import 'dotenv/config'
import { randomBytes } from 'node:crypto'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../generated/prisma/client'
import { GROUPS, TARGETS } from '../constants/study'
import {
  allItems,
  buildSubmissionSchema,
  forGroup,
  instrumentContentSchema,
  type InstrumentContent,
  type RespondentGroup
} from '../lib/instrument-schema'

/** Made-up answers for trying out Results and the exports. They are all test responses, so they never count.
      pnpm sample            adds 30 job seekers and 10 experts
      pnpm sample remove     takes them out again
      pnpm sample dry-run    does everything `add` does, then undoes it */
const PREFIX = 'sample-'
const COMMANDS = ['add', 'remove', 'dry-run']
const DAY = 24 * 60 * 60 * 1000

const FIRST_NAMES = ['Ana', 'Ben', 'Carla', 'Diego', 'Ella', 'Francis', 'Grace', 'Hector', 'Iris', 'Joaquin']
const LAST_NAMES = ['Sample', 'Example', 'Trial', 'Demo']
const COMMENTS = [
  'The match score made it easy to pick which jobs to open first.',
  'Seeing which skills I am missing was the most helpful part.',
  'It would help to have more jobs outside Metro Manila.',
  'The first load felt a little slow on my phone.',
  'Saving jobs and tracking their status in one place is useful.'
]

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL })
})

/** The same numbers on every run, so the charts can be compared before and after a change. */
function makeRandom(seed: number) {
  let state = seed
  return () => {
    state = (state * 48271) % 2147483647
    return state / 2147483647
  }
}
const random = makeRandom(2026)
const pick = <T>(values: T[]) => values[Math.floor(random() * values.length)]

function makeAnswers(content: InstrumentContent, group: RespondentGroup, index: number) {
  const view = forGroup(content, group)
  const name = `${FIRST_NAMES[index % FIRST_NAMES.length]} ${LAST_NAMES[Math.floor(index / FIRST_NAMES.length)]}`
  // Each person leans a little higher or lower, and experts are slightly stricter.
  const lean = (group === 'EXPERT' ? 3.8 : 4.2) + (random() - 0.5)
  const rate = () => Math.min(5, Math.max(1, Math.round(lean + (random() - 0.5) * 2.4)))
  return {
    revision: 'sample',
    consentedAt: new Date().toISOString(),
    profile: Object.fromEntries(
      view.profile.map((field) => {
        if (field.type === 'name') return [field.id, name]
        if (field.type === 'email') return [field.id, `${name.toLowerCase().replace(' ', '.')}@example.com`]
        if (field.type === 'text') return [field.id, group === 'EXPERT' ? 'Software Engineer' : 'Computer Science']
        return [field.id, field.type === 'multi' ? [pick(field.options)] : pick(field.options)]
      })
    ),
    answers: Object.fromEntries(allItems(view).map((item) => [item.code, rate()])),
    comments: Object.fromEntries(view.openQuestions.map((question) => [question.id, pick(COMMENTS)]))
  }
}

class Undo extends Error {}

async function add(isDryRun: boolean) {
  const existing = await prisma.invite.count({ where: { code: { startsWith: PREFIX }, deleted: false } })
  if (existing > 0) throw new Error(`There are already ${existing} sample links. Run "pnpm sample remove" first.`)
  const instrument = await prisma.instrument.findFirst({
    where: { status: 'PUBLISHED', deleted: false },
    orderBy: { version: 'desc' }
  })
  if (!instrument) throw new Error('There is no questionnaire yet. Run "pnpm db:seed" first.')
  const content = instrumentContentSchema.parse(instrument.content)

  const people = GROUPS.flatMap((group) =>
    Array.from({ length: TARGETS[group] }, (_, index) => ({
      code: `${PREFIX}${randomBytes(12).toString('base64url')}`,
      group,
      // The same check a real submission goes through.
      submission: buildSubmissionSchema(content, group).parse(makeAnswers(content, group, index)),
      submittedAt: new Date(Date.now() - Math.floor(random() * 10 * DAY))
    }))
  )

  try {
    await prisma.$transaction(
      async (tx) => {
        await tx.invite.createMany({ data: people.map(({ code, group }) => ({ code, group, isTest: true })) })
        const invites = await tx.invite.findMany({ where: { code: { in: people.map(({ code }) => code) } } })
        const inviteIds = new Map(invites.map(({ code, id }) => [code, id]))
        const responses = await tx.response.createManyAndReturn({
          data: people.map(({ code, submission, submittedAt }) => ({
            inviteId: inviteIds.get(code) ?? '',
            instrumentId: instrument.id,
            consentedAt: submittedAt,
            submittedAt,
            profile: submission.profile,
            comments: submission.comments as Record<string, string>
          })),
          select: { id: true, inviteId: true }
        })
        const responseIds = new Map(responses.map(({ id, inviteId }) => [inviteId, id]))
        const { count } = await tx.answer.createMany({
          data: people.flatMap(({ code, submission }) =>
            Object.entries(submission.answers).map(([itemCode, value]) => ({
              responseId: responseIds.get(inviteIds.get(code) ?? '') ?? '',
              itemCode,
              value
            }))
          )
        })
        process.stdout.write(`${responses.length} sample people with ${count} ratings.\n`)
        if (isDryRun) throw new Undo()
      },
      { timeout: 60_000 }
    )
  } catch (error) {
    if (!(error instanceof Undo)) throw error
    process.stdout.write('Dry run, so nothing was saved.\n')
    return
  }
  process.stdout.write('Added. Choose Test on the Results and Participants pages to see them.\n')
}

/** Marks them as deleted, like everything else in this app. */
async function remove() {
  const invite = { code: { startsWith: PREFIX }, isTest: true }
  const [, { count }] = await prisma.$transaction([
    prisma.response.updateMany({ where: { invite, deleted: false }, data: { deleted: true } }),
    prisma.invite.updateMany({ where: { ...invite, deleted: false }, data: { deleted: true } })
  ])
  process.stdout.write(`${count} sample people removed.\n`)
}

async function main() {
  const command = process.argv[2] ?? 'add'
  if (!COMMANDS.includes(command)) throw new Error('Use "pnpm sample", "pnpm sample remove" or "pnpm sample dry-run".')
  if (command === 'remove') await remove()
  else await add(command === 'dry-run')
}

main()
  .catch((error: Error) => {
    process.stderr.write(`${error.message}\n`)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
