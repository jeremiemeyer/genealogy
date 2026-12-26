// Reads the database of a tree and builds the shape the interface expects.
import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import { DATABASE } from "./paths.mjs"

export const FILES = [
  "tree",
  "people",
  "links",
  "facts",
  "sources",
  "places",
  "candidates",
  "searches",
  "tasks",
  "scoring",
  "siblings",
  "lives",
  "doubts",
]
export { DATABASE }
/** Every image filed, with its size, reference and link. */
export const catalogue = (folder = DATABASE) =>
  existsSync(resolve(folder, "images.json")) ? JSON.parse(readFileSync(resolve(folder, "images.json"), "utf8")) : []
/** The scoring comes with the engine. A tree can have its own, in database/scoring.json. */
const SCORING = resolve(import.meta.dirname, "scoring.json")
/** What a fact is called when it doesn't say so itself. */
const LABELS = {
  birth: { en: "Birth", fr: "Naissance" },
  death: { en: "Death", fr: "Décès" },
  marriage: { en: "Marriage", fr: "Mariage" },
  divorce: { en: "Divorce", fr: "Divorce" },
  occupation: { en: "Occupation", fr: "Métier" },
  residence: { en: "Residence", fr: "Domicile" },
  age: { en: "Age", fr: "Âge" },
  note: { en: "Note", fr: "Note" },
}
const TEXTS = new Set([
  "cite",
  "title",
  "ref",
  "note",
  "about",
  "label",
  "value",
  "text",
  "question",
  "what",
  "detail",
  "awaits",
  "transcript",
])
const TEXT_LISTS = new Set(["missing", "matches", "check"])
/** A text can be written in one language only: "text" or { "en": "text" }. The other language then shows the same words. */
const inBoth = t => {
  if (typeof t === "string") {
    return { en: t, fr: t }
  }
  return t?.en || t?.fr ? { en: t.en || t.fr, fr: t.fr || t.en } : t
}
/** A field of a card, by its name: a text, a list of texts, or something to look into. */
const field = (name, value) => {
  if (TEXTS.has(name)) {
    return inBoth(value)
  }
  return TEXT_LISTS.has(name) && Array.isArray(value) ? value.map(inBoth) : complete(value)
}
const complete = x => {
  if (Array.isArray(x)) {
    return x.map(complete)
  }
  if (!x || typeof x !== "object") {
    return x
  }
  return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, field(k, v)]))
}
/** `raw`: exactly what the files say, to write them back. */
export function load(folder = DATABASE, raw = false) {
  if (!existsSync(resolve(folder, "tree.json"))) {
    const error = new Error(`No tree in ${resolve(folder, "..")}. Start one with: pnpm tree:init`)
    // Not a bug: whoever types a command needs the sentence, not where the code stopped.
    error.stack = error.message
    throw error
  }
  const db = Object.fromEntries(
    FILES.map(name => {
      let file = resolve(folder, `${name}.json`)
      if (!existsSync(file) && name === "scoring") {
        file = SCORING
      }
      // Only tree.json and people.json are needed to start: a missing file is an empty list.
      if (!existsSync(file) && !["tree", "people"].includes(name)) {
        return [name, []]
      }
      try {
        return [name, JSON.parse(readFileSync(file, "utf8"))]
      } catch (e) {
        throw new Error(`${name}.json: ${e.message}`)
      }
    }),
  )
  if (raw) {
    return db
  }
  const { tree, searches, candidates, scoring, ...texts } = db
  const done = complete(texts)
  done.facts = done.facts.map(f => (f.label || !LABELS[f.type] ? f : { ...f, label: LABELS[f.type] }))
  const unseen = { secondRecord: false, identity: false, reread: false, conflict: false }
  done.links = done.links.map(l => ({ ...l, observed: { ...unseen, ...l.observed } }))
  done.lives = done.lives.map(l => ({ proven: [], times: [], unknown: [], ...l }))
  return {
    ...done,
    tree: { ancestorsNotSearched: [], ...tree },
    searches: searches.map(s => ({ ...s, people: s.people ?? [] })),
    candidates,
    scoring,
  }
}

