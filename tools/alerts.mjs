// node tools/alerts.mjs: what is possible but surprising, so to be reread first. It never says that something is false.
import { realpathSync } from "node:fs"
import { load } from "./compile.mjs"

const DAY = 86400000
const full = d => d?.length === 10
const years = (from, to) => to.slice(0, 4) - from.slice(0, 4)

/** Each alert has a stable key: tree.json → alertsReviewed[key] says why it is fine, and silences it. */
export function alerts(db) {
  const found = []
  const add = (key, message) => void (db.tree.alertsReviewed?.[key] || found.push(`${key}: ${message}`))
  const when = (type, id) =>
    db.facts.find(f => f.type === type && !f.uncertain && f.date && f.people.some(p => p.person === id))?.date
  const sex = Object.fromEntries(db.people.map(p => [p.id, p.sex]))
  const everyone = [
    ...db.people.map(p => ({
      id: p.id,
      name: `${p.firstName} ${p.lastName}`,
      birth: when("birth", p.id),
      death: when("death", p.id),
      parents: db.links.filter(l => l.child === p.id).map(l => l.parent),
    })),
    ...db.siblings.map(s => ({ ...s, name: `${s.firstName} ${s.lastName}` })),
  ]
  for (const p of everyone) {
    if (p.birth && p.death && years(p.birth, p.death) > 95) {
      add(`age/${p.id}`, `lived about ${years(p.birth, p.death)} years`)
    }
    for (const parent of p.parents) {
      const born = when("birth", parent)
      if (!p.birth || !born) {
        continue
      }
      const age = years(born, p.birth),
        max = sex[parent] === "F" ? 45 : 60
      if (age < 16 || age > max) {
        add(`parent/${parent}/${p.id}`, `about ${age} years old at the birth`)
      }
    }
  }
  // Two births of the same mother less than nine months apart, twins aside.
  for (const mother of db.people.filter(p => p.sex === "F")) {
    const children = everyone
      .filter(p => p.parents.includes(mother.id) && full(p.birth))
      .sort((a, b) => a.birth.localeCompare(b.birth))
    children.slice(1).forEach((c, i) => {
      const days = (Date.parse(c.birth) - Date.parse(children[i].birth)) / DAY
      if (days > 3 && days < 270) {
        add(`births/${children[i].id}/${c.id}`, `${Math.round(days)} days between two births of ${mother.id}`)
      }
    })
  }
  for (const { id } of db.people) {
    const weddings = db.facts
      .filter(f => f.type === "marriage" && f.date && f.people.some(p => p.person === id))
      .sort((a, b) => a.date.localeCompare(b.date))
    const born = when("birth", id)
    if (born) {
      for (const w of weddings) {
        if (years(born, w.date) < 16) {
          add(`wedding/${w.id}/${id}`, `about ${years(born, w.date)} years old`)
        }
      }
    }
    weddings.slice(1).forEach((w, i) => {
      const first = weddings[i],
        spouse = first.people.find(p => p.person !== id)?.person
      const divorce = db.facts.find(f => f.type === "divorce" && f.people.some(p => p.person === id))
      // A divorce without an exact date still ends the marriage.
      const over = divorce ? (divorce.date ?? w.date) : spouse && when("death", spouse)
      if (!over || over > w.date) {
        add(
          `remarriage/${w.id}/${id}`,
          `no divorce or death known before this marriage, after the one of ${first.date}`,
        )
      }
    })
  }
  const names = new Map()
  for (const p of db.people) {
    const name = `${p.firstName} ${p.lastName}`.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    if (names.has(name)) {
      add(`same-name/${names.get(name)}/${p.id}`, "same full name: two people, or one entered twice?")
    }
    names.set(name, p.id)
  }
  return found
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(import.meta.filename)) {
  const list = alerts(load())
  console.log(list.length ? list.join("\n") : "No alert")
}
