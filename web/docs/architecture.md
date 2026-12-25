# Web Architecture

## Folder structure

```
web/
├── public/
│   └── theme.js           # applies the chosen theme before the page is painted
├── src/
│   ├── main.tsx           # mounts the app
│   ├── app.tsx            # puts the app together: router, query cache, languages, theme
│   ├── router.tsx         # every route, and who may open it
│   ├── index.css          # the colors, sizes and font of the design system
│   ├── api/
│   │   ├── client.ts      # the typed API client
│   │   ├── errors.ts      # what the API answers when something fails
│   │   └── schema.d.ts    # API types, generated from api/openapi.json
│   ├── session/           # the accounts signed in on this device, their access tokens and PIN keys
│   ├── theme/
│   ├── i18n/              # the texts, one file for each language
│   ├── modules/           # the pages, one folder for each part of the product
│   │   ├── accounts/      # the account itself, and the page Your account
│   │   ├── auth/          # a module with several subjects
│   │   │   ├── confirmation-codes/
│   │   │   ├── email-confirmation/
│   │   │   ├── pin-setup/
│   │   │   ├── pins/
│   │   │   ├── sessions/
│   │   │   └── sign-up/
│   │   └── home/
│   ├── layout/            # the sidebar with the user menu, and the top bar, around the pages
│   ├── components/        # what more than one module uses
│   │   └── ui/            # the basic components, copied from shadcn/ui and adapted
│   ├── lib/               # small functions that know nothing about Homehood's screens
│   └── test/              # the fake API and other helpers of the tests
├── components.json        # settings of the shadcn command
├── index.html
├── vite.config.ts         # dev server, API proxy, type generation plugin, Vitest
├── tsconfig.app.json      # TypeScript settings for src/
├── tsconfig.node.json     # TypeScript settings for vite.config.ts
├── .oxlintrc.json
└── .prettierrc.json
```

`@/` stands for `src/` in imports. Inside a subject, import with `./`.

## Modules and subjects

A **subject** is one thing the app takes care of, such as signing up. It is one folder, with [the same name here and in the API](decisions/0009-organize-the-modules-by-subject.md): `auth/sign_up` there is `auth/sign-up` here. A module with one subject is that folder. A module with several holds one folder for each, and at its top only what they share, such as `WelcomeTitle`.

| Subject                   | What it takes care of                                                                                                 |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `accounts`                | The account in use, what its fields accept, and the page Your account                                                 |
| `auth/sign-up`            | Signing up and its code, until there is an account                                                                    |
| `auth/sessions`           | Signing in and out, the devices signed in, switching accounts, opening one that has a PIN, and closing it without use |
| `auth/pins`               | Typing a PIN, or the password in its place, for `sessions` and `pin-setup`                                            |
| `auth/pin-setup`          | Creating a PIN, changing it and turning it off, and the notice that recommends one                                    |
| `auth/confirmation-codes` | Typing a code, for whoever needs one                                                                                  |
| `auth/email-confirmation` | Confirming the address of an account that already exists, and the notice about it                                     |
| `home`                    | The home page                                                                                                         |

Every subject uses the same names, and has only the files it needs:

| File                            | What it holds                                                               |
| ------------------------------- | --------------------------------------------------------------------------- |
| `SignInPage.tsx`                | A page that a route opens. Its name ends in `Page`                          |
| `ConnectedDevices.tsx`          | A component that only this subject has, or that a page of another one shows |
| `queries.ts`                    | The requests, as TanStack queries and mutations                             |
| `fields.ts`                     | What the fields of its forms accept, with zod                               |
| `devices.ts`, `waiting-code.ts` | A specific job, named after it                                              |
| `SignInPage.test.tsx`           | The tests, beside what they test                                            |

A subject may use the queries, the fields and the components of another one. What more than one module needs and belongs to no subject goes in `src/components/` or `src/lib/`.

### Adding a subject

