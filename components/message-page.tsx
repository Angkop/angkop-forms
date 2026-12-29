import Image from 'next/image'
import icon from '@/assets/angkop.svg'

/** A full page with one thing to say: thank you, link already used, link not found. */
export const MessagePage = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <main className='mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-16'>
    <Image src={icon} alt='' width={56} height={56} unoptimized />
    <h1 className='mt-6 text-2xl font-semibold tracking-tight text-balance'>{title}</h1>
    <div className='mt-3 space-y-3 leading-relaxed text-muted-foreground'>{children}</div>
  </main>
)
