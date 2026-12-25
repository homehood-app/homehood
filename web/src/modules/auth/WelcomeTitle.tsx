import { PageTitle } from '@/components/PageTitle'

/** The title of signing in and signing up, with a line that says what comes next. */
export function WelcomeTitle({
  children,
  name,
  explanation,
}: {
  children: string
  /** What the page is called, when the title does not say it. */
  name?: string
  explanation: string
}) {
  return (
    <div className="flex flex-col gap-2 lg:gap-3">
      <PageTitle name={name}>{children}</PageTitle>
      <p className="text-pretty text-muted-foreground">{explanation}</p>
    </div>
  )
}