const both = build => ({ en: build("en"), fr: build("fr") })
export const shortName = p => `${p.shortName ?? p.firstName} ${p.lastName}`
const of = name => (/^[AEHIOUYÀÂÉÈÊÎÔÛ]/i.test(name) ? `d'${name}` : `de ${name}`)
const NOUNS = { birth: ["Birth", "Naissance"], death: ["Death", "Décès"], marriage: ["Marriage", "Mariage"] }

/** Every place of each ancestor (Sosa): 1 is the root, the father of n is 2n, the mother 2n + 1. Someone reached by two of their children has two places. */
export function positions(db) {
  const sex = Object.fromEntries(db.people.map(p => [p.id, p.sex]))
  const found = new Map()
  const visit = (id, n, path) => {
    if (path.includes(id)) {
      throw new Error(`${id} would be their own ancestor`)
    }
    found.set(
      id,
      [...(found.get(id) ?? []), n].sort((a, b) => a - b),
    )
    for (const link of db.links) {
      if (link.child === id) {
        visit(link.parent, 2 * n + (sex[link.parent] === "F" ? 1 : 0), [...path, id])
      }
    }
  }
  visit(db.tree.root, 1, [])
  return found
}
/** The number people are known by: the smallest. */
export const numbers = db => new Map([...positions(db)].map(([id, all]) => [id, all[0]]))

/** How far to trust an online tree. It never makes a proof: it says which records to look for first. */
export const TRUST = {
  high: { en: "Serious tree", fr: "Arbre sérieux" },
  medium: { en: "Fairly serious tree", fr: "Arbre assez sérieux" },
  low: { en: "Weak tree", fr: "Arbre fragile" },
}

export function citation(fact, sources) {
  return both(l =>
    fact.sources
      .map(({ source, detail }) => sources[source].cite[l] + (detail ? ` (${detail[l]})` : ""))
      .join(l === "fr" ? " ; " : "; "),
  )
}

export function eventTitle(fact, people) {
  if (fact.title) {
    return fact.title
  }
  const names = fact.people.map(x => shortName(people[x.person]))
  const [en, fr] = NOUNS[fact.type]
  return { en: `${en} of ${names.join(" and ")}`, fr: `${fr} ${of(names[0])}${names[1] ? ` et ${names[1]}` : ""}` }
}

/** What the interface shows about a link, from the best source that names it. */
const LINK = { record: "record", familyBook: "familyBook", onlineTree: "onlineTree" }

/**
 * The same database without anything that rests only on online trees: nothing is labelled by hand, the sources decide.
 * What a record or a testimony also supports stays, without the online tree among its sources.
 */
export function withoutOnlineTrees(db) {
  const online = new Set(db.sources.filter(s => s.kind === "onlineTree").map(s => s.id))
  const idOf = s => s.source ?? s
  const supported = list =>
    list.map(x => ({ ...x, sources: x.sources.filter(s => !online.has(idOf(s))) })).filter(x => x.sources.length)
  const links = supported(db.links)
  const kept = new Set([db.tree.root])
  for (const id of kept) {
    for (const l of links) {
      if (l.child === id) {
        kept.add(l.parent)
      }
    }
  }
  const known = list => list.filter(id => kept.has(id))
  return {
    ...db,
    tree: { ...db.tree, ancestorsNotSearched: known(db.tree.ancestorsNotSearched) },
    people: db.people.filter(p => kept.has(p.id)),
    links: links.filter(l => kept.has(l.child) && kept.has(l.parent)),
    facts: supported(db.facts)
      .map(f => ({ ...f, people: f.people.filter(x => kept.has(x.person)) }))
      .filter(f => f.people.length),
    sources: db.sources.filter(s => !online.has(s.id)).map(s => (s.people ? { ...s, people: known(s.people) } : s)),
    siblings: supported(db.siblings)
      .map(s => ({ ...s, parents: known(s.parents) }))
      .filter(s => s.parents.length),
    lives: db.lives
      .filter(l => kept.has(l.person))
      .map(l => ({ ...l, proven: supported(l.proven), times: supported(l.times), unknown: supported(l.unknown) })),
    doubts: db.doubts
      .map(d => ({ ...d, people: known(d.people), says: supported(d.says) }))
      .filter(d => d.people.length && d.says.length),
    candidates: db.candidates.filter(c => kept.has(c.person)),
    searches: db.searches.map(s => ({ ...s, people: known(s.people) })),
  }
}

