// node tools/private-scan.mjs: refuses anything from your own tree in the files of this public repository.
// Run by the commit hook and by pnpm check. Without a tree/ folder there is nothing to compare, and it passes.
// A word that is fine in public, such as a city named in the docs, goes in tree/database/tree.json, publicWords.
import { execFileSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import { homedir } from "node:os"
import { resolve } from "node:path"
import { load } from "./compile.mjs"
import { ENGINE } from "./paths.mjs"

const folder = resolve(ENGINE, "tree/database")
if (!existsSync(folder)) {
  console.log("No tree/ here: nothing private to look for.")
  process.exit()
}
const db = load(folder, true)
const allowed = new Set(db.tree.publicWords ?? [])
const relatives = [...db.people, ...db.siblings, ...db.candidates]
const capital = name => name.toLowerCase().replace(/(^|[\s'-])\p{L}/gu, c => c.toUpperCase())
const registers = JSON.stringify(db.sources).match(/ark:\/\d+\/\w+/g) ?? []
const words = new Set([
  ...relatives.flatMap(p => [p.lastName, capital(p.lastName)]),
  ...db.people.map(p => p.id),
  // Whole names too, for the last names too short to be looked for alone.
  ...[...db.people, ...db.siblings].map(p => `${p.firstName} ${p.lastName}`),
  // An id with no digit, such as "family", is an ordinary word.
  ...db.sources.map(s => s.id).filter(id => /\d/.test(id)),
  ...db.places.map(p => p.name),
  ...registers.map(r => r.split("/").at(-1)),
  ...(db.tree.private?.words ?? []),
  ...(db.tree.private?.tellers ?? []),
  homedir(),
])
// Shorter than four letters, a word says nothing: "ROY" or "May" would stop every commit.
const searched = [...words].filter(w => w && w.length > 3 && !allowed.has(w))
const escaped = searched.sort((a, b) => b.length - a.length).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
const pattern = new RegExp(`(?<![\\p{L}\\d])(${escaped.join("|")})(?![\\p{L}\\d])`, "gu")

const list = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], { cwd: ENGINE })
const found = []
for (const file of list.toString().split("\0").filter(Boolean)) {
  if (!existsSync(resolve(ENGINE, file))) {
    continue
  }
  // Names of files too. A picture can't be read here: only the fictional example may have some.
  if (/\.(jpe?g|png|webp|gif|pdf|tiff?|zip|ged)$/i.test(file) && !/^(example|docs)\//.test(file)) {
    found.push(`${file}: an image or export outside example/ and docs/`)
  }
  const lines = [file, ...readFileSync(resolve(ENGINE, file), "utf8").split("\n")]
  lines.forEach((line, i) => {
    for (const [word] of line.matchAll(pattern)) {
      found.push(`${file}${i ? `:${i}` : " (its name)"}: ${word}`)
    }
  })
}
console.log(
  found.length
    ? `From your own tree, and this repository is public:\n${found.join("\n")}`
    : `Nothing private: ${searched.length} names, places and references looked for.`,
)
process.exitCode = found.length ? 1 : 0
