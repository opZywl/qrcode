import { LEGACY_THEME_KEY, THEME_COLORS, THEME_KEY } from "@/lib/theme"

const script = `(() => {
  const root = document.documentElement;
  let theme = "dark";
  try {
    const saved = localStorage.getItem(${JSON.stringify(THEME_KEY)}) || localStorage.getItem(${JSON.stringify(LEGACY_THEME_KEY)});
    if (saved === "light") theme = "light";
  } catch (error) {}
  root.classList.toggle("dark", theme === "dark");
  root.setAttribute("data-theme", theme);
  root.style.colorScheme = theme;
  const meta = document.createElement("meta");
  meta.name = "theme-color";
  meta.content = ${JSON.stringify(THEME_COLORS)}[theme];
  document.head.appendChild(meta);
})();`

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />
}
