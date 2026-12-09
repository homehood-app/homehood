<div align="center">

# Homehood

**The routine manager for the people who share a home.**

Who is responsible for this, and is it done?

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Status: early development](https://img.shields.io/badge/status-early%20development-orange.svg)

[What it is](#what-is-homehood) · [Features](#features) · [Roadmap](#roadmap) · [Specs](#specs) · [Development](#development) · [Contributing](#contributing)

</div>

> [!NOTE]
> Homehood is in early development. The product is specified, but the app is not usable yet. Nothing here is ready to run your home.

## What is Homehood?

A home coordinates in fragments: a message in one chat, a note on the fridge, a reminder someone set on their own phone. None of it is shared, so the same two arguments repeat every week. Nobody knew it was theirs, and nobody knew it was finished.

Homehood puts the household's work in one place. Every task has somebody who asked for it, somebody who will do it, and a state everyone can trust.

Families are the main audience, but not the only one. Friends who share a flat, or any group of people under one roof, use the same product in the same way.

**Everyone knows what is theirs, and whoever holds the household together can see all of it.**

- **If you run the household,** the work is visible in one place, and handing it out does not turn into chasing it.
- **If you live in it,** what is yours is unambiguous, and finishing it is visible without having to announce it.

## How it works

| Concept       | What it means                                                                                                   |
| ------------- | --------------------------------------------------------------------------------------------------------------- |
| **Household** | The people who share a home. Everything belongs to exactly one household, and you can belong to several.        |
| **Task**      | One piece of the household's work. Each task has a **requester** who asked for it and one **executor** who does it. |
| **State**     | A task is **open**, **started**, **closed** or **archived**. Archived means started and then stopped.          |
| **Routine**   | The work that comes back every day or every week, rather than once.                                             |

### Roles

Every member of a household holds one role.

| Role          | In one line                                                                                 |
| ------------- | ------------------------------------------------------------------------------------------- |
| **Owner**     | Holds the household. The only member who can change the household itself. One per household. |
| **Organizer** | Runs the day-to-day. Manages members and sees all of the household's work.                   |
| **Member**    | Manages their own work, can ask anybody for work, and sees only what concerns them.          |

Children are first-class. A child holds a **minor account** that a parent, the **guardian**, creates for them. A minor is a member like any other when it comes to the work. The guardian decides which households the child belongs to and when the account becomes a full one. A child of separated parents can belong to both homes.

## Features

The features below are specified. They are not built yet. See the [roadmap](#roadmap) for what comes after.

### Households

- Create a household and become its owner
- Invite people, revoke an invitation, and accept or decline one
- Promote a member to organizer, or demote them back
- Hand the household to another member
- Remove a member, or leave on your own
- Keep the history: a former member stays on the tasks and comments they left behind

### Tasks

- Ask for work, for yourself or for anybody else in the household
- Start a task, comment on it where the task is, and close it when it is done
- Archive a started task that is no longer needed, and keep its history
- Delete a task that was never started
- Members see their own work, not the whole household's list
- Decide what happens to the open tasks of somebody who left

### Accounts for children

- A guardian creates an account for a child, with no email address needed
- The guardian answers household invitations for the child and can take the child out of a household
- Hand guardianship to another adult
- Turn the child's account into a full account when the guardian decides it is time
- A guardian sees which households the child belongs to, and nothing inside them

## Roadmap

| Area                              | Status                                                                     |
| --------------------------------- | -------------------------------------------------------------------------- |
| Households, members and roles     | Specified                                                                  |
| Tasks                             | Specified                                                                  |
| Minor accounts and guardianship   | Specified                                                                  |
| Routines: recurring tasks         | Spec in review                                                             |
| How a child signs in              | Spec in review                                                             |
| Sign-up and sign-in for adults    | Not specified yet                                                          |
| Self-hosting guide                | Planned                                                                    |
| Hosted cloud version              | Planned                                                                    |

## Open source, and self-hostable

Homehood is open source under the [MIT license](LICENSE). Anyone can self-host it for free, with no features held back.

A hosted cloud version is planned, sold as a subscription per household. The subscription pays for hosting and operation, not for features missing from the self-hosted build.

## Specs

The product is spec-driven. The specs say what Homehood does, for whom, and the rules that govern it. They do not say how it is built.

The specs live in the [`specs`](specs) folder, next to the code. Start here:

- [Product overview](specs/overview.md): what Homehood is, and its business model
- [Domain](specs/domain.md): the shared vocabulary. Use these words in the code too
- [Users](specs/users.md): the roles and the authority each one holds
- [Modules](specs/modules): household, tasks and accounts, each with its rules and use cases
- [Decisions](specs/decisions/index.md): important product decisions, and why we made them

Read the relevant spec before you start work on a feature. If the code and the spec disagree, raise it. Do not change the spec to match the code. AI agents start at [`specs/AGENTS.md`](specs/AGENTS.md).

The specs link to each other with wikilinks. GitHub shows them as plain text, so open the `specs` folder as a vault in [Obsidian](https://obsidian.md) to follow the links.

## Development

### Tech stack

- [Vite](https://vite.dev) for the dev server and build
- [React](https://react.dev) with TypeScript
- [TanStack Router](https://tanstack.com/router) with file-based routing
- [Oxlint](https://oxc.rs/docs/guide/usage/linter) for linting

### Requirements

- Node.js 24 or later
- npm

### Get started

1. Install the dependencies:

   ```bash
   npm install
   ```

2. Start the dev server:

   ```bash
   npm run dev
   ```

3. Open the URL that Vite prints, usually http://localhost:5173.

### Scripts

| Command           | Description                                   |
| ----------------- | --------------------------------------------- |
| `npm run dev`     | Start the dev server with hot reload.         |
| `npm run build`   | Build for production and type-check the code. |
| `npm run preview` | Serve the production build locally.           |
| `npm run lint`    | Lint the code with Oxlint.                    |

### Project structure

```
specs/                # Product specs: what the app does, not how
src/
├── main.tsx          # App entry point, creates the router
├── index.css         # Global styles
├── routeTree.gen.ts  # Generated route tree, do not edit
└── routes/
    ├── __root.tsx    # Root layout shared by all pages
    ├── index.tsx     # Home page (/)
    └── about.tsx     # About page (/about)
```

### Add a page

Routes are files in `src/routes`. To add a page:

1. Create a file in `src/routes`. The file name sets the path. For example, `src/routes/settings.tsx` serves `/settings`.
2. Export a `Route` made with `createFileRoute`.
3. Run `npm run dev` or `npm run build`. The TanStack Router plugin updates `src/routeTree.gen.ts` for you.

Commit `src/routeTree.gen.ts` together with your route changes.

See the [TanStack Router docs](https://tanstack.com/router/latest/docs/framework/react/routing/file-based-routing) for nested routes, route params and loaders.

## Contributing

Homehood is built in the open, and contributions are welcome.

1. Read the spec for the feature you want to work on. If the behavior you need is not in the spec, propose a spec change first.
2. Create a branch from `main`.
3. Make your change and run `npm run lint` and `npm run build`.
4. Open a pull request that links to the related spec.

## License

Homehood is released under the [MIT license](LICENSE).