const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
const NEVER = /(?!)/
/**
 * What tree.json says must stay private, as patterns.
 * `private.words`: names or words never shown online, such as people who may be living.
 * `private.tellers`: people named when they tell a memory. Only that mention goes, so an ancestor can have the same name.
 */
function privacy(db) {
  const { words = [], tellers = [] } = db.tree.private ?? {}
  const names = tellers.map(escape).join("|")
  const hidden = [
    ...words.map(escape),
    ...(names ? [`(souvenir de|raconté par|remembered by|told by|arbre de|tree of|tree by) (${names})`] : []),
  ]
  return {
    hidden: hidden.length ? new RegExp(hidden.join("|"), "i") : NEVER,
    telling: names ? new RegExp(`\\.? (Souvenir de|Raconté par|Remembered by|Told by) (${names})\\.?`, "g") : NEVER,
    teller: names ? new RegExp(names) : NEVER,
  }
}
/**
 * The database for the site online, which other people read: without what is left to do, what is still
 * wondered about each person, the family stories, and the living.
 */
export function forOthers(db) {
  const kind = Object.fromEntries(db.sources.map(s => [s.id, s.kind]))
  const idOf = s => s.source ?? s
  const { hidden: secret, telling, teller } = privacy(db)
  const names = x => secret.test(JSON.stringify(x))
  const hidden = new Set(db.sources.filter(s => s.kind === "testimony" && names(s.cite)).map(s => s.id))
  const supported = list =>
    list.map(x => ({ ...x, sources: x.sources.filter(s => !hidden.has(idOf(s))) })).filter(x => x.sources.length)
  const isStory = f => f.type === "note" && f.sources.every(s => kind[idOf(s)] === "testimony")
  return {
    ...db,
    tasks: [],
    people: db.people.map(({ missing, ...p }) => p),
    // Others see what is in doubt and why, not how it will be settled.
    doubts: db.doubts.map(({ check, ...d }) => ({ ...d, says: supported(d.says) })),
    facts: supported(db.facts)
      .filter(f => !isStory(f))
      .map(f => ({
        ...f,
        people: f.people.map(x => (x.value ? { ...x, value: both(l => x.value[l].replace(telling, "")) } : x)),
      })),
    lives: db.lives.map(l => ({ ...l, proven: supported(l.proven), times: supported(l.times), unknown: [] })),
    places: db.places.map(({ note, ...p }) => (note && !names(note) ? { ...p, note } : p)),
    sources: db.sources
      .filter(s => !hidden.has(s.id))
      .map(({ about, ...s }) => (about && !names(about) && !teller.test(about.fr) ? { ...s, about } : s)),
  }
}
/** What must never go online, found in the finished data: where it is, or nothing. */
export function leaks(data, db) {
  const { hidden } = privacy(db)
  const found = []
  const visit = (x, path) => {
    if (typeof x === "string") {
      if (hidden.test(x)) {
        found.push(`${path}: ${x.slice(0, 120)}`)
      }
    } else if (x && typeof x === "object") {
      for (const [key, value] of Object.entries(x)) {
        visit(value, `${path}/${key}`)
      }
    }
  }
  visit(data, "")
  if (data.TODO.length) {
    found.push("/TODO")
  }
  return found
}

/** What was compared to be sure an online tree speaks of the same person is shown with the note of the link. */
const matching = ({ note, matches }) =>
  matches
    ? both(
        l =>
          `${note[l]} ${{ en: "Matches on:", fr: "Concorde sur :" }[l]} ${matches.map(m => m[l]).join(l === "fr" ? " ; " : "; ")}.`,
      )
    : note

