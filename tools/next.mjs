// pnpm tree:next: where the next hour of research is best spent. It changes nothing.
import { load, positions, shortName } from "./compile.mjs"
import { isExample } from "./paths.mjs"

const db = load()
const language = db.tree.language ?? "en"
const say = text => text?.[language]
const all = process.argv.includes("--all")
const people = Object.fromEntries(db.people.map(p => [p.id, p]))
const parentsOf = id => db.links.filter(l => l.child === id)
const places = positions(db)

/** Everyone who stands above a person: what falls if the link to them is wrong. */
function above(id, found = new Set()) {
  for (const { parent } of parentsOf(id)) {
    if (!found.has(parent)) {
      found.add(parent)
      above(parent, found)
    }
  }
  return found
}
const searched = id => db.searches.filter(s => s.people?.includes(id)).length
const tried = id => (searched(id) ? ` · ${searched(id)} searches already noted` : "")

function show(title, rows, limit = 10) {
  console.log(`\n${title}: ${rows.length}`)
  const kept = all ? rows : rows.slice(0, limit)
  kept.forEach(row => console.log(`  ${row}`))
  if (rows.length > kept.length) {
    console.log(`  … ${rows.length - kept.length} more, with --all`)
  }
}

if (isExample) {
  console.log("Fictional example. Start your own tree with: pnpm tree:init")
}
// One record often settles both parents: they are one line.
const waiting = new Map()
for (const l of db.links.filter(x => x.awaits)) {
  const key = `${l.child}/${say(l.awaits)}`
  waiting.set(key, [...(waiting.get(key) ?? []), l])
}
const weightOf = links => new Set(links.flatMap(l => [l.parent, ...above(l.parent)])).size
show(
  "Records to find, the ones that hold up the most ancestors first",
  [...waiting.values()]
    .map(links => ({ links, weight: weightOf(links) }))
    .sort((a, b) => b.weight - a.weight)
    .map(({ links, weight }) => {
      const parents = links.map(l => shortName(people[l.parent])).join(" and ")
      const { child, awaits } = links[0]
      return `[${weight}] ${say(awaits)} (${shortName(people[child])}, child of ${parents})${tried(child)}`
    }),
)
const open = db.tasks.filter(t => t.state !== "done")
show(
  "Tasks",
  open
    .toSorted((a, b) => (a.state === "waiting") - (b.state === "waiting"))
    .map(t => `${t.state === "waiting" ? "(waiting) " : ""}${say(t.what)} · ${t.who}`),
)
show(
  "Doubts to settle",
  db.doubts.map(d => `${d.people.map(id => shortName(people[id])).join(", ")}: ${say(d.question)} ${say(d.check[0])}`),
)
const generation = id => Math.floor(Math.log2(places.get(id)[0]))
show(
  "Branches that stop, closest first",
  db.people
    .filter(p => parentsOf(p.id).length < 2 && !db.tree.ancestorsNotSearched.includes(p.id))
    .sort((a, b) => generation(a.id) - generation(b.id))
    .map(p => {
      const sexes = parentsOf(p.id).map(l => people[l.parent].sex)
      const missing = [!sexes.includes("M") && "father", !sexes.includes("F") && "mother"].filter(Boolean).join(" and ")
      return `generation ${generation(p.id)} · ${shortName(p)}: ${missing}${tried(p.id)}`
    }),
)
