# Genealogy

A family tree where every link has its proof. This repository is the engine: the app, the tools, the method and the skills. It is **public and holds no real family**. Each person's tree is data only, in `tree/`, a private git repository of its own that this one ignores. pnpm workspace, Node 22.

## First, which work is this?

- **Research on someone's tree** ("start my tree", "find her parents", "add this record"): read `METHOD.md`, then `tree/HANDOFF.md`. Write only in `tree/`, and commit there. Use the skills below.
- **Changing the engine** (the app, a tool, a rule, an archive card): write anywhere but `tree/`, and commit here.

A session can do both, in separate commits in separate repositories. What research teaches about an archive site or the method belongs here, without the family it came from.

## Map

| Where                              | What                                                                                                                                                                   |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `METHOD.md`                        | The research rules. Read before each research session.                                                                                                                 |
| `docs/data.md`                     | The files of a tree, with a card of each kind to copy. Read before writing in one. The tests read it too: a wrong card there fails them.                               |
| `docs/online.md`                   | Putting a tree online, behind a password.                                                                                                                              |
| `tools/`                           | Checks and commands, plain Node with no dependency. `paths.mjs` finds the tree, `compile.mjs` turns it into what the app shows, `check.mjs` refuses what has no proof. |
| `tools/images/`, `tools/archives/` | Filing downloaded images (Python, Pillow); reading one archive site (Playwright).                                                                                      |
| `app/`                             | The interface: React, Vite. `plugins/` reads the tree, `middleware.ts` is the lock of the online site.                                                                 |
| `tree/`                            | The user's own tree. Ignored by git here. May be a link to another folder.                                                                                             |
| `.claude/skills/`                  | What to do, by kind of work: see below.                                                                                                                                |

Which tree is used: `TREE=<folder>`, else `tree/`. No tree yet: `pnpm tree:init`, or the skill `first-session`.

## Skills

They are plain Markdown files, for any agent. If yours doesn't load them by itself, open the `SKILL.md` that fits before starting.

| Skill                  | When                                                                     |
| ---------------------- | ------------------------------------------------------------------------ |
| `first-session`        | Starting a tree, from what the family knows                              |
| `research-session`     | Looking for an ancestor, from choosing the record to the hand-off        |
| `french-records`       | Which records exist in France, who has them, which sites refuse an agent |
| `add-record`           | Reading the image of a record and entering it with its proof             |
| `archive-agent-prompt` | Having a browser agent download pages; the cards of the archive sites    |

Another country is another skill, such as `italian-records`, with the same sections as `french-records`: what exists and from when, who has it and who can search, how to ask, which sites refuse an agent, the traps. Only what was seen, dated, and in English.

## Never

- **Never put anything from a real tree in this repository**: no name, place, record or register, not even in a comment, a test or a commit message. `tools/private-scan.mjs` compares every file with `tree/` and stops the commit. A word that is fine in public (a city named in the docs) goes in `publicWords` in `tree/database/tree.json`.
- **Never invent.** Memory, guesses and other people's trees are not sources. "I can't tell" is a good answer.
- **Never work around a captcha, a block or a limit** of an archive site. Stop and say so.
- **Never send anything in the user's name** (letter, email, form), and never delete an image, without asking.
- **Never publish or search for people who may be alive.**

## Commands

```
pnpm dev                 # the app, http://127.0.0.1:5199
pnpm tree:check          # the tree: proofs, dates, images, and whether the app accepts it
pnpm tree:next           # what to look for next
pnpm check               # the engine: format, lint, types, nothing private
pnpm test                # unit tests (Vitest)
pnpm build               # the app, with the tree in use
```

A commit hook (Husky + lint-staged) formats and lint-fixes the staged files, then runs the private scan.

## How the engine is made

- **The engine never knows a family.** What is particular to one tree (its language, its private names, its folders) is a setting in that tree's `tree.json`. If a tool needs an exception for someone's data, it needs a setting.
- **The score is computed, never written.** A link stores what was observed; `tools/scoring.json` gives the points. Changing the method means adding a version, not editing one.
- **A file of the tree that is missing is an empty list**, and a text can be in one language only. A new field is optional, so that older trees still open.
- **A check says where and what**: `link a -> b: online tree, but the record it awaits is not named`. A new rule in `check.mjs` gets a test in `tools/check.test.mjs` with a broken tree that it must refuse.
- **What only the owner sees is removed in `forOthers`** (`compile.mjs`), before the build and not in the interface. `leaks` then looks for private words in the result, and the build fails if it finds one.
- **The canvas, the viewer and the map draw outside React** to stay smooth: they change refs during gestures, on purpose. The React rules against it are off for those files only.
- **Lists in the views use their position as key**: they come from the compiled data, never change while shown, and have no id.

## Code style

- oxfmt formats (no semicolons, 120 columns); Oxlint lints, every rule an error. An inline disable says why, after `--`.
- Components are function declarations, types are `type`, exports are named, no `React.FC`, no nested ternary.
- A comment says why, in plain words. Everything in this repository is in English, except the French texts of the app, `README.fr.md`, and quotes from records.
- A text of the app goes in `app/src/i18n/en.ts` **and** `fr.ts`, in neutral words: never "you said".

## Dependencies

A release must be 14 days old to be installed (`minimumReleaseAge`). Exact versions, no ranges.

## Keeping these files true

In the same pull request as the change, update what it makes wrong here, in `docs/data.md`, in the skills or in either README. The two READMEs say the same thing: change both. Remove what is no longer true rather than adding to it.

## Git

- `main` is always usable. One short branch per pull request: `<type>/<what>`, such as `feat/gedcom-import`.
- Commits and pull request titles: `<type>(<area>): <what changes>`. Types: feat, fix, refactor, perf, docs, test, chore.
