import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/auth'
import { forGroup } from '@/lib/instrument-schema'
import { getLiveInstrument } from '@/lib/instruments'
import { Survey } from '@/modules/survey/survey'

export const metadata: Metadata = { title: 'Preview' }

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

/** The saved questions, as one group would see them. */
export default async function PreviewPage({ searchParams }: Props) {
  await requireAdmin()
  const group = (await searchParams).group === 'EXPERT' ? 'EXPERT' : 'JOB_SEEKER'
  const instrument = await getLiveInstrument()
  if (!instrument) notFound()
  return (
    <Survey
      code={`preview-${group}`}
      group={group}
      revision={instrument.revision}
      content={forGroup(instrument.content, group)}
      isTest={false}
      isPreview
    />
  )
}
