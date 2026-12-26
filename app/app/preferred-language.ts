import { isAppLanguage, type AppLanguage } from "@/lib/i18n"

export function preferredLanguage(acceptLanguage: string | null): AppLanguage {
  const choices = (acceptLanguage ?? "")
    .split(",")
    .map((entry) => {
      const [tag, ...params] = entry.trim().toLowerCase().split(";")
      const quality = params.map((param) => /^\s*q=([\d.]+)\s*$/.exec(param)?.[1]).find(Boolean)
      return { language: tag.split("-")[0], quality: quality === undefined ? 1 : Number(quality) }
    })
    .filter((choice) => choice.quality > 0)
    .sort((first, second) => second.quality - first.quality)

  for (const { language } of choices) {
    if (isAppLanguage(language)) {
      return language
    }
  }
  return choices.length > 0 && choices[0].language !== "*" && choices[0].language !== "" ? "en" : "pt"
}
