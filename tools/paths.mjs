// Where the engine is, and where the tree is. The engine never holds anyone's data.
import { existsSync, realpathSync } from "node:fs"
import { relative, resolve } from "node:path"

export const ENGINE = resolve(import.meta.dirname, "..")

/** TREE=<folder> wins, then tree/ (yours, never committed here), then the fictional example. */
function find() {
  // Under npm, a relative path means from where the command was typed.
  const asked = process.env.TREE && resolve(process.env.INIT_CWD ?? process.cwd(), process.env.TREE)
  const folder =
    asked ??
    [resolve(ENGINE, "tree"), resolve(ENGINE, "example")].find(f => existsSync(resolve(f, "database/tree.json")))
  if (!folder || !existsSync(resolve(folder, "database/tree.json"))) {
    throw new Error(`No tree in ${folder ?? ENGINE}: database/tree.json is missing. Start one with: npm run init`)
  }
  return realpathSync(folder)
}
export const TREE = find()
export const DATABASE = resolve(TREE, "database")
export const isExample = TREE === resolve(realpathSync(ENGINE), "example")
export const shown = file => relative(process.cwd(), file) || "."
