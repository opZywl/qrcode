import { runInNewContext } from "node:vm"
import { describe, expect, it } from "vitest"
import { LANGUAGE_SCRIPT } from "@/components/language-script"
import { pickLanguage } from "@/lib/i18n"

function abrir(languages: readonly string[], getItem: () => string | null) {
  const dataset: Record<string, string> = {}
  const timers: { action: () => void; ms: number }[] = []
  runInNewContext(LANGUAGE_SCRIPT, {
    localStorage: { getItem },
    navigator: { languages },
    document: { documentElement: { dataset } },
    setTimeout: (action: () => void, ms: number) => timers.push({ action, ms }),
  })
  return { dataset, timers }
}

describe("texto escondido até a troca de idioma", () => {
  it("escolhe o mesmo idioma que a página", () => {
    for (const saved of [null, "", "pt", "en", "es", "xx"]) {
      for (const languages of [["pt-BR"], ["PT-pt", "en"], ["en-US", "pt"], ["es-MX"], ["fr-FR", "es"], ["de"], [""], []]) {
        const { dataset } = abrir(languages, () => saved)
        expect(dataset.traduzindo ?? "pt", `${saved} ${languages.join()}`).toBe(pickLanguage(saved, languages))
      }
    }
  })

  it("aparece sozinho se o resto da página não chegar", () => {
    const { dataset, timers } = abrir(["en-US"], () => null)
    expect(dataset.traduzindo).toBe("en")
    timers.forEach(({ action }) => action())
    expect(dataset.traduzindo).toBeUndefined()
  })

  it("em internet lenta, não passa de um segundo e meio escondido", () => {
    expect(abrir(["en-US"], () => null).timers.map(({ ms }) => ms <= 1500)).toEqual([true])
  })

  it("funciona com o armazenamento bloqueado", () => {
    const { dataset } = abrir(["es-ES"], () => {
      throw new Error("bloqueado")
    })
    expect(dataset.traduzindo).toBe("es")
  })
})
