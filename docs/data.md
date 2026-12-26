# The files of a tree

A tree is a folder. Everything the app shows comes from `database/`: plain JSON files, linked by id. An agent writes them for you, but nothing stops you from doing it by hand: this page has one complete card of each kind.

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

After any change: `pnpm tree:check`. It says which card is wrong, and why.

## Three conventions

- **Texts** shown in the app are `{ "en": "…", "fr": "…" }`. In one language only, write `"…"`: both languages then show it. The words read on a record (`read`) stay in the language of the record.
- **Dates** are `YYYY`, `YYYY-MM` or `YYYY-MM-DD`.
- **Ids** are lower case, with hyphens: `jules-duvernois`, `lyon-1898-birth-212`. Once used, an id doesn't change.

The cards below belong together: they are one small invented family, from Alex up to his great-great-grandfather. The tests of this repository read them, so they are always valid.

## tree.json

The settings. Only `root` is required: the person the tree starts from.

```json
{
  "root": "alex-duvernois",
  "language": "fr",
  "private": { "words": ["Camille Duvernois"], "tellers": ["Paulette"] }
}
```

| Field                  | What                                                                                                                           |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `language`             | `en` or `fr`: shown first. Without it, the language of the browser                                                             |
| `private.words`        | Words that must never appear on the site online, such as the names of people who may be living. The build fails if one is left |
| `private.tellers`      | People quoted as "told by …": only that mention is removed, so an ancestor can have the same name                              |
| `publicWords`          | Words of your tree that may appear in the public repository, such as a large city                                              |
| `ancestorsNotSearched` | Ids of people whose parents you chose not to look for                                                                          |
| `notASource`           | Ids of sources that can never support a link, such as your own old tree online                                                 |
| `alertsReviewed`       | `{ "alert key": "why it is fine" }`: silences an alert you verified                                                            |
| `folders`              | `{ "requests": "…", "small": "…" }`: other names for these folders                                                             |
| `places`               | `{ "archive.site": "folder" }`: where to file the images of a city archive                                                     |

`database/scoring.json` replaces the scoring of the engine, if you ever need your own.

## people.json

The root person and their ancestors, nobody else. Brothers and sisters go in `siblings.json`.

```json
[
  { "id": "alex-duvernois", "firstName": "Alex", "lastName": "DUVERNOIS", "sex": "M", "living": true },
  { "id": "louis-duvernois", "firstName": "Louis", "lastName": "DUVERNOIS", "sex": "M" },
  { "id": "claire-petit", "firstName": "Claire", "lastName": "PETIT", "sex": "F" },
  {
    "id": "jules-duvernois",
    "firstName": "Jules Henri",
    "shortName": "Jules",
    "lastName": "DUVERNOIS",
    "sex": "M",
    "missing": ["Military register, class of 1918"]
  },
  { "id": "auguste-duvernois", "firstName": "Auguste", "lastName": "DUVERNOIS", "sex": "M" },
  { "id": "marie-castelin", "firstName": "Marie", "lastName": "CASTELIN", "sex": "F" },
  { "id": "etienne-duvernois", "firstName": "Étienne", "lastName": "DUVERNOIS", "sex": "M" }
]
```

`lastName` is the name at birth. `missing` lists what is left to find.

## links.json

One card per child and parent: this is what gets proven.

```json
[
  {
    "child": "alex-duvernois",
    "parent": "louis-duvernois",
    "bestSource": "known",
    "note": "His father, known directly.",
    "sources": ["family"]
  },
  {
    "child": "alex-duvernois",
    "parent": "claire-petit",
    "bestSource": "testimony",
    "note": "Named by Paulette, her cousin.",
    "awaits": "Alex's full birth record, to ask the town hall of Lyon",
    "sources": ["paulette-2026"]
  },
  {
    "child": "louis-duvernois",
    "parent": "jules-duvernois",
    "bestSource": "familyBook",
    "note": "The family book of Jules names Louis as his son.",
    "sources": ["duvernois-family-book"]
  },
  {
    "child": "jules-duvernois",
    "parent": "auguste-duvernois",
    "bestSource": "record",
    "observed": { "identity": true, "reread": true },
    "note": "Declares the birth himself. The date and the mother are the same in the family book.",
    "sources": ["lyon-1898-birth-212", "duvernois-family-book"]
  },
  {
    "child": "jules-duvernois",
    "parent": "marie-castelin",
    "bestSource": "record",
    "observed": { "identity": true, "reread": true },
    "note": "Named in the birth record as the wife of Auguste.",
    "sources": ["lyon-1898-birth-212", "duvernois-family-book"]
  },
  {
    "child": "auguste-duvernois",
    "parent": "etienne-duvernois",
    "bestSource": "onlineTree",
    "note": "Only in an online tree.",
    "awaits": "Marriage of Auguste Duvernois and Marie Castelin, Lyon, 1894: it names the four parents",
    "matches": ["wife Marie Castelin", "son Jules, born 11 March 1898"],
    "sources": ["online-durand"]
  }
]
```

