import type { Metadata } from 'next'
import { TIME_ZONE } from '@/constants/study'
import { requireAdmin } from '@/lib/auth'
import { findMissingStudyDetails, identify, instrumentContentSchema } from '@/lib/instrument-schema'
import { getLiveInstrument } from '@/lib/instruments'
import { prisma } from '@/lib/prisma'
import { profileSchema } from '@/lib/responses'
import { InviteManager } from '@/modules/admin/invite-manager'

export const metadata: Metadata = { title: 'Links' }

export default async function InvitesPage() {
  await requireAdmin()
  const [live, rows] = await Promise.all([
    getLiveInstrument(),
    prisma.invite.findMany({
      where: { deleted: false },
      include: { response: { include: { instrument: true } } },
      orderBy: { number: 'asc' }
    })
  ])
  // Counts only the links still in the list, real and test apart, so deleted ones leave no gaps.
  const position = { real: 0, test: 0 }
  const invites = rows.map(({ id, code, group, isTest, response }) => ({
    id,
    number: (position[isTest ? 'test' : 'real'] += 1),
    code,
    group,
    isTest,
    person:
      response && !response.deleted
        ? identify(instrumentContentSchema.parse(response.instrument.content), profileSchema.parse(response.profile))
        : null,
    status: response ? (response.deleted ? ('removed' as const) : ('answered' as const)) : ('waiting' as const),
    answeredOn: response?.submittedAt.toLocaleDateString('en-PH', { timeZone: TIME_ZONE, dateStyle: 'medium' })
  }))
  return <InviteManager invites={invites.toReversed()} missing={live ? findMissingStudyDetails(live.content) : []} />
}
