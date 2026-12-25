import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  redirect,
  type RouterHistory,
} from '@tanstack/react-router'
import { BrokenPage } from '@/components/BrokenPage'
import { NotFoundPage } from '@/components/NotFoundPage'
import { AppLayout } from '@/layout/AppLayout'
import { SignInPage } from '@/modules/auth/sessions/SignInPage'
import { SignUpCodePage } from '@/modules/auth/sign-up/SignUpCodePage'
import { SignUpPage } from '@/modules/auth/sign-up/SignUpPage'
import { waitingSignUp } from '@/modules/auth/sign-up/waiting-sign-up'
import { HomePage } from '@/modules/home/HomePage'
import { currentSession } from '@/session/store'

const rootRoute = createRootRoute({
  component: Outlet,
  notFoundComponent: NotFoundPage,
  errorComponent: BrokenPage,
})

/** The pages for whoever is signed out. */
const guestRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'guest',
  beforeLoad: () => {
    if (currentSession()) throw redirect({ to: '/', replace: true })
  },
})

const signInRoute = createRoute({
  getParentRoute: () => guestRoute,
  path: '/sign-in',
  component: SignInPage,
})

const signUpRoute = createRoute({
  getParentRoute: () => guestRoute,
  path: '/sign-up',
  component: SignUpPage,
})

const signUpCodeRoute = createRoute({
  getParentRoute: () => guestRoute,
  path: '/sign-up/code',
  beforeLoad: () => {
    if (!waitingSignUp.read()) throw redirect({ to: '/sign-up', replace: true })
  },
  component: SignUpCodePage,
})

/** The pages for whoever is signed in. */
const signedInRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'signed-in',
  beforeLoad: () => {
    if (!currentSession()) throw redirect({ to: '/sign-in', replace: true })
  },
  component: AppLayout,
})

const homeRoute = createRoute({
  getParentRoute: () => signedInRoute,
  path: '/',
  component: HomePage,
})

const routeTree = rootRoute.addChildren([
  guestRoute.addChildren([signInRoute, signUpRoute, signUpCodeRoute]),
  signedInRoute.addChildren([homeRoute]),
])

export function createAppRouter(history?: RouterHistory) {
  return createRouter({ routeTree, history, scrollRestoration: true })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>
  }
}
