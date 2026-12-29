import { Lodge } from '@/components/brand/lodge'
import { cn } from '@/lib/utils'

type Props = {
  title: string
  children: React.ReactNode
  /** Shows the finished lodge, for someone whose answers arrived. */
  isComplete?: boolean
  className?: string
}

/** A full page with one thing to say: thank you, link not found, survey not open yet. */
export const MessagePage = ({ title, children, isComplete = false, className }: Props) => (
  <main className={cn('flex min-h-dvh flex-col overflow-hidden bg-forest text-white', className)}>
    <div className='mx-auto w-full max-w-xl flex-1 px-6 pt-[14vh] text-center'>
      <h1 className='text-4xl font-semibold tracking-tight text-balance sm:text-5xl'>{title}</h1>
      <div className='mx-auto mt-5 max-w-md space-y-5 text-lg leading-relaxed text-pretty text-emerald-50/90'>
        {children}
      </div>
    </div>
    <Lodge total={10} built={isComplete ? 10 : 0} className='mx-auto mt-10 max-w-lg' />
  </main>
)
