import { MessagePage } from '@/components/message-page'

export const BrokenLink = ({ className }: { className?: string }) => (
  <MessagePage title='This link does not work' className={className}>
    <p>Check that you opened the whole link. If it still does not work, ask the Angkop team for a new one.</p>
  </MessagePage>
)
