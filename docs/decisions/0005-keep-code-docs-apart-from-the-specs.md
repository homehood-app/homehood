---
date: 2026-12-20
status: accepted
---

# 0005. Keep code docs apart from the specs

## Context

The specs describe the product and must survive a full rewrite of the app, so they hold no implementation details. The code still needs its own documentation: the architecture, the folder structure, how the pieces work and why they were built that way.

## Decision

Document the code in `docs/` folders, separate from `specs/`:

- `docs/` at the root for the repository as a whole: the monorepo, the tooling, CI and how the codebases connect.
- `api/docs/` and `web/docs/` for each codebase.

Each `docs/` folder keeps its decisions in `decisions/`, one numbered file per decision, written from [the template](../templates/decision.md).

## Alternatives considered

- **Put code docs in the specs:** would break the rule that the specs survive a rewrite, and mix product readers with code readers.
- **Keep everything in the README files and `AGENTS.md`:** they would grow long, and the reasons behind decisions would get lost.
- **One `docs/` folder for the whole repository:** keeping each codebase's docs next to its code makes them easier to find and to keep up to date in the same pull request.

## Consequences

- A change to the code's design updates the docs in the same pull request.
- `AGENTS.md` files stay short: rules for agents, with links to the docs for the details.
