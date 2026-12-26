import { useSyncExternalStore } from "react"
import { createLibraryStore, type PersistResult, type QrLibrary } from "@/lib/qr/library"

const store = createLibraryStore(() => {
  try {
    return window.localStorage
  } catch {
    return null
  }
})

function subscribe(listener: () => void): () => void {
  const unsubscribe = store.subscribe(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key.startsWith("qr")) {
      store.refresh()
    }
  }
  window.addEventListener("storage", onStorage)
  return () => {
    window.removeEventListener("storage", onStorage)
    unsubscribe()
  }
}

export interface LibraryChange<T> {
  library: QrLibrary
  result: T
}

export function changeLibrary<T>(change: (current: QrLibrary) => LibraryChange<T>): { gravacao: PersistResult; result: T } {
  const results: T[] = []
  const gravacao = store.update((current) => {
    const { library, result } = change(current)
    results.push(result)
    return library
  })
  return { gravacao, result: results[0] }
}

export function useQrLibrary(): QrLibrary {
  return useSyncExternalStore(subscribe, store.getSnapshot, store.getServerSnapshot)
}
