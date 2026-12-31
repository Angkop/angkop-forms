import type { Metadata } from 'next'
import { MessagePage } from '@/components/message-page'
import { forGroup } from '@/lib/instrument-schema'
import { getLiveInstrument } from '@/lib/instruments'
import { Playground } from '@/modules/playground/playground'

// The survey exactly as a respondent sees it, with no sign-in and no personal link. Reached only by typing
// the URL, like Angkop's own playground. Nothing done here is sent to the server.
export const metadata: Metadata = { title: 'Components Playground' }
export const dynamic = 'force-dynamic'

export default async function ComponentsPlaygroundPage() {
  const live = await getLiveInstrument()
  if (!live) {
    return (
      <MessagePage title='There are no questions yet'>
        <p>Run pnpm db:setup to create the tables and add the questions, then reload this page.</p>
      </MessagePage>
    )
  }
  return (
    <Playground
      revision={live.revision}
      jobSeeker={forGroup(live.content, 'JOB_SEEKER')}
      expert={forGroup(live.content, 'EXPERT')}
    />
  )
}
