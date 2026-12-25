import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, type RouterHistory } from '@tanstack/react-router'
import { I18nextProvider } from 'react-i18next'
import { ApiError } from './api/errors'
import { TooltipProvider } from './components/ui/tooltip'
import { followLanguage, i18n } from './i18n'
import { followFocusOutline } from './lib/focus-outline'
import { createAppRouter } from './router'
import { followUse } from './modules/auth/sessions/idle'
import { followSessions, onSessionChange } from './session/store'
import { followTheme } from './theme/theme'

/** Puts the app together. `stop` undoes what it listens to, for the tests. */
export function createApp(history?: RouterHistory) {
  const router = createAppRouter(history)
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // Without a connection it fails and says so, instead of waiting in silence.
        networkMode: 'always',
        // The API answers the same again, except when it is the one with a problem.
        retry: (failures, error) =>
          failures < 2 && !(error instanceof ApiError && error.status < 500),
      },
      mutations: { networkMode: 'always' },
    },
  })

  const stops = [
    followTheme(),
    followLanguage(),
    followFocusOutline(),
    followSessions(),
    followUse(),
    onSessionChange(() => {
      // Nothing of one account may show in another, and the routes decide where to go now.
      queryClient.clear()
      void router.invalidate()
    }),
  ]

  const app = (
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider delayDuration={300}>
          <RouterProvider router={router} />
        </TooltipProvider>
      </QueryClientProvider>
    </I18nextProvider>
  )
  return { app, router, queryClient, stop: () => stops.forEach((stop) => stop()) }
}
