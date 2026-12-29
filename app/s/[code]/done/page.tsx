import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { MessagePage } from '@/components/message-page'
import { prisma } from '@/lib/prisma'

export const metadata: Metadata = { title: 'Response received' }

export default async function DonePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const invite = await prisma.invite.findFirst({ where: { code, deleted: false }, include: { response: true } })
  if (!invite) notFound()
  if (!invite.response) redirect(`/s/${code}`)
  return (
    <MessagePage title='Thank you! We have your response.'>
      <p>You have already responded with this link, and it works only once. There is nothing more to do.</p>
    </MessagePage>
  )
}
