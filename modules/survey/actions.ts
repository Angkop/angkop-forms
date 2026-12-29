'use server'

import { Prisma } from '@/generated/prisma/client'
import { buildSubmissionSchema } from '@/lib/instrument-schema'
import { getLiveInstrument } from '@/lib/instruments'
import { prisma } from '@/lib/prisma'

export type SubmitResult = 'saved' | 'used' | 'changed' | 'invalid'

export async function submitSurvey(code: string, payload: unknown): Promise<SubmitResult> {
  if (typeof code !== 'string') return 'invalid'
  const invite = await prisma.invite.findFirst({ where: { code, deleted: false }, include: { response: true } })
  if (!invite) return 'invalid'
  if (invite.response) return 'used'

  const live = await getLiveInstrument()
  if (!live) return 'invalid'
  // The team published new wording while this person was answering.
  const claimed = typeof payload === 'object' && payload !== null && 'instrumentId' in payload && payload.instrumentId
  if (claimed !== live.id) return 'changed'

  // The group comes from the invite, never from the browser.
  const parsed = buildSubmissionSchema(live.content, invite.group).safeParse(payload)
  if (!parsed.success) return 'invalid'
  const { consentedAt, profile, answers, comments } = parsed.data

  const now = new Date()
  const consented = new Date(consentedAt)
  try {
    // One nested create is one transaction: the response and all its answers, or nothing.
    await prisma.response.create({
      data: {
        invite: { connect: { id: invite.id, deleted: false } },
        instrument: { connect: { id: live.id } },
        consentedAt: consented > now ? now : consented,
        profile,
        comments: Object.fromEntries(Object.entries(comments).filter(([, text]) => text)) as Record<string, string>,
        submittedAt: now,
        answers: { create: Object.entries(answers).map(([itemCode, value]) => ({ itemCode, value })) }
      }
    })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return 'used'
    throw error
  }
  return 'saved'
}
