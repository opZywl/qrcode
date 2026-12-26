import type { Page } from "@playwright/test"
import { expect, test } from "./base"

const CODIGO = "**/_next/static/**/*.js*"
const INVISIVEL = "rgba(0, 0, 0, 0)"

const letra = (page: Page, seletor: string) => page.locator(seletor).first().evaluate((elemento) => getComputedStyle(elemento).webkitTextFillColor)

test.use({ locale: "en-US" })

test("o título da aba acompanha o idioma", { tag: "@todos" }, async ({ gerador, page }) => {
  await expect(page).toHaveTitle("QR Code Generator ¥$")
  await gerador.botao(/^EN,/).click()
  await page.getByRole("menuitemradio", { name: "Español" }).click()
  await expect(page).toHaveTitle("Generador QR ¥$")
})

test("em inglês, o português não aparece enquanto o código da página chega", { tag: "@todos" }, async ({ page }) => {
  let soltar = () => {}
  const espera = new Promise<void>((resolve) => {
    soltar = resolve
  })
  await page.route(CODIGO, async (route) => {
    await espera
    await route.continue()
  })
  await page.goto("/", { waitUntil: "commit" })
  await page.locator("#campo-inputUrl").fill("https://lucas-lima.xyz")
  expect(await letra(page, "h1")).toBe(INVISIVEL)
  expect(await letra(page, 'button[type="submit"]')).toBe(INVISIVEL)
  expect(await letra(page, "#campo-inputUrl")).not.toBe(INVISIVEL)
  soltar()
  await expect(page.getByRole("heading", { name: "QR Code Generator" })).toBeVisible()
  expect(await letra(page, "h1")).not.toBe(INVISIVEL)
  await page.unrouteAll({ behavior: "ignoreErrors" })
})

test("se o código da página não chegar, o texto aparece mesmo assim", async ({ page }) => {
  await page.route(CODIGO, (route) => route.abort())
  await page.goto("/", { waitUntil: "commit" })
  await page.locator("h1").waitFor()
  await expect.poll(() => letra(page, "h1")).not.toBe(INVISIVEL)
})