export function compile(db) {
  const places = positions(db)
  const number = numbers(db)
  const at = new Map([...places].flatMap(([id, all]) => all.map(n => [n, id])))
  const people = Object.fromEntries(db.people.map(p => [p.id, p]))
  const sources = Object.fromEntries(db.sources.map(s => [s.id, s]))
  const documents = db.sources.filter(s => s.title)
  /** A source the reader can open: its picture here, or its page online. */
  const reference = id => {
    const s = sources[id],
      document = documents.findIndex(d => d.id === id && (d.image || d.pages))
    return {
      cite: s.cite,
      ...(document >= 0 ? { document } : s.url && { url: s.url }),
      ...(s.about && {
        about: s.trust
          ? { en: `${TRUST[s.trust].en}. ${s.about.en}`, fr: `${TRUST[s.trust].fr}. ${s.about.fr}` }
          : s.about,
      }),
    }
  }
  const sibling = ({ firstName, lastName, sex, birth, death, note, sources: from }) => ({
    firstName,
    lastName,
    sex,
    ...(birth && { birth }),
    ...(death && { death }),
    ...(note && { note }),
    sources: from.map(reference),
  })
  const lines = list => list.map(({ text, sources: from }) => ({ text, sources: from.map(reference) }))
  const PEOPLE = {}
  for (const [n, id] of [...at].sort((a, b) => a[0] - b[0])) {
    const { firstName, lastName, sex, missing } = people[id]
    const link = db.links.find(l => l.parent === id && l.child === at.get(n >> 1))
    const also = places.get(id).filter(x => x !== n)
    const parents = db.links.filter(l => l.child === id).map(l => l.parent)
    const siblings = db.siblings.filter(s => s.parents.some(p => parents.includes(p)))
    const children = db.siblings.filter(s => s.parents.includes(id))
    const doubts = db.doubts.filter(d => d.people.includes(id))
    const life = db.lives.find(l => l.person === id)
    PEOPLE[n] = {
      firstName,
      lastName,
      sex,
      ...(also.length && { also }),
      ...(link && {
        link: LINK[link.bestSource] ?? "stated",
        proof: { source: link.bestSource, ...link.observed, note: matching(link) },
      }),
      facts: db.facts.flatMap(f =>
        f.people.filter(x => x.person === id).map(x => [f.label, x.value, citation(f, sources)]),
      ),
      ...(missing && { missing }),
      ...(link?.awaits && { awaits: link.awaits }),
      ...(link?.bestSource === "onlineTree" && { onlineTrees: link.sources.map(reference) }),
      ...(siblings.length && { siblings: siblings.map(sibling) }),
      ...(children.length && { children: children.map(sibling) }),
      ...(doubts.length && {
        doubts: doubts.map(({ question, says, check }) => ({ question, says: lines(says), ...(check && { check }) })),
      }),
      ...(life && { life: { proven: lines(life.proven), times: lines(life.times), unknown: lines(life.unknown) } }),
    }
  }
  const inTree = list => list.map(id => number.get(id)).filter(Boolean)
  /** The first source of a fact that has a picture. */
  const proofOf = f =>
    documents.findIndex(
      d =>
        d.id ===
        f.sources.find(({ source }) => sources[source].title && (sources[source].image || sources[source].pages))
          ?.source,
    )
  const EVENTS = db.facts
    .filter(f => f.date && NOUNS[f.type] && !f.uncertain)
    .map(f => [
      f.date,
      eventTitle(f, people),
      f.place ?? "",
      inTree(f.people.map(x => x.person)),
      citation(f, sources),
      ...(proofOf(f) < 0 ? [] : [proofOf(f)]),
    ])
    .filter(e => e[3].length)
    .sort((a, b) => a[0].localeCompare(b[0]))
  const OUT_OF_SCOPE = db.tree.ancestorsNotSearched.flatMap(id => {
    const n = number.get(id)
    return [2 * n, 2 * n + 1, 4 * n, 4 * n + 1, 4 * n + 2, 4 * n + 3]
  })
  const DOCUMENTS = documents.map(({ id, kind, cite, rereadBy, read, consulted, people: about, ...document }) => {
    const shown = inTree(about ?? [])
    return { ...document, ...(shown.length && { people: shown }) }
  })
  return {
    PEOPLE,
    OUT_OF_SCOPE,
    EVENTS,
    DOCUMENTS,
    PLACES: Object.fromEntries(db.places.map(p => [p.name, [p.lat, p.lng, ...(p.note ? [p.note] : [])]])),
    TODO: [
      ...db.tasks.filter(t => t.state !== "done").map(t => [t.who, t.what, t.detail]),
      ...db.doubts
        .filter(d => d.check)
        .map(d => [
          d.people.map(id => shortName(people[id])).join(", "),
          d.question,
          both(l => d.check.map(c => c[l]).join(". ")),
        ]),
    ],
    SCORING: db.scoring,
    LANGUAGE: db.tree.language ?? null,
  }
}
