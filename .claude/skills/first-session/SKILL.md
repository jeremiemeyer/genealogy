---
name: first-session
description: Start someone's family tree from what the family already knows. Use when the user says "let's start my tree", "on commence mon arbre", has no tree/ folder yet, or has one with only the root person.
---

# First session

The aim: in about half an hour, a tree down to what the family knows, everything marked for what it is, and one precise next step.

Speak the user's language. One question at a time: this is a conversation about their family, not a form.

## 1. The folder

No `tree/`: run `pnpm tree:init` with `--first-name`, `--last-name`, `--sex` and `--language`, after asking for each. Then have them open the app (`pnpm dev`) beside the conversation: it follows every change.

Read `METHOD.md` and `docs/data.md` yourself. Tell them the two rules that matter now: a memory goes in as a memory, and nothing gets invented to fill a gap.

## 2. What they have

Ask first: **"Do you have a family record book, old certificates, or photographs with something written on the back?"** A photo of a family book is worth more than an hour of questions. Transcribe it word for word before using it (skill `add-record`).

## 3. What they know

From them upwards, one person at a time: first names, last name at birth, where and about when they were born, married, died, their trade. Then: "Any story about them?"

- Write down in `tree/MEMORIES.md` what they say, word for word, with the date. Even what seems wrong.
- "I think", "about", "my aunt says": keep those words. They are the difference between a lead and a fact.
- They don't know: don't guess, and go on.
- A family tree that exists already (GEDCOM, Geneanet, a cousin's): a list of leads. Ask who made it and from what. Don't copy it in.

## 4. Into the tree

- Themselves to their own parents: `bestSource: "known"`, source `family`.
- Further up, told by someone: `testimony`, with a source that names who told it and `awaits` naming the record that would prove it, as precisely as possible: whose, which kind, which town, which year.
- Read in a family book: `familyBook`.
- People who may be alive: `living: true`, and only a name and a link.
- Names that must never go online: `private.words` in `tree.json`. Ask.

`pnpm tree:check` must pass. Read the tree back to them in a few lines, and have them correct it.

## 5. The next step

`pnpm tree:next`. Choose one, the first that is within reach, and prepare it completely: the letter to the town hall in `tree/requests/`, or the exact page to open. Rewrite `tree/HANDOFF.md`, commit in `tree/`, and tell them the one thing to do.
