import 'server-only'
import { instrumentContentSchema } from './instrument-schema'
import { prisma } from './prisma'

/** The version respondents see: the newest one published. */
export async function getLiveInstrument() {
  const row = await prisma.instrument.findFirst({
    where: { status: 'PUBLISHED', deleted: false },
    orderBy: { version: 'desc' }
  })
  if (!row) return null
  return { id: row.id, version: row.version ?? 0, content: instrumentContentSchema.parse(row.content) }
}

export async function getDraft() {
  const row = await prisma.instrument.findFirst({
    where: { status: 'DRAFT', deleted: false },
    orderBy: { createdAt: 'desc' }
  })
  if (!row) return null
  return { id: row.id, updatedAt: row.updatedAt.toISOString(), content: instrumentContentSchema.parse(row.content) }
}

export async function listVersions() {
  const rows = await prisma.instrument.findMany({
    where: { status: 'PUBLISHED', deleted: false },
    orderBy: { version: 'desc' }
  })
  return rows.map((row) => ({
    id: row.id,
    version: row.version ?? 0,
    publishedAt: row.publishedAt,
    content: instrumentContentSchema.parse(row.content)
  }))
}
