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
    if (!live) return 'Publish the questions first.'
    if (findMissingStudyDetails(live.content).length > 0) {
      return 'Real links need the contact, retention date and Angkop link. Add them in Questions and publish.'
    }
  }
  await prisma.invite.createMany({
    data: Array.from({ length: count }, () => ({ code: randomBytes(15).toString('base64url'), group, isTest }))
  })
  refresh()
  return null
}

/** Closes a link nobody has answered. */
export async function closeInvite(id: string) {
  await requireAdmin()
  await prisma.invite.updateMany({
    where: { id: z.string().parse(id), deleted: false, response: null },
    data: { deleted: true }
  })
  refresh()
}

/** Takes a response out of the results. The row stays in the database, and its link stays used. */
export async function removeResponse(inviteId: string) {
  await requireAdmin()
  await prisma.response.updateMany({
    where: { inviteId: z.string().parse(inviteId), deleted: false },
    data: { deleted: true }
  })
  refresh()
}
