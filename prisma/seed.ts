import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { SEED_INSTRUMENT } from '../constants/instrument'
import { PrismaClient } from '../generated/prisma/client'

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL })
})

async function main() {
  const existing = await prisma.instrument.findFirst({ where: { deleted: false } })
  if (existing) {
    process.stdout.write('A questionnaire already exists, so nothing was changed.\n')
    return
  }
  await prisma.instrument.create({
    data: { version: 1, status: 'PUBLISHED', publishedAt: new Date(), content: SEED_INSTRUMENT }
  })
  process.stdout.write('Added version 1 of the ISO/IEC 25010:2011 questionnaire.\n')
}

main().finally(() => prisma.$disconnect())
