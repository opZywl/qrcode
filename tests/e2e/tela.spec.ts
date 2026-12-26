import { expect, test } from "./base"

const LARGURAS = [320, 360, 390, 430, 768, 1024, 1280, 1440, 1920]

test("nada passa da largura da tela, e a palavra do palco fica em uma linha", async ({ gerador, page }) => {
  for (const width of LARGURAS) {
    await page.setViewportSize({ width, height: 800 })
    await gerador.abrir()
    await gerador.campo("inputUrl").fill("https://lucas-lima.xyz/projects")
    const passou = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(passou, `${width}px antes de gerar`).toBeLessThanOrEqual(0)
    await gerador.gerar()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${width}px depois de gerar`).toBeLessThanOrEqual(0)
    const linhas = await page
      .locator("p.font-display:visible")
      .first()
      .evaluate((element) => Math.round(element.getBoundingClientRect().height / parseFloat(getComputedStyle(element).fontSize)))
    expect(linhas, `${width}px`).toBe(1)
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
