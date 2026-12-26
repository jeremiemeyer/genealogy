// node online.mjs <site address>: asks the site for every file it was sent, without the password. Nothing must come out.
// Run by deploy.sh after each deployment.
import { readdirSync } from "node:fs"

const site = process.argv[2]?.replace(/\/$/, "")
if (!site) {
  console.error("Usage: node online.mjs https://your-site.vercel.app")
  process.exit(1)
}
const root = new URL(".vercel/output/static/", import.meta.url).pathname
const files = readdirSync(root, { recursive: true, withFileTypes: true })
  .filter(f => f.isFile())
  .map(f => `${f.parentPath}/${f.name}`.replace(/\/+/g, "/").slice(root.length))
const address = path => `/${path.split("/").map(encodeURIComponent).join("/")}`
const queue = ["/", "/anything", "/assets/../index.html", "/middleware", ...files.map(address)]
const total = queue.length
const open = []
const worker = async () => {
  for (let path = queue.pop(); path; path = queue.pop()) {
    const r = await fetch(site + path, { redirect: "manual" })
    if (r.status !== 401 || (await r.text())) {
      open.push(`${path} answered ${r.status}`)
    }
  }
}
await Promise.all(Array.from({ length: 5 }, worker))

const wrong = await fetch(`${site}/`, {
  method: "POST",
  headers: { accept: "text/html" },
  body: new URLSearchParams({ password: "a wrong password" }),
  redirect: "manual",
})
if (wrong.status !== 401 || wrong.headers.get("set-cookie")) {
  open.push("a wrong password was accepted")
}
const forged = await fetch(`${site}/`, { headers: { cookie: `__Host-session=9999999999999.${"0".repeat(64)}` } })
if (forged.status !== 401) {
  open.push("a forged session was accepted")
}
console.log(
  open.length ? `NOT CLOSED:\n${open.join("\n")}` : `Closed: ${total} addresses refused without the password.`,
)
process.exitCode = open.length ? 1 : 0
