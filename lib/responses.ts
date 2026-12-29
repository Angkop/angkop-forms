import 'server-only'
import { z } from 'zod'
import { prisma } from './prisma'

const profileSchema = z.record(z.string(), z.union([z.string(), z.array(z.string())]))
const commentsSchema = z.record(z.string(), z.string())

/** Submitted responses, oldest first. Test responses never mix with real ones: the caller picks one kind. */
export async function getResponses({ isTest, instrumentId }: { isTest: boolean; instrumentId?: string }) {
  const rows = await prisma.response.findMany({
    where: { deleted: false, instrumentId, invite: { isTest, deleted: false } },
    include: { invite: { select: { group: true } }, answers: { where: { deleted: false } } },
    orderBy: { submittedAt: 'asc' }
  })
  return rows.map((row) => ({
    id: row.id,
    instrumentId: row.instrumentId,
    group: row.invite.group,
    submittedAt: row.submittedAt,
    profile: profileSchema.parse(row.profile),
    comments: commentsSchema.parse(row.comments),
    answers: Object.fromEntries(row.answers.map((answer) => [answer.itemCode, answer.value]))
  }))
}

export type SurveyResponse = Awaited<ReturnType<typeof getResponses>>[number]
