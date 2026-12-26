import { readFile } from "node:fs/promises"
import type { Download } from "@playwright/test"
import sharp, { type Region } from "sharp"
import { READY_LOOKS } from "../../lib/qr/looks"
import { FRAME_TYPES } from "../../lib/qr/types"
import { expect, test } from "./base"

const LINK = "https://lucas-lima.xyz"

const LOGO = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" rx="40" fill="#7e22ce"/><circle cx="100" cy="100" r="54" fill="#fff"/></svg>',
)

const desenho = (conteudo: string) =>
  sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900"><rect width="900" height="900" fill="#fff"/>${conteudo}</svg>`))
    .png()
    .toBuffer()

const repete = (total: number, parte: (index: number) => string) => Array.from({ length: total }, (_, index) => parte(index)).join("")

const FOTOS_DIFICEIS = {
  "página de texto": repete(30, (linha) => `<text x="20" y="${30 + linha * 30}" font-size="28" font-weight="700" font-family="Arial">Texto preto de um documento qualquer, linha ${linha}</text>`),
  "folhas miúdas": repete(9000, (index) => {
    const x = (index * 7919) % 900
    const y = (index * 104729) % 907
    return `<circle cx="${x}" cy="${y}" r="${2 + (index % 9)}" fill="${["#0a1a05", "#f5ffe0", "#27500f", "#b8d060"][index % 4]}"/>`
  }),
  "mancha preta no canto": '<rect x="60" y="60" width="150" height="150"/>',
}

async function cores(download: Download, parte?: Region): Promise<number[]> {
  const imagem = sharp(await readFile(await download.path())).flatten({ background: "#ffffff" })
  const { channels } = await sharp(await (parte ? imagem.extract(parte) : imagem).png().toBuffer()).stats()
  return channels.slice(0, 3).map(({ mean }) => mean)
}

test.beforeEach(async ({ gerador }) => {
  await gerador.campo("inputUrl").fill(LINK)
  await gerador.gerar()
})

test("todos os visuais prontos passam nos dois leitores", async ({ gerador, page }) => {
  const visuais = page.locator("#visual-opcoes [role=tabpanel] .grid-cols-4 button")
  await expect(visuais).toHaveCount(READY_LOOKS.length)
  for (let index = 0; index < READY_LOOKS.length; index++) {
    await visuais.nth(index).click()
    await gerador.leitura()
    expect(await gerador.baixar()).toMatchObject({ zxing: LINK, jsqr: LINK, largura: 1024 })
  }
})

