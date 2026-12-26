// node tools/remove-online-trees.mjs [--write]: takes out of the database everything that rests only on online trees.
// Without --write, only says what would go. The former state stays in git.
import { writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { DATABASE, load, withoutOnlineTrees } from "./compile.mjs"
const raw = load(DATABASE, true)
// Raw, to write back exactly what was there, with the optional lists that the filter goes through.
const db = {
  ...raw,
  tree: { ancestorsNotSearched: [], ...raw.tree },
  lives: raw.lives.map(l => ({ proven: [], times: [], unknown: [], ...l })),
  searches: raw.searches.map(s => ({ ...s, people: s.people ?? [] })),
}
const after = withoutOnlineTrees(db)
for (const name of ["people", "links", "facts", "sources", "siblings"]) {
  const kept = new Set(after[name].map(x => x.id ?? `${x.child} -> ${x.parent}`))
  const gone = db[name].map(x => x.id ?? `${x.child} -> ${x.parent}`).filter(id => !kept.has(id))
  console.log(`${name}: ${gone.length}${gone.length ? ` (${gone.join(", ")})` : ""}`)
}
if (process.argv.includes("--write")) {
  for (const name of [
    "tree",
    "people",
    "links",
    "facts",
    "sources",
    "siblings",
    "lives",
    "doubts",
    "candidates",
    "searches",
  ]) {
    writeFileSync(resolve(DATABASE, `${name}.json`), `${JSON.stringify(after[name], null, 2)}\n`)
  }
  console.log("Written. Run pnpm tree:check, then commit.")
}
