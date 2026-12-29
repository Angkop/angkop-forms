import type { Metadata } from 'next'
import { ArrowLeftIcon } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { GROUP_LABELS, TIME_ZONE } from '@/constants/study'
import { requireAdmin } from '@/lib/auth'
import { forGroup, identify } from '@/lib/instrument-schema'
import { getResponse } from '@/lib/responses'
import { formatMean, score } from '@/lib/scoring'
import { PageHeading } from '@/modules/admin/page-heading'

export const metadata: Metadata = { title: 'One response' }

export default async function ResponsePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const response = await getResponse((await params).id)
  if (!response) notFound()

  const content = forGroup(response.content, response.group)
  const { name, email } = identify(content, response.profile)
  const results = score(content, [response])
  const back = new URLSearchParams({
    show: 'people',
    group: response.group,
    version: String(response.version),
    data: response.isTest ? 'test' : 'real'
  })

  return (
    <div className='space-y-6'>
      <Button asChild variant='ghost' size='sm'>
        <Link href={`/admin/results?${back}`}>
          <ArrowLeftIcon />
          All people
        </Link>
      </Button>
      <PageHeading title={name ?? 'Response without a name'}>
        {email && `${email}. `}
        {GROUP_LABELS[response.group]}, answered{' '}
        {response.submittedAt.toLocaleString('en-PH', { timeZone: TIME_ZONE, dateStyle: 'long', timeStyle: 'short' })}.
        {response.isTest && ' Test response, not counted.'}
      </PageHeading>

      <Card>
        <CardHeader>
          <CardTitle className='text-xl font-semibold'>
            <h2>Background</h2>
          </CardTitle>
          <CardAction className='text-base'>
            Overall mean{' '}
            <span className='font-heading text-xl font-semibold tabular-nums'>{formatMean(results.overall)}</span>
          </CardAction>
        </CardHeader>
        <CardContent>
          <dl className='grid gap-5 text-base sm:grid-cols-2'>
            {content.profile.map((field) => (
              <div key={field.id}>
                <dt className='text-sm text-muted-foreground'>{field.label}</dt>
                <dd className='break-words'>{[response.profile[field.id] ?? 'No answer'].flat().join(', ')}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      {results.criteria.map((criterion) => (
        <Card key={criterion.id}>
          <CardHeader>
            <CardTitle className='text-xl font-semibold'>
              <h2>{criterion.name}</h2>
            </CardTitle>
            <CardAction className='font-heading text-xl font-semibold tabular-nums'>
              {formatMean(criterion.mean)}
            </CardAction>
          </CardHeader>
          <CardContent>
            <ul className='divide-y text-base'>
              {criterion.items.map(({ item }) => {
                const value = response.answers[item.code]
                return (
                  <li key={item.id} className='flex items-start justify-between gap-6 py-3'>
                    <span>
                      <span className='mr-3 text-sm text-muted-foreground'>{item.code}</span>
                      {item.statement}
                    </span>
                    <Badge variant='secondary' className='h-7 text-sm'>
                      {value ? `${value} ${content.scale[value - 1]}` : 'No answer'}
                    </Badge>
                  </li>
                )
              })}
            </ul>
          </CardContent>
        </Card>
      ))}

      <Card>
        <CardHeader>
          <CardTitle className='text-xl font-semibold'>
            <h2>Comments</h2>
          </CardTitle>
        </CardHeader>
        <CardContent className='space-y-5 text-base'>
          {content.openQuestions.map((question) => (
            <div key={question.id}>
              <h3 className='font-sans text-sm text-muted-foreground'>{question.label}</h3>
              <p className='max-w-prose leading-relaxed whitespace-pre-line'>
                {response.comments[question.id] ?? 'No comment'}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
