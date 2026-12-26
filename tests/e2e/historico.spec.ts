import type { Locator } from "@playwright/test"
import { expect, test, type Gerador } from "./base"

const TEXTOS = ["https://lucas-lima.xyz", "segundo texto", "terceiro texto"]

async function preenche(gerador: Gerador) {
  for (const texto of TEXTOS) {
    await gerador.campo("inputUrl").fill(texto)
    await gerador.gerar()
  }
}

const itens = (janela: Locator) => janela.locator("ul.space-y-3 > li")
const item = (janela: Locator, texto: string) => itens(janela).filter({ hasText: texto })

test("busca, favoritos e etiquetas", async ({ gerador, page }) => {
  await preenche(gerador)
  const janela = await gerador.janela("Histórico")
  await expect(itens(janela)).toHaveCount(3)

  await page.getByLabel("Buscar no histórico").fill("segundo")
  await expect(janela.getByText("Mostrando 1 de 3")).toBeVisible()
  await page.getByLabel("Buscar no histórico").fill("nadinha")
  await expect(janela.getByText("Nada encontrado")).toBeVisible()
  await gerador.botao("Limpar filtros").click()
  await expect(itens(janela)).toHaveCount(3)

  await item(janela, "segundo texto").getByRole("button", { name: "Favoritar" }).click()
  await gerador.botao("Favoritos").click()
  await expect(janela.getByText("Mostrando 1 de 3")).toBeVisible()
  await gerador.botao("Favoritos").click()

  await item(janela, "terceiro texto").getByRole("button", { name: "Etiquetas" }).click()
  await page.getByRole("textbox", { name: "Etiquetas" }).fill("casa, evento")
  await page.getByRole("textbox", { name: "Etiquetas" }).press("Enter")
  await expect(item(janela, "terceiro texto").getByRole("button", { name: "Etiquetas", exact: true })).toBeFocused()
  await page.getByRole("button", { name: "Filtrar pela etiqueta casa" }).click()
  await expect(janela.getByText("Mostrando 1 de 3")).toBeVisible()
})

test("apaga, desfaz e usa de novo", async ({ gerador, page }) => {
  await preenche(gerador)
  const janela = await gerador.janela("Histórico")
  await page.getByRole("button", { name: /^Apagar https:\/\/lucas-lima/ }).click()
  await expect(itens(janela)).toHaveCount(2)
  await gerador.botao("Desfazer").click()
  await expect(itens(janela)).toHaveCount(3)

  await item(janela, "segundo texto").getByRole("button", { name: "Usar de novo" }).click()
  await expect(janela).toBeHidden()
  await expect(gerador.campo("inputUrl")).toHaveValue("segundo texto")
  expect((await gerador.baixar()).zxing).toBe("segundo texto")
})

test("continua depois de recarregar e limpa mantendo os favoritos", { tag: "@todos" }, async ({ gerador, page }) => {
  await preenche(gerador)
  await page.reload()
  await gerador.pronto()
  const janela = await gerador.janela("Histórico")
  await expect(itens(janela)).toHaveCount(3)

  await item(janela, "segundo texto").getByRole("button", { name: "Favoritar" }).click()
  await gerador.botao("Limpar histórico").click()
  await gerador.botao("Manter favoritos").click()
  await expect(itens(janela)).toHaveCount(1)
  await gerador.botao("Limpar histórico").click()
  await gerador.botao("Apagar tudo").click()
  await expect(janela.getByText("Nenhum QR Code ainda")).toBeVisible()
})
