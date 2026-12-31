'use server'

import { refresh } from 'next/cache'
import { requireAdmin } from '@/lib/auth'
import { findProblems, instrumentContentSchema, type InstrumentContent } from '@/lib/instrument-schema'
import { prisma } from '@/lib/prisma'

/** The saved questionnaire the editor started from. `null` means there was none yet. */
export type SavedRef = { id: string; updatedAt: string } | null
export type SaveResult = { ok: true; saved: SavedRef } | { ok: false; message: string }

const CONFLICT = 'Someone else on the team changed the questions. Copy anything you need, then reload to see theirs.'

/** Changes the questionnaire respondents see, right away. */
export async function saveQuestions(content: InstrumentContent, base: SavedRef): Promise<SaveResult> {
  await requireAdmin()
  const parsed = instrumentContentSchema.safeParse(content)
  if (!parsed.success) return { ok: false, message: 'Some text is too long to save. Shorten it and try again.' }
  const problems = findProblems(parsed.data)
  if (problems.length > 0) return { ok: false, message: problems[0] }

  if (!base) {
    if (await prisma.instrument.findFirst({ where: { status: 'PUBLISHED', deleted: false } })) {
      return { ok: false, message: CONFLICT }
    }
    const newest = await prisma.instrument.aggregate({ _max: { version: true } })
    const created = await prisma.instrument.create({
      data: {
        content: parsed.data,
        status: 'PUBLISHED',
        version: (newest._max.version ?? 0) + 1,
        publishedAt: new Date()
      }
    })
    refresh()
    return { ok: true, saved: { id: created.id, updatedAt: created.updatedAt.toISOString() } }
  }

  const updatedAt = new Date()
  const { count } = await prisma.instrument.updateMany({
    where: { id: base.id, status: 'PUBLISHED', deleted: false, updatedAt: new Date(base.updatedAt) },
    data: { content: parsed.data, updatedAt }
  })
  if (count === 0) return { ok: false, message: CONFLICT }
  refresh()
  return { ok: true, saved: { id: base.id, updatedAt: updatedAt.toISOString() } }
}
