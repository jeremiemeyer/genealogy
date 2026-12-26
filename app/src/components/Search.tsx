import { Autocomplete } from "@base-ui/react/autocomplete"
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { eventsAt, kinship, lifeYears, PLACE_NAMES, fullName, PERSONS, person, withoutAccents } from "../data"
import { useI18n, type I18n } from "../i18n"
import { MOBILE, useMedia } from "../lib/media"
import { useOnlineTreesHidden } from "../lib/onlineTrees"
import { openSelection, type Selection } from "../lib/route"
import { Avatar } from "./Avatar"
import { CloseIcon, PinIcon, SearchIcon } from "./icons"
import * as ScrollArea from "./ScrollArea"
import s from "./Search.module.css"

const SHORTCUT = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K"

type Result = {
  key: string
  title: string
  detail: string
  selection: Selection
}
type Group = {
  name: string
  items: Result[]
}

const buildGroups = ({ t, count }: I18n): Group[] => [
  {
    name: t.people,
    items: PERSONS.map(number => ({
      key: `person-${number}`,
      title: fullName(person(number)!),
      detail: `${kinship(t, number)} · ${lifeYears(t, number)}`,
      selection: { type: "person", number },
    })),
  },
  {
    name: t.views.places,
    items: PLACE_NAMES.map(name => {
      const n = eventsAt(name).length
      return {
        key: `place-${name}`,
        title: name,
        detail: n ? count(n, t.eventCount) : t.mentionedPlace,
        selection: { type: "place", name },
      }
    }),
  },
]

/** Every typed word must be there, in any order and regardless of accents. */
const matches = (item: Result, query: string) => {
  const title = withoutAccents(item.title)
  return withoutAccents(query)
    .split(/\s+/)
    .every(word => title.includes(word))
}

export function Search() {
  const mobile = useMedia(MOBILE)
  const i18n = useI18n()
  const { t } = i18n
  const onlineTreesHidden = useOnlineTreesHidden()
  // oxlint-disable-next-line react-hooks/exhaustive-deps -- the whole tree is swapped when the online trees come or go
  const groups = useMemo(() => buildGroups(i18n), [i18n, onlineTreesHidden])
  const [text, setText] = useState("")
  const field = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      const palette = e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)
      const slash = e.key === "/" && !e.metaKey && !e.ctrlKey && !(e.target as HTMLElement).matches("input, textarea")
      if (!palette && !slash) {
        return
      }
      e.preventDefault()
      field.current?.focus()
    }
    addEventListener("keydown", shortcut)
    return () => removeEventListener("keydown", shortcut)
  }, [])

  return (
    <Autocomplete.Root
      items={groups}
      value={text}
      onValueChange={(value, { reason }) => setText(reason === "item-press" ? "" : value)}
      itemToStringValue={(r: Result) => r.title}
      filter={matches}
      autoHighlight
      openOnInputClick
    >
      <Autocomplete.InputGroup className={s.group}>
        <SearchIcon />
        <Autocomplete.Input
          ref={field}
          className={s.field}
          placeholder={mobile ? t.searchShort : t.searchLong}
          aria-label={t.searchLabel}
          enterKeyHint="search"
          autoCorrect="off"
          spellCheck={false}
        />
        <kbd className={s.hint} aria-hidden="true">
          {SHORTCUT}
        </kbd>
        <Autocomplete.Clear className={s.clear} aria-label={t.clearSearch}>
          <CloseIcon />
        </Autocomplete.Clear>
      </Autocomplete.InputGroup>
      <Autocomplete.Portal>
        <Autocomplete.Positioner className={s.position} align="end" sideOffset={8} collisionPadding={16}>
          <Autocomplete.Popup className={s.list}>
            <Autocomplete.Empty>
              <p className={s.empty}>{t.noResult}</p>
            </Autocomplete.Empty>
            <ScrollArea.Root>
              {/* The arrow keys already move through the results: no extra Tab stop. */}
              <ScrollArea.Viewport className={s.viewport} tabIndex={-1}>
                <Autocomplete.List className={s.results}>
                  {(group: Group) => (
                    <Autocomplete.Group key={group.name} items={group.items}>
                      <Autocomplete.GroupLabel className={s.groupLabel}>{group.name}</Autocomplete.GroupLabel>
                      <Autocomplete.Collection>
                        {(r: Result) => (
                          <Autocomplete.Item
                            key={r.key}
                            value={r}
                            className={s.item}
                            onClick={() => {
                              field.current?.blur()
                              openSelection(r.selection)
                            }}
                          >
                            {r.selection.type === "person" ? (
                              <Avatar number={r.selection.number} size={34} />
                            ) : (
                              <span className={s.place}>
                                <PinIcon />
                              </span>
                            )}
                            <span className={s.texts}>
                              <Title>{r.title}</Title>
                              <Detail>{r.detail}</Detail>
                            </span>
                          </Autocomplete.Item>
                        )}
                      </Autocomplete.Collection>
                    </Autocomplete.Group>
                  )}
                </Autocomplete.List>
              </ScrollArea.Viewport>
              <ScrollArea.Bar />
            </ScrollArea.Root>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  )
}
function Title({ children }: { children: ReactNode }) {
  return <span className={s.title}>{children}</span>
}
function Detail({ children }: { children: ReactNode }) {
  return <span className="muted">{children}</span>
}
