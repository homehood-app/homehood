# Homehood

The Homehood web app.

The product specifications live in the [specs](https://github.com/homehood-app/specs) repository. Read the relevant spec before you start work on a feature.

## Tech stack

- [Vite](https://vite.dev) for the dev server and build
- [React](https://react.dev) with TypeScript
- [TanStack Router](https://tanstack.com/router) with file-based routing
- [Oxlint](https://oxc.rs/docs/guide/usage/linter) for linting

## Requirements

- Node.js 24 or later
- npm

## Get started

1. Install the dependencies:

   ```bash
   npm install
   ```

2. Start the dev server:

   ```bash
   npm run dev
   ```

3. Open the URL that Vite prints, usually http://localhost:5173.

## Scripts

| Command           | Description                                   |
| ----------------- | --------------------------------------------- |
| `npm run dev`     | Start the dev server with hot reload.         |
| `npm run build`   | Build for production and type-check the code. |
| `npm run preview` | Serve the production build locally.           |
| `npm run lint`    | Lint the code with Oxlint.                    |

## Project structure

```
src/
├── main.tsx          # App entry point, creates the router
├── index.css         # Global styles
├── routeTree.gen.ts  # Generated route tree, do not edit
└── routes/
    ├── __root.tsx    # Root layout shared by all pages
    ├── index.tsx     # Home page (/)
    └── about.tsx     # About page (/about)
```

## Add a page

Routes are files in `src/routes`. To add a page:

1. Create a file in `src/routes`. The file name sets the path. For example, `src/routes/settings.tsx` serves `/settings`.
2. Export a `Route` made with `createFileRoute`.
3. Run `npm run dev` or `npm run build`. The TanStack Router plugin updates `src/routeTree.gen.ts` for you.

Commit `src/routeTree.gen.ts` together with your route changes.

See the [TanStack Router docs](https://tanstack.com/router/latest/docs/framework/react/routing/file-based-routing) for nested routes, route params and loaders.

## Contributing

1. Create a branch from `main`.
2. Make your change and run `npm run lint` and `npm run build`.
3. Open a pull request that links to the related spec.

## License

[MIT](LICENSE)
