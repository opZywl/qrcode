import type { Locator } from "@playwright/test"
import { FAVORITE_LIMIT } from "../../lib/qr/storage"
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

test("o que é escrito depois de gerar também fica guardado", { tag: "@todos" }, async ({ gerador, page }) => {
  await gerador.tipo("whatsappGroup")
  await gerador.campo("whatsappGroupLink").fill("https://chat.whatsapp.com/AbCdEfGhIjKlMnOpQrStUv")
  await gerador.gerar()
  await gerador.campo("whatsappGroupMensagem").fill("Chegue cedo")
  await page.reload()
  await gerador.pronto()
  const janela = await gerador.janela("Histórico")
  await expect(itens(janela)).toHaveCount(1)
  await janela.getByRole("button", { name: "Usar de novo" }).click()
  await expect(gerador.campo("whatsappGroupMensagem")).toHaveValue("Chegue cedo")
})

test("desfazer com os favoritos cheios não tira nenhum outro", async ({ gerador, page }) => {
  await page.evaluate((total) => {
    const itens = Array.from({ length: total + 1 }, (_, index) => ({
      id: `item-${index}`,
      tipoConteudo: "url",
      inputOriginal: `item ${index}`,
      inputUrl: `item ${index}`,
      valorQR: `item ${index}`,
      favorite: index < total,
      tags: [],
      timestamp: 1_790_000_000_000 - index,
    }))
    localStorage.setItem("qrCodeHistorico", JSON.stringify(itens))
  }, FAVORITE_LIMIT)
  await page.reload()
  await gerador.pronto()
  const janela = await gerador.janela("Histórico")
  await expect(itens(janela)).toHaveCount(FAVORITE_LIMIT + 1)
  await gerador.botao(/^Apagar item 0/).click()
  await janela.getByRole("button", { name: "Favoritar", exact: true, pressed: false }).click()
  await gerador.botao("Desfazer").click()
  await expect(itens(janela)).toHaveCount(FAVORITE_LIMIT + 1)
  await expect(gerador.aviso(`O item voltou sem a estrela, porque você já tem ${FAVORITE_LIMIT} favoritos.`)).toBeVisible()
})

test("continua depois de recarregar e limpa mantendo os favoritos", { tag: "@todos" }, async ({ gerador, page }) => {
  await preenche(gerador)
  await page.reload()
  await gerador.pronto()
  const janela = await gerador.janela("Histórico")
  await expect(itens(janela)).toHaveCount(3)

  await item(janela, "segundo texto").getByRole("button", { name: "Favoritar" }).click()
  await gerador.botao("Limpar histórico").click()
  const fundo = (nome: string) => gerador.botao(nome).evaluate((botao) => getComputedStyle(botao).backgroundColor)
  expect(await fundo("Manter favoritos")).toBe(await fundo("Cancelar"))
  expect(await fundo("Manter favoritos")).not.toBe(await fundo("Apagar tudo"))
  await gerador.botao("Manter favoritos").click()
  await expect(itens(janela)).toHaveCount(1)
  await gerador.botao("Limpar histórico").click()
  await gerador.botao("Apagar tudo").click()
  await expect(janela.getByText("Nenhum QR Code ainda")).toBeVisible()
})
