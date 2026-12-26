import type { Scoring } from "../src/data/types"

export const NAMES = ["PEOPLE", "OUT_OF_SCOPE", "EVENTS", "PLACES", "DOCUMENTS", "TODO", "SCORING"] as const

type Obj = Record<string, unknown>
const isObject = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v)
const isString = (v: unknown): v is string => typeof v === "string"
const isFilled = (v: unknown): v is string => isString(v) && v.trim() !== ""
const isNumber = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 0
const isDate = (v: unknown): v is string =>
  isString(v) && /^\d{4}(-\d{2}(-\d{2})?)?$/.test(v) && !Number.isNaN(Date.parse(v))

/** The tree reads the years from facts with these exact labels, so both languages must agree. */
const YEAR_LABELS = { Birth: "Naissance", Death: "Décès" }

/** Checks the shape of the compiled database. Returns one sentence per problem, with the exact spot. */
export function validate(raw: unknown): string[] {
  const errors: string[] = []
  const expect = (condition: boolean, where: string, expected: string) => {
    if (!condition) {
      errors.push(`${where}: ${expected}`)
    }
    return condition
  }
  const keys = (object: Obj, where: string, allowed: string[]) => {
    for (const key of Object.keys(object)) {
      expect(allowed.includes(key), `${where}.${key}`, "unknown field, it would not be shown")
    }
  }
  const isTuple = (v: unknown, size: number) => Array.isArray(v) && v.length === size
  const tuple = (v: unknown, where: string, size: number): v is unknown[] =>
    expect(Array.isArray(v) && v.length === size, where, `list of ${size} items expected`)
  const localized = (v: unknown, where: string) => {
    if (!isObject(v)) {
      return void expect(false, where, "text in both languages expected, { en, fr }")
    }
    keys(v, where, ["en", "fr"])
    for (const language of ["en", "fr"]) {
      expect(isFilled(v[language]), `${where}.${language}`, "text expected")
    }
  }

  if (!isObject(raw)) {
    return ["no readable data"]
  }
  const { PEOPLE, OUT_OF_SCOPE, EVENTS, PLACES, DOCUMENTS, TODO, SCORING } = raw

  /** A criterion without its meaning could not explain itself in the interface. */
  const criterion = (v: unknown, where: string) => {
    if (!isObject(v)) {
      return void expect(false, where, "object expected: { points, label, meaning }")
    }
    keys(v, where, ["points", "label", "meaning"])
    expect(Number.isInteger(v.points), `${where}.points`, "whole number expected")
    localized(v.label, `${where}.label`)
    localized(v.meaning, `${where}.meaning`)
  }
  let method: Scoring | undefined
  if (
    expect(Array.isArray(SCORING) && SCORING.length > 0, "SCORING", "list of versions expected, the last one in force")
  ) {
    const before = errors.length
    ;(SCORING as unknown[]).forEach((v, i) => {
      const where = `SCORING[${i}]`
      if (!isObject(v)) {
        return void expect(false, where, "object expected")
      }
      keys(v, where, ["version", "date", "max", "source", "criteria", "written", "settled", "rules"])
      expect(
        isNumber(v.version) && v.version === i + 1,
        `${where}.version`,
        `${i + 1} expected: versions are numbered in order`,
      )
      expect(isDate(v.date) && (v.date as string).length === 10, `${where}.date`, "date YYYY-MM-DD expected")
      expect(isNumber(v.max), `${where}.max`, "whole number expected")
      const values = isObject(v.source) && isObject(v.source.values) ? v.source.values : undefined
      if (
        expect(
          isObject(v.source) && values !== undefined && Object.keys(values).length > 0,
          `${where}.source`,
          "{ label, meaning, values } expected",
        )
      ) {
        keys(v.source as Obj, `${where}.source`, ["label", "meaning", "values"])
        localized((v.source as Obj).label, `${where}.source.label`)
        localized((v.source as Obj).meaning, `${where}.source.meaning`)
        for (const [key, c] of Object.entries(values!)) {
          criterion(c, `${where}.source.values.${key}`)
        }
      }
      if (expect(isObject(v.criteria), `${where}.criteria`, "object expected")) {
        for (const [key, c] of Object.entries(v.criteria as Obj)) {
          expect(!["source", "note"].includes(key), `${where}.criteria.${key}`, "this name is taken")
          criterion(c, `${where}.criteria.${key}`)
        }
      }
      expect(
        Array.isArray(v.written) &&
          v.written.length > 0 &&
          v.written.every(w => values !== undefined && isString(w) && w in values),
        `${where}.written`,
        "list of source values expected",
      )
      if (v.settled !== undefined) {
        expect(
          Array.isArray(v.settled) && v.settled.every(w => values !== undefined && isString(w) && w in values),
          `${where}.settled`,
          "list of source values expected",
        )
      }
      if (expect(isObject(v.rules), `${where}.rules`, "object expected")) {
        keys(v.rules as Obj, `${where}.rules`, ["bonuses", "branch", "notProbability"])
        for (const rule of ["bonuses", "branch", "notProbability"]) {
          localized((v.rules as Obj)[rule], `${where}.rules.${rule}`)
        }
      }
    })
    if (errors.length === before) {
      method = (SCORING as Scoring[]).at(-1)
    }
  }

  if (expect(isObject(PEOPLE), "PEOPLE", "object expected")) {
    const people = PEOPLE as Obj
    expect("1" in people, "PEOPLE", "person number 1 is missing")
    for (const [key, p] of Object.entries(people)) {
      const where = `PEOPLE[${key}]`
      const number = Number(key)
      expect(isNumber(number), where, "whole number expected")
      if (!isObject(p)) {
        expect(false, where, "object expected")
        continue
      }
      keys(p, where, [
        "firstName",
        "lastName",
        "sex",
        "also",
        "link",
        "proof",
        "facts",
        "missing",
        "awaits",
        "onlineTrees",
        "siblings",
        "children",
        "doubts",
        "life",
      ])
      expect(isFilled(p.firstName), `${where}.firstName`, "text expected")
      expect(isFilled(p.lastName), `${where}.lastName`, "text expected")
      expect(p.sex === "M" || p.sex === "F", `${where}.sex`, '"M" or "F" expected')
      if (number > 1) {
        expect(
          ["record", "familyBook", "stated", "onlineTree"].includes(p.link as string),
          `${where}.link`,
          '"record", "familyBook", "stated" or "onlineTree" expected',
        )
        expect(String(number >> 1) in people, where, `their child, number ${number >> 1}, is missing`)
      }
      if (p.proof !== undefined) {
        const spot = `${where}.proof`
        const proof = p.proof
        if (
          !expect(
            number > 1 && isObject(proof),
            spot,
            "object expected, and only on a person who has a child in the tree",
          )
        ) {
          continue
        }
        if (!method) {
          expect(false, spot, "SCORING is missing or wrong, so this cannot be scored")
          continue
        }
        const sources = Object.keys(method.source.values)
        const criteria = Object.keys(method.criteria)
        keys(proof as Obj, spot, ["source", ...criteria, "note"])
        expect(
          sources.includes((proof as Obj).source as string),
          `${spot}.source`,
          `one of ${sources.map(v => `"${v}"`).join(", ")} expected`,
        )
        for (const c of criteria) {
          expect(typeof (proof as Obj)[c] === "boolean", `${spot}.${c}`, "true or false expected")
        }
        localized((proof as Obj).note, `${spot}.note`)
      }
      if (expect(Array.isArray(p.facts), `${where}.facts`, "list expected")) {
        ;(p.facts as unknown[]).forEach((f, i) => {
          const spot = `${where}.facts[${i}]`
          if (!tuple(f, spot, 3)) {
            return
          }
          ;["label", "value", "source"].forEach((part, j) => localized(f[j], `${spot} ${part}`))
          const label = f[0]
          if (isObject(label)) {
            for (const [en, fr] of Object.entries(YEAR_LABELS)) {
              expect((label.en === en) === (label.fr === fr), spot, `"${en}" and "${fr}" go together`)
            }
          }
        })
      }
      if (p.also !== undefined) {
        expect(
          Array.isArray(p.also) &&
            p.also.length > 0 &&
            p.also.every(n => isNumber(n) && n !== number && String(n) in people),
          `${where}.also`,
          "their other numbers in the tree expected",
        )
      }
      if (p.awaits !== undefined) {
        localized(p.awaits, `${where}.awaits`)
      }
      const references = (v: unknown, spot: string) => {
        if (!expect(Array.isArray(v) && v.length > 0, `${spot}.sources`, "at least one source expected")) {
          return
        }
        ;(v as unknown[]).forEach((r, i) => {
          const at = `${spot}.sources[${i}]`
          if (!isObject(r)) {
            return void expect(false, at, "object expected")
          }
          keys(r, at, ["cite", "document", "url", "about"])
          localized(r.cite, `${at}.cite`)
          if (r.about !== undefined) {
            localized(r.about, `${at}.about`)
          }
          if (r.document !== undefined) {
            expect(
              Array.isArray(DOCUMENTS) && Number.isInteger(r.document) && (r.document as number) in DOCUMENTS,
              at,
              "position of a document expected",
            )
          }
          if (r.url !== undefined) {
            expect(isString(r.url) && /^https?:\/\//.test(r.url), `${at}.url`, "http(s) address expected")
          }
        })
      }
      if (p.onlineTrees !== undefined) {
        references(p.onlineTrees, `${where}.onlineTrees`)
      }
      for (const field of ["siblings", "children"] as const) {
        if (p[field] !== undefined && expect(Array.isArray(p[field]), `${where}.${field}`, "list expected")) {
          ;(p[field] as unknown[]).forEach((r, i) => {
            const at = `${where}.${field}[${i}]`
            if (!isObject(r)) {
              return void expect(false, at, "object expected")
            }
            keys(r, at, ["firstName", "lastName", "sex", "birth", "death", "note", "sources"])
            expect(isFilled(r.firstName) && isFilled(r.lastName), at, "name expected")
            for (const d of [r.birth, r.death]) {
              if (d !== undefined) {
                expect(isDate(d), at, "date expected")
              }
            }
            if (r.note !== undefined) {
              localized(r.note, `${at}.note`)
            }
            references(r.sources, at)
          })
        }
      }
      if (p.doubts !== undefined && expect(Array.isArray(p.doubts), `${where}.doubts`, "list expected")) {
        ;(p.doubts as unknown[]).forEach((d, i) => {
          const at = `${where}.doubts[${i}]`
          if (!isObject(d)) {
            return void expect(false, at, "object expected")
          }
          keys(d, at, ["question", "says", "check"])
          localized(d.question, `${at}.question`)
          if (expect(Array.isArray(d.says) && d.says.length > 0, `${at}.says`, "list expected")) {
            ;(d.says as Obj[]).forEach(
              (line, j) => (
                localized(line.text, `${at}.says[${j}].text`),
                references(line.sources, `${at}.says[${j}]`)
              ),
            )
          }
          if (d.check !== undefined && expect(Array.isArray(d.check), `${at}.check`, "list expected")) {
            ;(d.check as unknown[]).forEach((c, j) => localized(c, `${at}.check[${j}]`))
          }
        })
      }
      if (p.life !== undefined && expect(isObject(p.life), `${where}.life`, "object expected")) {
        const life = p.life as Obj
        keys(life, `${where}.life`, ["proven", "times", "unknown"])
        for (const part of ["proven", "times", "unknown"]) {
          if (expect(Array.isArray(life[part]), `${where}.life.${part}`, "list expected")) {
            ;(life[part] as unknown[]).forEach((line, i) => {
              const at = `${where}.life.${part}[${i}]`
              if (!isObject(line)) {
                return void expect(false, at, "object expected")
              }
              keys(line, at, ["text", "sources"])
              localized(line.text, `${at}.text`)
              references(line.sources, at)
            })
          }
        }
      }
      if (p.missing !== undefined && expect(Array.isArray(p.missing), `${where}.missing`, "list expected")) {
        ;(p.missing as unknown[]).forEach((m, i) => localized(m, `${where}.missing[${i}]`))
      }
    }
  }

  expect(Array.isArray(OUT_OF_SCOPE) && OUT_OF_SCOPE.every(isNumber), "OUT_OF_SCOPE", "list of numbers expected")

  if (expect(Array.isArray(EVENTS), "EVENTS", "list expected")) {
    ;(EVENTS as unknown[]).forEach((e, i) => {
      const where = `EVENTS[${i}]`
      if (!tuple(e, where, isTuple(e, 6) ? 6 : 5)) {
        return
      }
      const [date, title, place, people, source, document] = e
      expect(isDate(date), where, "date YYYY-MM-DD, YYYY-MM or YYYY expected")
      localized(title, `${where} title`)
      expect(isString(place), where, "place expected (text, empty if unknown)")
      expect(
        Array.isArray(people) && people.every(n => isNumber(n) && isObject(PEOPLE) && String(n) in PEOPLE),
        where,
        "numbers of people in the tree expected",
      )
      localized(source, `${where} source`)
      if (document !== undefined) {
        expect(
          Array.isArray(DOCUMENTS) && Number.isInteger(document) && (document as number) in DOCUMENTS,
          where,
          "position of a document expected",
        )
      }
    })
  }

  if (expect(isObject(PLACES), "PLACES", "object expected")) {
    for (const [name, p] of Object.entries(PLACES as Obj)) {
      const where = `PLACES[${name}]`
      if (
        !expect(
          Array.isArray(p) && (p.length === 2 || p.length === 3),
          where,
          "[latitude, longitude, optional note] expected",
        )
      ) {
        continue
      }
      const [lat, lng, note] = p as unknown[]
      expect(Number.isFinite(lat) && Math.abs(lat as number) <= 90, where, "latitude expected")
      expect(Number.isFinite(lng) && Math.abs(lng as number) <= 180, where, "longitude expected")
      if (note !== undefined) {
        localized(note, `${where} note`)
      }
    }
  }

  if (expect(Array.isArray(DOCUMENTS), "DOCUMENTS", "list expected")) {
    ;(DOCUMENTS as unknown[]).forEach((d, i) => {
      const where = `DOCUMENTS[${i}]`
      if (!isObject(d)) {
        return void expect(false, where, "object expected")
      }
      keys(d, where, ["title", "image", "ref", "note", "url", "date", "people", "highlights", "transcript", "pages"])
      for (const field of ["title", "ref", "note"]) {
        localized(d[field], `${where}.${field}`)
      }
      const isImage = (v: unknown) => isString(v) && /^\.\.\/(captures|documents)\//.test(v)
      const highlights = (list: unknown, at: string, hasImage: boolean) => {
        if (!expect(Array.isArray(list) && list.length > 0, at, "list expected")) {
          return
        }
        ;(list as unknown[]).forEach((h, j) => {
          const spot = `${at}[${j}]`
          if (!isObject(h)) {
            return void expect(false, spot, "object expected")
          }
          keys(h, spot, ["label", "read", "box"])
          localized(h.label, `${spot}.label`)
          // Word for word, in the language of the record: one plain text, "[illisible]" and "[lecture incertaine : …]" included.
          if (h.read !== undefined) {
            expect(isFilled(h.read), `${spot}.read`, "text expected: the words of the record, not { en, fr }")
          }
          expect(hasImage, spot, "a highlight needs an image")
          const box = h.box
          const ok = Array.isArray(box) && box.length === 4 && box.every(v => typeof v === "number" && v >= 0 && v <= 1)
          expect(
            ok && box[2] > 0 && box[3] > 0 && box[0] + box[2] <= 1.0001 && box[1] + box[3] <= 1.0001,
            `${spot}.box`,
            "[x, y, width, height] in fractions of the image (0 to 1) expected",
          )
        })
      }
      if (d.image !== undefined) {
        expect(isImage(d.image), `${where}.image`, "path ../captures/… or ../documents/… expected")
      }
      if (
        d.pages !== undefined &&
        expect(Array.isArray(d.pages) && d.pages.length > 0, `${where}.pages`, "list of pages expected")
      ) {
        expect(
          d.image === undefined && d.highlights === undefined,
          `${where}.pages`,
          "with pages, image and highlights go inside each page",
        )
        ;(d.pages as unknown[]).forEach((page, j) => {
          const spot = `${where}.pages[${j}]`
          if (!isObject(page)) {
            return void expect(false, spot, "object expected")
          }
          keys(page, spot, ["image", "ref", "highlights", "url"])
          if (page.url !== undefined) {
            expect(isString(page.url) && /^https?:\/\//.test(page.url), `${spot}.url`, "http(s) address expected")
          }
          expect(isImage(page.image), `${spot}.image`, "path ../captures/… or ../documents/… expected")
          localized(page.ref, `${spot}.ref`)
          if (page.highlights !== undefined) {
            highlights(page.highlights, `${spot}.highlights`, true)
          }
        })
      }
      if (d.url !== undefined) {
        expect(isString(d.url) && /^https?:\/\//.test(d.url), `${where}.url`, "http(s) address expected")
      }
      if (d.date !== undefined) {
        expect(isDate(d.date), `${where}.date`, "date YYYY-MM-DD, YYYY-MM or YYYY expected")
      }
      if (d.people !== undefined) {
        expect(
          Array.isArray(d.people) &&
            d.people.length > 0 &&
            d.people.every(n => isNumber(n) && isObject(PEOPLE) && String(n) in PEOPLE) &&
            new Set(d.people).size === d.people.length,
          `${where}.people`,
          "numbers of people in the tree expected, each one once",
        )
      }
      if (d.transcript !== undefined) {
        localized(d.transcript, `${where}.transcript`)
      }
      if (d.highlights !== undefined) {
        highlights(d.highlights, `${where}.highlights`, isString(d.image))
      }
    })
  }

  if (expect(Array.isArray(TODO), "TODO", "list expected")) {
    ;(TODO as unknown[]).forEach((a, i) => {
      const where = `TODO[${i}]`
      if (!tuple(a, where, 3)) {
        return
      }
      expect(isFilled(a[0]), where, "who expected")
      localized(a[1], `${where} what`)
      localized(a[2], `${where} detail`)
    })
  }

  return errors
}
