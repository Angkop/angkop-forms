'use client'

import { useActionState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { signIn } from './auth-actions'

export const LoginForm = () => {
  const [error, action, isPending] = useActionState(signIn, null)
  return (
    <form action={action} className='mt-8 space-y-5'>
      <div className='space-y-2'>
        <Label htmlFor='email'>Email</Label>
        <Input id='email' name='email' type='email' autoComplete='username' className='h-12' required />
      </div>
      <div className='space-y-2'>
        <Label htmlFor='password'>Password</Label>
        <Input
          id='password'
          name='password'
          type='password'
          autoComplete='current-password'
          className='h-12'
          required
        />
      </div>
      <p role='alert' className='text-sm text-destructive empty:hidden'>
        {error}
      </p>
      <Button type='submit' size='lg' className='w-full' disabled={isPending}>
        {isPending ? 'Signing in…' : 'Sign in'}
      </Button>
    </form>
  )
}