test("todas as molduras passam nos dois leitores", async ({ gerador, page }) => {
  await gerador.aba("Moldura")
  const molduras = page.locator("#visual-opcoes [role=tabpanel] .grid-cols-3 button")
  await expect(molduras).toHaveCount(FRAME_TYPES.length)
  for (let index = 0; index < FRAME_TYPES.length; index++) {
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

test("foto escura de fundo lê, e arquivo falso avisa", async ({ gerador, page }) => {
  await gerador.aba("Fundo")
  const arquivo = page.locator("#visual-fundo-arquivo")
  const foto = await sharp({ create: { width: 900, height: 900, channels: 3, background: "#101010" } }).jpeg().toBuffer()
  await arquivo.setInputFiles({ name: "foto.jpg", mimeType: "image/jpeg", buffer: foto })
  await expect(gerador.botao("Tirar a foto de fundo")).toBeVisible()
  await gerador.leitura()
  expect(await gerador.baixar()).toMatchObject({ zxing: LINK, jsqr: LINK })

  await arquivo.setInputFiles({ name: "falsa.png", mimeType: "image/png", buffer: Buffer.from("não sou imagem") })
  await expect(gerador.aviso("Não deu para usar essa imagem")).toBeVisible()
})

test("foto cheia de detalhes escuros clareia até dar para ler", async ({ gerador, page }) => {
  await gerador.aba("Fundo")
  for (const [nome, conteudo] of Object.entries(FOTOS_DIFICEIS)) {
    await page.locator("#visual-fundo-arquivo").setInputFiles({ name: "foto.png", mimeType: "image/png", buffer: await desenho(conteudo) })
    await expect(page.locator("svg[role=img] image").first(), nome).toBeAttached()
    await gerador.leitura()
    expect(await gerador.baixar(), nome).toMatchObject({ zxing: LINK })
    await gerador.botao("Tirar a foto de fundo").click()
  }
})

test("o SVG leva a foto em um formato que todo programa abre", { tag: "@todos" }, async ({ gerador, page }, { project }) => {
  if (project.use.isMobile) {
    await page.getByRole("button", { name: /Personalizar Aparência/ }).click()
  }
  await gerador.aba("Fundo")
  const foto = await sharp({ create: { width: 900, height: 900, channels: 3, background: "#f97316" } }).jpeg().toBuffer()
  await page.locator("#visual-fundo-arquivo").setInputFiles({ name: "foto.jpg", mimeType: "image/jpeg", buffer: foto })
  await expect(page.locator("svg[role=img] image").first()).toBeAttached()
  await gerador.leitura()
  const png = await cores(await gerador.download("PNG"))
  const svg = await cores(await gerador.download("SVG"))
  png.forEach((valor, canal) => expect(Math.abs(valor - svg[canal]), `${png} ${svg}`).toBeLessThan(6))
})

test("imagem transparente mostra a cor de fundo, mesmo onde o navegador não grava WebP", async ({ gerador, page }) => {
  await page.addInitScript(() => {
    const { toDataURL } = HTMLCanvasElement.prototype
    HTMLCanvasElement.prototype.toDataURL = function (tipo, qualidade) {
      return toDataURL.call(this, tipo === "image/webp" ? "image/png" : tipo, qualidade)
    }
  })
  await gerador.abrir()
  await gerador.campo("inputUrl").fill(LINK)
  await gerador.gerar()
  await gerador.aba("Fundo")
  const marca = await sharp({ create: { width: 400, height: 400, channels: 4, background: "#00000000" } })
    .composite([{ input: { create: { width: 90, height: 90, channels: 3, background: "#ff9900" } } }])
    .png()
    .toBuffer()
  await page.locator("#visual-fundo-arquivo").setInputFiles({ name: "marca.png", mimeType: "image/png", buffer: marca })
  await gerador.leitura()
  await expect(page.locator("svg[role=img] image").first()).toBeAttached()
  for (const formato of ["PNG", "SVG"] as const) {
    expect(await cores(await gerador.download(formato), { left: 4, top: 4, width: 8, height: 8 }), formato).toEqual([255, 255, 255])
  }

  const recorte = await sharp({ create: { width: 1400, height: 1400, channels: 3, background: "#000000", noise: { type: "gaussian", mean: 128, sigma: 60 } } })
    .ensureAlpha(0.5)
    .png()
    .toBuffer()
  await page.locator("#visual-fundo-arquivo").setInputFiles({ name: "recorte.png", mimeType: "image/png", buffer: recorte })
  const guardada = () => page.locator("svg[role=img] image").first().evaluate((imagem) => imagem.getAttribute("href")?.length ?? 0)
  await expect.poll(guardada).toBeGreaterThan(1_000_000)
  expect(await guardada()).toBeLessThan(3_500_000)
})

test("texto colado com caractere invisível ainda dá um SVG que abre", async ({ gerador, page }) => {
  await gerador.aba("Moldura")
  await page.locator("#visual-opcoes [role=tabpanel] .grid-cols-3 button").nth(1).click()
  await page.locator("#visual-moldura-texto").fill("Menu\u000bdo dia")
  await gerador.leitura()
  expect(await gerador.baixar("SVG")).toMatchObject({ zxing: LINK })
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

test("toda aba tem o seu painel, e ele entra com a animação", async ({ gerador, page }) => {
  await expect(page.locator("#visual-opcoes [role=tab]")).toHaveCount(6)
  for (const nome of ["Cores", "Formato", "Logo", "Fundo", "Moldura", "Visuais"]) {
    await gerador.aba(nome)
    const painel = page.getByRole("tabpanel", { name: nome })
    await expect(painel).toBeVisible()
    expect(await painel.evaluate((element) => getComputedStyle(element).animationDuration), nome).toBe("0.2s")
  }
  const soltas = await page
    .locator("#visual-opcoes [role=tab]")
    .evaluateAll((abas) => abas.filter((aba) => !document.getElementById(aba.getAttribute("aria-controls") ?? "")).length)
  expect(soltas).toBe(0)
})
