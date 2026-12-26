import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import AppDownloadPage, { generateMetadata } from "./page"

const request = vi.hoisted(() => ({ headers: new Headers() }))

vi.mock("next/headers", () => ({ headers: async () => request.headers }))
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`)
  },
}))

const VALID = { i: "123456789", a: "com.exemplo.app" }
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)"
const ANDROID = "Mozilla/5.0 (Linux; Android 16; Pixel 9)"
const DESKTOP = "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"

async function open(params: Record<string, string | string[] | undefined>, userAgent: string, language = "pt-BR") {
  request.headers = new Headers({ "user-agent": userAgent, "accept-language": language })
  return renderToStaticMarkup(await AppDownloadPage({ searchParams: Promise.resolve(params) }))
}

describe("página de download do aplicativo", () => {
  beforeEach(() => {
    request.headers = new Headers()
  })

  it("leva cada celular para a loja dele", async () => {
    await expect(open(VALID, IPHONE)).rejects.toThrow("redirect:https://apps.apple.com/app/id123456789")
    await expect(open(VALID, ANDROID)).rejects.toThrow("redirect:https://play.google.com/store/apps/details?id=com.exemplo.app")
  })

  it("no computador mostra os dois botões no idioma do navegador", async () => {
    const html = await open(VALID, DESKTOP, "es-MX,es;q=0.9")
    expect(html).toContain('href="https://apps.apple.com/app/id123456789"')
    expect(html).toContain('href="https://play.google.com/store/apps/details?id=com.exemplo.app"')
    expect(html).toContain("Descargar la aplicación")
  })

  it("com parâmetro inválido nunca redireciona e oferece a página inicial", async () => {
    for (const params of [{}, { ...VALID, i: "https://evil.com" }, { ...VALID, a: "//evil.com" }, { i: VALID.i }]) {
      const html = await open(params, IPHONE)
      expect(html).toContain("Link do aplicativo inválido")
      expect(html).toContain('href="/"')
      expect(html).not.toContain("evil.com")
    }
  })

  it("fica fora dos buscadores e leva o título no idioma do navegador", async () => {
    for (const [language, title] of [
      ["pt-BR", "Baixar o aplicativo | Gerador QR Code ¥$"],
      ["en-US", "Download the app | QR Code Generator ¥$"],
      ["es-MX", "Descargar la aplicación | Generador QR ¥$"],
    ]) {
      request.headers = new Headers({ "accept-language": language })
      expect(await generateMetadata()).toMatchObject({ title, robots: { index: false, follow: false } })
    }
  })
})
