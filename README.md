# Genealogy

[Français](README.fr.md)

A family tree where every link has its proof, built by you and your AI agent.

![The tree, coloured by branch](docs/images/tree.jpg)

Most family trees online are copies of copies, and one wrong namesake makes everything above it false. An AI agent can search and read old registers for you, but it can also invent an ancestor with great confidence. This repository is a way of working that avoids both:

- **Links are proven, not people.** "X is the child of Y" is a claim, with its source, its score out of 6, and what is still missing.
- **No record read, no fact.** Each record keeps its image, its reference, its link and the exact words read on it. A check refuses the rest.
- **Doubts are kept.** When two sources disagree, both stay visible, with the record that would settle it.
- **Your data is yours.** Plain JSON files and images in a folder on your computer. No account, no database, no service.

## Start

You need [Node 22](https://nodejs.org) or later, [pnpm](https://pnpm.io/installation), git, and an AI agent that works in a terminal, such as [Claude Code](https://claude.com/claude-code).

```sh
git clone https://github.com/jeremiemeyer/genealogy.git
cd genealogy
pnpm install
pnpm dev          # http://127.0.0.1:5199, with a fictional example
```

Then your own tree:

```sh
pnpm tree:init    # four questions; creates tree/
claude            # and say: "Let's start my tree"
```

The agent asks what your family already knows, writes it down as memories to prove, and tells you which record to look for first. You don't write JSON by hand.

## How it works

```
genealogy/      this repository, public: the app, the tools, the method, the skills
└── tree/       yours, private: a git repository of its own, which this one ignores
```

`tree/` holds only data. To get the latest version of everything else, run `git pull && pnpm install` at the root. Your tree doesn't move.

If you put your tree on GitHub, make **that** repository private: it talks about real people.

### A research session

1. `pnpm tree:next` lists the records to find, the ones that hold up the most ancestors first.
2. The agent looks for the record, or prepares what you have to do yourself: a letter to a town hall, a page to download.
3. It transcribes the record word for word, then a second agent reads it **without knowing which name is hoped for**.
4. The record enters the tree with its image and its reference. Searches that found nothing are noted too, so nobody does them twice.

The rules are in [METHOD.md](METHOD.md). They are short, and worth reading before you begin.

### What you see

| View      | What it shows                                                                       |
| --------- | ----------------------------------------------------------------------------------- |
| Tree      | A fan chart. "Evidence" colours each link by its score; unproven branches are pale. |
| Documents | Every record, with the lines that matter marked on the image                        |
| Timeline  | Births, marriages and deaths, in order                                              |
| Places    | A map of where it happened                                                          |
| Stats     | How much is established, generation by generation                                   |
| To do     | Tasks and doubts. Only on your computer, never on the site online                   |

In English and in French.

## Commands

| Command             | What it does                                                         |
| ------------------- | -------------------------------------------------------------------- |
| `pnpm dev`          | Shows the tree                                                       |
| `pnpm tree:init`    | Starts your tree. `--link <folder>` uses one kept somewhere else     |
| `pnpm tree:next`    | What to look for next                                                |
| `pnpm tree:check`   | Checks everything. Also run before each commit of your tree          |
| `pnpm tree:audit`   | The weak points, worst first                                         |
| `pnpm tree:uses id` | Everything that rests on a source, when it turns out to be wrong     |
| `pnpm tree:gedcom`  | Exports a GEDCOM file, which other genealogy software can open       |
| `pnpm tree:deploy`  | Puts your tree online on Vercel, [behind a password](docs/online.md) |

`TREE=example pnpm dev` shows the example again once you have your own tree.

## Where it can search

The method works anywhere. What is written about archives comes from research in France: [how French records work](docs/france.md), and one [card per archive site](.claude/skills/archive-agent-prompt/sites) with what works, what doesn't and when to stop. Cards for other sites and countries are the most useful thing you can contribute.

Some sites refuse automated tools. The rule here is never to work around it: you open the page, and the agent reads what you download.

## Limits

- A record proves a **legal** parent, not a biological one.
- It is a tree of ancestors. Brothers and sisters are noted, but they don't get branches of their own.
- There is no GEDCOM import. An existing tree is a list of leads to prove, not something to load as fact.
- The tools that file images need Python 3 and Pillow (`pip install Pillow`). Reading the page link from a downloaded file only works on macOS; elsewhere, give the link.

## Contributing

[AGENTS.md](AGENTS.md) has the map and the conventions, for people and for agents. Before a pull request: `pnpm check` and `pnpm test`. **Never put a real family in this repository**: a check refuses anything that comes from your own tree.

[MIT](LICENSE)
