import { statSync } from "node:fs"
import { resolve } from "node:path"
import { pathToFileURL } from "node:url"
import type { Plugin } from "vite"
import type { Data } from "../src/data/types"
import { DATABASE as FOLDER } from "../../tools/paths.mjs"
import { validate } from "./validate.ts"

/** Which tree is shown: tools/paths.mjs. */
const TOOLS = resolve(import.meta.dirname, "../../tools")
const MODULE = "virtual:data"
const INTERNAL = `\0${MODULE}`

type Tools = {
  load(folder: string): unknown
  compile(db: unknown): Data
  withoutOnlineTrees(db: unknown): unknown
  forOthers(db: unknown): unknown
  leaks(data: Data, db: unknown): string[]
  check(db: unknown, folder: string): string[]
}
// The file date in the address: a tool changed while the server runs is loaded again.
const tool = (name: string) => {
  const file = resolve(TOOLS, name)
  return import(`${pathToFileURL(file).href}?${statSync(file).mtimeMs}`) as Promise<Tools>
}

const messageOf = (e: unknown) => (e && typeof e === "object" && "message" in e ? String(e.message) : String(e))

/** `proven`: the same tree without what rests only on online trees. */
type Trees = { data: Data; proven: Data }

/** `online`: for the site other people read, without what is private. */
async function read(online = false): Promise<{ trees: Trees | null; errors: string[] }> {
  try {
    const { load, compile, withoutOnlineTrees, forOthers, leaks } = await tool("compile.mjs")
    const { check } = await tool("check.mjs")
    const all = load(FOLDER)
    const broken = check(all, FOLDER)
    if (broken.length) {
      return { trees: null, errors: broken }
    }
    const db = online ? forOthers(all) : all
    const trees = { data: compile(db), proven: compile(withoutOnlineTrees(db)) }
    const errors = [
      ...validate(trees.data),
      ...validate(trees.proven),
      ...(online ? [...leaks(trees.data, db), ...leaks(trees.proven, db)].map(x => `Must not go online: ${x}`) : []),
    ]
    return errors.length ? { trees: null, errors } : { trees, errors }
  } catch (e) {
    return { trees: null, errors: [`Can't be read: ${messageOf(e)}`] }
  }
}

/** The tree as the interface shows it, or an error that says what is wrong in the database. */
export async function compiled(): Promise<Trees> {
  const { trees, errors } = await read()
  if (!trees) {
    throw new Error(`The database has a problem:\n- ${errors.join("\n- ")}`)
  }
  return trees
}

/**
 * Exposes the database (single source, never modified here) as `virtual:data`.
 * A problem in the database: the last valid tree stays on screen in development and the terminal says why.
 * Error screen only when no valid tree was read since the server started. Failed build.
 */
export function data(): Plugin {
  let build = false
  let valid: Trees | null = null
  const code = (trees: Trees | null, errors: string[]) =>
    `export const data = ${JSON.stringify(trees?.data ?? null)};\nexport const proven = ${JSON.stringify(trees?.proven ?? null)};\nexport const errors = ${JSON.stringify(errors)};`
  return {
    name: "data",
    configResolved: config => void (build = config.command === "build"),
    resolveId: id => (id === MODULE ? INTERNAL : undefined),
    async load(id) {
      if (id !== INTERNAL) {
        return
      }
      const result = await read(build)
      if (build && result.errors.length) {
        this.error(`The database has a problem:\n- ${result.errors.join("\n- ")}`)
      }
      if (result.trees) {
        valid = result.trees
      } else if (valid) {
        this.warn(`The database has a problem, the last valid tree stays on screen:\n- ${result.errors.join("\n- ")}`)
        return code(valid, [])
      }
      return code(result.trees, result.errors)
    },
    configureServer(server) {
      const invalidate = () => {
        const module = server.moduleGraph.getModuleById(INTERNAL)
        if (module) {
          server.moduleGraph.invalidateModule(module)
        }
      }
      let timer: NodeJS.Timeout | undefined
      server.watcher.add(FOLDER)
      server.watcher.on("all", (_, path) => {
        const file = resolve(path).normalize()
        if (!file.startsWith(FOLDER.normalize()) || !file.endsWith(".json")) {
          return
        }
        // One change to the tree often writes several files: wait for the last one.
        clearTimeout(timer)
        timer = setTimeout(() => {
          invalidate()
          server.ws.send({ type: "full-reload" })
        }, 150)
      })
      // Safety net: every page load reads the files again, even if the watcher missed a change.
      server.middlewares.use((req, _res, next) => {
        if (req.headers["sec-fetch-dest"] === "document" || req.url === "/") {
          invalidate()
        }
        next()
      })
    },
  }
}
