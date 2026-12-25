import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  redirect,
  retainSearchParams,
  type RouterHistory,
} from '@tanstack/react-router'
import { BrokenPage } from '@/components/BrokenPage'
import { NotFoundPage } from '@/components/NotFoundPage'
import { AppLayout } from '@/layout/AppLayout'
import { returnAddress } from '@/lib/return-address'
import { AccountPage } from '@/modules/accounts/AccountPage'
import { ConfirmEmailPage } from '@/modules/auth/email-confirmation/ConfirmEmailPage'
import { waitingAccount } from '@/modules/auth/email-confirmation/waiting-account'
import { ChooseAccountPage } from '@/modules/auth/sessions/ChooseAccountPage'
import { OpenAccountPage } from '@/modules/auth/sessions/OpenAccountPage'
import { SignInPage } from '@/modules/auth/sessions/SignInPage'
import { SignUpCodePage } from '@/modules/auth/sign-up/SignUpCodePage'
import { SignUpPage } from '@/modules/auth/sign-up/SignUpPage'
import { waitingSignUp } from '@/modules/auth/sign-up/waiting-sign-up'
import { HomePage } from '@/modules/home/HomePage'
import {
  canUseSession,
  currentSession,
  hasLeftOnPurpose,
  isSignedIn,
  openSession,
  sessionsOnDevice,
} from '@/session/store'

/** The page the person wanted. */
type ReturnSearch = { redirect?: string }

// A refused address has to be there as undefined: left out, the router keeps the original.
const validateReturn = (search: Record<string, unknown>): ReturnSearch => ({
  redirect: returnAddress(search.redirect),
})

const rootRoute = createRootRoute({
  component: Outlet,
  notFoundComponent: NotFoundPage,
  errorComponent: BrokenPage,
})

/** The pages for while no account is in use. Signing in leads to the page the person wanted. */
const guestRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'guest',
  validateSearch: validateReturn,
  // Going from sign-in to sign-up does not lose it.
  search: { middlewares: [retainSearchParams(['redirect'])] },
  beforeLoad: ({ search }) => {
    if (currentSession()) throw redirect({ href: search.redirect ?? '/', replace: true })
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

const chooseAccountRoute = createRoute({
  getParentRoute: () => guestRoute,
  path: '/choose-account',
  beforeLoad: () => {
    if (!sessionsOnDevice().length) throw redirect({ to: '/sign-in', replace: true })
  },
  component: ChooseAccountPage,
})

/**
 * Asks for the PIN of an account of this device: the one in use, when it closed, or one that the
 * person picked while none is in use.
 */
const openAccountRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/open-account/$sessionId',
  validateSearch: validateReturn,
  beforeLoad: async ({ params, search }) => {
    const session = currentSession()
    const isAnotherInUse = session && session.id !== params.sessionId
    if (!isSignedIn(params.sessionId) || isAnotherInUse || (await canUseSession())) {
      throw redirect({ href: search.redirect ?? '/', replace: true })
    }
  },
  component: OpenAccountPage,
})

/** The pages for whoever is signed in. */
const signedInRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'signed-in',
  beforeLoad: async ({ location }) => {
    // Without waiting for anything, unless there is a reason to.
    if (openSession() || (await canUseSession())) return
    const wanted = location.href === '/' ? undefined : location.href
    const session = currentSession()
    if (session) {
      throw redirect({
        to: '/open-account/$sessionId',
        params: { sessionId: session.id },
        search: { redirect: wanted },
        replace: true,
      })
    }
    // Whoever picks an account starts at home: the page may not be there for every one of them.
    if (sessionsOnDevice().length) throw redirect({ to: '/choose-account', replace: true })
    throw redirect({
      to: '/sign-in',
      search: { redirect: hasLeftOnPurpose() ? undefined : wanted },
      replace: true,
    })
  },
  component: AppLayout,
})

const homeRoute = createRoute({
  getParentRoute: () => signedInRoute,
  path: '/',
  component: HomePage,
})

const accountRoute = createRoute({
  getParentRoute: () => signedInRoute,
  path: '/account',
  component: AccountPage,
})

const confirmEmailRoute = createRoute({
  getParentRoute: () => signedInRoute,
  path: '/account/confirm-email',
  beforeLoad: () => {
    if (waitingAccount.read()?.accountId !== currentSession()?.accountId) {
      throw redirect({ to: '/', replace: true })
    }
  },
  component: ConfirmEmailPage,
})

const routeTree = rootRoute.addChildren([
  guestRoute.addChildren([signInRoute, signUpRoute, signUpCodeRoute, chooseAccountRoute]),
  openAccountRoute,
  signedInRoute.addChildren([homeRoute, accountRoute, confirmEmailRoute]),
])

export function createAppRouter(history?: RouterHistory) {
  return createRouter({ routeTree, history, scrollRestoration: true })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>
  }
}
