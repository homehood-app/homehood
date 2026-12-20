<div align="center">

# Homehood

**The definitive routine manager for every home.**

Know who is responsible for what, and whether it's done.

[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
![Status: early development](https://img.shields.io/badge/status-early%20development-orange.svg)

</div>

---

## Why Homehood?

Every shared home runs on a routine: the dishes, the laundry, taking out the trash, walking the dog, paying the bills. And in almost every home, that routine lives in fragments. A message in the family chat. A note on the fridge. A reminder on someone's phone that nobody else can see.

Because none of it is shared, the same two arguments come back every week:

- *"I didn't know that was mine."*
- *"I didn't know it was already done."*

Homehood puts the household's work in one place. Every piece of it has someone who asked for it, someone who will do it, and a clear state. Everyone knows what is theirs, and whoever keeps the house running can see all of it, without having to chase anyone.

## Who is it for?

Homehood is built mainly for **families**, but it works for any group of people who share a roof and a routine:

- Parents organizing the house with their kids
- Couples splitting the chores
- Friends sharing a flat
- Any household that is tired of "whose turn is it?"

You don't need to be technical to use it. If you can use a messaging app, you can use Homehood.

## How it works

### 🏠 Your household

A **household** is your home in Homehood. You create one and invite the people you live with. A person can belong to more than one household, which is useful when, for example, a child of separated parents lives in two homes.

Each person has a role:

| Role | What they do |
| --- | --- |
| **Owner** | Holds the household. Usually the person who set it up, or a parent. |
| **Organizer** | Helps run the day-to-day: invites people and keeps an eye on all the work. |
| **Member** | Takes care of their own part of the house. |

### ✅ Tasks

A **task** is one piece of the household's work. Anyone can create a task for themselves or ask someone else to do one. Each task moves through a simple life: it's **open**, then **started**, then **closed** when the work is done. You can comment on a task to talk about it right where the work is.

Members see the tasks that concern them, so their list stays short and clear. Owners and organizers see everything, so nothing falls through the cracks.

### 🔁 Routines

Most housework isn't a one-off. It comes back every day or every week. **Routines** are the recurring part of the household's work: "the dishes, every day" or "the trash, every Monday and Thursday", even rotating between people so everyone takes a turn.

*Routines are currently being designed.*

### 👧 Kids

Children can have their own accounts, created and looked after by a parent. They don't need an email address. Kids do their tasks like everyone else, while the parent decides which homes they belong to. When the time comes, the parent can turn the account into a regular one, and the child keeps everything they did.

## Free and open source

Homehood is **open source** under the [MIT License](LICENSE).

- **Self-host it for free.** Run it on your own server or computer with every feature included. Nothing is held back.
- **Hosted version (planned).** For households that don't want to run anything themselves, a hosted cloud version is planned as a subscription per household. It pays for hosting and operation, not for extra features.

## Project status

Homehood is in **early development**. The product is being defined first, and the app is being built on top of that definition. It's not ready for everyday use yet.

If you'd like to follow along, star or watch the repository. Instructions to run Homehood yourself will be added here as soon as there is something to run.

## What's in this repository

This repository holds everything that makes up Homehood:

| Folder | What it contains |
| --- | --- |
| `specs/` | The product specification: what Homehood does, for whom, and the rules behind it. Written in plain language, with no technical details. |
| `docs/` | How the code is built: the architecture and the decisions behind it. For developers. |
| `web/` | The web app people use in their browser. |
| `api/` | The server that stores the household's data and applies its rules. |
| `app/` | The mobile app for phones and tablets *(planned)*. |

**Not a developer?** The `specs/` folder is the best place to understand how Homehood thinks. It's written for people, not machines.

## Contributing

Homehood is just getting started, and ideas are welcome. Whether you're a developer, a designer, or a parent with strong opinions about chores, you can help:

- **Share an idea or a problem** your household has, by opening an issue.
- **Suggest a change to the product** by proposing an edit to the specs.
- **Help build it.** The [contributing guide](CONTRIBUTING.md) shows how to run Homehood on your machine.

## License

Homehood is released under the [MIT License](LICENSE).
