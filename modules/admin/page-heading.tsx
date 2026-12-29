type Props = { title: string; children?: React.ReactNode; actions?: React.ReactNode }

export const PageHeading = ({ title, children, actions }: Props) => (
  <div className='flex flex-wrap items-start justify-between gap-4'>
    <div>
      <h1 className='text-4xl font-semibold tracking-tight'>{title}</h1>
      {children && <p className='mt-2 max-w-prose text-muted-foreground'>{children}</p>}
    </div>
    {actions}
  </div>
)
