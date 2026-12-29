'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

const PAGES = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/invites', label: 'Links' },
  { href: '/admin/results', label: 'Results' },
  { href: '/admin/questions', label: 'Questions' }
]

export const AdminNav = () => {
  const pathname = usePathname()
  return (
    <nav aria-label='Team pages' className='-mx-2 flex overflow-x-auto'>
      {PAGES.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? 'page' : undefined}
          className={cn(
            'border-b-2 border-transparent px-2 py-4 text-sm font-medium text-muted-foreground hover:text-foreground sm:px-3',
            pathname === href && 'border-primary text-foreground'
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}
