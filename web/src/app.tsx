import { RouterProvider, type RouterHistory } from '@tanstack/react-router'
import { I18nextProvider } from 'react-i18next'
import { followLanguage, i18n } from './i18n'
import { createAppRouter } from './router'
import { followSessions, onSessionChange } from './session/store'
import { followTheme } from './theme/theme'

/** Puts the app together. `stop` undoes what it listens to, for the tests. */
export function createApp(history?: RouterHistory) {
  const router = createAppRouter(history)

  const stops = [
    followTheme(),
    followLanguage(),
    followSessions(),
    onSessionChange(() => {
      // The routes decide where to go now.
      void router.invalidate()
    }),
  ]

  const app = (
    <I18nextProvider i18n={i18n}>
      <RouterProvider router={router} />
    </I18nextProvider>
  )
  return { app, router, stop: () => stops.forEach((stop) => stop()) }
}
