import { useSyncExternalStore } from "react"
import { load } from "../data"

const STORAGE_KEY = "onlineTrees"
const listeners = new Set<() => void>()

function stored() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "hidden"
  } catch {
    return false
  }
}

let hidden = stored()
load(!hidden)

/** Shows or hides everything that rests only on online trees, at once and everywhere. */
export function showOnlineTrees(show: boolean) {
  hidden = !show
  load(show)
  try {
    localStorage.setItem(STORAGE_KEY, hidden ? "hidden" : "shown")
  } catch {
    /* The choice then lasts as long as the page. */
  }
  listeners.forEach(listener => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
export const useOnlineTreesHidden = () => useSyncExternalStore(subscribe, () => hidden)
