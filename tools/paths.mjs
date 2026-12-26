// Where the engine is, and where the tree is. The engine never holds anyone's data.
import { existsSync, realpathSync } from "node:fs"
import { resolve } from "node:path"

export const ENGINE = resolve(import.meta.dirname, "..")

/** TREE=<folder> wins, then tree/ (yours, never committed here). Under pnpm, a relative path means from where the command was typed. */
const folder = process.env.TREE
  ? resolve(process.env.INIT_CWD ?? process.cwd(), process.env.TREE)
  : resolve(ENGINE, "tree")
export const TREE = existsSync(folder) ? realpathSync(folder) : folder
export const DATABASE = resolve(TREE, "database")
