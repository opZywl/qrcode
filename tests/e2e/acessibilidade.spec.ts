import AxeBuilder from "@axe-core/playwright"
import type { Page } from "@playwright/test"
import { expect, test } from "./base"

const REGRAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]

async function semProblemas(page: Page) {
  await page.evaluate(() => {
    const comFim = document.getAnimations().filter(({ effect }) => Number.isFinite(Number(effect?.getComputedTiming().endTime)))
    return Promise.all(comFim.map((animation) => animation.finished.catch(() => undefined)))
  })
  const { violations } = await new AxeBuilder({ page }).withTags(REGRAS).analyze()
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target.join(" ")).join(" | ")}`)).toEqual([])
}

for (const tema of ["dark", "light"] as const) {
  test(`tela inicial e resultado no tema ${tema === "dark" ? "escuro" : "claro"}`, { tag: "@todos" }, async ({ gerador, page }) => {
    await page.evaluate((value) => localStorage.setItem("theme", value), tema)
    await page.reload()
    await gerador.pronto()
    await expect(page.locator("html")).toHaveAttribute("data-theme", tema)
    await semProblemas(page)
    await gerador.campo("inputUrl").fill("https://lucas-lima.xyz")
    await gerador.gerar()
    await gerador.leitura()
    await semProblemas(page)
  })
}

test("janelas abertas", async ({ gerador, page }) => {
  await gerador.campo("inputUrl").fill("https://lucas-lima.xyz")
  await gerador.gerar()
  for (const nome of ["Escanear", "Tipos", "Histórico"] as const) {
    const janela = await gerador.janela(nome)
    await semProblemas(page)
    await page.keyboard.press("Escape")
    await expect(janela).toBeHidden()
  }
  await page.getByRole("button", { name: "Sobre o projeto e GitHub" }).click()
  await expect(page.getByRole("dialog")).toBeVisible()
  await semProblemas(page)
})

test("abas da aparência e formulários", async ({ gerador, page }) => {
  for (const aba of ["Cores", "Formato", "Logo", "Fundo", "Moldura"]) {
    await gerador.aba(aba)
    await semProblemas(page)
  }
  for (const tipo of ["wifi", "vcard", "vevent", "geo", "pix", "cupom"]) {
    await gerador.tipo(tipo)
    await expect(page.locator("form#gerador input:visible").first()).toBeVisible()
    await semProblemas(page)
  }
})
