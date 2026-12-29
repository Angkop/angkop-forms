import { Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div className='space-y-6' role='status' aria-label='Loading'>
      <Skeleton className='h-10 w-56' />
      <Skeleton className='h-56 w-full rounded-xl' />
      <div className='grid gap-6 lg:grid-cols-2'>
        <Skeleton className='h-72 rounded-xl' />
        <Skeleton className='h-72 rounded-xl' />
      </div>
    </div>
  )
}
