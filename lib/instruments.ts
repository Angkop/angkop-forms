import 'server-only'
import { instrumentContentSchema } from './instrument-schema'
import { prisma } from './prisma'

/** The one questionnaire everyone answers. `revision` changes on every edit, so a survey left open can tell. */
export async function getLiveInstrument() {
  const row = await prisma.instrument.findFirst({
    where: { status: 'PUBLISHED', deleted: false },
    orderBy: { version: 'desc' }
  })
  if (!row) return null
  return {
    id: row.id,
    updatedAt: row.updatedAt.toISOString(),
    revision: `${row.id}.${row.updatedAt.getTime()}`,
    content: instrumentContentSchema.parse(row.content)
  }
}
