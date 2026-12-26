# Genealogy

[Français](README.fr.md)

A family tree where every link has its proof, built by you and your AI agent.

Most family trees online are copies of copies, and one wrong namesake makes everything above it false. An AI agent can search and read old registers for you, but it can also invent an ancestor with great confidence. This repository is a way of working that avoids both:

- **Links are proven, not people.** "X is the child of Y" is a claim, with its source, its score out of 6, and what is still missing.
- **No record read, no fact.** Each record keeps its image, its reference, its link and the exact words read on it. A check refuses the rest.
- **Doubts are kept.** When two sources disagree, both stay visible, with the record that would settle it.
- **Your data is yours.** Plain JSON files and images in a folder on your computer. No account, no database, no service.

## What to expect

This is an opinionated repository. It comes from one real search, and it has strong views on what counts as a proof.

**It is mostly about French archives.** That is where the rules were tested and where the site cards come from. The skills are updated as the research goes on: run `git pull` from time to time. The method and the app work for any country, but nothing here tells you yet how the archives of Italy, Spain, Germany, England or Switzerland work. If you search there, [your notes are welcome](#contributing).

## Start

You need [Node 22](https://nodejs.org) or later, [pnpm](https://pnpm.io/installation), git, and preferably an AI agent that works in a terminal, such as [Claude Code](https://claude.com/claude-code).

```sh
git clone https://github.com/jeremiemeyer/genealogy.git
cd genealogy
pnpm install
pnpm tree:init    # four questions; creates tree/
pnpm dev          # your tree, at http://127.0.0.1:5199
```

In another terminal, in the same folder:

```sh
claude            # and say: "Let's start my tree"
```

The agent asks what your family already knows, writes it down as memories to prove, and tells you which record to look for first.

## Where your data goes

```
genealogy/
├── app/, tools/, docs/…   the engine, public
└── tree/                  YOUR family, private: never part of this repository
```

- **`tree/` doesn't exist when you clone.** `pnpm tree:init` creates it, and everything about your family goes there: people, records, images, letters.
- **Git ignores `tree/` here**, so a commit or a push of this repository doesn't include it. A check before each commit also refuses names, places and references from your tree that end up in another file.
- **Back it up yourself.** Since it isn't pushed with the rest, `tree/` exists only on your computer. It is a git repository of its own: you can push it to GitHub, but make that repository **private**, because it talks about real people.

To get the latest version of the engine, run `git pull && pnpm install` at the root. Your tree doesn't move.

## From a name to a proven ancestor

This is the whole loop. An agent follows it by itself, and you can do every step by hand.

1. **Write down what the family knows**, and look for papers: family record books, certificates, backs of photographs. What someone tells you goes in as a memory, not as a fact.
2. **Choose the next record**: `pnpm tree:next`. The ones that hold up the most ancestors come first. Usually it's a marriage record, because it names the four parents.
3. **Find it.** In France:
   - _Less than 75 years old_: ask the town hall for the full copy (_copie intégrale_). It is free for a descendant.
   - _Older_: open the website of the archives of the department, look for the ten-year table (_table décennale_) of the town, note the date, then open the register at that date.
   - _Before 1793_: the parish registers, on the same site.
4. **Download the original image** of the whole page, in the largest size the site offers. Not a screenshot. Copy the link and the reference.
5. **File it.** This moves the image into your tree and keeps its reference and its link:
   ```sh
   python3 -I tools/images/file-image.py ~/Downloads/page.jpg lyon/births-1898-duvernois-view012 \
     "City archives · Lyon · births 1898 · 2E 1234 · view 12" "https://…"
   ```
6. **Transcribe it word for word**, then have it read again by someone who doesn't know which name you hope for.
7. **Rule out the namesakes.** Two points besides the name must agree, from different records.
8. **Enter it** in `tree/database/`: the record, then the link and the facts that rest on it. [docs/data.md](docs/data.md) has a card of each kind to copy.
9. **Check and keep**: `pnpm tree:check`, then a commit in `tree/`. Nothing found? Note that too, in `searches.json`, so nobody does it twice.

The rules behind each step are in [METHOD.md](METHOD.md). They are short, and worth reading before you begin.

## Where to search

| To know                                                 | Read                                                                       |
| ------------------------------------------------------- | -------------------------------------------------------------------------- |
| Which French records exist, from when, and who has them | [French records](.claude/skills/french-records/SKILL.md), Alsace included  |
| How one archive site works, and what blocks             | [The site cards](.claude/skills/archive-agent-prompt/sites)                |
| How to have a browser agent download pages              | [Prompt for an archive site](.claude/skills/archive-agent-prompt/SKILL.md) |

**Many archive sites refuse automated tools.** The rule is never to work around it: you open the page and download the image, and the agent reads it.

## What you see

| View      | What it shows                                                                      |
| --------- | ---------------------------------------------------------------------------------- |
| Tree      | A fan chart. "Evidence" colours each link by its score; unproven branches are pale |
| Documents | Every record, with the lines that matter marked on the image                       |
| Timeline  | Births, marriages and deaths, in order                                             |
| Places    | A map of where it happened                                                         |
| Stats     | How much is established, generation by generation                                  |
| To do     | Tasks and doubts. Only on your computer, never on the site online                  |

In English and in French.

## Commands

| Command                   | What it does                                                         |
| ------------------------- | -------------------------------------------------------------------- |
| `pnpm dev`                | Shows the tree                                                       |
| `pnpm tree:init`          | Starts your tree. `--link <folder>` uses one kept somewhere else     |
| `pnpm tree:next`          | What to look for next                                                |
| `pnpm tree:check`         | Checks everything. Also run before each commit of your tree          |
| `pnpm tree:audit`         | The weak points, worst first                                         |
| `pnpm tree:uses <source>` | Everything that rests on a source, when it turns out to be wrong     |
| `pnpm tree:gedcom`        | Exports a GEDCOM file, which other genealogy software can open       |
| `pnpm tree:deploy`        | Puts your tree online on Vercel, [behind a password](docs/online.md) |

## Limits

- A record proves a **legal** parent, not a biological one.
- It is a tree of ancestors. Brothers and sisters are noted, but they don't get branches of their own.
- There is no GEDCOM import. An existing tree is a list of leads to prove, not something to load as fact.
- The tools that file images need Python 3 and Pillow (`pip install Pillow`).

## Contributing

The most useful thing you can bring is what you learned about an archive:

- **A site**: a card in [`sites/`](.claude/skills/archive-agent-prompt/sites), named after its address. What works, what doesn't, when to stop.
- **A country**: a skill next to [`french-records`](.claude/skills/french-records/SKILL.md), such as `italian-records`. Which records exist, from when, in which language, who keeps them.

Say what you saw and when, and what you only suppose. **Never put a real family in this repository.** [AGENTS.md](AGENTS.md) has the map and the conventions, for people and for agents. Before a pull request: `pnpm check` and `pnpm test`.

[MIT](LICENSE)
