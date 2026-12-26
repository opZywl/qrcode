import { expect, Gerador, test } from "./base"

test("campo vazio avisa e recebe o foco", async ({ gerador, page }) => {
  await page.locator('button[type="submit"]:visible').first().click()
  await expect(gerador.campo("inputUrl")).toHaveAttribute("aria-invalid", "true")
  await expect(gerador.campo("inputUrl")).toBeFocused()
})

const ENVIOS: { como: string; enviar: (gerador: Gerador) => Promise<void> }[] = [
  { como: "o botão", enviar: ({ page }) => page.locator('button[type="submit"]:visible').first().click() },
  { como: "Enter", enviar: (gerador) => gerador.campo("inputUrl").press("Enter") },
]

for (const { como, enviar } of ENVIOS) {
  test(`gerar com ${como} antes de a página terminar de carregar não se perde`, { tag: "@todos" }, async ({ page }) => {
    let soltar = () => {}
    const espera = new Promise<void>((resolve) => {
      soltar = resolve
    })
    await page.route("**/_next/static/chunks/*.js", async (route) => {
      await espera
      await route.continue()
    })
    const gerador = new Gerador(page)
    await page.goto("/", { waitUntil: "commit" })
    await gerador.campo("inputUrl").fill("https://lucas-lima.xyz/cedo")
    await enviar(gerador)
    soltar()
    await expect(page.getByRole("img", { name: "QR Code gerado" }).first()).toBeVisible()
    await expect(gerador.campo("inputUrl")).toHaveValue("https://lucas-lima.xyz/cedo")
    await page.unrouteAll({ behavior: "ignoreErrors" })
  })
}

test.describe("com a internet caída", () => {
  test.use({ erroEsperado: /Failed to load resource/ })

  test("o aviso aparece mesmo com a economia de dados ligada", async ({ gerador, page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true } }))
    await gerador.abrir()
    await expect(page.getByRole("region", { name: /Notifications|Aviso/ })).toBeAttached()
    await page.route("**/_next/static/chunks/*.js", (route) => route.abort())
    await gerador.botao("Histórico").click()
    await expect(gerador.aviso("Não deu para abrir")).toBeVisible()
  })

  test("depois que ela volta, os avisos voltam", async ({ gerador, page }) => {
    let caiu = true
    let ultimaFalha = Infinity
    page.on("requestfailed", () => {
      ultimaFalha = Date.now()
    })
    await page.addInitScript(() => Object.assign(window, { requestIdleCallback: () => 0 }))
    await gerador.abrir()
    await page.route("**/_next/static/chunks/*.js", (route) => (caiu ? route.abort() : route.continue()))
    await gerador.botao("Histórico").click()
    await expect.poll(() => Date.now() - ultimaFalha).toBeGreaterThan(500)
    caiu = false
    await gerador.campo("inputUrl").fill("https://lucas-lima.xyz")
    await gerador.gerar()
    await gerador.botao("Copiar").click()
    await expect(gerador.aviso("Imagem copiada")).toBeVisible()
  })
})

test("mostra a prévia enquanto digita e o resultado com Enter", { tag: "@todos" }, async ({ gerador, page }) => {
  await gerador.campo("inputUrl").pressSequentially("lucas-lima.xyz")
  if (!test.info().project.use.isMobile) {
    await expect(page.getByRole("img", { name: "Prévia do seu QR Code" }).first()).toBeVisible()
  }
  await gerador.campo("inputUrl").press("Enter")
  await expect(page.getByRole("img", { name: "QR Code gerado" }).first()).toBeVisible()
  await expect(gerador.campo("inputUrl")).toHaveValue(/^https:\/\/lucas-lima\.xyz\/?$/)
})

test("texto grande baixa a correção de erro sozinho, e o que não cabe avisa", async ({ gerador, page }) => {
  const grande = "abcdefghij ".repeat(180).trim()
  await gerador.campo("inputUrl").fill(grande)
  await gerador.gerar()
  await expect(gerador.aviso("Correção de erro ajustada")).toBeVisible()
  expect((await gerador.baixar()).zxing).toBe(grande)
  await gerador.campo("inputUrl").fill("abcdefghij ".repeat(280))
  await page.locator('button[type="submit"]:visible').first().click()
  await expect(page.getByText(/no máximo 2953/).first()).toBeVisible()
})

test("cola um link, copia a imagem e compartilha", async ({ gerador, page }) => {
  await page.evaluate(() => navigator.clipboard.writeText("lucas-lima.xyz/projects"))
  await gerador.botao("Colar").click()
  await expect(gerador.campo("inputUrl")).toHaveValue("https://lucas-lima.xyz/projects")
  await gerador.gerar()

  await gerador.botao("Copiar").click()
  await expect(gerador.aviso("Imagem copiada")).toBeVisible()
  expect(await page.evaluate(async () => (await navigator.clipboard.read())[0].types)).toContain("image/png")

  await page.evaluate(() => {
    navigator.canShare = (data) => !!data?.files?.length
    navigator.share = async (data) => {
      Object.assign(window, { enviado: data?.files?.map((file) => [file.name, file.type, file.size > 1000]) })
    }
  })
  await gerador.botao("Compartilhar").click()
  await expect.poll(() => page.evaluate(() => (window as unknown as { enviado?: unknown }).enviado)).toEqual([[expect.stringMatching(/\.png$/), "image/png", true]])
})

test("o servidor recebe só um resumo, nunca o que foi digitado", async ({ gerador, page }) => {
  const eventos: string[] = []
  page.on("request", (request) => {
    if (request.url().endsWith("/api/qr-events")) {
      eventos.push(request.postData() ?? "")
    }
  })
  await gerador.campo("inputUrl").fill("https://lucas-lima.xyz/pagina-secreta?senha=12345")
  await gerador.gerar()
  await gerador.tipo("wifi")
  await gerador.campo("wifiSsid").fill("Rede da casa")
  await gerador.campo("wifiSenha").fill("senha-de-exemplo")
  await gerador.gerar()
  await expect.poll(() => eventos.length).toBe(2)
  expect(eventos.join("\n")).not.toMatch(/pagina-secreta|12345|Rede da casa|senha-de-exemplo/)
  expect(eventos[0]).toContain("lucas-lima.xyz")
})

test("troca de idioma e de tema, e os dois ficam depois de recarregar", { tag: "@todos" }, async ({ gerador, page }) => {
  await page.getByRole("button", { name: "PT, idioma português" }).click()
  await page.getByRole("menuitemradio", { name: "English" }).click()
  await expect(page.locator("html")).toHaveAttribute("lang", "en-US")
  await expect(page.getByRole("heading", { name: "QR Code Generator" })).toBeVisible()
  await page.getByRole("button", { name: "Switch to the light theme" }).click()
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light")
  await page.reload()
  await gerador.pronto()
  await expect(page.locator("html")).toHaveAttribute("lang", "en-US")
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light")
})

test("escolhe quais tipos aparecem", async ({ gerador, page }) => {
  const janela = await gerador.janela("Tipos")
  await janela.getByRole("checkbox", { name: "PIX", exact: true }).click()
  await gerador.botao("Salvar").click()
  await expect(janela).toBeHidden()
  await expect(page.locator('input[name="tipo"][value="pix"]')).toHaveCount(0)
  await page.reload()
  await gerador.pronto()
  await expect(page.locator('input[name="tipo"][value="pix"]')).toHaveCount(0)
})
