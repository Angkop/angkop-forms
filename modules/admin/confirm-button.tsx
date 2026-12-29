'use client'

import type { ComponentProps } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'

type Props = Omit<ComponentProps<typeof Button>, 'onClick'> & {
  title: string
  description: string
  /** The confirming button repeats the action's own name. */
  action: string
  isDestructive?: boolean
  onConfirm: () => void
}

/** A button that asks before it acts. */
export const ConfirmButton = ({ title, description, action, isDestructive = true, onConfirm, ...button }: Props) => (
  <AlertDialog>
    <AlertDialogTrigger asChild>
      <Button {...button} />
    </AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Cancel</AlertDialogCancel>
        <AlertDialogAction variant={isDestructive ? 'destructive' : 'default'} onClick={onConfirm}>
          {action}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
)
