import { RouterProvider, type RouterHistory } from '@tanstack/react-router'
import { createAppRouter } from './router'
import { followTheme } from './theme/theme'

/** Puts the app together. `stop` undoes what it listens to, for the tests. */
export function createApp(history?: RouterHistory) {
  const router = createAppRouter(history)

  return {
    app: <RouterProvider router={router} />,
    router,
    stop: followTheme(),
  }
}
