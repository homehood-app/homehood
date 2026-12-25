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
import { SignInPage } from '@/modules/auth/sessions/SignInPage'
import { SignUpCodePage } from '@/modules/auth/sign-up/SignUpCodePage'
import { SignUpPage } from '@/modules/auth/sign-up/SignUpPage'
import { waitingSignUp } from '@/modules/auth/sign-up/waiting-sign-up'
import { HomePage } from '@/modules/home/HomePage'
import { currentSession, hasLeftOnPurpose, sessionsOnDevice } from '@/session/store'

const rootRoute = createRootRoute({
  component: Outlet,
  notFoundComponent: NotFoundPage,
  errorComponent: BrokenPage,
})

/** The pages for while no account is in use. Signing in leads to the page the person wanted. */
const guestRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'guest',
  // A refused address has to be there as undefined: left out, the router keeps the original.
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => ({
    redirect: returnAddress(search.redirect),
  }),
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

/** The pages for whoever is signed in. */
const signedInRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'signed-in',
  beforeLoad: ({ location }) => {
    if (currentSession()) return
    const wanted = location.href === '/' || hasLeftOnPurpose() ? undefined : location.href
    // Whoever picks an account starts at home: the page may not be there for every one of them.
    if (sessionsOnDevice().length) throw redirect({ to: '/choose-account', replace: true })
    throw redirect({
      to: '/sign-in',
      search: { redirect: wanted },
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
