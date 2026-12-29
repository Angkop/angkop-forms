import Link from 'next/link'
import { cn } from '@/lib/utils'

type Props = { label: string; links: { href: string; label: string; isActive: boolean }[] }

/** Tabs that change the address, so a filtered page can be reloaded or shared. */
export const SegmentedLinks = ({ label, links }: Props) => (
  <nav aria-label={label} className='flex max-w-full gap-1 overflow-x-auto rounded-lg bg-secondary p-1'>
    {links.map((link) => (
      <Link
        key={link.href}
        href={link.href}
        scroll={false}
        aria-current={link.isActive ? 'true' : undefined}
        className={cn(
          'rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground',
          link.isActive && 'bg-card text-foreground shadow-xs'
        )}
      >
        {link.label}
      </Link>
    ))}
  </nav>
)
