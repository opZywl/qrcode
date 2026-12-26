export const LANGUAGES = ["pt", "en", "es"] as const

export type AppLanguage = (typeof LANGUAGES)[number]

export type TranslationValue = Record<AppLanguage, string>

export const LANGUAGE_KEY = "qrCodeLanguage"

export const LOCALE_TAGS: Record<AppLanguage, string> = {
  pt: "pt-BR",
  en: "en-US",
  es: "es-ES",
}

export function isAppLanguage(value: unknown): value is AppLanguage {
  return typeof value === "string" && (LANGUAGES as readonly string[]).includes(value)
}

export function pickLanguage(saved: string | null, browser: readonly string[]): AppLanguage {
  if (isAppLanguage(saved)) {
    return saved
  }
  const wanted = browser.map((tag) => tag.toLowerCase().split("-")[0]).filter(Boolean)
  return wanted.find(isAppLanguage) ?? (wanted.length > 0 ? "en" : "pt")
}

export function detectLanguage(): AppLanguage {
  let saved: string | null = null
  try {
    saved = window.localStorage.getItem(LANGUAGE_KEY)
  } catch {}
  return pickLanguage(saved, navigator.languages ?? [navigator.language])
}
