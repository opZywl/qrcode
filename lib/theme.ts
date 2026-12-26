export type ThemeMode = "light" | "dark"

export const THEME_KEY = "theme"
export const LEGACY_THEME_KEY = "tema"
export const THEME_COLORS: Record<ThemeMode, string> = { dark: "#110f10", light: "#ffffff" }

export function isThemeMode(value: unknown): value is ThemeMode {
  return value === "light" || value === "dark"
}

export function savedTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_KEY) ?? window.localStorage.getItem(LEGACY_THEME_KEY)
    return isThemeMode(saved) ? saved : "dark"
  } catch {
    return "dark"
  }
}

export function currentTheme(): ThemeMode {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark"
}

export function applyTheme(theme: ThemeMode) {
  const root = document.documentElement
  root.classList.toggle("dark", theme === "dark")
  root.dataset.theme = theme
  root.style.colorScheme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLORS[theme])
}

export function saveTheme(theme: ThemeMode) {
  try {
    window.localStorage.setItem(THEME_KEY, theme)
    window.localStorage.removeItem(LEGACY_THEME_KEY)
  } catch {}
}
