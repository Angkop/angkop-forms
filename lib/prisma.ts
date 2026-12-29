import 'server-only'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@/generated/prisma/client'

const create = () => new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) })

// Reused across hot reloads in development, so each reload does not open new connections.
const store = globalThis as typeof globalThis & { prisma?: ReturnType<typeof create> }

export const prisma = store.prisma ?? create()

if (process.env.NODE_ENV !== 'production') store.prisma = prisma
