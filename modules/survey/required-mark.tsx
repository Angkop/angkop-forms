/** The red star after a question that must be answered. Screen readers hear "required" instead. */
export const RequiredMark = () => (
  <>
    <span aria-hidden='true' className='text-destructive'>
      {' *'}
    </span>
    <span className='sr-only'> (required)</span>
  </>
)
