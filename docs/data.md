# The files of a tree

A tree is a folder. Everything the app shows comes from `database/`, plain JSON files linked by id. `example/` shows every field in use.

```
tree/
├── database/       the tree itself
├── captures/       images of records, one folder per place
├── documents/      other images: photographs, family papers
├── pages-read/     every page read during research, even without result (outside git: too heavy)
├── requests/       letters and prompts ready to send
├── notes/          longer reasoning, one file per question
├── MEMORIES.md     what the family says, word for word
└── HANDOFF.md      one page: where things stand, the next step
```

Only `tree.json` and `people.json` are required. A missing file is an empty list.

## Texts

A text shown in the app is `{ "en": "…", "fr": "…" }`. In one language only, write `"…"` or `{ "fr": "…" }`: both languages then show it. The words read on a record (`read`) are always plain text, in the language of the record.

Dates are `YYYY`, `YYYY-MM` or `YYYY-MM-DD`. Ids are lower case, with hyphens: `jules-valbrune`, `nantes-1898-birth-212`.

## people.json

`id`, `firstName`, `lastName` (at birth, in capitals), `sex` (`M` or `F`). Optional: `shortName`, `living: true`, `missing` (what is left to find, a list of texts), `note`.

Everyone here is an ancestor of the root person. Brothers and sisters go in `siblings.json`.

## links.json

One card per child and parent: this is what gets proven.

| Field             | What                                                                                                                                                |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `child`, `parent` | Ids of people                                                                                                                                       |
| `bestSource`      | `record`, `familyBook`, `known`, `testimony`, `deduction` or `onlineTree`                                                                           |
| `observed`        | `secondRecord`, `identity`, `reread`, `conflict`, each true or false. The score is computed from these                                              |
| `note`            | Why this link holds, in a sentence                                                                                                                  |
| `sources`         | Ids of sources                                                                                                                                      |
| `awaits`          | The record that would settle it. While it is there, the branch above is pale. Required for `deduction` and `onlineTree`; use it for `testimony` too |
| `matches`         | For an online tree: at least two points that agree besides the name                                                                                 |

## facts.json

`id`, `type`, `people` (`[{ "person": id, "value": text }]`, two people for a marriage), `sources` (`[{ "source": id, "detail": text }]`). Optional: `label` (what the fact is called; each type has its own), `date`, `place` (a name in `places.json`), `title`, `uncertain: true`.

Types: `birth`, `death`, `marriage`, `divorce`, `occupation`, `residence`, `age`, `note`. With a `date`, the text must say the same year and day.

## sources.json

`id`, `kind`, `cite` (how it is quoted). Kinds: `record`, `familyBook`, `census`, `index`, `insee` (the French file of deaths), `testimony`, `onlineTree`, `article`.

- **A record** also needs `title`, `image` (`../captures/…`), `date`, `ref` (full archive reference), `note`, `url`, `people`, and `highlights`: what was read, where.
  - A highlight is `{ "label": text, "read": "the exact words", "box": [x, y, width, height] }`, in fractions of the image from its top left corner.
  - On several images: `pages`, each with `image`, `ref`, `highlights`, instead of `image` and `highlights`.
  - `rereadBy`: who did the blind second reading.
- **An online tree** needs `url`, `read` (its exact words), `consulted`, and should have `about` and `trust`: `high` (cites its records and agrees with those we read), `medium` (precise, cites nothing), `low`. Even `high` proves nothing.
- **An article** needs `url`, `read` and `consulted`.

## images.json

Every image of `captures/`: `file`, `status`, `width`, `height`, `ref` (plain text), `url`, `view`, `consulted`. `tools/images/file-image.py` writes the card and moves the file.

Status: `full`, `small` (to be replaced), `unsourced` (link lost, can't prove anything), `site-page` (a screen of the site, as a trace of an empty search).

## The others

| File              | One card per                                     | Fields                                                                                         |
| ----------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| `places.json`     | place                                            | `name`, `lat`, `lng`, `note`                                                                   |
| `doubts.json`     | thing the sources disagree on                    | `id`, `people`, `question`, `says` (`[{ text, sources }]`), `check` (how to settle it, a list) |
| `searches.json`   | search done, even empty                          | `date`, `question`, `where`, `result`, `conclusion`, `people`. Plain text                      |
| `candidates.json` | possible namesake                                | `person`, `firstNames`, `lastName`, `born`, `died`, `status`, `reason`                         |
| `siblings.json`   | brother, sister or other child, dead for certain | `id`, `firstName`, `lastName`, `sex`, `parents`, `birth`, `death`, `note`, `sources`           |
| `lives.json`      | life story                                       | `person`, `proven`, `times`, `unknown`, each `[{ text, sources }]`                             |
| `tasks.json`      | thing to do                                      | `id`, `who`, `what`, `detail`, `state` (`todo`, `waiting`, `done`), `people`                   |

A record to find is not a task: it is the `awaits` of a link, and `pnpm tree:next` ranks it by itself. Tasks are for the rest: a letter to send, a person to ask.

## tree.json, the settings

| Field                  | What                                                                                                                           |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `root`                 | The person the tree starts from                                                                                                |
| `language`             | `en` or `fr`: shown first. Without it, the language of the browser                                                             |
| `private.words`        | Words that must never appear on the site online, such as the names of people who may be living. The build fails if one is left |
| `private.tellers`      | People quoted as "told by …": only that mention is removed, so an ancestor can have the same name                              |
| `publicWords`          | Words of your tree that may appear in the public repository, such as a large city                                              |
| `ancestorsNotSearched` | People whose parents you chose not to look for                                                                                 |
| `notASource`           | Sources that can never support a link, such as your own old tree online                                                        |
| `alertsReviewed`       | `{ "alert key": "why it is fine" }`: silences a verified alert                                                                 |
| `folders`              | `{ "requests": "…", "small": "…" }`: other names for these folders                                                             |
| `places`               | `{ "archive.site": "folder" }`: where to file the images of a city archive                                                     |

`database/scoring.json` replaces the scoring of the engine, if you ever need your own.
