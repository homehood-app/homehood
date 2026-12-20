# Homehood Specs: Agent Instructions

Read this file before you read or write anything in `specs/`.

## What this folder is

The source of truth for the Homehood product: what it does, for whom, and the rules that govern it, independent of how it is built.

People write and decide the specs. Agents write the code that follows them. The specs are not documentation of the code: if the code and the spec disagree, raise it with a human. Never edit the spec to match the code.

## Before you write any code

Read, in this order:

1. [overview.md](overview.md): what the product is and who it is for
2. [domain.md](domain.md): the shared vocabulary; use these words, do not invent synonyms
3. [users.md](users.md): who uses the product

Then find the module the work belongs to and read its `overview.md`, `domain.md`, `rules.md` and the relevant use cases in `use-cases/`.

If the work touches a behavior that is not in the spec, stop and say so. Do not infer the product rule and build it.

## Where things go

- A root file says what is true across the whole product. What a person may do in one area of the product belongs to that area's module, never to a root file. "Who can create a task" goes in the module's `rules.md`, not in `users.md`. The same goes for `domain.md`: it names a concept; the module says how the concept behaves.
- A module holds `overview.md`, `domain.md`, `rules.md`, and `use-cases/` with an `index.md` and one file per use case.
- Always copy the matching file from [templates/](templates/) when you create a file.

## Writing conventions

Follow the conventions in [README.md](README.md#conventions). In short: kebab-case file names, two-digit prefixes on use cases, ISO dates, relative Markdown links, English.

The test for anything you write: if it survives a full rewrite of the app, it belongs here. If it changes when the code changes, it does not.

## Never do

- Do not write or change any file in `specs/` without explicit instruction from a human.
- Do not contradict or ignore a rule or use case without explicit confirmation from a human. Raise the conflict instead.
- Do not delete a file without confirmation.
- Do not invent a product fact to fill a gap. An empty section is honest; a guess is not. Ask.
- Do not change the folder structure without updating this file and [README.md](README.md).
- Do not change `specs/` and code in the same pull request.

## How changes land

Branch from `main`, edit, and open a pull request that changes only `specs/` and states the problem it solves. A human merges it. Never commit to `main` directly.
