import { Toggle } from "@base-ui/react/toggle"
import { ToggleGroup } from "@base-ui/react/toggle-group"
import { LANGUAGES, setLanguage, useI18n, type Language } from "../i18n"
import s from "./LanguageSwitch.module.css"

const NAMES: Record<Language, string> = { en: "English", fr: "Français" }

export function LanguageSwitch() {
  const { language, t } = useI18n()
  return (
    <ToggleGroup
      value={[language]}
      onValueChange={([next]) => next && setLanguage(next as Language)}
      aria-label={t.language}
      className={s.group}
    >
      {LANGUAGES.map(l => (
        <Toggle key={l} value={l} lang={l} aria-label={NAMES[l]} className={s.language}>
          {l.toUpperCase()}
        </Toggle>
      ))}
    </ToggleGroup>
  )
}
