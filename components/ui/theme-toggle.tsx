"use client"

import { useSyncExternalStore } from "react"
import { useLanguage } from "@/components/language-provider"
import { Button } from "@/components/ui/button"
import { LEGACY_THEME_KEY, THEME_KEY, applyTheme, currentTheme, saveTheme, savedTheme } from "@/lib/theme"

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] })
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_KEY || event.key === LEGACY_THEME_KEY || event.key === null) {
      applyTheme(savedTheme())
    }
  }
  window.addEventListener("storage", onStorage)
  return () => {
    observer.disconnect()
    window.removeEventListener("storage", onStorage)
  }
}

function toggleTheme() {
  const next = currentTheme() === "dark" ? "light" : "dark"
  saveTheme(next)
  if (typeof document.startViewTransition !== "function" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    applyTheme(next)
    return
  }
  document.startViewTransition(() => applyTheme(next))
}

export function ThemeToggle({ className }: { className?: string }) {
  const { t } = useLanguage()
  const theme = useSyncExternalStore(subscribe, currentTheme, () => "dark" as const)
  const label =
    theme === "dark"
      ? t({ pt: "Mudar para o tema claro", en: "Switch to the light theme", es: "Cambiar al tema claro" })
      : t({ pt: "Mudar para o tema escuro", en: "Switch to the dark theme", es: "Cambiar al tema oscuro" })

  return (
    <Button type="button" size="icon" className={className} aria-label={label} title={label} onClick={toggleTheme}>
      <span aria-hidden lang="ja" className="hidden text-base leading-none font-bold dark:block">
        夜
      </span>
      <span aria-hidden lang="ja" className="text-base leading-none font-bold dark:hidden">
        朝
      </span>
    </Button>
  )
}
