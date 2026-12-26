import { LANGUAGES, LANGUAGE_KEY } from "@/lib/i18n"

const HIDDEN_LIMIT_MS = 1500

export const LANGUAGE_SCRIPT = `(() => {
  const known = ${JSON.stringify(LANGUAGES)};
  let saved = null;
  try {
    saved = localStorage.getItem(${JSON.stringify(LANGUAGE_KEY)});
  } catch (error) {}
  const wanted = (navigator.languages || [navigator.language]).map((tag) => tag.toLowerCase().split("-")[0]).filter(Boolean);
  const picked = known.includes(saved) ? saved : wanted.find((tag) => known.includes(tag)) || (wanted.length > 0 ? "en" : "pt");
  if (picked === "pt") return;
  const { dataset } = document.documentElement;
  dataset.traduzindo = picked;
  setTimeout(() => delete dataset.traduzindo, ${HIDDEN_LIMIT_MS});
})();`

export function LanguageScript() {
  return <script dangerouslySetInnerHTML={{ __html: LANGUAGE_SCRIPT }} />
}
