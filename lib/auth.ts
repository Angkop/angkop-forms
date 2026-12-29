import 'server-only'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { prisma } from './prisma'
import { createSupabase } from './supabase'

/** Roles are in the database, by login id rather than email, so signing up with an admin's address gains nothing. */
export async function isAdmin(userId: string) {
  const user = await prisma.user.findFirst({ where: { id: userId, role: 'ADMIN', deleted: false } })
  return user !== null
}

/** The signed-in admin's email, or null. Checks the session and the role on every request. */
export const getAdminEmail = cache(async () => {
  const supabase = await createSupabase()
  const { data } = await supabase.auth.getUser()
  if (!data.user || !(await isAdmin(data.user.id))) return null
  return data.user.email ?? null
})

/** Call first in every admin page, action and export. A layout check alone would not protect them. */
export async function requireAdmin() {
  const email = await getAdminEmail()
  if (!email) redirect('/admin/login')
  return email
}
