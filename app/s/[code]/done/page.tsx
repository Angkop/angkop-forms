import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { ThankYou } from '@/modules/survey/thank-you'

export const metadata: Metadata = { title: 'Response received' }

export default async function DonePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const invite = await prisma.invite.findFirst({ where: { code, deleted: false }, include: { response: true } })
  if (!invite) notFound()
  if (!invite.response) redirect(`/s/${code}`)
  return <ThankYou />
}
