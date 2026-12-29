import type { Metadata } from 'next'
import { Button } from '@/components/ui/button'
import { requireTeam } from '@/lib/auth'
import { signOut } from '@/modules/admin/auth-actions'
import { AdminNav } from '@/modules/admin/admin-nav'

export const metadata: Metadata = { title: 'Dashboard' }

export default async function TeamLayout({ children }: { children: React.ReactNode }) {
  await requireTeam()
  return (
    <>
      <header className='border-b'>
        <div className='mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 px-4 sm:px-6'>
          <AdminNav />
          <form action={signOut}>
            <Button type='submit' variant='ghost' size='sm'>
              Sign out
            </Button>
          </form>
        </div>
      </header>
      <main className='mx-auto max-w-5xl px-4 py-8 sm:px-6'>{children}</main>
    </>
  )
}
