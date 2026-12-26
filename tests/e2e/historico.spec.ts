import type { Locator, Page } from "@playwright/test"
import sharp from "sharp"
import { MESSAGES } from "../../lib/messages"
import { FAVORITE_LIMIT, STORAGE_KEYS } from "../../lib/qr/storage"
import type { EntradaQRCode } from "../../lib/qr/types"
import { Gerador, expect, test } from "./base"

const TEXTOS = ["https://lucas-lima.xyz", "segundo texto", "terceiro texto"]

async function preenche(gerador: Gerador) {
  for (const texto of TEXTOS) {
    await gerador.campo("inputUrl").fill(texto)
    await gerador.gerar()
  }
}

const itens = (janela: Locator) => janela.locator("ul.space-y-3 > li")
const item = (janela: Locator, texto: string) => itens(janela).filter({ hasText: texto })

type Guardado = Partial<EntradaQRCode> & { logoRef?: string }

const guardados = (page: Page): Promise<Guardado[]> =>
  page.evaluate((chave) => JSON.parse(localStorage.getItem(chave) ?? "[]"), STORAGE_KEYS.history)

async function reuniao(gerador: Gerador, titulo: string, numero: string) {
  await gerador.tipo("zoom")
  await gerador.campo("zoomTitulo").fill(titulo)
  await gerador.campo("zoomUrl").fill(`https://zoom.us/j/${numero}`)
  await gerador.gerar()
}

async function outroFormato(gerador: Gerador) {
  await gerador.aba("Formato")
  await gerador.page.locator('#visual-opcoes [role="tabpanel"]:not([hidden]) button[aria-pressed="false"]').first().click()
}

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

test("o título do próximo código não muda o que já estava guardado", async ({ gerador, page }) => {
  await reuniao(gerador, "Aula de violão", "1111111111")
  let janela = await gerador.janela("Histórico")
  await janela.getByRole("button", { name: "Favoritar", exact: true }).click()
  await page.keyboard.press("Escape")

  await gerador.campo("zoomTitulo").fill("Reunião do condomínio")
  await gerador.campo("zoomId").fill("222 222 2222")
  await expect(gerador.botao("Atualizar no histórico")).toBeVisible()
  await gerador.campo("zoomUrl").fill("https://zoom.us/j/2222222222")
  await gerador.gerar()
  await expect(gerador.botao("Atualizar no histórico")).toHaveCount(0)
  expect((await guardados(page)).map(({ zoomTitulo, zoomId, favorite }) => [zoomTitulo, zoomId, favorite])).toEqual([
    ["Reunião do condomínio", "222 222 2222", false],
    ["Aula de violão", "", true],
  ])

  await gerador.campo("zoomTitulo").fill("Reunião de janeiro")
  await gerador.botao("Atualizar no histórico").click()
  await expect(gerador.aviso("Histórico atualizado")).toBeVisible()
  await expect(gerador.botao("Baixar PNG")).toBeFocused()
  janela = await gerador.janela("Histórico")
  await expect(itens(janela)).toHaveCount(2)
  await expect(item(janela, "Reunião de janeiro")).toHaveCount(1)
})

test("se o navegador não deixa salvar, atualizar o histórico avisa em vez de dizer que deu certo", async ({ gerador, page }) => {
  await reuniao(gerador, "Aula de violão", "1111111111")
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("cheio", "QuotaExceededError")
    }
  })
  for (const titulo of ["Reunião de janeiro", "Reunião de fevereiro"]) {
    await gerador.campo("zoomTitulo").fill(titulo)
    await gerador.botao("Atualizar no histórico").click()
    await expect(gerador.aviso(MESSAGES.storageFailed.pt)).toBeVisible()
    await expect(gerador.page.getByText("Histórico atualizado")).toHaveCount(0)
    await expect(gerador.botao("Atualizar no histórico")).toHaveCount(0)
  }
})

