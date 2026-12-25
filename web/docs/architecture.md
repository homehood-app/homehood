# Web Architecture

## Folder structure

```
web/
├── public/
│   └── theme.js           # applies the chosen theme before the page is painted
├── src/
│   ├── main.tsx           # mounts the app
│   ├── app.tsx            # puts the app together: router, theme
│   ├── router.tsx         # every route
│   ├── index.css          # the colors, sizes and font of the design system
│   ├── api/
│   │   ├── client.ts      # the typed API client
│   │   └── schema.d.ts    # API types, generated from api/openapi.json
│   ├── theme/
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

## Talking to the API

The web app calls the API only through `api`, exported from `src/api/client.ts`. It is an [openapi-fetch](https://openapi-ts.dev/openapi-fetch/) client typed by `src/api/schema.d.ts`, so paths, parameters, bodies and responses are all checked by TypeScript:

```ts
const { data, error } = await api.GET('/health')
```

The client's base URL is `/api`. In development, the Vite dev server forwards `/api/*` to the API, dropping the `/api` prefix, so the browser talks to one origin and no CORS setup is needed. The target comes from the `API_PROXY_TARGET` environment variable, which `compose.yaml` sets to the `api` service.

### The generated types

`src/api/schema.d.ts` is generated from `api/openapi.json` by openapi-typescript and is never edited by hand. While the dev server runs, the `homehood:api-types` plugin in `vite.config.ts` watches `api/openapi.json` and regenerates the types whenever it changes, and once when the server starts. Outside the dev server, `make api-types` does the same. See [the root docs](../../docs/monorepo.md#the-api-contract) for the whole flow.

## Look and themes

The [design system](decisions/0006-style-with-tailwind-and-shadcn-ui.md) is in `src/index.css`: every color has a name, with its light and its dark value. Use the names (`bg-card`, `text-muted-foreground`), never a color.

Without a choice, the CSS follows the device by itself. Choosing a theme keeps it in `localStorage` and in the `data-theme` attribute of `<html>`, and `public/theme.js` puts it back before the page is painted.

Pages are drawn for phones first. The width where most of them change is `lg:` (1024 px).

The icon of the brand is a house, drawn in `LogoIcon`: green on light backgrounds, white on dark ones and on the sidebar. `public/favicon.svg` and `public/apple-touch-icon.png` have the same house, for the browser tab and the home screen of phones. Changing the house means changing the three. The one for phones is white on a green square, 180 px wide: they paint a transparent icon black, and round the corners themselves.

## Tests

Tests use [Vitest](https://vitest.dev) with [Testing Library](https://testing-library.com/docs/react-testing-library/intro/) in a jsdom environment. They sit next to the file they test, as `*.test.ts` or `*.test.tsx`.

A test of a page opens the whole app at an address with `renderApp`, and uses it as a person would. Tests mock the API client module (`@/api/client`) rather than `fetch`.

## Code quality

| Tool       | What it does                                 | Command          |
| ---------- | -------------------------------------------- | ---------------- |
| TypeScript | Type checking (`tsc -b`)                     | `make typecheck` |
| oxlint     | Linting, configured in `.oxlintrc.json`      | `make lint`      |
| Prettier   | Formatting, configured in `.prettierrc.json` | `make format`    |
