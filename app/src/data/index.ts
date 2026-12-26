import { data, proven } from "virtual:data"
import type { Dictionary } from "../i18n"
import { score, weakest } from "./scoring"
import type { Data, Document, Event, Fact, Localized, Page, Person } from "./types"

// main.tsx only imports the app when the data is valid.
if (!data || !proven) {
  throw new Error("The database has a problem")
}
const TREES = { data, proven }
export let { PEOPLE, OUT_OF_SCOPE, EVENTS, PLACES, DOCUMENTS, TODO, SCORING }: Data = data

/** Every place of the tree. Someone who is an ancestor twice has two. */
export let NUMBERS: number[] = []
/** Every person once, under their smallest number. */
export let PERSONS: number[] = []
export let PLACE_NAMES: string[] = []
export let IMAGE_DOCUMENTS: Document[] = []
export let placesWithoutCoordinates: string[] = []

/** Swaps the whole tree. Everything reads these names while rendering, so nothing else keeps a copy. Only for lib/onlineTrees. */
export function load(withOnlineTrees: boolean) {
  ;({ PEOPLE, OUT_OF_SCOPE, EVENTS, PLACES, DOCUMENTS, TODO, SCORING } = withOnlineTrees ? TREES.data : TREES.proven)
  NUMBERS = Object.keys(PEOPLE).map(Number)
  PERSONS = NUMBERS.filter(n => firstNumber(n) === n)
  PLACE_NAMES = Object.keys(PLACES)
  IMAGE_DOCUMENTS = DOCUMENTS.filter(d => coverOf(d))
  placesWithoutCoordinates = [...new Set(EVENTS.map(e => e[2]).filter(p => p && !(p in PLACES)))]
}

export const person = (number: number): Person | undefined => PEOPLE[number]
/** Events and documents only know the smallest number of a person. */
export const firstNumber = (number: number) => Math.min(number, ...(PEOPLE[number]?.also ?? []))
export const fullName = (p: Person) => `${p.firstName} ${p.lastName}`
export const childOf = (number: number) => number >> 1
export const generation = (number: number) => Math.floor(Math.log2(number))
export const isOutOfScope = (number: number) => OUT_OF_SCOPE.includes(number)

export function kinship(t: Dictionary, number: number) {
  const g = generation(number)
  return t.kinship(g, number % 2 === 1, g > 0 && (number >> (g - 1)) % 2 === 1)
}

const yearOf = (p: Person, label: "Birth" | "Death") =>
  p.facts.find(f => f[0].en === label)?.[1].en.match(/\b(?:1[5-9]|20)\d\d\b/)?.[0]
export const birthYear = (p: Person) => yearOf(p, "Birth")
export const deathYear = (p: Person) => yearOf(p, "Death")

/** "1936 – ?": only facts labelled exactly Birth and Death count, not those "to be confirmed". */
export function yearRange(t: Dictionary, p: Person) {
  const birth = birthYear(p)
  const death = yearOf(p, "Death")
  return birth || death ? `${birth ?? "?"} – ${death ?? "?"}` : t.datesToBeFound
}
/** Number 1 is alive: only the birth year, without a "?" for the death. */
export const lifeYears = (t: Dictionary, number: number) => {
  const p = PEOPLE[number]!
  return (number === 1 && birthYear(p)) || yearRange(t, p)
}

export const eventsAt = (place: string): Event[] => EVENTS.filter(e => e[2] === place)

/** Same in both languages, so that switching keeps the document open. */
/** Every image of a document, in reading order: its pages, or its single image. */
export const pagesOf = (d: Document): Page[] =>
  d.pages ?? (d.image ? [{ image: d.image, ref: d.ref, highlights: d.highlights }] : [])
/** The image that stands for the document in the gallery. */
export const coverOf = (d: Document) => pagesOf(d)[0]?.image
export const documentId = (d: Document) => coverOf(d)?.split("/").at(-1) ?? d.title.en
/** ../captures/x.jpg → its address, see plugins/captures.ts. Online, a lighter copy with the same number of pixels. */
export const imageUrl = (path: string) =>
  encodeURI(import.meta.env.PROD ? path.replace(/^\.\./, "/images") + ".webp" : path.replace(/^\.\./, ""))
/** The same image, small: for the gallery and the sheets. */
export const thumbUrl = (path: string) => encodeURI(`${path.replace(/^\.\./, "/thumbs")}.webp`)
export const withoutAccents = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()

export const documentsOf = (number: number) => DOCUMENTS.filter(d => d.people?.includes(firstNumber(number)))
export const eventsOf = (number: number): Event[] => EVENTS.filter(e => e[3].includes(firstNumber(number)))
/** The document that proves an event. */
export const documentOf = (e: Event) => (e[5] === undefined ? undefined : DOCUMENTS[e[5]])
export const initials = (p: Person) => `${p.firstName[0] ?? ""}${p.lastName[0] ?? ""}`

const TINTS = ["#dccdb8", "#c3dcc0", "#c2d5e3", "#e6c9ca"]
/** One soft tint per grandparent branch; a parent takes the tint of their own father's side. */
export function tint(number: number) {
  const g = generation(number)
  if (g === 0) {
    return "#ebe9e0"
  }
  return TINTS[g === 1 ? (number - 2) * 2 : (number >> (g - 2)) - 4]!
}

/** The method in force is the last of the list; former versions stay there so that an old score can still be explained. */
export const METHOD = SCORING.at(-1)!
export const MAX_SCORE = METHOD.max
export const proofOf = (number: number) => {
  const proof = PEOPLE[number]?.proof
  return proof ? score(proof, METHOD) : undefined
}
/** Undefined without a proof, and for a link outside the scoring. */
export const linkScore = (number: number) => {
  const proof = proofOf(number)
  return proof && !proof.settled ? proof.total : undefined
}
export const weakestLink = (number: number) => weakest(number, linkScore)

/** Number of someone in the fan drawn around `center`, where `center` is 1. Undefined when they are not an ancestor of `center`. */
export function relativeTo(center: number, number: number): number | undefined {
  const rings = generation(number) - generation(center)
  return rings >= 0 && number >> rings === center ? number - (center - 1) * 2 ** rings : undefined
}
/** The other way round. */
export const absoluteFrom = (center: number, relative: number) => relative + (center - 1) * 2 ** generation(relative)

/** The closest link to `center` that still waits for its record, on the way from this person. */
export function pendingLink(number: number, center = 1): number | undefined {
  let found: number | undefined
  for (let n = number; n > center; n >>= 1) {
    if (PEOPLE[n]?.awaits) {
      found = n
    }
  }
  return found
}

export type LifeEntry = {
  event: Event
  /** The facts of the person that describe this same event, word for word. */
  facts: Fact[]
  document?: Document
}
/**
 * The dated events of a person, each with the facts that tell the same event, and the facts left over.
 * A fact belongs to an event when its text starts with the day of the event, written in the reader's language.
 * Every fact is in exactly one of the two lists: none is dropped.
 */
export function lifeOf(
  number: number,
  text: (l: Localized) => string,
  date: (iso: string) => string,
): { entries: LifeEntry[]; rest: Fact[] } {
  const facts = person(number)?.facts ?? []
  const taken = new Set<Fact>()
  const entries = eventsOf(number).map(event => {
    const day = event[0].length === 10 ? date(event[0]) : undefined
    const own = day ? facts.filter(f => !taken.has(f) && text(f[1]).startsWith(day)) : []
    own.forEach(f => taken.add(f))
    return { event, facts: own, document: documentOf(event) }
  })
  return { entries, rest: facts.filter(f => !taken.has(f)) }
}