test("recarregar uma aba parada não desfaz o que outra aba guardou", async ({ context, gerador, page }) => {
  await reuniao(gerador, "Aula de violão", "1111111111")
  const outra = new Gerador(await context.newPage())
  await outra.abrir()
  const janela = await outra.janela("Histórico")
  await janela.getByRole("button", { name: "Usar de novo" }).click()
  await outra.campo("zoomTitulo").fill("Aula de violão, turma B")
  await outra.botao("Atualizar no histórico").click()
  await outroFormato(outra)
  await expect.poll(async () => (await guardados(outra.page))[0].formatoPontos).not.toBe("rounded")
  const antes = await guardados(outra.page)
  await page.reload()
  await gerador.pronto()
  expect(await guardados(outra.page)).toEqual(antes)
  expect(antes).toMatchObject([{ zoomTitulo: "Aula de violão, turma B" }])
})

test("código de uma versão antiga, que hoje seria recusado, ainda guarda o visual", async ({ gerador, page }) => {
  const antigo = { id: "antigo", tipoConteudo: "whatsapp", inputOriginal: "351912345678", whatsappPara: "351912345678", valorQR: "https://wa.me/351912345678", formatoPontos: "rounded", timestamp: 1_790_000_000_000 }
  await page.evaluate(([chave, itens]) => localStorage.setItem(chave, itens), [STORAGE_KEYS.history, JSON.stringify([antigo])] as const)
  await page.reload()
  await gerador.pronto()
  const janela = await gerador.janela("Histórico")
  await janela.getByRole("button", { name: "Usar de novo" }).click()
  await outroFormato(gerador)
  await expect.poll(async () => (await guardados(page))[0].formatoPontos).not.toBe("rounded")
})

async function ruido(lado: number): Promise<Buffer> {
  return sharp({ create: { width: lado, height: lado, channels: 3, background: "#808080", noise: { type: "gaussian", mean: 128, sigma: 90 } } })
    .png()
    .toBuffer()
}

const comLogo = async (page: Page) => (await guardados(page)).map(({ logoRef }) => !!logoRef)

async function geraSemEspacoParaOLogo(gerador: Gerador, page: Page) {
  const imagens: Record<string, string> = {}
  const itemCom = async (nome: string, lado: number, favorite: boolean, ordem: number) => {
    imagens[`logo ${nome}`] = `data:image/png;base64,${(await ruido(lado)).toString("base64")}`
    return { id: nome, tipoConteudo: "url", inputOriginal: nome, inputUrl: nome, valorQR: nome, favorite, habilitarCustomizacaoLogo: true, logoRef: `logo ${nome}`, timestamp: 1_790_000_000_000 - ordem }
  }
  const itensGuardados = await Promise.all([
    ...[0, 1, 2, 3].map((numero) => itemCom(`favorito ${numero}`, 560 - numero, true, numero)),
    ...[0, 1].map((numero) => itemCom(`comum ${numero}`, 60 + numero, false, 10 + numero)),
  ])
  const modelo = { id: "azul", name: "Modelo azul", corFrente: "#0000aa", corFundo: "#ffffff", createdAt: 1, updatedAt: 1 }
  await page.evaluate(
    (dados) => dados.forEach(([chave, valor]) => localStorage.setItem(chave, valor)),
    [
      [STORAGE_KEYS.images, JSON.stringify(imagens)],
      [STORAGE_KEYS.history, JSON.stringify(itensGuardados)],
      [STORAGE_KEYS.templates, JSON.stringify([modelo])],
    ],
  )
  await page.reload()
  await gerador.pronto()
  await gerador.campo("inputUrl").fill("código novo")
  await gerador.aba("Logo")
  await page.locator("#visual-logo-arquivo").setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: await ruido(512) })
  await expect(gerador.botao("Tirar o logo")).toBeVisible()
  await gerador.gerar()
  await expect(gerador.aviso("Este item foi guardado sem o logo ou a foto.")).toBeVisible()
  expect(await comLogo(page)).toEqual([false, true, true, true, true, true, true])
}

