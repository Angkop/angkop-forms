'use client'

import {
  ChartNoAxesColumnIcon,
  ExternalLinkIcon,
  LayoutDashboardIcon,
  LinkIcon,
  ListChecksIcon,
  LogOutIcon,
  UsersIcon
} from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BeaverMark } from '@/components/brand/beaver'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar
} from '@/components/ui/sidebar'
import { signOut } from './auth-actions'

const PAGES = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboardIcon },
  { href: '/admin/invites', label: 'Links', icon: LinkIcon },
  { href: '/admin/participants', label: 'Participants', icon: UsersIcon },
  { href: '/admin/results', label: 'Results', icon: ChartNoAxesColumnIcon },
  { href: '/admin/questions', label: 'Questions', icon: ListChecksIcon }
]

export const AdminSidebar = ({ email }: { email: string }) => {
  const pathname = usePathname()
  const { setOpenMobile } = useSidebar()
  return (
    <Sidebar>
      <SidebarHeader className='flex-row items-center gap-3 px-4 pt-5 pb-4'>
        <BeaverMark />
        <span className='font-heading text-lg leading-tight font-semibold text-white'>Angkop survey</span>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu className='gap-1'>
            {PAGES.map(({ href, label, icon: Icon }) => (
              <SidebarMenuItem key={href}>
                <SidebarMenuButton
                  asChild
                  isActive={pathname === href}
                  className='h-10 gap-3 px-3 data-active:bg-white data-active:text-forest'
                >
                  <Link
                    href={href}
                    aria-current={pathname === href ? 'page' : undefined}
                    onClick={() => setOpenMobile(false)}
                  >
                    <Icon />
                    {label}
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className='pb-4'>
        <SidebarMenu className='gap-1'>
          <SidebarMenuItem>
            <SidebarMenuButton asChild className='h-10 gap-3 px-3'>
              <a href='/components-playground' target='_blank'>
                <ExternalLinkIcon />
                See it as a tester
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <form action={signOut}>
              <SidebarMenuButton type='submit' className='h-10 gap-3 px-3'>
                <LogOutIcon />
                Sign out
              </SidebarMenuButton>
            </form>
          </SidebarMenuItem>
        </SidebarMenu>
        <p className='truncate px-3 pt-2 text-xs text-sidebar-foreground/80' title={email}>
          {email}
        </p>
      </SidebarFooter>
    </Sidebar>
  )
}
