'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import { isTeamEmail } from '@/lib/auth'
import { createSupabase } from '@/lib/supabase'

const credentials = z.object({ email: z.string().trim().min(1), password: z.string().min(1) })

export async function signIn(_previous: string | null, form: FormData): Promise<string | null> {
  const parsed = credentials.safeParse(Object.fromEntries(form))
  if (!parsed.success) return 'Enter your email and password.'

  const supabase = await createSupabase()
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data)
  if (error && error.status !== 400) return 'Sign-in is not available right now. Try again in a minute.'
  if (error) return 'That email and password do not match.'
  if (!isTeamEmail(data.user.email)) {
    await supabase.auth.signOut()
    return 'This account is not on the team list.'
  }
  redirect('/admin')
}

export async function signOut() {
  const supabase = await createSupabase()
  await supabase.auth.signOut()
  redirect('/admin/login')
}
