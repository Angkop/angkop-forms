import 'server-only'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export function supabaseEnv() {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) throw new Error('Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY. See .env.example.')
  return { url, key }
}

export async function createSupabase() {
  const store = await cookies()
  const { url, key } = supabaseEnv()
  return createServerClient(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (entries) => {
        try {
          for (const { name, value, options } of entries) store.set(name, value, options)
        } catch {
          // Pages cannot write cookies while rendering. proxy.ts has already refreshed the session.
        }
      }
    }
  })
}
