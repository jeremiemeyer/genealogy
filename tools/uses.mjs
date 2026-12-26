// node tools/uses.mjs <source id>: everything that rests on a source, to go back over if it proves wrong.
import { load } from "./compile.mjs"
const db = load(),
  language = db.tree.language ?? "en"
const read = name => db[name]
const id = process.argv[2]
if (!read("sources").some(s => s.id === id)) {
  console.error(`Unknown source: ${id ?? "(none given)"}`)
  process.exit(1)
}
const show = (title, rows) => {
  console.log(`\n${title}: ${rows.length}`)
  rows.forEach(r => console.log(`  ${r}`))
}
const only = sources => (sources.length === 1 ? " [ONLY SOURCE]" : "")
show(
  "Links",
  read("links")
    .filter(l => l.sources.includes(id))
    .map(l => `${l.child} -> ${l.parent}${only(l.sources)}`),
)
show(
  "Facts",
  read("facts")
    .filter(f => f.sources.some(s => s.source === id))
    .map(f => `${f.people.map(p => p.person).join(", ")}: ${f.people[0].value[language]}${only(f.sources)}`),
)
show(
  "Siblings",
  read("siblings")
    .filter(s => s.sources.includes(id))
    .map(s => `${s.id}${only(s.sources)}`),
)
show(
  "Life sentences",
  read("lives").flatMap(l =>
    ["proven", "times", "unknown"].flatMap(part =>
      l[part]
        .filter(x => x.sources.includes(id))
        .map(x => `${l.person} (${part}): ${x.text[language]}${only(x.sources)}`),
    ),
  ),
)
