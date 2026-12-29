import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

/** Keeps the team's session fresh. It does not decide who may enter: lib/auth.ts does that. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) return response

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (entries) => {
        for (const { name, value } of entries) request.cookies.set(name, value)
        response = NextResponse.next({ request })
        for (const { name, value, options } of entries) response.cookies.set(name, value, options)
      }
    }
  })
  await supabase.auth.getUser()
  return response
}

export const config = { matcher: '/admin/:path*' }
