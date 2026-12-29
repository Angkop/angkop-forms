import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/auth'
import { forGroup } from '@/lib/instrument-schema'
import { getDraft, getLiveInstrument } from '@/lib/instruments'
import { Survey } from '@/modules/survey/survey'

export const metadata: Metadata = { title: 'Preview' }

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

/** The saved draft, or the live version if there is no draft, as one group would see it. */
export default async function PreviewPage({ searchParams }: Props) {
  await requireAdmin()
  const group = (await searchParams).group === 'EXPERT' ? 'EXPERT' : 'JOB_SEEKER'
  const instrument = (await getDraft()) ?? (await getLiveInstrument())
  if (!instrument) notFound()
  return (
    <Survey
      code={`preview-${group}`}
      group={group}
      instrumentId={instrument.id}
      content={forGroup(instrument.content, group)}
      isTest={false}
      isPreview
    />
  )
}
