# Web Architecture

## Folder structure

```
web/
├── public/
│   └── theme.js           # applies the chosen theme before the page is painted
├── src/
│   ├── main.tsx           # mounts the app
│   ├── app.tsx            # puts the app together: router, query cache, languages, theme
│   ├── router.tsx         # every route
│   ├── index.css          # the colors, sizes and font of the design system
│   ├── api/
│   │   ├── client.ts      # the typed API client
│   │   ├── errors.ts      # what the API answers when something fails
│   │   └── schema.d.ts    # API types, generated from api/openapi.json
│   ├── session/           # the accounts signed in on this device, and their access tokens
│   ├── theme/
│   ├── i18n/              # the texts, one file for each language
│   ├── modules/           # the pages, one folder for each part of the product
│   │   ├── accounts/      # the account in use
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

`@/` stands for `src/` in imports.

## Routes

`src/router.tsx` holds [every route](decisions/0003-route-with-tanstack-router.md). The pages for whoever is signed in are under `signed-in`, inside `AppLayout`.

Each page has one `PageTitle`. It names the browser's tab, and takes the focus when the person comes from another page, so a screen reader says where they are. When the title is not what the page is called, as the greeting of the home page, give it a `name`.

## Talking to the API

The web app calls the API only through `api`, exported from `src/api/client.ts`. It is an [openapi-fetch](https://openapi-ts.dev/openapi-fetch/) client typed by `src/api/schema.d.ts`, so paths, parameters, bodies and responses are all checked by TypeScript:

```ts
const { data, error } = await api.GET('/health')
```

The client's base URL is `/api`. In development, the Vite dev server forwards `/api/*` to the API, dropping the `/api` prefix, so the browser talks to one origin and no CORS setup is needed. The target comes from the `API_PROXY_TARGET` environment variable, which `compose.yaml` sets to the `api` service.

Components do not call `api` themselves. Each module wraps its requests in the queries and mutations of its `queries.ts`, with [TanStack Query](decisions/0004-keep-server-data-in-tanstack-query.md). `unwrap` gives back the data of an answer, or throws an `ApiError` with the API's code. When nobody answers, the error is the one `fetch` throws.

`describeError` gives the text a person reads. [The API writes its errors](../../api/docs/decisions/0008-translate-messages-in-the-api-with-gettext.md) in the language of the app, so a new error needs no text here. The app has its own only for what does not come from the API: when nobody answers, and when something else does, such as a proxy.

An error stays in the language it was asked in. When the person changes the language, `ErrorAlert` takes it away, and a page that has nothing else to show asks the API again.

### Sessions

The [access token stays in memory](decisions/0008-keep-the-access-token-in-memory.md), and `src/session/` takes care of it. No other code has to know about tokens:

- `store.ts` holds the sessions of this device and tells who asks when the one in use changes, in this tab or in another.
- `fetch.ts` is the `fetch` the client uses. It adds the access token, and gets a new one when needed.

### The generated types

`src/api/schema.d.ts` is generated from `api/openapi.json` by openapi-typescript and is never edited by hand. While the dev server runs, the `homehood:api-types` plugin in `vite.config.ts` watches `api/openapi.json` and regenerates the types whenever it changes, and once when the server starts. Outside the dev server, `make api-types` does the same. See [the root docs](../../docs/monorepo.md#the-api-contract) for the whole flow.

## Look and themes

The [design system](decisions/0006-style-with-tailwind-and-shadcn-ui.md) is in `src/index.css`: every color has a name, with its light and its dark value. Use the names (`bg-card`, `text-muted-foreground`), never a color.

Without a choice, the CSS follows the device by itself. Choosing a theme keeps it in `localStorage` and in the `data-theme` attribute of `<html>`, and `public/theme.js` puts it back before the page is painted.

Only whoever is using the keyboard sees the outline of the focus. `followFocusOutline`, in `src/lib/`, tells the keyboard from the mouse, because after changing tabs `:focus-visible` alone takes one for the other. The styles need nothing special: `focus-visible:` and the outline of `index.css` already follow it.

Pages are drawn for phones first. The width where most of them change is `lg:` (1024 px), where the sidebar stays on the page.

A page of whoever is signed in is a `TopBar`, with its title and what can be done there, and a `PageContent`. `AppLayout` puts the `Sidebar` beside them. Below 1024 px the `TopBar` has a button that opens the same sidebar over the page. The sidebar ends in `UserMenu`, with what belongs to the person rather than to the household: the account in use, the language and the theme. Its menu slides out from behind the sidebar, with `slide-from-behind` in `index.css`. The other menus only fade in, and all of them leave at once.

`ComingSoon` goes around a button whose part of the product does not exist yet, such as the search. The button looks as it will and stays within reach of the keyboard, but pressing it only says "Coming soon". When the part is ready, take `ComingSoon` away.

The icon of the brand is a house, drawn in `LogoIcon`: green on light backgrounds, white on dark ones and on the sidebar. `public/favicon.svg` and `public/apple-touch-icon.png` have the same house, for the browser tab and the home screen of phones. Changing the house means changing the three. The one for phones is white on a green square, 180 px wide: they paint a transparent icon black, and round the corners themselves.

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
  answer('GET /account', ok(anAccount()))
  const { user } = renderApp('/', { signedIn: true })
  // ...
})
```

A request the test did not expect fails it. Only `src/session/session.test.ts` replaces `fetch` itself, because what it tests is below the client.

## Code quality

| Tool       | What it does                                 | Command          |
| ---------- | -------------------------------------------- | ---------------- |
| TypeScript | Type checking (`tsc -b`)                     | `make typecheck` |
| oxlint     | Linting, configured in `.oxlintrc.json`      | `make lint`      |
| Prettier   | Formatting, configured in `.prettierrc.json` | `make format`    |
