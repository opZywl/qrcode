import sharp from "sharp"
import { expect, test } from "./base"

const LINK = "https://lucas-lima.xyz"

const LOGO = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" rx="40" fill="#7e22ce"/><circle cx="100" cy="100" r="54" fill="#fff"/></svg>',
)

test.beforeEach(async ({ gerador }) => {
  await gerador.campo("inputUrl").fill(LINK)
  await gerador.gerar()
})

test("todos os visuais prontos passam nos dois leitores", async ({ gerador, page }) => {
  const visuais = page.locator("#visual-opcoes [role=tabpanel] .grid-cols-4 button")
  const total = await visuais.count()
  expect(total).toBeGreaterThanOrEqual(8)
  for (let index = 0; index < total; index++) {
    await visuais.nth(index).click()
    await gerador.leitura()
    expect(await gerador.baixar()).toMatchObject({ zxing: LINK, jsqr: LINK, largura: 1024 })
  }
})

test("todas as molduras passam nos dois leitores", async ({ gerador, page }) => {
  await gerador.aba("Moldura")
  const molduras = page.locator("#visual-opcoes [role=tabpanel] .grid-cols-3 button")
  const total = await molduras.count()
  expect(total).toBeGreaterThanOrEqual(3)
  for (let index = 0; index < total; index++) {
    await molduras.nth(index).click()
    await gerador.leitura()
    expect(await gerador.baixar()).toMatchObject({ zxing: LINK, jsqr: LINK })
  }
})

test("formatos, tamanho e volta ao padrão", async ({ gerador, page }) => {
  await gerador.aba("Formato")
  for (let index = 0; index < 3; index++) {
    await page.locator("section[aria-labelledby=visual-pontos] button").nth(index).click()
    await page.locator("section[aria-labelledby=visual-cantos] button").nth(2 - index).click()
    await gerador.leitura()
    expect(await gerador.baixar()).toMatchObject({ zxing: LINK, jsqr: LINK })
  }
  await page.locator("#visual-tamanho").fill("600")
  await page.locator("#visual-tamanho").press("Tab")
  await gerador.leitura()
  expect((await gerador.baixar()).largura).toBe(600)

  await gerador.botao("Resetar").click()
  await gerador.botao("Voltar ao padrão").click()
  await gerador.leitura()
  expect((await gerador.baixar()).largura).toBe(1024)
})

test("logo no tamanho máximo ainda lê, e tirar o logo dá para desfazer", { tag: "@todos" }, async ({ gerador, page }, { project }) => {
  if (project.use.isMobile) {
    await page.getByRole("button", { name: /Personalizar Aparência/ }).click()
  }
  await gerador.aba("Logo")
  await page.locator("#visual-logo-arquivo").setInputFiles({ name: "logo.svg", mimeType: "image/svg+xml", buffer: LOGO })
  const tamanho = page.getByRole("slider", { name: "Tamanho do logo" })
  await tamanho.focus()
  await page.keyboard.press("End")
  await gerador.leitura()
  expect(await gerador.baixar()).toMatchObject({ zxing: LINK, jsqr: LINK })

  await gerador.botao("Tirar o logo").click()
  await expect(gerador.aviso("Imagem tirada")).toBeVisible()
  await gerador.botao("Desfazer").click()
  await expect(gerador.botao("Tirar o logo")).toBeVisible()
})

test("foto de fundo lê, e arquivo falso avisa", async ({ gerador, page }) => {
  await gerador.aba("Fundo")
  const arquivo = page.locator("#visual-fundo-arquivo")
  const foto = await sharp({ create: { width: 900, height: 900, channels: 3, background: "#808080", noise: { type: "gaussian", mean: 150, sigma: 40 } } })
    .blur(3)
    .jpeg()
    .toBuffer()
  await arquivo.setInputFiles({ name: "foto.jpg", mimeType: "image/jpeg", buffer: foto })
  await expect(gerador.botao("Tirar a foto de fundo")).toBeVisible()
  await gerador.leitura()
  expect(await gerador.baixar()).toMatchObject({ zxing: LINK, jsqr: LINK })

  await arquivo.setInputFiles({ name: "falsa.png", mimeType: "image/png", buffer: Buffer.from("não sou imagem") })
  await expect(gerador.aviso("Não deu para usar essa imagem")).toBeVisible()
})

test("salva, usa, atualiza, apaga e recupera um modelo", async ({ gerador, page }) => {
  await gerador.botao("Salvar o visual de agora").click()
  await page.getByLabel("Nome do modelo").fill("Meu lilás")
  await page.getByLabel("Nome do modelo").press("Enter")
  await expect(gerador.aviso("Modelo salvo")).toBeVisible()
  await page.locator("#visual-opcoes [role=tabpanel] .grid-cols-4 button").nth(3).click()
  await gerador.botao("Usar Meu lilás").click()
  await expect(gerador.aviso("Modelo aplicado")).toBeVisible()
  await page.getByRole("button", { name: /^Atualizar Meu lilás/ }).click()
  await expect(gerador.aviso("Modelo atualizado")).toBeVisible()
  await gerador.botao("Apagar Meu lilás").click()
  await expect(gerador.aviso("Modelo apagado")).toBeVisible()
  await gerador.botao("Desfazer").click()
  await expect(gerador.botao("Usar Meu lilás")).toBeVisible()
})

test("cor sem contraste não passa no teste de leitura", async ({ gerador, page }) => {
  await gerador.aba("Cores")
  const cor = page.locator("#visual-opcoes [role=tabpanel] input[type=text]").first()
  await cor.fill("#EEEEEE")
  await cor.press("Tab")
  await expect(page.getByText("Este código não passou no teste de leitura.")).toBeVisible()
})
