"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react"
import { LANGUAGE_KEY, LOCALE_TAGS, detectLanguage, type AppLanguage, type TranslationValue } from "@/lib/i18n"

interface LanguageContextValue {
  language: AppLanguage
  setLanguage: (language: AppLanguage) => void
  localeTag: string
  t: (value: TranslationValue) => string
}

const LanguageContext = createContext<LanguageContextValue | null>(null)
const listeners = new Set<() => void>()

let current: AppLanguage | null = null

function getSnapshot(): AppLanguage {
  current ??= detectLanguage()
  return current
}

function getServerSnapshot(): AppLanguage {
  return "pt"
}

function notify() {
  listeners.forEach((listener) => listener())
}

function onStorage(event: StorageEvent) {
  if (event.key === LANGUAGE_KEY || event.key === null) {
    current = null
    notify()
  }
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) {
    window.addEventListener("storage", onStorage)
  }
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) {
      window.removeEventListener("storage", onStorage)
    }
  }
}

function setLanguage(language: AppLanguage) {
  current = language
  try {
    window.localStorage.setItem(LANGUAGE_KEY, language)
  } catch {}
  notify()
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const language = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  const localeTag = LOCALE_TAGS[language]

  useEffect(() => {
    const root = document.documentElement
    root.lang = localeTag
    if (language === getSnapshot()) {
      delete root.dataset.traduzindo
    }
  }, [language, localeTag])

  const t = useCallback((value: TranslationValue) => value[language], [language])

  const contextValue = useMemo(() => ({ language, setLanguage, localeTag, t }), [language, localeTag, t])

  return <LanguageContext.Provider value={contextValue}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (!context) {
    throw new Error("useLanguage must be used within LanguageProvider")
  }
  return context
}
