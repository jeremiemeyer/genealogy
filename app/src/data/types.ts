/** A text in both languages. */
export type Localized = {
  en: string
  fr: string
}

/** Proof of the link to the child: original record seen, family record book, stated without a document, or only found in someone's online tree. */
export type Link = "record" | "familyBook" | "stated" | "onlineTree"

/**
 * What was observed about a link, never points: the points come from SCORING,
 * so these stay meaningful if the method changes.
 */
export type Proof = {
  /** Best source that names the link. One of the keys of SCORING's `source.values`. */
  source: string
  note: Localized
  /** One true or false per criterion of SCORING: secondRecord, identity, reread, conflict. */
  [criterion: string]: boolean | string | Localized
}

export type Criterion = {
  points: number
  label: Localized
  /** A full sentence saying what it means. */
  meaning: Localized
}

/** One version of the scoring method. */
export type Scoring = {
  version: number
  date: string
  max: number
  source: { label: Localized; meaning: Localized; values: Record<string, Criterion> }
  /** Positive points are bonuses, negative ones are penalties. */
  criteria: Record<string, Criterion>
  /** Sources that count as written: bonuses only count with one of them. */
  written: string[]
  /** Sources outside the scoring: such a link has no total, and the weakest link of a branch ignores it. */
  settled?: string[]
  rules: { bonuses: Localized; branch: Localized; notProbability: Localized }
}

export type Fact = [label: Localized, value: Localized, source: Localized]

export type Person = {
  firstName: string
  lastName: string
  sex: "M" | "F"
  /** Missing only for number 1. */
  link?: Link
  /** Evidence gathered for the link to the child. The total is computed, never stored. */
  proof?: Proof
  facts: Fact[]
  missing?: Localized[]
  /** Their other numbers, when several of their children are ancestors. */
  also?: number[]
  /** The record that would settle the link to the child. While it is there, the whole branch above is drawn pale. */
  awaits?: Localized
  /** The online trees that give the link to the child, when nothing better does. */
  onlineTrees?: Reference[]
  /** Brothers and sisters, and other children: not ancestors, each with its own sources. */
  siblings?: Relative[]
  children?: Relative[]
  life?: Life
  doubts?: Doubt[]
}

/** Something the sources do not agree on. `check` is how to settle it, only on this machine. */
export type Doubt = {
  question: Localized
  says: LifeLine[]
  check?: Localized[]
}

/** A source the reader can open: `document` is its position in DOCUMENTS, `url` a page online. */
export type Reference = {
  cite: Localized
  document?: number
  url?: string
  /** Who wrote it, and how far to trust it. */
  about?: Localized
}
export type Relative = {
  firstName: string
  lastName: string
  sex: "M" | "F"
  birth?: string
  death?: string
  note?: Localized
  sources: Reference[]
}
export type LifeLine = {
  text: Localized
  sources: Reference[]
}
/** What records prove about the person, what was true around them, and what nobody knows yet. Never mixed. */
export type Life = {
  proven: LifeLine[]
  times: LifeLine[]
  unknown: LifeLine[]
}

/** `document`: position in DOCUMENTS of the record that proves the event, when there is a picture of it. */
export type Event = [
  date: string,
  title: Localized,
  place: string,
  people: number[],
  source: Localized,
  document?: number,
]
export type Place = [latitude: number, longitude: number, note?: Localized]

export type Document = {
  title: Localized
  image?: string
  ref: Localized
  note: Localized
  url?: string
  /** Date of the record itself: YYYY, YYYY-MM or YYYY-MM-DD. */
  date?: string
  /** People of the tree that this document is about. */
  people?: number[]
  /** Spots worth pointing at on the image. */
  highlights?: Highlight[]
  /** A record spread over several images, in reading order. Then `image` and `highlights` are left out. */
  pages?: Page[]
  /** Text of the record, only once it has been read. */
  transcript?: Localized
}

/** One image of a document. */
export type Page = {
  image: string
  ref: Localized
  highlights?: Highlight[]
  /** Its own address, when it is not in the same register as the document. */
  url?: string
}

export type Highlight = {
  /** The explanation. */
  label: Localized
  /** What is written there, word for word, in the language of the record. Never translated. */
  read?: string
  /** Fractions of the image, from its top left corner. */
  box: [x: number, y: number, width: number, height: number]
}

export type Task = [who: string, what: Localized, detail: Localized]

/** Exact shape of the compiled database, checked by plugins/validate.ts. */
export type Data = {
  PEOPLE: Record<string, Person>
  OUT_OF_SCOPE: number[]
  EVENTS: Event[]
  PLACES: Record<string, Place>
  DOCUMENTS: Document[]
  TODO: Task[]
  /** Versions of the scoring method, oldest first. The last one is in force. */
  SCORING: Scoring[]
  /** The language shown first. Null: the one of the browser. */
  LANGUAGE: "en" | "fr" | null
}
