// Writes exports/family-tree.ged (GEDCOM 5.5.1, the standard format of genealogy software).
// Usage: node tools/gedcom.mjs [en|fr]
import { mkdirSync, realpathSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { load, numbers } from "./compile.mjs"
import { TREE } from "./paths.mjs"
import { check } from "./check.mjs"

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"]
const TAGS = { birth: "BIRT", death: "DEAT", marriage: "MARR", divorce: "DIV", occupation: "OCCU", residence: "RESI" }
/** GEDCOM trust levels: 3 original record, 2 secondary record, 1 questionable, 0 unreliable. */
const TRUST = { record: 3, familyBook: 3, census: 2, insee: 2, index: 1, testimony: 1, onlineTree: 0 }
const NOTES = {
  en: {
    unproven: "Link not proven by a written source",
    known: "Link known first-hand, record not on file",
    father: "father",
    mother: "mother",
  },
  fr: {
    unproven: "Lien non prouvé par une source écrite",
    known: "Lien connu directement, acte non classé",
    father: "père",
    mother: "mère",
  },
}

export function gedcom(db, lang = db.tree.language ?? "en") {
  const out = []
  // A line holds 255 characters at most: longer texts go on in CONC lines, cut inside a word because readers trim spaces.
  const line = (level, tag, value = "") => {
    let rest = String(value).replaceAll("@", "@@").replace(/\s+/g, " ").trim()
    let first = true
    do {
      let cut = Math.min(rest.length, 180)
      while (
        cut < rest.length &&
        (rest[cut] === " " || rest[cut - 1] === " " || rest[cut] === "@" || rest[cut - 1] === "@")
      ) {
        cut--
      }
      const part = rest.slice(0, cut)
      out.push(`${first ? level : level + 1} ${first ? tag : "CONC"}${part ? ` ${part}` : ""}`)
      rest = rest.slice(cut)
      first = false
    } while (rest)
  }
  const pointer = (level, tag, id) => out.push(`${level} ${tag} @${id}@`)
  const record = (id, tag) => out.push(`0 @${id}@ ${tag}`)
  const date = iso => {
    const [y, m, d] = iso.split("-")
    return [d && Number(d), m && MONTHS[m - 1], y].filter(Boolean).join(" ")
  }
  const number = numbers(db)
  const I = Object.fromEntries(db.people.map(p => [p.id, `I${number.get(p.id)}`]))
  const SRC = Object.fromEntries(db.sources.map((s, i) => [s.id, `S${i + 1}`]))
  const sex = Object.fromEntries(db.people.map(p => [p.id, p.sex]))
  const kind = Object.fromEntries(db.sources.map(s => [s.id, s.kind]))
  const cite = (level, sources) => {
    for (const { source, detail } of sources) {
      pointer(level, "SOUR", SRC[source])
      if (detail) {
        line(level + 1, "PAGE", detail[lang])
      }
      line(level + 1, "QUAY", TRUST[kind[source]])
    }
  }

  // One family per couple of parents.
  const families = db.people.flatMap(child => {
    const links = db.links.filter(l => l.child === child.id)
    if (!links.length) {
      return []
    }
    const parent = s => links.find(l => sex[l.parent] === s)?.parent
    return [{ id: `F${number.get(child.id)}`, child: child.id, husband: parent("M"), wife: parent("F"), links }]
  })
  const wedding = (f, family) =>
    ["marriage", "divorce"].includes(f.type) &&
    f.people.length === 2 &&
    f.people.every(x => [family.husband, family.wife].includes(x.person))
  const inFamily = new Set(families.flatMap(family => db.facts.filter(f => wedding(f, family)).map(f => f.id)))

  const event = (f, value) => {
    if (f.date) {
      line(2, "DATE", date(f.date))
    }
    if (f.place) {
      line(2, "PLAC", f.place)
    }
    line(2, "NOTE", value)
    cite(2, f.sources)
  }

  line(0, "HEAD")
  line(1, "SOUR", "FAMILY-TREE")
  line(1, "GEDC")
  line(2, "VERS", "5.5.1")
  line(2, "FORM", "LINEAGE-LINKED")
  line(1, "CHAR", "UTF-8")
  line(1, "LANG", lang === "fr" ? "French" : "English")
  pointer(1, "SUBM", "U1")
  record("U1", "SUBM")
  line(1, "NAME", "Family tree")
  for (const p of db.people) {
    record(I[p.id], "INDI")
    line(1, "NAME", `${p.firstName} /${p.lastName}/`)
    line(1, "SEX", p.sex)

    if (p.living) {
      line(1, "RESN", "privacy")
    }
    const facts = db.facts.filter(f => !inFamily.has(f.id) && f.people.some(x => x.person === p.id))
    for (const f of facts) {
      const { value } = f.people.find(x => x.person === p.id)
      const text = value[lang]
      const usual = !f.uncertain && ["birth", "death", "occupation", "residence"].includes(f.type)
      if (f.type === "occupation" && usual) {
        line(1, "OCCU", text)
        cite(2, f.sources)
      } else if (usual) {
        line(1, TAGS[f.type])
        event(f, text)
      } else {
        line(1, "EVEN")
        line(2, "TYPE", f.label[lang])
        event(f, text)
      }
    }
    for (const f of families) {
      if (f.child === p.id) {
        pointer(1, "FAMC", f.id)
      }
    }
    for (const f of families) {
      if (f.husband === p.id || f.wife === p.id) {
        pointer(1, "FAMS", f.id)
      }
    }
  }
  for (const f of families) {
    record(f.id, "FAM")
    if (f.husband) {
      pointer(1, "HUSB", I[f.husband])
    }
    if (f.wife) {
      pointer(1, "WIFE", I[f.wife])
    }
    pointer(1, "CHIL", I[f.child])
    for (const x of db.facts) {
      if (wedding(x, f)) {
        line(1, TAGS[x.type])
        event(x, x.people[0].value[lang])
      }
    }
    for (const l of f.links) {
      const written = ["record", "familyBook"].includes(l.bestSource)
      const warning = written ? "" : `${NOTES[lang][l.bestSource === "known" ? "known" : "unproven"]}. `
      line(1, "NOTE", `${NOTES[lang][sex[l.parent] === "M" ? "father" : "mother"]} : ${warning}${l.note[lang]}`)
    }
    cite(
      1,
      [...new Set(f.links.flatMap(l => l.sources))].map(source => ({ source })),
    )
  }
  for (const s of db.sources) {
    record(SRC[s.id], "SOUR")
    line(1, "TITL", s.cite[lang])

    if (s.ref) {
      line(1, "PUBL", s.ref[lang])
    }
    for (const text of [s.note?.[lang], s.url]) {
      if (text) {
        line(1, "NOTE", text)
      }
    }
  }
  line(0, "TRLR")
  return `\uFEFF${out.join("\r\n")}\r\n`
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(import.meta.filename)) {
  const db = load()
  const errors = check(db)
  if (errors.length) {
    console.error(errors.join("\n"))
    process.exit(1)
  }
  const file = resolve(TREE, "exports/family-tree.ged")
  mkdirSync(resolve(file, ".."), { recursive: true })
  writeFileSync(file, gedcom(db, process.argv[2]))
  console.log(`Written: ${file}`)
}
