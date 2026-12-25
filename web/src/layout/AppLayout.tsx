import { Outlet } from '@tanstack/react-router'
import { Sidebar } from './Sidebar'

/**
 * The layout of the pages after signing in. Each page brings its own `TopBar`, where the
 * button that opens the sidebar is when there is no room to keep it on the page.
 */
export function AppLayout() {
  return (
    <div className="min-h-svh lg:flex">
      <Sidebar className="sticky top-0 hidden h-svh w-66 shrink-0 lg:flex" />
      <div className="min-w-0 flex-1">
        <Outlet />
      </div>
    </div>
  )
}
