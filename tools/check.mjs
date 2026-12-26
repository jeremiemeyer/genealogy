// Checks that the cards of the database point to each other correctly. Exit code 1 on any problem.
import { existsSync, readdirSync, realpathSync } from "node:fs"
import { relative, resolve } from "node:path"
import { alerts } from "./alerts.mjs"
import { catalogue as filedImages, DATABASE, load, numbers } from "./compile.mjs"
import { isExample, TREE } from "./paths.mjs"

export function check(db, folder = DATABASE) {
  const errors = []
  const expect = (ok, message) => void (ok || errors.push(message))
  const ids = (list, name) => {
    const found = new Set()
    for (const { id } of list) {
      expect(id && !found.has(id), `${name}: id ${id} missing or used twice`)
      found.add(id)
    }
    return found
  }
  const people = ids(db.people, "people")
  const sources = ids(db.sources, "sources")
  ids(db.facts, "facts")
  const places = new Set(db.places.map(p => p.name))
  const person = (id, where) => expect(people.has(id), `${where}: unknown person ${id}`)
  const source = (id, where) => expect(sources.has(id), `${where}: unknown source ${id}`)

  person(db.tree.root, "tree")
  db.tree.ancestorsNotSearched.forEach(id => person(id, "tree"))
  for (const f of db.facts) {
    const where = `fact ${f.id}`
    expect(f.sources?.length > 0, `${where}: no source`)
    f.sources?.forEach(s => source(s.source, where))
    expect(f.people?.length > 0, `${where}: nobody`)
    f.people?.forEach(x => person(x.person, where))
    if (f.place) {
      expect(places.has(f.place), `${where}: unknown place ${f.place}`)
    }
    if (f.date) {
      expect(/^\d{4}(-\d\d(-\d\d)?)?$/.test(f.date), `${where}: date ${f.date}`)
      const [y, , d] = f.date.split("-")
      for (const { value } of f.people ?? []) {
        for (const l of ["en", "fr"]) {
          expect(
            value?.[l]?.includes(y) && (!d || new RegExp(`(^|\\D)${Number(d)}(er|\\D)`).test(value[l])),
            `${where}: the ${l} text does not say ${f.date}`,
          )
        }
      }
    }
  }
  const method = db.scoring.at(-1)
  const parents = new Set()
  for (const l of db.links) {
    const where = `link ${l.parent} -> ${l.child}`
    person(l.child, where)
    person(l.parent, where)

    expect(l.sources?.length > 0, `${where}: no source`)
    l.sources?.forEach(s => source(s, where))
    expect(l.bestSource in method.source.values, `${where}: unknown kind of source ${l.bestSource}`)
    const sex = db.people.find(p => p.id === l.parent)?.sex
    expect(!parents.has(l.child + sex), `${where}: ${l.child} has two ${sex === "M" ? "fathers" : "mothers"}`)
    parents.add(l.child + sex)

    const kinds = l.sources?.map(s => db.sources.find(x => x.id === s)?.kind)
    if (["record", "familyBook"].includes(l.bestSource)) {
      expect(kinds.includes(l.bestSource), `${where}: scored as ${l.bestSource}, but no such source is given`)
    }
    // An online tree is never dressed up as more than that, and never enters on a name alone.
    expect(
      (l.bestSource === "onlineTree") === !!kinds?.every(k => k === "onlineTree"),
      `${where}: "onlineTree" is for links that rest on online trees only`,
    )
    if (l.bestSource === "onlineTree") {
      // Only where the online tree is attached to what we know. Above, the same tree is followed, flagged the same way.
      const followed = db.links.some(x => x.parent === l.child && x.bestSource === "onlineTree")
      expect(
        followed || (l.matches?.length >= 2 && l.matches.every(m => m.en && m.fr)),
        `${where}: online tree, at least two points that match besides the name are needed`,
      )
      expect(l.awaits?.en && l.awaits?.fr, `${where}: online tree, but the record it awaits is not named`)
    }
    for (const id of db.tree.notASource ?? []) {
      expect(
        l.bestSource !== "onlineTree" || !l.sources.includes(id),
        `${where}: ${id} is not a source for a link (tree.json, notASource)`,
      )
    }
    if (l.observed.secondRecord) {
      expect(kinds.filter(k => k === "record").length > 1, `${where}: second record announced, only one given`)
    }
  }
  for (const s of db.sources) {
    s.people?.forEach(id => person(id, `source ${s.id}`))
    // Proof is written down, never implied: every source says what it is, and a record shows its image, reference, link and exact words.
    expect(s.cite?.en && s.cite?.fr, `source ${s.id}: no citation`)
    if (s.kind === "record") {
      const pages = s.pages ?? [s]
      expect(
        pages.every(p => p.image),
        `source ${s.id}: record without its image`,
      )
      expect(
        pages.every(p => p.ref?.fr ?? s.ref?.fr),
        `source ${s.id}: record without its archive reference`,
      )
      expect(s.url, `source ${s.id}: record without its link`)
      const read = pages.flatMap(p => p.highlights ?? [])
      expect(read.length > 0 && read.every(h => h.read), `source ${s.id}: record without the words read on it`)
    }
    for (const { image } of [s, ...(s.pages ?? [])]) {
      if (image) {
        expect(existsSync(resolve(folder, image)), `source ${s.id}: image not found ${image}`)
      }
    }
  }
  // Every image on disk is in the catalogue with its archive reference and link, and the catalogue lists no missing file.
  const catalogue = filedImages(folder),
    filed = new Set(catalogue.map(i => i.file))
  for (const i of catalogue) {
    expect(existsSync(resolve(folder, "..", i.file)), `image ${i.file}: in the catalogue, not on disk`)
    if (i.status === "full" && !i.largest) {
      expect(
        Math.max(i.width, i.height) >= 1500 && Math.min(i.width, i.height) >= 1200,
        `image ${i.file}: too small to be full resolution`,
      )
    }
    if (!["unsourced", "site-page"].includes(i.status)) {
      expect(
        i.ref && i.url && (i.view || !i.url.includes("ark:")),
        `image ${i.file}: no reference, link or page number`,
      )
    }
  }
  if (existsSync(resolve(folder, "../captures"))) {
    for (const f of readdirSync(resolve(folder, "../captures"), { recursive: true, withFileTypes: true })) {
      if (f.isFile() && !f.name.startsWith(".")) {
        const file = relative(resolve(folder, ".."), resolve(f.parentPath, f.name))
        expect(filed.has(file), `image ${file}: not in database/images.json`)
      }
    }
  }
  for (const s of db.sources) {
    for (const { image } of [s, ...(s.pages ?? [])]) {
      if (image) {
        expect(
          catalogue.find(i => `../${i.file}` === image)?.status !== "unsourced",
          `source ${s.id}: image without reference or link in the catalogue`,
        )
      }
    }
  }
  // A record must be read on the best image we hold of its page.
  const pageOf = i => `${i.url} ${i.view}`,
    sharp = new Set(catalogue.filter(i => i.status === "full").map(pageOf))
  for (const s of db.sources) {
    for (const { image } of [s, ...(s.pages ?? [])]) {
      const i = image && catalogue.find(c => `../${c.file}` === image)
      if (i?.status === "small") {
        expect(!sharp.has(pageOf(i)), `source ${s.id}: uses a small image, a full-resolution one is filed`)
      }
    }
  }
  // Tasks: what is written is enough to act on, and only known people and states.
  for (const [i, t] of db.tasks.entries()) {
    const where = `task ${t.id ?? i + 1}`
    expect(
      t.who && t.what?.en && t.what?.fr && t.detail?.en && t.detail?.fr,
      `${where}: who, what and detail are needed`,
    )
    expect([undefined, "todo", "waiting", "done"].includes(t.state), `${where}: state must be todo, waiting or done`)
    t.people?.forEach(id => person(id, where))
  }
  // Brothers and sisters: outside the tree, but held to the same proof. Someone who may be alive is never entered.
  ids(db.siblings, "siblings")
  const thisYear = new Date().getFullYear()
  for (const s of db.siblings) {
    const where = `sibling ${s.id}`
    expect(!people.has(s.id), `${where}: already in the tree`)
    expect(s.firstName && s.lastName && ["M", "F"].includes(s.sex), `${where}: name or sex missing`)
    expect(s.parents?.length > 0, `${where}: no parent`)
    s.parents?.forEach(id => person(id, where))
    expect(s.sources?.length > 0, `${where}: no source`)
    s.sources?.forEach(id => source(id, where))
    for (const d of [s.birth, s.death]) {
      if (d) {
        expect(/^\d{4}(-\d\d(-\d\d)?)?$/.test(d), `${where}: date ${d}`)
      }
    }
    const dates = s.sources?.map(id => db.sources.find(x => x.id === id)?.date).filter(Boolean) ?? []
    expect(s.death || [s.birth, ...dates].some(d => d && thisYear - d.slice(0, 4) > 115), `${where}: may be alive`)
    if (s.birth && s.death) {
      expect(s.death >= s.birth, `${where}: death before birth`)
    }
  }
  // A life story: every sentence has a source that can be opened or named.
  for (const life of db.lives) {
    person(life.person, "lives")
    for (const part of ["proven", "times", "unknown"]) {
      for (const [i, line] of (life[part] ?? []).entries()) {
        const where = `life of ${life.person}, ${part} ${i + 1}`
        expect(line.text?.en && line.text?.fr, `${where}: text missing`)
        expect(line.sources?.length > 0, `${where}: no source`)
        line.sources?.forEach(id => source(id, where))

        const kinds = line.sources?.map(id => db.sources.find(x => x.id === id)?.kind) ?? []
        if (part === "proven") {
          expect(
            kinds.every(k => k !== "article" && k !== "onlineTree"),
            `${where}: an article proves nothing about this person`,
          )
        }
      }
    }
  }
  // A doubt says what each source gives, and how to settle it. Settled, it leaves this file and the answer goes in a fact.
  ids(db.doubts, "doubts")
  for (const d of db.doubts) {
    const where = `doubt ${d.id}`
    expect(d.people?.length > 0, `${where}: nobody`)
    d.people?.forEach(id => person(id, where))

    expect(d.question?.en && d.question?.fr, `${where}: no question`)
    expect(
      d.says?.length > 0 && d.says.every(s => s.text?.en && s.text?.fr && s.sources?.length),
      `${where}: what the sources say is missing`,
    )
    d.says?.forEach(s => s.sources?.forEach(id => source(id, where)))
    expect(d.check?.length > 0 && d.check.every(c => c.en && c.fr), `${where}: no way to check it`)
  }
  for (const s of db.sources) {
    if (s.kind === "article") {
      expect(s.url && s.read && s.consulted, `source ${s.id}: article without its link, exact words or date read`)
    }
  }
  for (const s of db.sources) {
    if (s.kind === "onlineTree" && !db.tree.notASource?.includes(s.id)) {
      expect(s.url && s.read && s.consulted, `source ${s.id}: online tree without its link, exact words or date read`)
    }
  }
  for (const l of db.links) {
    if (l.bestSource === "deduction") {
      expect(
        l.awaits?.en && l.awaits?.fr,
        `link ${l.parent} -> ${l.child}: deduced, but the record it awaits is not named`,
      )
    }
  }
  for (const list of [db.candidates.map(c => [c.person]), db.searches.map(s => s.people)]) {
    list.flat().forEach(id => person(id, "candidates or searches"))
  }
  try {
    const reached = numbers(db)
    for (const id of people) {
      expect(reached.has(id), `${id}: linked to nobody in the tree`)
    }
    // Beyond these ages it is a mistake. What is only surprising is in alerts.mjs.
    const born = id => db.facts.find(f => f.type === "birth" && f.date && f.people[0].person === id)?.date.slice(0, 4)
    for (const l of db.links) {
      const gap = born(l.child) - born(l.parent)
      const mother = db.people.find(p => p.id === l.parent).sex === "F"
      if (!Number.isNaN(gap)) {
        expect(
          gap >= 13 && gap <= (mother ? 55 : 80),
          `link ${l.parent} -> ${l.child}: ${gap} years between the births`,
        )
      }
    }
    // Lives must hold together: nobody acts before birth or after death, no child after a parent's death, one father and one mother.
    const when = (type, id) =>
      db.facts.find(f => f.type === type && !f.uncertain && f.date && f.people.some(p => p.person === id))?.date
    const before = (a, b) => a.slice(0, Math.min(a.length, b.length)) < b.slice(0, Math.min(a.length, b.length))
    const sex = id => db.people.find(p => p.id === id).sex
    for (const id of people) {
      const start = when("birth", id),
        end = when("death", id)
      if (start && end) {
        expect(!before(end, start), `${id}: death before birth`)
        expect(end.slice(0, 4) - start.slice(0, 4) <= 115, `${id}: lived more than 115 years`)
      }
      for (const f of db.facts) {
        if (["marriage", "divorce"].includes(f.type) && f.date && f.people.some(p => p.person === id)) {
          if (start) {
            expect(f.date.slice(0, 4) - start.slice(0, 4) >= 14, `${f.id}: ${id} is under 14`)
          }
          if (end) {
            expect(!before(end, f.date), `${f.id}: after the death of ${id}`)
          }
        }
      }
      const parents = db.links.filter(l => l.child === id).map(l => l.parent)
      expect(
        parents.length <= 2 && (parents.length < 2 || sex(parents[0]) !== sex(parents[1])),
        `${id}: more than one father or one mother`,
      )
      for (const parent of parents) {
        const last = when("death", parent)
        if (start && last) {
          // A father can die up to ten months before the birth. Without full dates, count a year.
          const exact = start.length === 10 && last.length === 10
          const soon = exact
            ? Date.parse(start) - Date.parse(last) <= 305 * 86400000
            : start.slice(0, 4) - last.slice(0, 4) <= 1
          expect(sex(parent) === "F" ? !before(last, start) : soon, `${id}: born after the death of ${parent}`)
        }
      }
    }
  } catch (e) {
    errors.push(e.message)
  }
  return errors
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(import.meta.filename)) {
  const db = load()
  const errors = check(db)
  console.log(isExample ? "Fictional example (your own tree goes in tree/, see README)" : TREE)
  console.log(
    errors.length
      ? errors.join("\n")
      : `OK: ${db.people.length} people, ${db.links.length} links, ${db.facts.length} facts, ${db.sources.length} sources`,
  )
  if (!errors.length) {
    alerts(db).forEach(a => console.log(`To reread: ${a}`))
  }
  process.exitCode = errors.length ? 1 : 0
}
