import { readFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { expect, test as base, type Download, type Locator, type Page } from "@playwright/test"
import sharp from "sharp"
import { readPixels, type PixelImage } from "../../lib/qr/scan"
import { loadZxing, readWithZxing } from "../../lib/qr/zxing"

let ready: Promise<void> | undefined

function zxing(): Promise<void> {
  ready ??= readFile(createRequire(import.meta.url).resolve("zxing-wasm/reader/zxing_reader.wasm")).then((file) =>
    loadZxing(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer),
  )
  return ready
}

export interface Arquivo {
  nome: string
  largura: number
  altura: number
  zxing: string | undefined
  jsqr: string | undefined
}

export async function lerArquivo(download: Download): Promise<Arquivo> {
  await zxing()
  const nome = download.suggestedFilename()
  const vetor = nome.endsWith(".svg")
  let imagem = sharp(await readFile(await download.path()), vetor ? { density: 144 } : {}).flatten({ background: "#ffffff" })
  if (vetor) {
    imagem = imagem.resize(1024, 1024, { fit: "inside" })
  }
  const { data, info } = await imagem.ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const pixels: PixelImage = { data: new Uint8ClampedArray(data), width: info.width, height: info.height }
  return {
    nome,
    largura: info.width,
    altura: info.height,
    zxing: (await readWithZxing(pixels))?.text,
    jsqr: readPixels(pixels)?.text,
  }
}

export class Gerador {
  constructor(readonly page: Page) {}

  async abrir(caminho = "/") {
    await this.page.goto(caminho)
    await this.pronto()
  }

  async pronto() {
    await this.page.locator("html[data-pronto]").waitFor()
  }

  campo(nome: string): Locator {
    return this.page.locator(`#campo-${nome}`)
  }

  botao(nome: string | RegExp): Locator {
    return this.page.getByRole("button", { name: nome, exact: typeof nome === "string" })
  }

  aviso(texto: string): Locator {
    return this.page.getByText(texto).first()
  }

  async tipo(tipo: string) {
    if (tipo === "whatsappGroup") {
      await this.tipo("whatsapp")
      await this.page.locator('label:has(input[name="whatsapp-modo"][value="whatsappGroup"])').click()
      return
    }
    await this.page.locator(`label:has(input[name="tipo"][value="${tipo}"])`).click()
  }

  async gerar() {
    await this.page.locator('button[type="submit"]:visible').first().click()
    await expect(this.botao("Baixar PNG")).toBeEnabled()
  }

  async download(formato: "PNG" | "SVG" = "PNG"): Promise<Download> {
    const [download] = await Promise.all([this.page.waitForEvent("download"), this.botao(`Baixar ${formato}`).click()])
    return download
  }

  async baixar(formato: "PNG" | "SVG" = "PNG"): Promise<Arquivo> {
    return lerArquivo(await this.download(formato))
  }

  async aba(nome: string) {
    await this.page.getByRole("tab", { name: nome }).click()
  }

  async janela(nome: "Escanear" | "Tipos" | "Histórico"): Promise<Locator> {
    await this.botao(nome).click()
    const janela = this.page.getByRole("dialog")
    await expect(janela).toBeVisible()
    return janela
  }

  async leitura() {
    await expect(this.page.getByText("Leitura testada").first()).toBeVisible()
  }
}

export const test = base.extend<{ gerador: Gerador; erroEsperado: RegExp | null }>({
  erroEsperado: [null, { option: true }],
  gerador: async ({ page, erroEsperado }, run, { retry }) => {
    const problemas: string[] = []
    const doRastro = (texto: string) => retry > 0 && texto.startsWith("Connecting to 'blob:")
    page.on("console", (message) => {
      if (message.type() === "error" && !doRastro(message.text()) && !erroEsperado?.test(message.text())) {
        problemas.push(message.text())
      }
    })
    page.on("pageerror", (error) => problemas.push(error.message))
    if (process.env.E2E_BASE_URL) {
      await page.route("**/api/qr-events", (route) => route.fulfill({ status: 204 }))
    }
    const gerador = new Gerador(page)
    await gerador.abrir()
    await run(gerador)
    expect(problemas, "erros no console").toEqual([])
  },
})

export { expect }
