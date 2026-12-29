import type { Metadata } from 'next'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { requireAdmin } from '@/lib/auth'
import { AdminSidebar } from '@/modules/admin/admin-sidebar'

export const metadata: Metadata = { title: 'Dashboard' }

export default async function TeamLayout({ children }: { children: React.ReactNode }) {
  const email = await requireAdmin()
  return (
    <SidebarProvider>
      <AdminSidebar email={email} />
      <SidebarInset className='min-w-0 bg-canvas'>
        <header className='flex h-14 items-center border-b bg-background px-4 md:hidden'>
          <SidebarTrigger />
          <span className='ml-3 font-heading font-semibold'>Angkop survey</span>
        </header>
        <div className='mx-auto w-full max-w-6xl px-4 py-8 sm:px-8 sm:py-10'>{children}</div>
      </SidebarInset>
    </SidebarProvider>
  )
}
