import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { resolve } from "node:path"
import { describe, expect, test } from "vitest"
import { validate } from "../app/plugins/validate.ts"
import { check } from "./check.mjs"
import { compile, forOthers, leaks, load, withoutOnlineTrees } from "./compile.mjs"
import { gedcom } from "./gedcom.mjs"
import { ENGINE } from "./paths.mjs"

// The family of docs/data.md: what the page tells people to write is what gets tested.
const root = mkdtempSync(resolve(tmpdir(), "documented-tree-"))
const folder = resolve(root, "database")
mkdirSync(folder)
mkdirSync(resolve(root, "captures/lyon"), { recursive: true })
writeFileSync(resolve(root, "captures/lyon/births-1898-duvernois-view012.jpg"), "")
const documented = [
  ...readFileSync(resolve(ENGINE, "docs/data.md"), "utf8").matchAll(/^## (\w+)\.json$[^]*?^```json\n([^]*?)^```$/gm),
]
for (const [, name, json] of documented) {
  writeFileSync(resolve(folder, `${name}.json`), json)
}
const sample = () => load(folder)
const link = (db, child, parent) => db.links.find(l => l.child === child && l.parent === parent)
const source = (db, id) => db.sources.find(s => s.id === id)
const RECORD = "lyon-1898-birth-212"

test("the family of docs/data.md passes, and the app accepts it", () => {
  expect(documented).toHaveLength(13)
  expect(check(sample(), folder)).toEqual([])
  expect(validate(compile(sample()))).toEqual([])
})

/** Each case breaks one thing. The check must say so. */
const broken = {
  "a link without a source": [db => (link(db, "louis-duvernois", "jules-duvernois").sources = []), "no source"],
  "a link scored above its source": [
    db => (link(db, "alex-duvernois", "claire-petit").bestSource = "record"),
    "no such source is given",
  ],
  "a record without its image": [db => delete source(db, RECORD).image, "record without its image"],
  "a record without its link": [db => delete source(db, RECORD).url, "record without its link"],
  "a record without the words read": [db => delete source(db, RECORD).highlights, "without the words read on it"],
  "an image that isn't there": [db => (source(db, RECORD).image = "../captures/none.jpg"), "image not found"],
  "an online tree without the record it awaits": [
    db => delete link(db, "auguste-duvernois", "etienne-duvernois").awaits,
    "the record it awaits is not named",
  ],
  "an online tree that matches on the name only": [
    db => {
      link(db, "auguste-duvernois", "etienne-duvernois").matches = []
    },
    "at least two points that match",
  ],
  "a second father": [
    db => db.links.push({ ...link(db, "alex-duvernois", "louis-duvernois"), parent: "etienne-duvernois" }),
    "two fathers",
  ],
  "a text that says another date": [db => (db.facts[0].date = "1899-03-11"), "the text does not say 1899-03-11"],
  "a birth after the mother's death": [
    db =>
      db.facts.push({
        ...db.facts[0],
        id: "early-death",
        type: "death",
        date: "1897",
        people: [{ person: "marie-castelin", value: { en: "1897", fr: "1897" } }],
      }),
    "born after the death of marie-castelin",
  ],
  "a person linked to nobody": [db => db.people.push({ ...db.people[1], id: "stranger" }), "linked to nobody"],
  "someone who is their own ancestor": [
    db =>
      db.links.push({
        ...link(db, "alex-duvernois", "louis-duvernois"),
        child: "etienne-duvernois",
        parent: "alex-duvernois",
      }),
    "their own ancestor",
  ],
  "a sister who may be alive": [
    db => {
      db.siblings[0] = { ...db.siblings[0], birth: "1980", death: undefined }
    },
    "may be alive",
  ],
  "a task in an unknown state": [db => (db.tasks[0].state = "maybe"), "state must be"],
}
test.each(Object.entries(broken))("%s is refused", (_, [damage, message]) => {
  const db = sample()
  damage(db)
  // "the en text" and "the fr text": the language doesn't matter here.
  expect(
    check(db, folder)
      .join("\n")
      .replace(/the (en|fr) text/g, "the text"),
  ).toContain(message)
})

describe("a new tree", () => {
  const start = files => {
    const dir = mkdtempSync(resolve(tmpdir(), "tree-"))
    for (const [name, content] of Object.entries(files)) {
      writeFileSync(resolve(dir, `${name}.json`), JSON.stringify(content))
    }
    return load(dir)
  }
  const me = { id: "me", firstName: "Me", lastName: "FIRST", sex: "F" }

  test("one person and two files are enough", () => {
    const db = start({ tree: { root: "me" }, people: [me] })
    expect(check(db, tmpdir())).toEqual([])
    expect(validate(compile(db))).toEqual([])
  })
  test("what is optional can be left out", () => {
    const db = start({
      tree: { root: "me" },
      people: [me, { id: "dad", firstName: "Dad", lastName: "FIRST", sex: "M" }],
      sources: [{ id: "family", kind: "testimony", cite: "Family" }],
      links: [{ child: "me", parent: "dad", bestSource: "known", note: "Known", sources: ["family"] }],
      lives: [{ person: "dad", proven: [{ text: "A baker", sources: ["family"] }] }],
      searches: [{ date: "2026-01-01", question: "Where?", where: "Here", result: "Nothing" }],
      facts: [{ id: "f", type: "birth", date: "1950", people: [{ person: "dad" }], sources: [{ source: "family" }] }],
    })
    // The fact has no text: said plainly, without stopping there.
    expect(check(db, tmpdir()).join("\n")).toContain("does not say 1950")
    db.facts = []
    expect(check(db, tmpdir())).toEqual([])
    expect(validate(compile(withoutOnlineTrees(db)))).toEqual([])
  })
  test("a text in one language shows in both, and a fact names itself", () => {
    const db = start({
      tree: { root: "me" },
      people: [me],
      sources: [{ id: "family", kind: "testimony", cite: "Famille" }],
      facts: [
        {
          id: "b",
          type: "birth",
          people: [{ person: "me", value: { fr: "en 1990" } }],
          sources: [{ source: "family" }],
        },
      ],
    })
    expect(compile(db).PEOPLE[1].facts[0]).toEqual([
      { en: "Birth", fr: "Naissance" },
      { en: "en 1990", fr: "en 1990" },
      { en: "Famille", fr: "Famille" },
    ])
  })
})

test("without a tree, the message says how to start one", () => {
  expect(() => load(resolve(tmpdir(), "nowhere/database"))).toThrow("pnpm tree:init")
})

describe("for the site online", () => {
  test("tasks, stories, what is left to find and ways to settle a doubt stay here", () => {
    const db = sample()
    const text = JSON.stringify(compile(forOthers(db)))
    for (const kept of [
      "Send the letter",
      "bees",
      "Military register",
      "Ten-year tables of Lyon",
      "learned his trade",
    ]) {
      expect(JSON.stringify(compile(db))).toContain(kept)
      expect(text).not.toContain(kept)
    }
  })
  test("a private word that is left is found", () => {
    const db = sample()
    db.tree.private.words = ["CASTELIN"]
    expect(leaks(compile(forOthers(db)), db).length).toBeGreaterThan(0)
  })
  test("nothing private is left once prepared, and the to-do list alone would be refused", () => {
    const db = sample()
    expect(leaks(compile(forOthers(db)), db)).toEqual([])
    expect(leaks(compile(db), db)).toContain("/TODO")
  })
})

test("hiding online trees removes everything that rests only on them", () => {
  const ids = withoutOnlineTrees(sample()).people.map(p => p.id)
  expect(ids).toContain("auguste-duvernois")
  expect(ids).not.toContain("etienne-duvernois")
})

test("the GEDCOM file holds everyone, in lines short enough", () => {
  const db = sample()
  const lines = gedcom(db, "en").split("\r\n")
  expect(lines.filter(l => l.endsWith(" INDI"))).toHaveLength(db.people.length)
  expect(Math.max(...lines.map(l => l.length))).toBeLessThanOrEqual(255)
  expect(lines.at(-2)).toBe("0 TRLR")
})
