import { expect, test } from "@playwright/test"
import sharp from "sharp"

test("cabeçalhos de segurança em todas as respostas", async ({ request }) => {
  for (const caminho of ["/", "/app", "/nao-existe", "/manifest.webmanifest"]) {
    const headers = (await request.get(caminho)).headers()
    expect(headers["content-security-policy"], caminho).toContain("default-src 'self'")
    expect(headers["content-security-policy"], caminho).toContain("frame-ancestors 'none'")
    expect(headers["content-security-policy"], caminho).not.toMatch(/https?:|'unsafe-eval'/)
    expect(headers["x-content-type-options"], caminho).toBe("nosniff")
    expect(headers["strict-transport-security"], caminho).toContain("max-age=")
    expect(headers["permissions-policy"], caminho).toContain("camera=(self)")
    expect(headers["x-powered-by"], caminho).toBeUndefined()
  }
})

test("endereços públicos respondem", async ({ request }) => {
  for (const [caminho, status] of [["/", 200], ["/app", 200], ["/robots.txt", 200], ["/sitemap.xml", 200], ["/manifest.webmanifest", 200], ["/opengraph-image.png", 200], ["/favicon.ico", 200], ["/nao-existe", 404]] as const) {
    expect((await request.get(caminho)).status(), caminho).toBe(status)
  }
})

test("o aviso de uso recusa origem estranha, tipo errado, corpo inválido e corpo grande", async ({ request, baseURL }) => {
  const enviar = (headers: Record<string, string>, data: string) => request.post("/api/qr-events", { headers, data })
  const origin = new URL(baseURL ?? "").origin
  expect((await enviar({ origin: "https://exemplo.com", "content-type": "application/json" }, "{}")).status()).toBe(403)
  expect((await enviar({ origin, "content-type": "text/plain" }, "{}")).status()).toBe(415)
  expect((await enviar({ origin, "content-type": "application/json" }, "{}")).status()).toBe(400)
  expect((await enviar({ origin, "content-type": "application/json" }, `"${"a".repeat(200_000)}"`)).status()).toBe(413)
})

test("o link de loja leva cada celular para a sua loja", async ({ playwright, baseURL }) => {
  const ios = "https://apps.apple.com/app/id1234567890"
  const android = "https://play.google.com/store/apps/details?id=xyz.lucaslima.exemplo"
  const caminho = "/app?i=1234567890&a=xyz.lucaslima.exemplo"
  for (const [userAgent, destino] of [
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15", ios],
    ["Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36", android],
  ]) {
    const contexto = await playwright.request.newContext({ baseURL, userAgent, maxRedirects: 0 })
    const resposta = await contexto.get(caminho)
    expect([307, 308]).toContain(resposta.status())
    expect(resposta.headers().location).toBe(destino)
    await contexto.dispose()
  }
})

test("o manifesto só aponta para o que existe, com o tamanho certo", async ({ request }) => {
  const manifesto = await (await request.get("/manifest.webmanifest")).json()
  for (const { src, sizes, type } of [...manifesto.icons, ...manifesto.screenshots]) {
    const resposta = await request.get(src)
    expect(resposta.headers()["content-type"], src).toBe(type)
    const { width, height } = await sharp(await resposta.body()).metadata()
    expect(`${width}x${height}`, src).toBe(sizes)
  }
  for (const { url } of manifesto.shortcuts) {
    expect((await request.get(url)).status(), url).toBe(200)
  }
  const envio = await request.post(manifesto.share_target.action, { maxRedirects: 0, multipart: { texto: "oi" } })
  expect(envio.status()).toBe(303)
  expect(new URL(envio.headers().location ?? "").pathname).toBe("/")
})

test("a cópia para usar sem internet lista os arquivos da página", async ({ request }) => {
  const resposta = await request.get("/sw.js")
  const codigo = await resposta.text()
  const pagina = await (await request.get("/")).text()
  expect(resposta.headers()["cache-control"]).toContain("max-age=0")
  const usados = new Set(pagina.match(/\/_next\/static\/[\w./~-]+\.(?:js|css|woff2)/g))
  expect(usados.size).toBeGreaterThan(5)
  for (const arquivo of usados) {
    expect(codigo, arquivo).toContain(`"${arquivo}"`)
  }
  expect(codigo).toMatch(/zxing_reader\.[\w-]+\.wasm"/)
  expect(codigo).not.toMatch(/\.(?:ts|map)"/)
})
