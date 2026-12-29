'use server'

import { refresh } from 'next/cache'
import { requireAdmin } from '@/lib/auth'
import { findProblems, instrumentContentSchema, type InstrumentContent } from '@/lib/instrument-schema'
import { getDraft } from '@/lib/instruments'
import { prisma } from '@/lib/prisma'

export type SaveResult = { ok: true; draft: DraftRef } | { ok: false; message: string }
/** Which draft the editor started from. `null` means it started from the live version. */
export type DraftRef = { id: string; updatedAt: string } | null

const CONFLICT = 'Someone else on the team changed this draft. Copy anything you need, then reload to see theirs.'

export async function saveDraft(content: InstrumentContent, base: DraftRef): Promise<SaveResult> {
  await requireAdmin()
  const parsed = instrumentContentSchema.safeParse(content)
  if (!parsed.success) return { ok: false, message: 'Some text is too long to save. Shorten it and try again.' }

  const current = await getDraft()
  if (current?.id !== base?.id) return { ok: false, message: CONFLICT }
  if (!base) {
    const created = await prisma.instrument.create({ data: { content: parsed.data } })
    return { ok: true, draft: { id: created.id, updatedAt: created.updatedAt.toISOString() } }
  }
  const updatedAt = new Date()
  const { count } = await prisma.instrument.updateMany({
    where: { id: base.id, status: 'DRAFT', deleted: false, updatedAt: new Date(base.updatedAt) },
    data: { content: parsed.data, updatedAt }
  })
  if (count === 0) return { ok: false, message: CONFLICT }
  return { ok: true, draft: { id: base.id, updatedAt: updatedAt.toISOString() } }
}

/** Makes the draft the version respondents see. Returns a message if it could not. */
export async function publishDraft(base: NonNullable<DraftRef>): Promise<string | null> {
  await requireAdmin()
  const draft = await getDraft()
  if (!draft || draft.id !== base.id || draft.updatedAt !== base.updatedAt) return CONFLICT
  const problems = findProblems(draft.content)
  if (problems.length > 0) return problems[0]

  const newest = await prisma.instrument.aggregate({ _max: { version: true } })
  const { count } = await prisma.instrument.updateMany({
    where: { id: draft.id, status: 'DRAFT', deleted: false, updatedAt: new Date(draft.updatedAt) },
    data: { status: 'PUBLISHED', version: (newest._max.version ?? 0) + 1, publishedAt: new Date() }
  })
  if (count === 0) return CONFLICT
  refresh()
  return null
}

export async function discardDraft(base: NonNullable<DraftRef>) {
  await requireAdmin()
  await prisma.instrument.updateMany({ where: { id: base.id, status: 'DRAFT' }, data: { deleted: true } })
  refresh()
}
