# Homehood Specs

This folder describes what Homehood does, for whom, and the rules behind it. It does not say how Homehood is built.

People write and decide the specs. The code in this repository is written by AI agents, following them. Agents start at [AGENTS.md](AGENTS.md).

The layout follows [SDAD](https://github.com/TiagoDamascena/sdad) (Spec-Driven Agentic Development).

## The rule

**If it survives a full rewrite of the app, it belongs here. If it changes when the code changes, it does not.**

**Belongs here:**

- Business rules and constraints
- Use cases and how people use the product
- Domain concepts and vocabulary
- Who uses the product and what each of them can do
- Images and diagrams the specs reference

**Does not belong here:**

- Implementation details: language, framework, database, design patterns
- API contracts
- Infrastructure and deployment
- Implementation status, priority and planning
- Meeting notes

## Structure

```
specs/
├── README.md
├── AGENTS.md            # Instructions for AI agents working on the specs
├── overview.md          # What the product is, for whom, and how it is paid for
├── domain.md            # Vocabulary shared across the whole product
├── users.md             # Who uses the product
├── modules/
│   └── {module}/
│       ├── overview.md  # What the module does and its boundaries
│       ├── domain.md    # Concepts specific to the module
│       ├── rules.md     # Business rules of the module
│       └── use-cases/
│           ├── index.md # Every use case of the module, in reading order
│           └── {nn}-{use-case}.md
├── assets/              # Images and other files the specs reference
└── templates/           # Templates for new files
```

## Modules

A module is one area of the product with clear boundaries. It follows how people think about the product, not how the code is organized.

If you are not sure whether an area deserves its own module, ask: can you explain it on its own to someone who knows nothing about the rest of the product? If yes, it is a module.

## Use case status

Every use case has a `status` in its frontmatter. It describes the document, not the code:

| `status` | Meaning |
| --- | --- |
| `draft` | Written, not agreed yet |
| `approved` | Agreed |
| `superseded` | Replaced by another use case, named in `superseded-by` |

Whether a use case is built belongs in the task tracker, not here.

## Changing the specs

1. Create a branch from `main`.
2. Add or edit the files. Copy new files from [templates/](templates/).
3. Open a pull request that changes only `specs/`, and say what problem the change solves.
4. Make sure every rule can be tested, and ask questions in the pull request.

## Conventions

- File names in kebab-case: `create-a-household.md`, not `Create A Household.md`.
- Use case file names start with a two-digit number: `01-create-a-household.md`. The number is the order a reader should meet them. Renumber freely when the order changes.
- Dates in ISO format: `YYYY-MM-DD`.
- Links are relative Markdown links, so they work on GitHub: `[organizer](../../users.md#organizer)`.
- Keep each file focused. A `rules.md` that grows too large means the module should be split.
- Write in English.
