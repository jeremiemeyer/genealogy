import { randomBytes } from "node:crypto"
import { afterAll, beforeEach, expect, test } from "vitest"
import lock from "../middleware.ts"

const PASSWORD = randomBytes(12).toString("hex")
const html = { accept: "text/html,*/*" }
const go = (path: string, init: RequestInit = {}) => lock(new Request(`https://x.test${path}`, init))
const enter = (password: string) => go("/", { method: "POST", headers: html, body: new URLSearchParams({ password }) })
const passes = (r: Response) => r.headers.get("x-middleware-next") === "1"
const sessionOf = (r: Response) => r.headers.get("set-cookie")!.split(";")[0]!

beforeEach(() => {
  process.env.SITE_PASSWORD = PASSWORD
})
afterAll(() => {
  delete process.env.SITE_PASSWORD
})

test("without a password, or with a short one, the site stays closed", async () => {
  delete process.env.SITE_PASSWORD
  const none = await go("/", { headers: html })
  expect(none.status).toBe(503)
  expect(passes(none)).toBe(false)
  process.env.SITE_PASSWORD = "short"
  expect((await go("/")).status).toBe(503)
})

test.each([
  "/",
  "/index.html",
  "/assets/App.js",
  "/images/captures/a.jpg.webp",
  "/thumbs/x",
  "/favicon.ico",
  "/%2e%2e/x",
  "//assets/a.js",
])("%s gives nothing away without the session", async path => {
  const page = await go(path, { headers: html })
  expect(page.status).toBe(401)
  expect(passes(page)).toBe(false)
  expect(await page.text()).not.toMatch(/famil|arbre|tree|geneal|généal|<script/i)
  const file = await go(path)
  expect(file.status).toBe(401)
  expect(passes(file)).toBe(false)
  expect(await file.text()).toBe("")
})

test("the page speaks the visitor's language", async () => {
  expect(await (await go("/", { headers: html })).text()).toContain("Private access")
  expect(await (await go("/", { headers: { ...html, "accept-language": "fr-FR,fr" } })).text()).toContain("Accès privé")
})

test("a wrong password opens nothing", async () => {
  const [wrong, empty, other] = await Promise.all([
    enter("wrong"),
    enter(""),
    go("/", { method: "POST", headers: { "content-type": "application/json" }, body: "{" }),
  ])
  for (const r of [wrong, empty, other]) {
    expect(r.status).toBe(401)
    expect(r.headers.get("set-cookie")).toBeNull()
  }
})

test("the right password opens a session, renewed by pages only", async () => {
  const opened = await enter(PASSWORD)
  expect(opened.status).toBe(303)
  expect(opened.headers.get("set-cookie")).toMatch(/^__Host-session=.*; Path=\/; .*HttpOnly; Secure; SameSite=Lax/)
  const cookie = sessionOf(opened)
  const file = await go("/assets/App.js", { headers: { cookie: `a=b; ${cookie}` } })
  expect(passes(file)).toBe(true)
  expect(file.headers.get("set-cookie")).toBeNull()
  const page = await go("/", { headers: { ...html, cookie } })
  expect(passes(page)).toBe(true)
  expect(page.headers.get("set-cookie")).toMatch(/Max-Age=34560000; HttpOnly; Secure/)
})

test("a forged session is refused, and a new password signs everyone out", async () => {
  const cookie = sessionOf(await enter(PASSWORD))
  const [name, value] = cookie.split("=") as [string, string]
  const [until, signature] = value.split(".") as [string, string]
  const forged = [
    `${until}.${"0".repeat(64)}`,
    `${Number(until) + 1}.${signature}`,
    `1000000000000.${signature}`,
    until,
    "",
    `${until}.${signature}0`,
  ]
  for (const bad of forged) {
    expect(passes(await go("/", { headers: { cookie: `${name}=${bad}` } }))).toBe(false)
  }
  process.env.SITE_PASSWORD = `${PASSWORD}x`
  expect(passes(await go("/", { headers: { cookie } }))).toBe(false)
})
