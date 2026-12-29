import type { Metadata } from 'next'
import { SEED_INSTRUMENT } from '@/constants/instrument'
import { requireAdmin } from '@/lib/auth'
import { getDraft, getLiveInstrument } from '@/lib/instruments'
import { prisma } from '@/lib/prisma'
import { QuestionEditor } from '@/modules/admin/question-editor'

export const metadata: Metadata = { title: 'Questions' }

export default async function QuestionsPage() {
  await requireAdmin()
  const [live, draft] = await Promise.all([getLiveInstrument(), getDraft()])
  const answered = live
    ? await prisma.response.count({ where: { instrumentId: live.id, deleted: false, invite: { isTest: false } } })
    : 0
  return (
    <QuestionEditor
      // Starts over from the saved content after publishing or discarding.
      key={`${live?.id}-${draft?.id}`}
      initial={draft?.content ?? live?.content ?? SEED_INSTRUMENT}
      initialDraft={draft && { id: draft.id, updatedAt: draft.updatedAt }}
      liveVersion={live?.version ?? 0}
      answered={answered}
    />
  )
}