1. Create its folder, `src/modules/<module>/` or `src/modules/<module>/<subject>/`, with the name it has in the API. When a second subject appears in a module that is one folder, move the first one into a folder of its own too.
2. Write its requests in `queries.ts`, and what its forms accept in `fields.ts`. A new problem of a field is a text in `fields`, in `src/i18n/`.
3. Write the page, and its route in `src/router.tsx`.
4. Test the page beside it, through `renderApp`.

## Routes

`src/router.tsx` holds [every route](decisions/0003-route-with-tanstack-router.md), under one of two groups:

- **`guest`**: signing in, signing up, and choosing an account of the device. They are for while no account is in use. Somebody who has one goes to the page they wanted, or home.
- **`signed-in`**: everything else, inside `AppLayout`. Without an open account, the person goes to one of these:
  - `/open-account/$sessionId`, when the account in use has a PIN and is closed, with the page they wanted in `redirect`
  - `/choose-account`, when no account is in use and the device has some. Whoever picks one starts at home, because another account may not have the same pages
  - `/sign-in`, when it has none, with the page they wanted in `redirect`

`/open-account/$sessionId` is in neither group. It asks for the PIN of the account in use, or of one that the person picked while none is.

`redirect` comes from the address bar, so `returnAddress` accepts only addresses inside the app. A page never checks by itself whether somebody is signed in, and signing in or out never navigates: when the session changes, or closes, `app.tsx` asks the router to check its routes again.

Each page has one `PageTitle`. It names the browser's tab, and takes the focus when the person comes from another page, so a screen reader says where they are. When the title is not what the page is called, as the greeting of the home page, give it a `name`.

## Talking to the API