| Field        | What                                                                                                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bestSource` | `record`, `familyBook`, `known`, `testimony`, `deduction` or `onlineTree`                                                                                                                                                                                     |
| `observed`   | True or false, false when left out: `secondRecord` (another record says the same), `identity` (two independent points besides the name), `reread` (blind second reading), `conflict` (an open contradiction). The score is computed from these, never written |
| `note`       | Why this link holds, in a sentence                                                                                                                                                                                                                            |
| `awaits`     | The record that would settle it. While it is there, the branch above is pale. Required for `deduction` and `onlineTree`; use it for `testimony` too                                                                                                           |
| `matches`    | For an online tree: at least two points that agree besides the name                                                                                                                                                                                           |

## sources.json

```json
[
  { "id": "family", "kind": "testimony", "cite": "Known in the family" },
  { "id": "paulette-2026", "kind": "testimony", "cite": "Told by Paulette, December 2026" },
  { "id": "duvernois-family-book", "kind": "familyBook", "cite": "Family book of Jules Duvernois, 1924" },
  {
    "id": "lyon-1898-birth-212",
    "kind": "record",
    "cite": "Birth record no. 212 of 1898, Lyon",
    "title": "Birth of Jules Duvernois, 11 March 1898",
    "date": "1898-03-12",
    "image": "../captures/lyon/births-1898-duvernois-view012.jpg",
    "ref": "City archives · Lyon · births 1898 · call number 2E 1234 · view 12 · record no. 212",
    "url": "https://archives.example.org/ark:/12345/abc/view/12",
    "note": "The margin gives his marriage.",
    "people": ["jules-duvernois", "auguste-duvernois", "marie-castelin"],
    "rereadBy": "A second agent, without the names",
    "highlights": [
      {
        "label": "The father",
        "read": "Auguste Duvernois, âgé de trente ans, menuisier",
        "box": [0.2, 0.24, 0.7, 0.05]
      },
      { "label": "The mother", "read": "Marie Castelin, son épouse", "box": [0.2, 0.33, 0.7, 0.05] }
    ]
  },
  {
    "id": "online-durand",
    "kind": "onlineTree",
    "cite": "Online tree of P. Durand",
    "url": "https://trees.example.org/durand",
    "read": "Auguste DUVERNOIS 1867, fils d'Étienne DUVERNOIS",
    "consulted": "2026-12-20",
    "trust": "medium",
    "about": "Precise dates, but no record is cited."
  },
  {
    "id": "article-carpenters",
    "kind": "article",
    "cite": "City museum, the carpenters of Lyon",
    "url": "https://museum.example.org/carpenters",
    "read": "Les menuisiers travaillaient douze heures par jour.",
    "consulted": "2026-12-20"
  }
]
```

Kinds: `record`, `familyBook`, `census`, `index`, `insee` (the French file of deaths), `testimony`, `onlineTree`, `article`.

- **A record** needs its image, its full reference, its link and the exact words read. `box` is `[x, y, width, height]`, in fractions of the image from its top left corner. On several images: `pages`, each with `image`, `ref` and `highlights`.
- **`trust` of an online tree**: `high` (cites its records, or its author knows the family, and it agrees with the records you read), `medium` (precise, cites nothing), `low` (neither). Even `high` proves nothing, and no link rests on a `low` one alone.

## facts.json

What happened to whom. `type`: `birth`, `death`, `marriage`, `divorce`, `occupation`, `residence`, `age`, `note`. Two people for a marriage. With a `date`, the text must say the same year and day.

```json
[
  {
    "id": "jules-duvernois-birth",
    "type": "birth",
    "date": "1898-03-11",
    "place": "Lyon",
    "people": [{ "person": "jules-duvernois", "value": { "en": "11 March 1898, Lyon", "fr": "11 mars 1898, Lyon" } }],
    "sources": [{ "source": "lyon-1898-birth-212" }, { "source": "duvernois-family-book", "detail": "page 1" }]
  },
  {
    "id": "auguste-duvernois-occupation",
    "type": "occupation",
    "people": [{ "person": "auguste-duvernois", "value": { "en": "Carpenter in 1898", "fr": "Menuisier en 1898" } }],
    "sources": [{ "source": "lyon-1898-birth-212" }]
  },
  {
    "id": "jules-duvernois-bees",
    "type": "note",
    "people": [{ "person": "jules-duvernois", "value": "Kept bees on the roof. Told by Paulette." }],
    "sources": [{ "source": "paulette-2026" }]
  }
]
```

Optional: `label` (each type has its own), `title`, `uncertain: true`.

## places.json

```json
[{ "name": "Lyon", "lat": 45.764, "lng": 4.8357 }]
```

## images.json

Every image of `captures/`. `tools/images/file-image.py` writes this card and moves the file, so you rarely touch it.

```json
[
  {
    "file": "captures/lyon/births-1898-duvernois-view012.jpg",
    "status": "full",
    "width": 4200,
    "height": 3100,
    "ref": "City archives · Lyon · births 1898 · call number 2E 1234 · view 12",
    "url": "https://archives.example.org/ark:/12345/abc/view/12",
    "view": 12,
    "consulted": "2026-12-20"
  }
]
```

Status: `full`, `small` (to be replaced), `unsourced` (link lost, can't prove anything), `site-page` (a screen of the site, as a trace of an empty search).

## doubts.json

As soon as two sources disagree on a name, an age or a date. Once settled, remove the card and write the answer as a fact.

```json
[
  {
    "id": "auguste-birth-year",
    "people": ["auguste-duvernois"],
    "question": "Was Auguste born in 1867 or in 1868?",
    "says": [
      { "text": "Thirty years old in March 1898: born in 1867 or 1868.", "sources": ["lyon-1898-birth-212"] },
      { "text": "Born in 1867.", "sources": ["online-durand"] }
    ],
    "check": ["Ten-year tables of Lyon, births 1863-1872, then the record"]
  }
]
```

## searches.json

Every search done, above all the empty ones: nobody should do them twice.

```json
[
  {
    "date": "2026-12-20",
    "question": "Marriage of Auguste Duvernois and Marie Castelin",
    "where": "Lyon, marriages 1893, views 1 to 80. Views 81 to 95 not read",
    "result": "Nothing under Duvernois, Duvernoy or Castelin",
    "conclusion": "Not in January to October 1893. 1894 is left to read",
    "people": ["auguste-duvernois", "marie-castelin"]
  }
]
```

## candidates.json

Namesakes, with what became of them. They stay here once ruled out, so that nobody falls for them again.

```json
[
  {
    "person": "auguste-duvernois",
    "firstNames": "Auguste Louis",
    "lastName": "DUVERNOIS",
    "born": "1866",
    "died": "1871",
    "status": "Ruled out",
    "reason": "Died at five: ten-year tables of Lyon, deaths 1863-1872"
  }
]
```

## siblings.json

Brothers, sisters and other children met in the records. Only people who are certainly dead.

```json
[
  {
    "id": "rose-duvernois",
    "firstName": "Rose",
    "lastName": "DUVERNOIS",
    "sex": "F",
    "parents": ["auguste-duvernois", "marie-castelin"],
    "birth": "1895",
    "death": "1897",
    "sources": ["duvernois-family-book"]
  }
]
```

## lives.json

A life in three parts that never mix: what is proven, what was true at the time, what nobody knows. Every sentence has its source.

```json
[
  {
    "person": "auguste-duvernois",
    "proven": [
      {
        "text": "At thirty he was a carpenter, and declared his son's birth himself.",
        "sources": ["lyon-1898-birth-212"]
      }
    ],
    "times": [{ "text": "Carpenters in Lyon worked twelve hours a day.", "sources": ["article-carpenters"] }],
    "unknown": [{ "text": "Where he learned his trade.", "sources": ["lyon-1898-birth-212"] }]
  }
]
```

## tasks.json

What is left to do. `state`: `todo`, `waiting` or `done`. A record to find is not a task: it is the `awaits` of a link, and `pnpm tree:next` ranks it by itself.

```json
[
  {
    "id": "letter-lyon",
    "who": "Alex",
    "what": "Send the letter to Lyon",
    "detail": "It is ready in requests/lyon.md.",
    "state": "todo",
    "people": ["claire-petit"]
  }
]
```
