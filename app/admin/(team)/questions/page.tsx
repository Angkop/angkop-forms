import type { Metadata } from 'next'
import { SEED_INSTRUMENT } from '@/constants/instrument'
import { requireAdmin } from '@/lib/auth'
import { getLiveInstrument } from '@/lib/instruments'
import { prisma } from '@/lib/prisma'
import { QuestionEditor } from '@/modules/admin/question-editor'

export const metadata: Metadata = { title: 'Questions' }

export default async function QuestionsPage() {
  await requireAdmin()
  const [live, answered] = await Promise.all([
    getLiveInstrument(),
    prisma.response.count({ where: { deleted: false, invite: { isTest: false, deleted: false } } })
  ])
  return (
    <QuestionEditor
      initial={live?.content ?? SEED_INSTRUMENT}
      initialRef={live && { id: live.id, updatedAt: live.updatedAt }}
      answered={answered}
    />
  )
}
