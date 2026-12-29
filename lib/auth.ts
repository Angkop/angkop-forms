import 'server-only'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { createSupabase } from './supabase'

export function isTeamEmail(email: string | undefined) {
  if (!email) return false
  const allowed = (process.env.ADMIN_EMAILS ?? '').split(',').map((entry) => entry.trim().toLowerCase())
  return allowed.filter(Boolean).includes(email.toLowerCase())
}

/** The signed-in team member's email, or null. Asks Supabase to verify the session every request. */
export const getTeamEmail = cache(async () => {
  const supabase = await createSupabase()
  const { data } = await supabase.auth.getUser()
  return isTeamEmail(data.user?.email) ? (data.user?.email ?? null) : null
})

/** Call first in every admin page, action and export. A layout check alone would not protect them. */
export async function requireTeam() {
  const email = await getTeamEmail()
  if (!email) redirect('/admin/login')
  return email
}
