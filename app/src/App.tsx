import { Tabs } from "@base-ui/react/tabs"
import { lazy, Suspense, useEffect, useState } from "react"
import { LanguageSwitch } from "./components/LanguageSwitch"
import * as Navigation from "./components/Navigation"
import * as Pill from "./components/Pill"
import { Search } from "./components/Search"
import * as Sheet from "./components/Sheet"
import * as Tip from "./components/Tip"
import { MOBILE, useMedia } from "./lib/media"
import { fullName, person } from "./data"
import { useI18n } from "./i18n"
import { closeSelection, goTo, useRoute, VIEWS, type Selection, type View } from "./lib/route"
import { DocumentsView } from "./views/DocumentsView"
import { PersonSheet, PlaceSheet } from "./views/sheets"
import { StatsView } from "./views/StatsView"
import { TimelineView } from "./views/TimelineView"
import { TodoView } from "./views/TodoView"
import { TreeView } from "./views/TreeView"
import s from "./App.module.css"

const PlacesView = lazy(() => import("./views/PlacesView").then(m => ({ default: m.PlacesView })))
const loadViewer = () => import("./views/OpenDocument")
const DocumentLayer = lazy(() => loadViewer().then(m => ({ default: m.OpenDocument })))

export function App() {
  const { view, center, selection, document: openedDocument } = useRoute()
  const { t } = useI18n()
  const family = t.family(person(1)!.lastName)
  /** On a phone the header also holds the controls of the view: the language goes to « Affichage ». */
  const mobile = useMedia(MOBILE)
  const narrow = useMedia("(max-width: 389px)")

  useEffect(() => {
    document.title = selection
      ? `${selection.type === "person" ? fullName(person(selection.number)!) : selection.name} · ${family}`
      : family
  }, [selection, family])

  return (
    <Tip.Provider delay={450}>
      <header className={s.header}>
        <div className={s.start}>
          <Pill.Root className={s.title}>
            <span className={s.family}>{narrow ? person(1)!.lastName : family}</span>
          </Pill.Root>
          {!mobile && <LanguageSwitch />}
        </div>
        <Search />
      </header>

      <Tabs.Root value={view} onValueChange={(v: View) => goTo(v)} render={<main className={s.views} />}>
        <Navigation.Bar>
          {VIEWS.map(v => (
            <Navigation.Tab key={v} view={v}>
              {t.views[v]}
            </Navigation.Tab>
          ))}
        </Navigation.Bar>
        {/* keepMounted: the zoom of the tree survives a detour through another view. */}
        <Navigation.Panel view="tree" keepMounted tabIndex={-1}>
          <TreeView center={center} selected={selection?.type === "person" ? selection.number : null} />
        </Navigation.Panel>
        <Navigation.ScrollPanel view="documents">
          <DocumentsView />
        </Navigation.ScrollPanel>
        <Navigation.ScrollPanel view="timeline">
          <TimelineView />
        </Navigation.ScrollPanel>
        <Navigation.Panel view="places" tabIndex={-1}>
          <Suspense>
            <PlacesView selected={selection?.type === "place" ? selection.name : null} />
          </Suspense>
        </Navigation.Panel>
        <Navigation.ScrollPanel view="stats">
          <StatsView />
        </Navigation.ScrollPanel>
        <Navigation.ScrollPanel view="todo">
          <TodoView />
        </Navigation.ScrollPanel>
      </Tabs.Root>

      <OpenSheet selection={selection} view={view} center={center} />
      <OpenDocument id={openedDocument} />
    </Tip.Provider>
  )
}

/** Keeps the last subject on screen during the closing animation. */
function useLast<T>(value: T | null): T | null {
  const [last, setLast] = useState(value)
  if (value !== null && value !== last) {
    setLast(value)
  }
  return value ?? last
}

function OpenSheet({ selection, view, center }: { selection: Selection | null; view: View; center: number }) {
  const subject = useLast(selection)
  return (
    <Sheet.Root open={selection !== null} onClose={closeSelection} subject={JSON.stringify(subject)}>
      {subject?.type === "person" && person(subject.number) && (
        <PersonSheet key={subject.number} number={subject.number} view={view} center={center} />
      )}
      {subject?.type === "place" && <PlaceSheet name={subject.name} view={view} />}
    </Sheet.Root>
  )
}

/** Nothing of the viewer is downloaded before a document is opened; it is fetched ahead once thumbnails are on screen. */
function OpenDocument({ id }: { id: string | null }) {
  const subject = useLast(id)
  useEffect(() => {
    const ahead = () => document.querySelector("[data-document-thumb]") && void loadViewer()
    const timer = setTimeout(ahead, 1200)
    addEventListener("hashchange", ahead)
    return () => {
      clearTimeout(timer)
      removeEventListener("hashchange", ahead)
    }
  }, [])
  if (subject === null) {
    return null
  }
  return (
    <Suspense>
      <DocumentLayer id={id} last={subject} />
    </Suspense>
  )
}
