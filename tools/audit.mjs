// node tools/audit.mjs: what is weak in the tree, worst first. It changes nothing.
import { alerts } from "./alerts.mjs"
import { catalogue, load } from "./compile.mjs"
const db = load(),
  images = catalogue(),
  { people, links, facts, sources } = db
const source = new Map(sources.map(s => [s.id, s])),
  root = db.tree.root
const up = new Map()
for (const l of links) {
  up.set(l.child, [...(up.get(l.child) ?? []), l])
}
const above = id => (up.get(id) ?? []).reduce((n, l) => n + 1 + above(l.parent), 0)
const isRecord = l => l.sources.some(s => source.get(s)?.kind === "record")
const show = (title, rows) => {
  console.log(`\n${title}: ${rows.length}`)
  rows.forEach(r => console.log(`  ${r}`))
}
show("Possible but surprising, to reread first", alerts(db))
show(
  "Links without a record, with the number of ancestors that depend on them",
  links
    .filter(l => !isRecord(l))
    .map(l => [above(l.parent) + 1, `${l.child} -> ${l.parent}`])
    .sort((a, b) => b[0] - a[0])
    .map(([n, t]) => `${n}  ${t}`),
)
show(
  "Links on a single record",
  links.filter(l => isRecord(l) && !l.observed.secondRecord).map(l => `${l.child} -> ${l.parent}`),
)
show(
  "Records not reread blind",
  sources.filter(s => s.kind === "record" && !s.rereadBy).map(s => s.id),
)
const small = new Set(images.filter(i => i.status === "small").map(i => `../${i.file}`))
show(
  "Records read on a small image",
  sources.filter(s => s.kind === "record" && [s, ...(s.pages ?? [])].some(p => small.has(p.image))).map(s => s.id),
)
const has = (type, id) => facts.some(f => f.type === type && f.people.some(p => p.person === id))
show(
  "People with neither birth nor death",
  people.filter(p => p.id !== root && !has("birth", p.id) && !has("death", p.id)).map(p => p.id),
)
