import 'server-only'
import { z } from 'zod'
import type { Prisma } from '@/generated/prisma/client'
import { instrumentContentSchema } from './instrument-schema'
import { prisma } from './prisma'

export const profileSchema = z.record(z.string(), z.union([z.string(), z.array(z.string())]))
const commentsSchema = z.record(z.string(), z.string())

const include = {
  invite: { select: { group: true, isTest: true } },
  answers: { where: { deleted: false } }
} satisfies Prisma.ResponseInclude

type Row = Prisma.ResponseGetPayload<{ include: typeof include }>

const toResponse = (row: Row) => ({
  id: row.id,
  instrumentId: row.instrumentId,
  group: row.invite.group,
  submittedAt: row.submittedAt,
  profile: profileSchema.parse(row.profile),
  comments: commentsSchema.parse(row.comments),
  answers: Object.fromEntries(row.answers.map((answer) => [answer.itemCode, answer.value]))
})

export type SurveyResponse = ReturnType<typeof toResponse>

/** Submitted responses, oldest first. Test responses never mix with real ones: the caller picks one kind. */
export async function getResponses({ isTest, instrumentId }: { isTest: boolean; instrumentId?: string }) {
  const rows = await prisma.response.findMany({
    where: { deleted: false, instrumentId, invite: { isTest, deleted: false } },
    include,
    orderBy: { submittedAt: 'asc' }
  })
  return rows.map(toResponse)
}

/** One response, with the version of the questions it answered. */
export async function getResponse(id: string) {
  const row = await prisma.response.findFirst({
    where: { id, deleted: false, invite: { deleted: false } },
    include: { ...include, instrument: true }
  })
  if (!row) return null
  return {
    ...toResponse(row),
    isTest: row.invite.isTest,
    version: row.instrument.version,
    content: instrumentContentSchema.parse(row.instrument.content)
  }
}
