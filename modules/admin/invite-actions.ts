'use server'

import { randomBytes } from 'node:crypto'
import { refresh } from 'next/cache'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth'
import { findMissingStudyDetails, GROUP_VALUES } from '@/lib/instrument-schema'
import { getLiveInstrument } from '@/lib/instruments'
import { prisma } from '@/lib/prisma'

const createSchema = z.object({
  group: z.enum(GROUP_VALUES),
  count: z.number().int().min(1).max(50),
  isTest: z.boolean()
})

/** Returns a message when nothing was created, or null when it worked. */
export async function createInvites(input: z.infer<typeof createSchema>): Promise<string | null> {
  await requireAdmin()
  const parsed = createSchema.safeParse(input)
  if (!parsed.success) return 'Choose between 1 and 50 links.'
  const { group, count, isTest } = parsed.data

  if (!isTest) {
    const live = await getLiveInstrument()
    if (!live) return 'Add the questions first.'
    if (findMissingStudyDetails(live.content).length > 0) {
      return 'Real links need the contact, retention date and Angkop link. Add them in Questions and save.'
    }
  }
  await prisma.invite.createMany({
    data: Array.from({ length: count }, () => ({ code: randomBytes(15).toString('base64url'), group, isTest }))
  })
  refresh()
  return null
}

/** Deletes a link, and its response if it has one. Both rows stay in the database, marked as deleted.
    `isAnswered` is what the team saw when they confirmed, so an answer that has just come in is never lost.
    Returns a message when nothing was deleted. */
export async function deleteInvite(id: string, isAnswered: boolean): Promise<string | null> {
  await requireAdmin()
  const inviteId = z.string().parse(id)
  const isGone = await prisma.$transaction(async (tx) => {
    const { count } = await tx.invite.updateMany({
      where: { id: inviteId, deleted: false, ...(z.boolean().parse(isAnswered) ? {} : { response: null }) },
      data: { deleted: true }
    })
    if (count === 0) return false
    await tx.response.updateMany({ where: { inviteId, deleted: false }, data: { deleted: true } })
    return true
  })
  refresh()
  return isGone ? null : 'Nothing was deleted, because this link was just answered or already deleted.'
}

/** Takes several responses out of the results at once. Each one's link stays used. */
export async function removeResponses(ids: string[]) {
  await requireAdmin()
  await prisma.response.updateMany({
    where: { id: { in: z.array(z.string()).min(1).max(500).parse(ids) }, deleted: false },
    data: { deleted: true }
  })
  refresh()
}
