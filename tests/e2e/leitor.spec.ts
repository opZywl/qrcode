import type { Locator, Page } from "@playwright/test"
import sharp, { type Sharp } from "sharp"
import { expect, test } from "./base"
import { CAMERA_TEXT, qrPng } from "./preparo"

const LINK = "https://lucas-lima.xyz/projects"

async function foto(texto: string, ajuste: (imagem: Sharp) => Sharp = (imagem) => imagem): Promise<Buffer> {
  const codigo = await sharp(await qrPng(texto, 320))
    .rotate(14, { background: "#9ca3af" })
    .toBuffer()
  const cena = await sharp({ create: { width: 1600, height: 1200, channels: 3, background: "#9ca3af" } })
    .composite([{ input: codigo, left: 980, top: 520 }])
    .png()
    .toBuffer()
  return ajuste(sharp(cena)).jpeg({ quality: 80 }).toBuffer()
}

async function granulada(texto: string): Promise<Buffer> {
  const { data, info } = await sharp(await foto(texto)).raw().toBuffer({ resolveWithObject: true })
  let seed = 7
  for (let index = 0; index < data.length; index++) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff
    data[index] = Math.max(0, Math.min(255, data[index] + ((seed >> 16) % 121) - 60))
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } })
    .jpeg({ quality: 82 })
    .toBuffer()
}

test("lê uma foto e leva o link para o gerador", { tag: "@todos" }, async ({ gerador, page }) => {
  const janela = await gerador.janela("Escanear")
  await gerador.aba("Imagem")
  await janela.locator('input[type="file"]').setInputFiles({ name: "foto.jpg", mimeType: "image/jpeg", buffer: await foto(LINK) })
  await expect(janela.getByText("QR Code lido")).toBeVisible()
  await expect(janela.getByRole("link", { name: "Abrir" })).toHaveAttribute("href", LINK)
  await gerador.botao("Usar no gerador").click()
  await expect(janela).toBeHidden()
  await expect(gerador.campo("inputUrl")).toHaveValue(LINK)
  await expect(page.locator('input[name="tipo"][value="url"]')).toBeChecked()
})

const DIFICEIS: { nome: string; arquivo: () => Promise<Buffer> }[] = [
  { nome: "borrada", arquivo: () => foto(LINK, (imagem) => imagem.blur(3.2)) },
  { nome: "escura", arquivo: () => foto(LINK, (imagem) => imagem.modulate({ brightness: 0.22 })) },
  { nome: "granulada", arquivo: () => granulada(LINK) },
  { nome: "com as cores invertidas", arquivo: () => foto(LINK, (imagem) => imagem.negate({ alpha: false })) },
]

for (const { nome, arquivo } of DIFICEIS) {
  test(`lê foto ${nome}`, async ({ gerador }) => {
    const janela = await gerador.janela("Escanear")
    await gerador.aba("Imagem")
    await janela.locator('input[type="file"]').setInputFiles({ name: "foto.jpg", mimeType: "image/jpeg", buffer: await arquivo() })
    await expect(janela.getByRole("link", { name: "Abrir" })).toHaveAttribute("href", LINK)
  })
}

