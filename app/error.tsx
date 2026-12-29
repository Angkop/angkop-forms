'use client'

import { MessagePage } from '@/components/message-page'
import { Button } from '@/components/ui/button'

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <MessagePage title='The page could not load'>
      <p>Check your connection and try again. Survey answers you already gave are still saved on this device.</p>
      <Button size='lg' variant='secondary' onClick={reset}>
        Try again
      </Button>
    </MessagePage>
  )
}
