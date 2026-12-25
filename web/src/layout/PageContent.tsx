import type { ReactNode } from 'react'

/** What a page shows under its `TopBar`. */
export function PageContent({ children }: { children: ReactNode }) {
  return (
    <main className="flex max-w-320 flex-col gap-6 px-4 pt-6 pb-10 min-[400px]:px-6 lg:gap-8 lg:p-8">
      {children}
    </main>
  )
}
