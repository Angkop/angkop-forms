import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { MessagePage } from '@/components/message-page'
import { forGroup } from '@/lib/instrument-schema'
import { getLiveInstrument } from '@/lib/instruments'
import { prisma } from '@/lib/prisma'
import { Survey } from '@/modules/survey/survey'

export const metadata: Metadata = { title: 'Evaluation' }

export default async function SurveyPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const invite = await prisma.invite.findFirst({ where: { code, deleted: false }, include: { response: true } })
  if (!invite) notFound()
  if (invite.response) redirect(`/s/${code}/done`)

  const live = await getLiveInstrument()
  if (!live) {
    return (
      <MessagePage title='The survey is not open yet'>
        <p>Your link is fine. Please try it again later.</p>
      </MessagePage>
    )
  }
  return (
    <Survey
      key={live.revision}
      code={code}
      group={invite.group}
      revision={live.revision}
      content={forGroup(live.content, invite.group)}
      isTest={invite.isTest}
    />
  )
}