test("lê um SVG, que o navegador só abre na tela", async ({ gerador }) => {
  const janela = await gerador.janela("Escanear")
  await gerador.aba("Imagem")
  const png = (await qrPng(LINK, 300)).toString("base64")
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="300" height="300"><image href="data:image/png;base64,${png}" width="300" height="300"/></svg>`
  await janela.locator('input[type="file"]').setInputFiles({ name: "codigo.svg", mimeType: "image/svg+xml", buffer: Buffer.from(svg) })
  await expect(janela.getByRole("link", { name: "Abrir" })).toHaveAttribute("href", LINK)
})

async function semCodigo(): Promise<Buffer> {
  const { data, info } = await sharp({ create: { width: 2000, height: 1500, channels: 3, background: "#808080", noise: { type: "gaussian", mean: 128, sigma: 60 } } })
    .raw()
    .toBuffer({ resolveWithObject: true })
  return sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } }).jpeg({ quality: 80 }).toBuffer()
}

test("a tela continua viva enquanto procura em uma foto sem QR Code", async ({ gerador, page }) => {
  const janela = await gerador.janela("Escanear")
  await gerador.aba("Imagem")
  const ruido = await semCodigo()
  await page.evaluate(() => {
    const medida = { pior: 0 }
    Object.assign(window, { medida })
    let antes = performance.now()
    const quadro = (agora: number) => {
      medida.pior = Math.max(medida.pior, agora - antes)
      antes = agora
      requestAnimationFrame(quadro)
    }
    requestAnimationFrame(quadro)
  })
  await janela.locator('input[type="file"]').setInputFiles({ name: "ruido.jpg", mimeType: "image/jpeg", buffer: ruido })
  await expect(janela.getByText("Nenhum QR Code foi detectado")).toBeVisible({ timeout: 20_000 })
  expect(await page.evaluate(() => (window as unknown as { medida: { pior: number } }).medida.pior)).toBeLessThan(1500)
})

test("trocar de foto no meio mostra só a última", async ({ gerador }) => {
  const janela = await gerador.janela("Escanear")
  await gerador.aba("Imagem")
  const arquivo = janela.locator('input[type="file"]')
  const vazia = await sharp({ create: { width: 2400, height: 1800, channels: 3, background: "#777" } }).jpeg().toBuffer()
  await arquivo.setInputFiles({ name: "vazia.jpg", mimeType: "image/jpeg", buffer: vazia })
  await arquivo.setInputFiles({ name: "foto.jpg", mimeType: "image/jpeg", buffer: await foto(LINK) })
  await expect(janela.getByRole("link", { name: "Abrir" })).toHaveAttribute("href", LINK)
  await expect(janela.getByText("Nenhum QR Code foi detectado")).toBeHidden()
})

test("avisa quando o arquivo não é uma imagem de verdade", async ({ gerador }) => {
  const janela = await gerador.janela("Escanear")
  await gerador.aba("Imagem")
  const arquivo = janela.locator('input[type="file"]')
  await arquivo.setInputFiles({ name: "texto.pdf", mimeType: "application/pdf", buffer: Buffer.from("oi") })
  await expect(janela.getByText("Arquivo inválido")).toBeVisible()
  await arquivo.setInputFiles({ name: "falsa.png", mimeType: "image/png", buffer: Buffer.from("não sou imagem") })
  await expect(janela.getByText("Não foi possível abrir a imagem.")).toBeVisible()
})

test("cola a imagem com Ctrl+V", async ({ gerador, page }) => {
  const janela = await gerador.janela("Escanear")
  await gerador.aba("Imagem")
  const png = (await qrPng(LINK)).toString("base64")
  await page.evaluate(async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))
    await navigator.clipboard.write([new ClipboardItem({ "image/png": new Blob([bytes], { type: "image/png" }) })])
  }, png)
  await page.keyboard.press("Control+V")
  await expect(janela.getByRole("link", { name: "Abrir" })).toHaveAttribute("href", LINK)
})

async function soltar(page: Page, janela: Locator, imagens: Buffer[]) {
  const dataTransfer = await page.evaluateHandle(
    (imagens) => {
      const arquivos = new DataTransfer()
      for (const imagem of imagens) {
        const bytes = Uint8Array.from(atob(imagem), (char) => char.charCodeAt(0))
        arquivos.items.add(new File([bytes], "foto.png", { type: "image/png" }))
      }
      return arquivos
    },
    imagens.map((imagem) => imagem.toString("base64")),
  )
  await janela.getByRole("tablist").dispatchEvent("drop", { dataTransfer })
}

test("de várias imagens soltas na janela, lê a que tem um código", async ({ gerador, page }) => {
  const janela = await gerador.janela("Escanear")
  await gerador.aba("Imagem")
  const vazia = await sharp({ create: { width: 600, height: 400, channels: 3, background: "#777" } }).png().toBuffer()
  await soltar(page, janela, [vazia, await qrPng(LINK)])
  await expect(janela.getByRole("link", { name: "Abrir" })).toHaveAttribute("href", LINK)
  await soltar(page, janela, [Buffer.from("não sou imagem"), vazia])
  await expect(janela.getByText("Não foi possível abrir a imagem.")).toBeVisible()
  await expect(janela.getByText("Nenhum QR Code foi detectado")).toBeHidden()
})

test("lê pela câmera, não repete o mesmo código e guarda a leitura", async ({ gerador }) => {
  const janela = await gerador.janela("Escanear")
  const usar = janela.getByRole("button", { name: "Usar a câmera" })
  const lido = janela.getByText("QR Code lido")
  await expect(usar.or(lido).first()).toBeVisible()
  if (await usar.isVisible()) {
    await usar.click()
  }
  await expect(janela.getByRole("link", { name: "Abrir" })).toHaveAttribute("href", CAMERA_TEXT, { timeout: 15_000 })
  await janela.getByRole("button", { name: "Ler outro" }).click()
  await expect(janela.getByText("Últimas leituras")).toBeVisible()
  await expect(janela.getByText(/já foi lido|mesmo código/i).first()).toBeVisible()
})

test("se a câmera escolhida for desligada, volta para a que existe", async ({ gerador, page }) => {
  await page.addInitScript(() => {
    const { mediaDevices } = navigator
    const listar = mediaDevices.enumerateDevices.bind(mediaDevices)
    const ligar = mediaDevices.getUserMedia.bind(mediaDevices)
    const pedidas: string[] = []
    Object.assign(window, { pedidas })
    mediaDevices.enumerateDevices = async () => [...(await listar()), { ...(await listar())[0], kind: "videoinput", deviceId: "desligada", toJSON: () => null }]
    mediaDevices.getUserMedia = (pedido) => {
      pedidas.push(JSON.stringify(pedido?.video).includes("desligada") ? "desligada" : "padrão")
      return ligar(pedido)
    }
  })
  await gerador.abrir()
  const janela = await gerador.janela("Escanear")
  await janela.getByRole("button", { name: "Ler outro" }).click()
  await janela.getByRole("button", { name: "Usar a frontal" }).click()
  await expect.poll(() => page.evaluate(() => (window as unknown as { pedidas: string[] }).pedidas.slice(-2))).toEqual(["desligada", "padrão"])
  await expect(janela.getByText("Este código já foi lido.")).toBeVisible()
  await expect(janela.getByRole("button", { name: "Usar a frontal" })).toBeVisible()
})

test("se a câmera escolhida estiver ocupada, tentar de novo liga a que funciona", async ({ gerador, page }) => {
  await page.addInitScript(() => {
    const { mediaDevices } = navigator
    const listar = mediaDevices.enumerateDevices.bind(mediaDevices)
    const ligar = mediaDevices.getUserMedia.bind(mediaDevices)
    mediaDevices.enumerateDevices = async () => [...(await listar()), { ...(await listar())[0], kind: "videoinput", deviceId: "ocupada", toJSON: () => null }]
    mediaDevices.getUserMedia = async (pedido) => {
      if (JSON.stringify(pedido?.video).includes("ocupada")) {
        throw new DOMException("em uso", "NotReadableError")
      }
      return ligar(pedido)
    }
  })
  await gerador.abrir()
  const janela = await gerador.janela("Escanear")
  await janela.getByRole("button", { name: "Ler outro" }).click()
  await janela.getByRole("button", { name: "Usar a frontal" }).click()
  await expect(janela.getByText("A câmera está em uso")).toBeVisible()
  await janela.getByRole("button", { name: "Tentar novamente" }).click()
  await expect(janela.getByText("Este código já foi lido.")).toBeVisible()
})

test.describe("com a internet lenta", () => {
  test.use({ serviceWorkers: "block" })

  test("ir para a câmera no meio de uma foto difícil não deixa a câmera esperando", async ({ gerador, page, context }) => {
    await context.clearPermissions()
    await page.route("**/*.wasm", () => undefined)
    const janela = await gerador.janela("Escanear")
    await gerador.aba("Imagem")
    await janela.locator('input[type="file"]').setInputFiles({ name: "ruido.jpg", mimeType: "image/jpeg", buffer: await semCodigo() })
    await expect(janela.getByText("Procurando o QR Code...")).toBeVisible()
    await gerador.aba("Câmera")
    await gerador.botao("Usar a câmera").click()
    await expect(janela.getByRole("link", { name: "Abrir" })).toHaveAttribute("href", CAMERA_TEXT, { timeout: 3_000 })
  })

  test("trocar a foto enquanto o leitor carrega não deixa a certa esperando", async ({ gerador, page }) => {
    await page.route("**/*.wasm", () => undefined)
    await page.route(/turbopack-worker/, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1_500))
      await route.continue()
    })
    const [ruido, certa] = await Promise.all([semCodigo(), foto(LINK)])
    const janela = await gerador.janela("Escanear")
    await gerador.aba("Imagem")
    const arquivo = janela.locator('input[type="file"]')
    await arquivo.setInputFiles({ name: "ruido.jpg", mimeType: "image/jpeg", buffer: ruido })
    await arquivo.setInputFiles({ name: "foto.jpg", mimeType: "image/jpeg", buffer: certa })
    await expect(janela.getByRole("link", { name: "Abrir" })).toHaveAttribute("href", LINK, { timeout: 5_000 })
  })

  test("de duas janelas pedidas, abre só a última", async ({ gerador, page }) => {
    const inicial = await page.content()
    await page.route("**/_next/static/**", async (route) => {
      if (!inicial.includes(new URL(route.request().url()).pathname)) {
        await new Promise((resolve) => setTimeout(resolve, 1_000))
      }
      await route.continue().catch(() => undefined)
    })
    await gerador.abrir()
    await gerador.botao("Escanear").click()
    await gerador.botao("Histórico").click()
    await expect(page.getByRole("dialog", { name: /^HISTÓRICO/ })).toBeVisible()
    await page.waitForTimeout(1_500)
    await expect(page.locator('[role="dialog"]')).toHaveCount(1)
  })

  test("a foto é lida sem esperar o leitor completo", async ({ gerador, page }) => {
    await page.route("**/*.wasm", () => undefined)
    const janela = await gerador.janela("Escanear")
    await gerador.aba("Imagem")
    await janela.locator('input[type="file"]').setInputFiles({ name: "foto.jpg", mimeType: "image/jpeg", buffer: await foto(LINK) })
    await expect(janela.getByRole("link", { name: "Abrir" })).toHaveAttribute("href", LINK)
  })

  test("a câmera lê sem esperar o leitor completo", async ({ gerador, page }) => {
    await page.route("**/*.wasm", () => undefined)
    const janela = await gerador.janela("Escanear")
    await expect(janela.getByRole("link", { name: "Abrir" })).toHaveAttribute("href", CAMERA_TEXT)
  })

  test("escolher a foto não recomeça o download, e a foto difícil usa o leitor completo", async ({ gerador, page }) => {
    let pedidos = 0
    await page.route("**/*.wasm", async (route) => {
      pedidos++
      await new Promise((resolve) => setTimeout(resolve, 3_000))
      await route.continue().catch(() => undefined)
    })
    const janela = await gerador.janela("Escanear")
    await gerador.aba("Imagem")
    await janela.locator('input[type="file"]').setInputFiles({ name: "foto.jpg", mimeType: "image/jpeg", buffer: await granulada(LINK) })
    await expect(janela.getByRole("link", { name: "Abrir" })).toHaveAttribute("href", LINK, { timeout: 14_000 })
    expect(pedidos).toBe(1)
  })
})

test.describe("com a internet caída", () => {
  test.use({ erroEsperado: /Failed to load resource/, serviceWorkers: "block" })

  test("o aviso fala da internet, e não da foto nem da câmera", async ({ gerador, page }) => {
    await page.route(/turbopack-worker/, (route) => route.abort())
    const janela = await gerador.janela("Escanear")
    await expect(janela.getByText("O leitor não carregou")).toBeVisible()
    await gerador.aba("Imagem")
    let pedidos = 0
    page.on("request", (request) => {
      pedidos += /turbopack-worker/.test(request.url()) ? 1 : 0
    })
    await janela.locator('input[type="file"]').setInputFiles({ name: "foto.jpg", mimeType: "image/jpeg", buffer: await foto(LINK) })
    await expect(janela.getByText("O leitor não carregou")).toBeVisible()
    await expect(janela.getByText("Confira a internet")).toBeVisible()
    expect(pedidos).toBe(1)
  })
})
