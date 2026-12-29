'use client'

import { RotateCcwIcon } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { InstrumentContent, RespondentGroup } from '@/lib/instrument-schema'
import { BrokenLink } from '@/modules/survey/broken-link'
import { clearDraft } from '@/modules/survey/draft'
import { Survey } from '@/modules/survey/survey'
import { ThankYou } from '@/modules/survey/thank-you'

type Screen = RespondentGroup | 'DONE' | 'BROKEN'

const SCREENS: { value: Screen; label: string }[] = [
  { value: 'JOB_SEEKER', label: 'Job seeker' },
  { value: 'EXPERT', label: 'Expert' },
  { value: 'DONE', label: 'Thank you' },
  { value: 'BROKEN', label: 'Bad link' }
]

type Props = { instrumentId: string; jobSeeker: InstrumentContent; expert: InstrumentContent }

export const Playground = ({ instrumentId, jobSeeker, expert }: Props) => {
  const [screen, setScreen] = useState<Screen>('JOB_SEEKER')
  const [run, setRun] = useState(0)
  const isSurvey = screen === 'JOB_SEEKER' || screen === 'EXPERT'

  return (
    <>
      <nav
        aria-label='Playground'
        className='flex items-center justify-between gap-3 overflow-x-auto border-b bg-canvas px-4 py-2'
      >
        <Tabs value={screen} onValueChange={(value) => setScreen(value as Screen)}>
          <TabsList>
            {SCREENS.map(({ value, label }) => (
              <TabsTrigger key={value} value={value}>
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {isSurvey && (
          <Button
            variant='ghost'
            size='sm'
            onClick={() => {
              clearDraft(`playground-${screen}`)
              setRun((current) => current + 1)
              window.scrollTo(0, 0)
            }}
          >
            <RotateCcwIcon />
            Start over
          </Button>
        )}
      </nav>
      {isSurvey && (
        <Survey
          key={`${screen}-${run}`}
          code={`playground-${screen}`}
          group={screen}
          instrumentId={instrumentId}
          content={screen === 'EXPERT' ? expert : jobSeeker}
          isTest={false}
          isPreview
        />
      )}
      {screen === 'DONE' && <ThankYou />}
      {screen === 'BROKEN' && <BrokenLink />}
    </>
  )
}