The web app calls the API only through `api`, exported from `src/api/client.ts`. It is an [openapi-fetch](https://openapi-ts.dev/openapi-fetch/) client typed by `src/api/schema.d.ts`, so paths, parameters, bodies and responses are all checked by TypeScript:

```ts
const { data, error } = await api.GET('/health')
```

The client's base URL is `/api`. In development, the Vite dev server forwards `/api/*` to the API, dropping the `/api` prefix, so the browser talks to one origin and no CORS setup is needed. The target comes from the `API_PROXY_TARGET` environment variable, which `compose.yaml` sets to the `api` service.

Components do not call `api` themselves. Each subject wraps its requests in the queries and mutations of its `queries.ts`, with [TanStack Query](decisions/0004-keep-server-data-in-tanstack-query.md). `unwrap` gives back the data of an answer, or throws an `ApiError` with the API's code. When nobody answers, the error is the one `fetch` throws.

`describeError` gives the text a person reads. [The API writes its errors](../../api/docs/decisions/0008-translate-messages-in-the-api-with-gettext.md) in the language of the app, so a new error needs no text here. The app has its own only for what does not come from the API: when nobody answers, and when something else does, such as a proxy. What is wrong with a field is also a text of the app, because its forms check before they send.

An error stays in the language it was asked in. When the person changes the language, `ErrorAlert` takes it away, and a page that has nothing else to show asks the API again.

### Sessions

The [access token stays in memory](decisions/0008-keep-the-access-token-in-memory.md), and `src/session/` takes care of it. No other code has to know about tokens:

- `store.ts` holds the sessions of this device and tells who asks when the one in use changes, in this tab or in another.
- `fetch.ts` is the `fetch` the client uses. It adds the access token, and gets a new one when needed.
- `pin-key.ts` keeps the key of an account with a PIN, and `tabs.ts` passes it to the other tabs.

What the device asks for, and not an account, goes through `deviceApi`, the same client without an access token: signing up, signing in, and listing, opening and closing the accounts of the device.

### Several accounts and PINs

A device can be signed in to several accounts, and at most one of them is in use. `currentSession` is that one, and `openSession` is the same when this tab can use it: it has no PIN, or [the tab has the key](decisions/0010-keep-the-pin-key-in-the-tab.md).

- **Switching** starts by leaving the account in use, in every tab (`leaveAccount`), and closes it in the API when it has a PIN. No account is in use until the person picks one, the same or another: it opens at once, or after its PIN.
- **Closing** an account does not sign it out. It happens 5 minutes after the last use (`idle.ts`), in every tab, or when the API answers `pin_required` and a refresh does not help.
- **Nothing of one account shows in another.** When the session in use changes or closes, `app.tsx` empties the query cache, and `AppLayout` shows nothing until there is an open account, with a new page for each one. A mutation that writes in the cache by itself has to check that its account is still the one in use.
- **The API knows the accounts of the device better** than what is stored. Whenever their list comes, `learnSessions` corrects the store. Only a refresh or the person ends the session in use.

### The generated types

`src/api/schema.d.ts` is generated from `api/openapi.json` by openapi-typescript and is never edited by hand. While the dev server runs, the `homehood:api-types` plugin in `vite.config.ts` watches `api/openapi.json` and regenerates the types whenever it changes, and once when the server starts. Outside the dev server, `make api-types` does the same. See [the root docs](../../docs/monorepo.md#the-api-contract) for the whole flow.

## Forms

Forms use [React Hook Form and zod](decisions/0005-validate-forms-with-react-hook-form-and-zod.md), with `TextField`, `PasswordField` and `CodeField`, which tie the label, the hint and the error to the field. Submitting with something wrong focuses the first field that needs attention. The error of a field shows on the right of its label, and its hint stays under the input. The texts of these errors are in `fields`, short and with no period, to fit in that line on a phone: nothing on the page may move when one shows.

What a field accepts is in the `fields.ts` of its subject, and `src/lib/forms.ts` has what every form uses. The message of a rule is a `problem`, the name of a text with its numbers, and `describeProblem` turns it into text when it shows. That way an error on the screen changes with the language.

A PIN shows as dots. When the title already says what to type, it is a `PinBoxes`, with the line of its error always under it. When it is one more field, it is a `CodeField` with `isSecret`.

A button that is waiting keeps the focus and says so to screen readers (`isPending`). It is not disabled, so the form itself ignores a second submit.

The code pages survive a reload: `waitingCode` keeps in the tab which sign-up or account is waiting. A password is never stored.

## Look and themes

The [design system](decisions/0006-style-with-tailwind-and-shadcn-ui.md) is in `src/index.css`: every color has a name, with its light and its dark value. Use the names (`bg-card`, `text-muted-foreground`), never a color.

Without a choice, the CSS follows the device by itself. Choosing a theme keeps it in `localStorage` and in the `data-theme` attribute of `<html>`, and `public/theme.js` puts it back before the page is painted.

Only whoever is using the keyboard sees the outline of the focus. `followFocusOutline`, in `src/lib/`, tells the keyboard from the mouse, because after changing tabs `:focus-visible` alone takes one for the other. The styles need nothing special: `focus-visible:` and the outline of `index.css` already follow it.

Pages are drawn for phones first. The width where most of them change is `lg:` (1024 px), where the sidebar stays on the page.

A page of whoever is signed out is a `GuestPage`. On top it has the buttons for the language and the theme, from `preferences.tsx`, which show the current choice and open the same lists as the user menu. Below 1024 px there is nothing else but the form. It is centered by the height it starts with, so it stays in place when an error makes it taller. On computers the left side is `WelcomePanel`: the brand, a sentence, and `AuthIllustration` with three example tasks around the window.

Those cards are placed by points of the drawing, in the units of its `viewBox`, so they follow the window as it shrinks to fit the panel. A card that would leave the panel moves inwards. `WelcomePanel` asks for its own size, not the window's: the cards need 620 px of height, and the sentence 600 px. Cards are smaller in a panel narrower than 630 px. After changing the drawing, a card or its text, look at the page at 1024 by 650, 1280 by 650 and 1280 by 800 in both languages: nothing may cover the sun or the plant.

A page of whoever is signed in is a `TopBar`, with its title and what can be done there, and a `PageContent`. `AppLayout` puts the `Sidebar` beside them. Below 1024 px the `TopBar` has a button that opens the same sidebar over the page. The sidebar ends in `UserMenu`, with what belongs to the person rather than to the household: their account, switching to another, its PIN, the language, the theme and signing out. Its menu slides out from behind the sidebar, with `slide-from-behind` in `index.css`. The other menus only fade in, and all of them leave at once.

A question that does not need a page is a `Dialog`. Each of its steps is a `DialogForm`, with a title, the fields and the buttons. It keeps the focus while it is open. When what opened it is gone after it closes, as the row of a menu or a notice, `onCloseAutoFocus` says what takes the focus.

`ComingSoon` goes around a button whose part of the product does not exist yet, such as the search. The button looks as it will and stays within reach of the keyboard, but pressing it only says "Coming soon". When the part is ready, take `ComingSoon` away.

The icon of the brand is a house, drawn in `LogoIcon`: green on light backgrounds, white on dark ones and on the sidebar. `public/favicon.svg` and `public/apple-touch-icon.png` have the same house, for the browser tab and the home screen of phones. Changing the house means changing the three. The one for phones is white on a green square, 180 px wide: they paint a transparent icon black, and round the corners themselves.

`AuthIllustration` is the window beside sign-in and sign-up, drawn in code with its colors at the top of the file.

## Loading

What comes from the API shows a skeleton until it is there, never a text or a spinner. A skeleton has the shape and the size of what comes in its place, so nothing on the page moves:

- `Skeleton`, in `src/components/ui/skeleton.tsx`, is a block, such as an icon or a button. `className` gives its size.
- `SkeletonLine` is a line of a text that nobody knows yet, such as a name. It is as tall as a line is in its place.
- `SkeletonText` is a text that is already known, such as a title, and takes as many lines as the text does.

`Loading` goes around them. It tells screen readers that something is loading, and shows the error and a button to try again when it does not come. The title of a page that depends on the API uses `isTitleLoading` of `TopBar`, and shows whole or not at all.

A skeleton waits 150 ms before it shows, so an answer that comes fast does not make the page flash. That and its pulse are in `skeleton`, in `index.css`, and nowhere else. It does not pulse for whoever asked the device for less motion.

What does not depend on the API shows at once, and what is already in the cache shows no skeleton. A button that sends something is not content: it keeps its label and its size while it waits.

## Languages

The texts are in [`src/i18n/`](decisions/0007-translate-with-i18next.md), in `pt.ts` and `en.ts`, never in the components. The app follows the language of the device, unless the person chooses one, which `localStorage` keeps. It sends the language to the API in `Accept-Language`, so errors and emails come in the same one. A new language has to be [in the API](../../api/docs/architecture.md#messages-and-languages) too.

Write them as the product speaks: short sentences, everyday words, no exclamation marks, and the names in [specs/domain.md](../../specs/domain.md).

## Tests

Tests use [Vitest](https://vitest.dev) with [Testing Library](https://testing-library.com/docs/react-testing-library/intro/) in a jsdom environment. They sit next to the file they test, as `*.test.ts` or `*.test.tsx`.

A test of a page opens the whole app at an address with `renderApp`, and uses it as a person would. In place of the API client it mocks `src/test/fake-api.ts`, the same typed client over answers that the test gives:

```tsx
vi.mock('@/api/client', () => import('@/test/fake-api'))

it('opens the home page', async () => {
  answer('POST /sessions', ok(aSignedIn(), 201))
  const { user } = renderApp('/sign-in')
  // ...
})
```

A request the test did not expect fails it. Only the tests in `src/session/` replace `fetch` itself, because what they test is below the client.

## Code quality

| Tool       | What it does                                 | Command          |
| ---------- | -------------------------------------------- | ---------------- |
| TypeScript | Type checking (`tsc -b`)                     | `make typecheck` |
| oxlint     | Linting, configured in `.oxlintrc.json`      | `make lint`      |
| Prettier   | Formatting, configured in `.prettierrc.json` | `make format`    |
