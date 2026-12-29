import 'dotenv/config'
import { createInterface } from 'node:readline/promises'
import { PrismaPg } from '@prisma/adapter-pg'
import { z } from 'zod'
import { PrismaClient, type Prisma } from '../generated/prisma/client'

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL })
})

const args = z.tuple([z.string().trim().toLowerCase().pipe(z.email()), z.enum(['admin', 'responder'])])

async function askPassword(email: string) {
  const terminal = createInterface({ input: process.stdin, output: process.stdout })
  const password = await terminal.question(`Password for ${email} (at least 8 characters): `)
  terminal.close()
  if (password.length < 8) throw new Error('The password needs at least 8 characters. Nothing was changed.')
  return password
}

/** Adds a ready-to-use login straight to Supabase's own tables, so no confirmation email is involved. */
async function createLogin(tx: Prisma.TransactionClient, email: string, password: string) {
  const [login] = await tx.$queryRaw<{ id: string }[]>`
    INSERT INTO auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data,
      raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change,
      email_change_token_new
    ) VALUES (
      '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', ${email},
      extensions.crypt(${password}, extensions.gen_salt('bf', 10)), now(),
      '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
    ) RETURNING id::text`
  await tx.$executeRaw`
    INSERT INTO auth.identities (id, user_id, provider_id, provider, identity_data, created_at, updated_at)
    VALUES (
      gen_random_uuid(), ${login.id}::uuid, ${login.id}, 'email',
      jsonb_build_object('sub', ${login.id}::text, 'email', ${email}::text, 'email_verified', true), now(), now()
    )`
  return login.id
}

async function main() {
  const parsed = args.safeParse(process.argv.slice(2))
  if (!parsed.success) throw new Error('Use it like this: pnpm role person@example.com admin (or responder)')
  const [email, name] = parsed.data
  const role = name === 'admin' ? 'ADMIN' : 'RESPONDER'

  const [existing] = await prisma.$queryRaw<{ id: string }[]>`SELECT id::text FROM auth.users WHERE email = ${email}`
  if (existing && role === 'RESPONDER') {
    const otherAdmins = await prisma.user.count({ where: { role: 'ADMIN', deleted: false, id: { not: existing.id } } })
    if (otherAdmins === 0) throw new Error('This is the only admin. Make someone else an admin first.')
  }
  const password = existing ? null : await askPassword(email)

  await prisma.$transaction(async (tx) => {
    const id = existing?.id ?? (await createLogin(tx, email, password ?? ''))
    // A login that was removed and made again has a new id, so the row is matched by email.
    await tx.user.upsert({
      where: { email },
      create: { id, email, role },
      update: { id, role, deleted: false }
    })
  })
  process.stdout.write(`${email} is now ${role === 'ADMIN' ? 'an admin' : 'a responder, without admin access'}.\n`)
}

main()
  .catch((error: Error) => {
    process.stderr.write(`${error.message}\n`)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
