import { useSyncExternalStore } from "react"

/** A choice remembered on this device. The first value is the default. */
function preference<T extends string>(key: string, values: readonly [T, ...T[]]) {
  const listeners = new Set<() => void>()
  let value = values[0]
  try {
    value = values.find(v => v === localStorage.getItem(key)) ?? value
  } catch {
    /* Storage refused: the default. */
  }
  return {
    set(next: T) {
      value = next
      try {
        localStorage.setItem(key, next)
      } catch {
        /* The choice then lasts as long as the page. */
      }
      listeners.forEach(listener => listener())
    },
    use: () =>
      useSyncExternalStore(
        listener => {
          listeners.add(listener)
          return () => void listeners.delete(listener)
        },
        () => value,
      ),
  }
}

export type TreeShape = "fan" | "circle"
export const treeShape = preference<TreeShape>("treeShape", ["fan", "circle"])
export const proofShown = preference("proof", ["hidden", "shown"])
