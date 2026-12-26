import { useSyncExternalStore } from "react"

export interface Part<T> {
  prepare: () => Promise<T>
  peek: () => T | null
  subscribe: (listener: () => void) => () => void
}

export function createPart<T>(load: () => Promise<T>): Part<T> {
  const listeners = new Set<() => void>()
  let loaded: T | null = null
  let pending: Promise<T> | null = null

  return {
    prepare: () => {
      pending ??= load().then(
        (part) => {
          loaded = part
          listeners.forEach((listener) => listener())
          return part
        },
        (error: unknown) => {
          pending = null
          throw error
        },
      )
      return pending
    },
    peek: () => loaded,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}

export function usePart<T>(part: Part<T>): T | null {
  return useSyncExternalStore(part.subscribe, part.peek, () => null)
}
