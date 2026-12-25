# Web Architecture

## Folder structure

```
web/
├── public/
│   └── theme.js           # applies the chosen theme before the page is painted
├── src/
│   ├── main.tsx           # mounts the app
│   ├── app.tsx            # puts the app together: router, languages, theme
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
│   │   └── home/
│   ├── components/        # what more than one module uses
│   │   └── ui/            # the basic components, copied from shadcn/ui and adapted
│   ├── lib/               # small functions that know nothing about Homehood's screens
│   └── test/              # helpers of the tests
├── components.json        # settings of the shadcn command
├── index.html
├── vite.config.ts         # dev server, API proxy, type generation plugin, Vitest
├── tsconfig.app.json      # TypeScript settings for src/
├── tsconfig.node.json     # TypeScript settings for vite.config.ts
├── .oxlintrc.json
└── .prettierrc.json
```

`@/` stands for `src/` in imports.

There is no library for state or for the data of the API yet. It comes with the first feature that needs it, with its own decision.

## Routes

`src/router.tsx` holds [every route](decisions/0003-route-with-tanstack-router.md).

Each page has one `PageTitle`. It names the browser's tab, and takes the focus when the person comes from another page, so a screen reader says where they are.

## Talking to the API

The web app calls the API only through `api`, exported from `src/api/client.ts`. It is an [openapi-fetch](https://openapi-ts.dev/openapi-fetch/) client typed by `src/api/schema.d.ts`, so paths, parameters, bodies and responses are all checked by TypeScript:

```ts
const { data, error } = await api.GET('/health')
```

The client's base URL is `/api`. In development, the Vite dev server forwards `/api/*` to the API, dropping the `/api` prefix, so the browser talks to one origin and no CORS setup is needed. The target comes from the `API_PROXY_TARGET` environment variable, which `compose.yaml` sets to the `api` service.

`errorFrom` turns an answer that failed into an `ApiError`, with the API's code. When nobody answers, the error is the one `fetch` throws.

`describeError` gives the text a person reads. [The API writes its errors](../../api/docs/decisions/0008-translate-messages-in-the-api-with-gettext.md) in the language of the app, so a new error needs no text here. The app has its own only for what does not come from the API: when nobody answers, and when something else does, such as a proxy.

An error stays in the language it was asked in. When the person changes the language, `ErrorAlert` takes it away.

### Sessions

The [access token stays in memory](decisions/0008-keep-the-access-token-in-memory.md), and `src/session/` takes care of it. No other code has to know about tokens:

- `store.ts` holds the sessions of this device and tells who asks when the one in use changes, in this tab or in another.
- `fetch.ts` is the `fetch` the client uses. It adds the access token, and gets a new one when needed.

### The generated types

`src/api/schema.d.ts` is generated from `api/openapi.json` by openapi-typescript and is never edited by hand. While the dev server runs, the `homehood:api-types` plugin in `vite.config.ts` watches `api/openapi.json` and regenerates the types whenever it changes, and once when the server starts. Outside the dev server, `make api-types` does the same. See [the root docs](../../docs/monorepo.md#the-api-contract) for the whole flow.

## Look and themes

The [design system](decisions/0006-style-with-tailwind-and-shadcn-ui.md) is in `src/index.css`: every color has a name, with its light and its dark value. Use the names (`bg-card`, `text-muted-foreground`), never a color.

Without a choice, the CSS follows the device by itself. Choosing a theme keeps it in `localStorage` and in the `data-theme` attribute of `<html>`, and `public/theme.js` puts it back before the page is painted.

Pages are drawn for phones first. The width where most of them change is `lg:` (1024 px).

The icon of the brand is a house, drawn in `LogoIcon`: green on light backgrounds, white on dark ones and on the sidebar. `public/favicon.svg` and `public/apple-touch-icon.png` have the same house, for the browser tab and the home screen of phones. Changing the house means changing the three. The one for phones is white on a green square, 180 px wide: they paint a transparent icon black, and round the corners themselves.

## Languages

The texts are in [`src/i18n/`](decisions/0007-translate-with-i18next.md), in `pt.ts` and `en.ts`, never in the components. The app follows the language of the device, unless the person chooses one, which `localStorage` keeps. It sends the language to the API in `Accept-Language`, so errors and emails come in the same one. A new language has to be [in the API](../../api/docs/architecture.md#messages-and-languages) too.

Write them as the product speaks: short sentences, everyday words, no exclamation marks, and the names in [specs/domain.md](../../specs/domain.md).

## Tests

Tests use [Vitest](https://vitest.dev) with [Testing Library](https://testing-library.com/docs/react-testing-library/intro/) in a jsdom environment. They sit next to the file they test, as `*.test.ts` or `*.test.tsx`.

A test of a page opens the whole app at an address with `renderApp`, and uses it as a person would. Tests mock the API client module (`@/api/client`) rather than `fetch`. Only `src/session/session.test.ts` replaces `fetch` itself, because what it tests is below the client.

## Code quality

| Tool       | What it does                                 | Command          |
| ---------- | -------------------------------------------- | ---------------- |
| TypeScript | Type checking (`tsc -b`)                     | `make typecheck` |
| oxlint     | Linting, configured in `.oxlintrc.json`      | `make lint`      |
| Prettier   | Formatting, configured in `.prettierrc.json` | `make format`    |
