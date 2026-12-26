// pnpm tree:init: starts your own tree in tree/, which this repository ignores.
// pnpm tree:init --link <folder>: uses a tree kept somewhere else, such as its own private repository.
import { execFileSync } from "node:child_process"
import { chmodSync, existsSync, lstatSync, mkdirSync, symlinkSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { createInterface } from "node:readline/promises"
import { parseArgs } from "node:util"

const ENGINE = resolve(import.meta.dirname, "..")
const { values } = parseArgs({
  options: {
    link: { type: "string" },
    "first-name": { type: "string" },
    "last-name": { type: "string" },
    sex: { type: "string" },
    language: { type: "string" },
  },
})
const folder = resolve(ENGINE, "tree")
const stop = message => {
  console.error(message)
  process.exit(1)
}
// lstat, not exists: a link to a folder that was moved is still there.
if (lstatSync(folder, { throwIfNoEntry: false })) {
  stop("tree/ already exists. Nothing was changed.")
}

/** Every commit of the tree is checked by the engine. An existing hook is left alone. */
function addHook(tree) {
  const hook = resolve(tree, ".git/hooks/pre-commit")
  if (!existsSync(resolve(tree, ".git")) || existsSync(hook)) {
    return
  }
  mkdirSync(resolve(hook, ".."), { recursive: true })
  writeFileSync(
    hook,
    `#!/bin/sh\n# No commit without proof: the tree must pass its checks.\nTREE="$(git rev-parse --show-toplevel)" pnpm --silent --dir "${ENGINE}" tree:check\n`,
  )
  chmodSync(hook, 0o755)
}

if (values.link) {
  const target = resolve(process.env.INIT_CWD ?? process.cwd(), values.link)
  if (!existsSync(resolve(target, "database/tree.json"))) {
    stop(`No tree in ${target}: database/tree.json is missing.`)
  }
  symlinkSync(target, folder, "junction")
  addHook(target)
  console.log(`tree/ now points to ${target}`)
  process.exit()
}

const ask = async (key, question, accepted) => {
  let answer = values[key]
  while (!answer?.trim() || (accepted && !accepted.includes(answer.trim()))) {
    if (!process.stdin.isTTY) {
      stop(`--${key} is needed${accepted ? `: ${accepted.join(" or ")}` : ""}`)
    }
    const terminal = createInterface({ input: process.stdin, output: process.stdout })
    answer = await terminal.question(`${question} `)
    terminal.close()
  }
  return answer.trim()
}
console.log("The tree starts from one person: you, or whoever you do it for.")
const firstName = await ask("first-name", "First name:")
const lastName = (await ask("last-name", "Last name at birth:")).toUpperCase()
const sex = await ask("sex", "Sex, as in the birth record (M or F):", ["M", "F"])
const language = await ask("language", "Language shown first (en or fr):", ["en", "fr"])
const id =
  `${firstName} ${lastName}`
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "me"

const json = value => `${JSON.stringify(value, null, 2)}\n`
const files = {
  "database/tree.json": json({ root: id, language, private: { words: [], tellers: [] } }),
  "database/people.json": json([{ id, firstName, lastName, sex, living: true }]),
  "database/sources.json": json([
    { id: "family", kind: "testimony", cite: { en: "Known in the family", fr: "Connu dans la famille" } },
  ]),
  ...Object.fromEntries(
    ["links", "facts", "images", "places", "siblings", "lives", "doubts", "searches", "candidates", "tasks"].map(
      name => [`database/${name}.json`, "[]\n"],
    ),
  ),
  "captures/.gitkeep": "",
  "documents/.gitkeep": "",
  "requests/.gitkeep": "",
  "notes/.gitkeep": "",
  "MEMORIES.md":
    "# Memories\n\nWhat people in the family say, word for word: who said it, and when. Everything is kept, even what turns out to be wrong. A memory is a lead, not a proof.\n",
  "HANDOFF.md":
    "# Hand-off\n\nOne page, rewritten at the end of each session: where things stand, what is not settled, the next precise step.\n\n## Where things stand\n\nThe tree has just been started.\n\n## Next step\n\nWrite down what the family already knows (skill `first-session`).\n",
  "README.md":
    "# Our family tree\n\nPrivate. The data of our tree, without the tools: those are in the public genealogy repository, which reads this folder.\n",
  ".gitignore":
    "# Pages read during research: too heavy for git, only their index is kept. Back this folder up another way.\n/pages-read/*/\n.DS_Store\n",
}
for (const [name, content] of Object.entries(files)) {
  const file = resolve(folder, name)
  mkdirSync(resolve(file, ".."), { recursive: true })
  writeFileSync(file, content)
}
try {
  execFileSync("git", ["init", "--quiet", "-b", "main"], { cwd: folder })
  addHook(folder)
} catch {
  console.log("git was not found: the tree has no history yet.")
}
console.log(`
Your tree is in tree/. It is a git repository of its own, and this one ignores it.
If you put it on GitHub, make that repository PRIVATE.

  pnpm dev         see it
  pnpm tree:next   what to do next
  claude           then: "Let's start my tree"`)
