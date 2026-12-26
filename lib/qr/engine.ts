export interface Engine<T> {
  peek: () => T | null
  load: () => Promise<void>
  within: (limitMs: number) => Promise<T | null>
}

export function createEngine<T>(open: () => Promise<T>, retryPauseMs = 5000): Engine<T> {
  let ready: T | null = null
  let loading: Promise<void> | null = null

  const load = () => {
    loading ??= open().then(
      (engine) => {
        ready = engine
      },
      () => {
        setTimeout(() => {
          loading = null
        }, retryPauseMs)
      },
    )
    return loading
  }

  return {
    peek: () => ready,
    load,
    within: async (limitMs) => {
      if (!ready) {
        await Promise.race([load(), new Promise((resolve) => setTimeout(resolve, limitMs))])
      }
      return ready
    },
  }
}
