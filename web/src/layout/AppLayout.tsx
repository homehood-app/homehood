import { Outlet } from '@tanstack/react-router'
import { useOpenSession } from '@/session/store'
import { Sidebar } from './Sidebar'

/**
 * The layout of the pages after signing in. Each page brings its own `TopBar`, where the
 * button that opens the sidebar is when there is no room to keep it on the page.
 *
 * It is another one for each account, so nothing of one is there for a moment when another comes
 * into use. When the account closes the page is empty at once, before the router leaves it.
 */
export function AppLayout() {
  const session = useOpenSession()
  if (!session) return null
  return (
    <div key={session.id} className="min-h-svh lg:flex">
      <Sidebar className="sticky top-0 hidden h-svh w-66 shrink-0 lg:flex" />
      <div className="min-w-0 flex-1">
        <Outlet />
      </div>
    </div>
  )
}
