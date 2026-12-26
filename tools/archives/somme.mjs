// Reads the registers of the Archives de la Somme (archives.somme.fr) slowly, with the Chrome of this machine.
//
//   node tools/archives/somme.mjs find "Amiens" 1780 1842     the registers of a town
//   node tools/archives/somme.mjs list <folder> <link>         every page of a register, in <folder>/pages.json
//   node tools/archives/somme.mjs get <folder> <link> 5,25,45  these pages (1 is the first), 8 at most
//
// One command at a time, one person at a time. On "too many requests" (429): stop for the day. Never work around it.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { chromium } from "playwright-core"

const SITE = "https://archives.somme.fr"
const MOST = 8
const PAUSE = 4000
const [command, first, link, wanted] = process.argv.slice(2)

const browser = await chromium.launch({ channel: "chrome", headless: true })
const page = await browser.newPage({ viewport: { width: 1400, height: 1000 }, locale: "fr-FR" })

async function open(url) {
  const answer = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 })
  if (answer?.status() === 429) {
    throw new Error("429, too many pages read. STOP for today, don't try again.")
  }
}

/** The site's own list of registers for a town, between two years. */
async function find(town, from, to) {
  const query = new URLSearchParams({
    formUuid: "cebd4a00-25b1-4b1c-a31e-8ea66d58efa2",
    sort: "date_asc",
    mode: "list",
    "1-controlledAccessGeographicName[]": `${town} (Somme, France)`,
    "3-date_begin": from,
    "3-date_end": to,
  })
  await open(`${SITE}/search/results?${query}`)
  await page.waitForTimeout(1500)
  const text = await page.locator("body").innerText()
  console.log(text.match(/\d+ résultats?[^\n]*/i)?.[0] ?? "No result")
  for (const result of text.match(/Résultat n°[\s\S]*?Cote[^\n]*\n+[^\n]*/g) ?? []) {
    console.log(result.replace(/\s+/g, " "))
  }
  const links = await page.$$eval('a[href*="/ark:"]', all => all.map(a => a.href))
  console.log([...new Set(links)].filter(l => l.split("/").length > 6).join("\n"))
}

/** The viewer gives its pages twenty by twenty. */
async function list(folder, url) {
  const ark = url.match(/ark:\/\d+\/(\w+)/)?.[1]
  await open(url)
  await page.waitForTimeout(1500)
  const ids = []
  for (let start = 0; start < 1500; start += 20) {
    let answer = ""
    // The last batch is shorter: the viewer refuses an end beyond the register.
    for (let end = start + 19; end >= start && !answer; end--) {
      answer = await page.evaluate(async u => {
        const r = await fetch(u)
        if (r.status === 429) {
          return "429"
        }
        return r.ok ? r.text() : ""
      }, `/visualizer/api?arkName=${ark}&end=${end}&group=0&start=${start}`)
      if (answer === "429") {
        throw new Error("429, too many pages read. STOP for today, don't try again.")
      }
      if (!answer) {
        await page.waitForTimeout(120)
      }
    }
    const batch = [...new Set([...answer.matchAll(/images\\?\/([0-9a-f-]{36})/g)].map(m => m[1]))]
    const fresh = batch.filter(id => !ids.includes(id))
    ids.push(...fresh)
    if (fresh.length < 20) {
      break
    }
    await page.waitForTimeout(1500)
  }
  mkdirSync(folder, { recursive: true })
  writeFileSync(resolve(folder, "pages.json"), JSON.stringify(ids))
  console.log(`${ids.length} pages in ${folder}/pages.json`)
}

async function get(folder, url, numbers) {
  const ids = JSON.parse(readFileSync(resolve(folder, "pages.json"), "utf8"))
  if (numbers.length > MOST) {
    throw new Error(`${numbers.length} pages asked, ${MOST} at most: choose them from the ten-year tables.`)
  }
  await open(url)
  await page.waitForSelector('img[src*="_thumbnail"]', { state: "attached", timeout: 20_000 })
  for (const n of numbers) {
    const file = resolve(folder, `v${String(n).padStart(3, "0")}.jpg`)
    if (existsSync(file) || !ids[n - 1]) {
      console.log(`${n}: ${ids[n - 1] ? "already here" : "no such page"}`)
      continue
    }
    const answer = await page.request.get(`${SITE}/images/${ids[n - 1]}.jpg`, { timeout: 30_000 })
    if (answer.status() !== 200) {
      throw new Error(`Page ${n}: the site answered ${answer.status()}. STOP, don't try again.`)
    }
    writeFileSync(file, await answer.body())
    console.log(`${n}: ${file}`)
    await page.waitForTimeout(PAUSE)
  }
}

try {
  if (command === "find" && wanted) {
    await find(first, link, wanted)
  } else if (command === "list" && link) {
    await list(first, link)
  } else if (command === "get" && wanted) {
    await get(first, link, wanted.split(",").map(Number))
  } else {
    throw new Error("find <town> <from> <to> | list <folder> <link> | get <folder> <link> <pages>")
  }
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
} finally {
  await browser.close()
}
