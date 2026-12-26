import { useEffect, useSyncExternalStore } from "react"
import { loadSceneImage, peekSceneImage, subscribeSceneImages, type SceneImageState } from "@/lib/qr/loaded-image"

export function useSceneImage(href: string | undefined): SceneImageState | null {
  const state = useSyncExternalStore(
    subscribeSceneImages,
    () => (href ? peekSceneImage(href) : null),
    () => null,
  )

  useEffect(() => {
    if (href) {
      void loadSceneImage(href)
    }
  }, [href])

  return state
}