test("logo que não coube é guardado quando a pessoa abre espaço", async ({ gerador, page }) => {
  await geraSemEspacoParaOLogo(gerador, page)
  const antes = await guardados(page)
  let janela = await gerador.janela("Histórico")
  await gerador.botao(/^Apagar favorito 0/).click()
  await expect(itens(janela)).toHaveCount(6)
  await page.waitForTimeout(1_500)
  await gerador.botao("Desfazer").click()
  await expect(itens(janela)).toHaveCount(7)
  expect(await guardados(page)).toEqual(antes)
  await page.keyboard.press("Escape")

  janela = await gerador.janela("Histórico")
  await gerador.botao(/^Apagar favorito 0/).click()
  await gerador.botao(/^Apagar favorito 1/).click()
  await expect(itens(janela)).toHaveCount(5)
  await page.keyboard.press("Escape")
  await expect.poll(() => comLogo(page)).toEqual([true, true, true, true, true])
})

test("logo que não coube entra no próprio favorito, e só depois do Desfazer", async ({ gerador, page }) => {
  await geraSemEspacoParaOLogo(gerador, page)
  const janela = await gerador.janela("Histórico")
  await item(janela, "código novo").getByRole("button", { name: "Favoritar", exact: true }).click()
  await page.keyboard.press("Escape")
  const antes = await guardados(page)

  await gerador.aba("Visuais")
  await gerador.botao("Apagar Modelo azul").click()
  await page.waitForTimeout(1_500)
  await gerador.botao("Desfazer").click()
  await expect(gerador.botao("Apagar Modelo azul")).toBeVisible()
  expect(await guardados(page)).toEqual(antes)

  await gerador.janela("Histórico")
  await gerador.botao(/^Apagar favorito 0/).click()
  await gerador.botao(/^Apagar favorito 1/).click()
  await page.keyboard.press("Escape")
  await expect.poll(() => comLogo(page)).toEqual([true, true, true, true, true])
  expect((await guardados(page)).filter(({ valorQR }) => valorQR === "código novo")).toMatchObject([{ id: antes[0].id, favorite: true }])
})

test("trocar de aplicativo no meio da digitação não perde a anotação", { tag: "@todos" }, async ({ gerador, page }) => {
  const mostrar = (estado: "hidden" | "visible") =>
    page.evaluate((visibilityState) => {
      Object.defineProperty(document, "visibilityState", { configurable: true, value: visibilityState })
      document.dispatchEvent(new Event("visibilitychange"))
    }, estado)
  await reuniao(gerador, "", "1111111111")
  await gerador.campo("zoomTitulo").pressSequentially("Reunião")
  await mostrar("hidden")
  await expect.poll(async () => (await guardados(page))[0].zoomTitulo).toBe("Reunião")

  await mostrar("visible")
  await gerador.campo("zoomTitulo").pressSequentially(" de janeiro")
  await expect(gerador.botao("Atualizar no histórico")).toHaveCount(0)
  await gerador.campo("zoomSenha").focus()
  await expect.poll(async () => (await guardados(page))[0].zoomTitulo).toBe("Reunião de janeiro")
  await gerador.campo("zoomTitulo").fill("Outra reunião")
  await expect(gerador.botao("Atualizar no histórico")).toBeVisible()
})

test("o acento do Pix corrigido depois de gerar pode ir para o histórico", async ({ gerador, page }) => {
  await gerador.tipo("pix")
  await gerador.campo("pixChave").fill("contato@lucas-lima.dev")
  await gerador.campo("pixNome").fill("Joao")
  await gerador.campo("pixCidade").fill("Belem")
  await gerador.gerar()
  await gerador.campo("pixNome").fill("João")
  await gerador.campo("pixCidade").fill("Belém")
  await gerador.botao("Atualizar no histórico").click()
  await expect(gerador.aviso("Histórico atualizado")).toBeVisible()
  await expect(gerador.botao("Atualizar no histórico")).toHaveCount(0)
  expect(await guardados(page)).toMatchObject([{ pixNome: "João", pixCidade: "Belém" }])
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
