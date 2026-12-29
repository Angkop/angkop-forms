import type { Metadata } from 'next'
import { Gabarito, Inter } from 'next/font/google'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const gabarito = Gabarito({ subsets: ['latin'], variable: '--font-gabarito' })

export const metadata: Metadata = {
  title: { default: 'Angkop survey', template: '%s | Angkop survey' },
  description: 'Evaluation survey for Angkop, a job matching and career recommendation system.',
  robots: { index: false, follow: false }
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang='en' className={cn(inter.variable, gabarito.variable)}>
      <body>
        <TooltipProvider>{children}</TooltipProvider>
        <Toaster position='top-center' />
      </body>
    </html>
  )
}
