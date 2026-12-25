---
date: 2026-12-24
status: accepted
---

# 0006. Style with Tailwind CSS and shadcn/ui

## Context

The design system has its own colors, in a light and a dark version, its own sizes and its own font. The app follows the theme of the device unless the person chooses one. A self-hosted Homehood should not make a family's browser contact other sites.

## Decision

- **Tailwind CSS** for the styles. The colors are CSS variables in `src/index.css`, with the names shadcn/ui uses and a few more. Components use the names, never a color.
- **shadcn/ui** as the starting point of the basic components in `src/components/ui/`. It is not a dependency: a component is copied when something needs it, adapted to the design system, and is ours from then on.
- **`light-dark()`** gives each color its two values, and `color-scheme` picks one. Following the device needs no JavaScript.
- **`public/theme.js`** applies a chosen theme before the page is painted. It is a file rather than a script inside `index.html`, so a content security policy can forbid inline scripts.
- **Plus Jakarta Sans** and the icons of **Font Awesome Free** come from npm packages and are served with the app. From Font Awesome we use only the data of the icons, drawn by `src/components/Icon.tsx`.

## Alternatives considered

- **A ready component library, such as MUI or Mantine:** more components from the start, but making them look like our design is a job of its own.
- **CSS modules:** no build plugin, but every size and state is written by hand.
- **Tailwind's `dark:` on each element:** each component would carry both themes, and forgetting one is easy.
- **Font Awesome's React component:** it adds a runtime and its own CSS to draw what is one `<svg>` for us.

## Consequences

- The `shadcn` command adds a component with other sizes and variants than ours. Adapt it before using it.
- For browsers without `light-dark()`, the build rewrites it into variables that work everywhere the rest of the app does.
- The key in `public/theme.js` and in `src/theme/theme.ts` has to be the same. A test checks it.
