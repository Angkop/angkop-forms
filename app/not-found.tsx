import { MessagePage } from '@/components/message-page'

export default function NotFound() {
  return (
    <MessagePage title='This link does not work'>
      <p>Check that you opened the whole link. If it still does not work, ask the Angkop team for a new one.</p>
    </MessagePage>
  )
}
