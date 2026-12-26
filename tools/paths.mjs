// Where the engine is, and where the tree is. The engine never holds anyone's data.
import { existsSync, lstatSync, realpathSync } from "node:fs"
import { relative, resolve } from "node:path"

export const ENGINE = resolve(import.meta.dirname, "..")

/** TREE=<folder> wins, then tree/ (yours, never committed here), then the fictional example. */
function find() {
  // Under pnpm, a relative path means from where the command was typed.
  const asked = process.env.TREE && resolve(process.env.INIT_CWD ?? process.cwd(), process.env.TREE)
  // lstat: a tree/ that is broken, or a link to a folder that moved, must say so. The example would hide it.
  const own = resolve(ENGINE, "tree")
  const folder = asked ?? (lstatSync(own, { throwIfNoEntry: false }) ? own : resolve(ENGINE, "example"))
  if (!existsSync(resolve(folder, "database/tree.json"))) {
    throw new Error(`No tree in ${folder}: database/tree.json is missing. If the folder moved, link it again.`)
  }
  return realpathSync(folder)
}
export const TREE = find()
export const DATABASE = resolve(TREE, "database")
export const isExample = TREE === resolve(realpathSync(ENGINE), "example")
export const shown = file => relative(process.cwd(), file) || "."
