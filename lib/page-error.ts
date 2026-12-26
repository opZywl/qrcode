import { useSyncExternalStore } from "react"
import { detectLanguage, type AppLanguage } from "@/lib/i18n"
import { savedTheme, type ThemeMode } from "@/lib/theme"

export const HOME_PATH = "/"

export function isLoadFailure(error: { name?: string; message?: string }): boolean {
  return (
    error.name === "ChunkLoadError" ||
    /loading (css )?chunk|failed to load chunk|dynamically imported module|importing a module script/i.test(error.message ?? "")
  )
}

function subscribe(): () => void {
  return () => undefined
}

export function usePageLanguage(): AppLanguage {
  return useSyncExternalStore(subscribe, detectLanguage, () => "pt" as const)
}

export function useSavedTheme(): ThemeMode {
  return useSyncExternalStore(subscribe, savedTheme, () => "dark" as const)
}
