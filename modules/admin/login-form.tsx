'use client'

import { useActionState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/field'
import { signIn } from './auth-actions'

export const LoginForm = () => {
  const [error, action, isPending] = useActionState(signIn, null)
  return (
    <form action={action} className='mt-6 space-y-4'>
      <label className='block space-y-1.5 text-sm font-medium'>
        <span>Email</span>
        <Input name='email' type='email' autoComplete='username' required />
      </label>
      <label className='block space-y-1.5 text-sm font-medium'>
        <span>Password</span>
        <Input name='password' type='password' autoComplete='current-password' required />
      </label>
      <p role='alert' className='text-sm text-destructive empty:hidden'>
        {error}
      </p>
      <Button type='submit' className='w-full' disabled={isPending}>
        {isPending ? 'Signing in…' : 'Sign in'}
      </Button>
    </form>
  )
}
