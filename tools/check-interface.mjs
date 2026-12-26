// node --experimental-strip-types tools/check-interface.mjs: would the interface accept the database?
import { compile, load, withoutOnlineTrees } from "./compile.mjs"
import { validate } from "../app/plugins/validate.ts"
const db = load()
const errors = [
  ...validate(compile(db)),
  ...validate(compile(withoutOnlineTrees(db))).map(e => `without online trees, ${e}`),
]
console.log(errors.length ? errors.join("\n") : "OK: the interface can show the database")
process.exitCode = errors.length ? 1 : 0
