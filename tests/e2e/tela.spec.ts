import type { Page } from "@playwright/test"
import { DEFAULT_VISIBLE_TYPES } from "../../lib/qr/types"
import { expect, test } from "./base"

const LARGURAS = [320, 360, 390, 430, 768, 1024, 1280, 1440, 1920]
const SEM_CORTE = "html, body { overflow-x: visible !important }"

const sobra = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

test("nada passa da largura da tela, e a palavra do palco fica em uma linha", async ({ gerador, page }) => {
  for (const width of LARGURAS) {
    await page.setViewportSize({ width, height: 800 })
    await gerador.abrir()
    await page.addStyleTag({ content: SEM_CORTE })
    await gerador.campo("inputUrl").fill("https://lucas-lima.xyz/projects")
    expect(await sobra(page), `${width}px antes de gerar`).toBeLessThanOrEqual(0)
    await gerador.gerar()
    expect(await sobra(page), `${width}px depois de gerar`).toBeLessThanOrEqual(0)
    const linhas = await page
      .locator("p.font-display:visible")
      .first()
      .evaluate((element) => Math.round(element.getBoundingClientRect().height / parseFloat(getComputedStyle(element).fontSize)))
    expect(linhas, `${width}px`).toBe(1)
  }
})

test("todos os formulários cabem em um celular pequeno", async ({ gerador, page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.addStyleTag({ content: SEM_CORTE })
  for (const tipo of DEFAULT_VISIBLE_TYPES) {
    await gerador.tipo(tipo)
    await expect(page.locator(`input[name="tipo"][value="${tipo}"]`)).toBeChecked()
    expect(await sobra(page), tipo).toBeLessThanOrEqual(0)
  }
})

test("na aba Formato, o tamanho e os nomes aparecem inteiros nos três idiomas", async ({ browser, baseURL }) => {
  for (const locale of ["pt-BR", "en-US", "es-ES"]) {
    const contexto = await browser.newContext({ baseURL, locale })
    const pagina = await contexto.newPage()
    await pagina.setViewportSize({ width: 480, height: 900 })
    await pagina.goto("/")
    await pagina.locator("html[data-pronto]").waitFor()
    await pagina.locator('[aria-controls="visual-opcoes"]').click()
    for (const width of [480, 600, 767, 1024, 1280, 1366, 1440, 1920]) {
      await pagina.setViewportSize({ width, height: 900 })
      await pagina.locator("#visual-opcoes [role=tab]").nth(2).click()
      const cortados = await pagina.locator("#visual-opcoes [role=tabpanel]:not([hidden])").evaluate((painel) => {
        const nomes = [...painel.querySelectorAll<HTMLElement>("button[aria-pressed] > span:last-child, input, [role=combobox] > span")]
        return nomes
          .filter((nome) => nome.scrollWidth > nome.clientWidth || nome.scrollHeight >= nome.clientHeight * 1.5)
          .map((nome) => nome.textContent || nome.id)
      })
      expect(cortados, `${locale} ${width}px`).toEqual([])
      const folga = await pagina.locator("#visual-tamanho + span").evaluate((unidade) => {
        const margem = document.querySelector('label[for="visual-margem"]')
        return (margem?.getBoundingClientRect().left ?? 0) - unidade.getBoundingClientRect().right
      })
      expect(folga, `${locale} ${width}px`).toBeGreaterThanOrEqual(8)
    }
    await contexto.close()
  }
})

test("no celular, o resultado aparece logo depois de gerar", { tag: "@todos" }, async ({ gerador }, { project }) => {
  test.skip(!project.use.isMobile, "só no celular")
  await gerador.campo("inputUrl").fill("https://lucas-lima.xyz")
  await gerador.gerar()
  await expect(gerador.page.getByRole("img", { name: "QR Code gerado" }).first()).toBeInViewport({ ratio: 0.9 })
})

test("o rodapé tem só o autor", async ({ gerador }) => {
  await expect(gerador.page.locator("footer")).toHaveText("Feito por Lucas Lima")
})
