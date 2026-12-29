import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { BeaverMark } from '@/components/brand/beaver'
import { Lodge } from '@/components/brand/lodge'
import { getAdminEmail } from '@/lib/auth'
import { LoginForm } from '@/modules/admin/login-form'

export const metadata: Metadata = { title: 'Team sign-in' }

export default async function LoginPage() {
  if (await getAdminEmail()) redirect('/admin')
  return (
    <main className='grid min-h-dvh lg:grid-cols-2'>
      <div className='mx-auto flex w-full max-w-md flex-col justify-center px-6 py-16'>
        <BeaverMark className='size-12' />
        <h1 className='mt-6 text-4xl font-semibold tracking-tight'>Team sign-in</h1>
        <p className='mt-3 text-muted-foreground'>
          For the Angkop research team. Participants open the survey with their personal link.
        </p>
        <LoginForm />
      </div>
      <div className='relative hidden flex-col justify-end overflow-hidden bg-forest lg:flex'>
        <Lodge total={10} built={7} className='px-8' />
      </div>
    </main>
  )
}
