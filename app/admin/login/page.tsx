import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getTeamEmail } from '@/lib/auth'
import { LoginForm } from '@/modules/admin/login-form'

export const metadata: Metadata = { title: 'Team sign-in' }

export default async function LoginPage() {
  if (await getTeamEmail()) redirect('/admin')
  return (
    <main className='mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-5 py-16'>
      <h1 className='text-2xl font-semibold tracking-tight'>Team sign-in</h1>
      <p className='mt-2 text-muted-foreground'>For the Angkop research team. Participants use their personal link.</p>
      <LoginForm />
    </main>
  )
}
