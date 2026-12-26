import { useSyncExternalStore } from "react"
import { data } from "virtual:data"
import type { Localized } from "../data/types"
import { en } from "./en"
import { fr } from "./fr"

export type Language = keyof Localized
export type Dictionary = typeof en
type PluralForms = Dictionary["eventCount"]

const STORAGE_KEY = "language"

function createI18n(language: Language, locale: string, t: Dictionary) {
  const plural = new Intl.PluralRules(locale)
  const number = new Intl.NumberFormat(locale)
  return {
    language,
    t,
    /** Picks the current language of a text from the database. */
    text: (value: Localized) => value[language],
    count: (n: number, forms: PluralForms) =>
      (plural.select(n) === "one" ? forms.one : forms.other).replace("{n}", number.format(n)),
    /** Accepts YYYY, YYYY-MM or YYYY-MM-DD. */
    date(iso: string) {
      const options: Intl.DateTimeFormatOptions = { year: "numeric" }
      if (iso.length > 4) {
        options.month = "long"
      }
      if (iso.length > 7) {
        options.day = "numeric"
      }
      const text = new Intl.DateTimeFormat(locale, options).format(
        new Date(`${iso}${"-01".repeat((10 - iso.length) / 3)}T12:00`),
      )
      return language === "fr" ? text.replace(/^1 /, "1er ") : text
    },
  }
}
export type I18n = ReturnType<typeof createI18n>

const all: Record<Language, I18n> = {
  fr: createI18n("fr", "fr-FR", fr),
  en: createI18n("en", "en-GB", en),
}
export const LANGUAGES = Object.keys(all) as Language[]
const isLanguage = (value: unknown): value is Language => value === "en" || value === "fr"

/** What the tree says, otherwise the language of the browser. */
const first = (): Language => data?.LANGUAGE ?? (navigator.language.startsWith("fr") ? "fr" : "en")

function stored(): Language {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return isLanguage(value) ? value : first()
  } catch {
    return first()
  }
}

let current = stored()
document.documentElement.lang = current
const listeners = new Set<() => void>()

export function setLanguage(language: Language) {
  current = language
  document.documentElement.lang = language
  try {
    localStorage.setItem(STORAGE_KEY, language)
  } catch {
    /* private browsing: the choice lasts until the page is closed */
  }
  listeners.forEach(listener => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
export const useI18n = (): I18n => all[useSyncExternalStore(subscribe, () => current)]
