---
name: add-record
description: Read the image of a birth, marriage, death or census record (or a family book) and enter it in the tree with its proof. Use whenever the user gives an image of a record, or a search finds one.
---

# Add a record

## 1. The image

The original, whole page, largest version of the site, with its exact link. File it:

`python3 -I tools/images/file-image.py <file> <place>/<kind>-<year>-<names>-view<NNN> "<archive · town · kind years · call number · view N>" [link]`

It refuses a reduced copy. `--largest` when the archive offers nothing bigger, `--small` to keep one until it is replaced. A photo of a family paper goes in `tree/documents/`.

## 2. Transcribe

Enlarge the record first: crop a **copy** to the record, about 1,900 pixels wide, and read that. Never read from a thumbnail.

Word for word, in the original language, old spellings included. `[illegible]`, `[stained]`, `[uncertain reading: Marie or Maria]`. Read the margin, the signatures and the end, where corrections are.

## 3. Second reading, blind

Another agent, with the image and nothing else: not the names, not what is hoped for, not your transcription. Ask it for the names, dates, ages, places and family links, word for word. If you can't start another agent, ask the person to read the names on the image.

Compare. They agree: `rereadBy` on the source, `reread: true` on the links. They disagree on a name or a date: it goes in `doubts.json`, and no link rests on it.

## 4. Is it the right person?

METHOD, section 2. Two points besides the name, from different records, and the namesakes looked for on purpose. In doubt, stop: a card in `candidates.json`, and say what would settle it.

## 5. Write

Fields: `docs/data.md`. In this order:

1. `sources.json`: the record, with its `highlights`. Each mark has the exact words (`read`) and its box. **Look at the marks on the image** (`pnpm dev`, Documents): they are the proof others will check.
2. `places.json`, if the place is new.
3. `people.json`, if the record names new ancestors.
4. `links.json`: new links, or a better `bestSource` and one more source on an existing link. When the record settles it, remove `awaits`.
5. `facts.json`: what the record says of each person, trade and address included.
6. `siblings.json`: brothers and sisters met on the way.

Then go back over what the record changes: a doubt it settles, a task it closes, a date it corrects. If it shows that something was wrong, `pnpm tree:uses <source id>` lists what rests on it. Say clearly what was wrong.

`pnpm tree:check`, then commit in `tree/`.
