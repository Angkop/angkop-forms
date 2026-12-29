import { MessagePage } from '@/components/message-page'

export const ThankYou = ({ className }: { className?: string }) => (
  <MessagePage title='Thank you for your answers' isComplete className={className}>
    <p>We have your response, and the lodge is finished. This link works only once, so there is nothing more to do.</p>
  </MessagePage>
)
