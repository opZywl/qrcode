import type { Page } from "@playwright/test"
import { expect, test } from "./base"
import { qrPng } from "./preparo"

const LINK = "https://lucas-lima.xyz/projects"

async function copiaGuardada(page: Page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller) {
      await new Promise((resolve) => navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true }))
    }
  })
}

test("depois do primeiro código, abre, gera e lê sem internet", async ({ gerador, page, context }) => {
  await gerador.campo("inputUrl").fill(LINK)
  await gerador.gerar()
  await copiaGuardada(page)
  await context.setOffline(true)
  await page.goto("/?utm_source=teste")
  await gerador.pronto()

  await gerador.tipo("wifi")
  await gerador.campo("wifiSsid").fill("Cafe Demo")
  await gerador.campo("wifiSenha").fill("senha-de-exemplo")
  await gerador.gerar()
  await gerador.leitura()
  expect((await gerador.baixar()).zxing).toBe("WIFI:T:WPA;S:Cafe Demo;P:senha-de-exemplo;;")

  await gerador.aba("Moldura")
  await expect(page.locator("#visual-opcoes [role=tabpanel] .grid-cols-3 button").first()).toBeVisible()
  const historico = await gerador.janela("Histórico")
  await expect(historico.locator("ul.space-y-3 > li")).toHaveCount(2)
  await page.keyboard.press("Escape")

  const leitor = await gerador.janela("Escanear")
  await gerador.aba("Imagem")
  await leitor.locator('input[type="file"]').setInputFiles({ name: "foto.png", mimeType: "image/png", buffer: await qrPng(LINK) })
  await expect(leitor.getByRole("link", { name: "Abrir" })).toHaveAttribute("href", LINK)
  await context.setOffline(false)
})

test("depois do primeiro código, o navegador guarda a página inteira", { tag: "@todos" }, async ({ gerador, page }) => {
  await gerador.campo("inputUrl").fill(LINK)
  await gerador.gerar()
  await copiaGuardada(page)
  const guardados = await page.evaluate(async () => {
    const nome = (await caches.keys()).find((chave) => chave.startsWith("qrcode-")) ?? ""
    return (await (await caches.open(nome)).keys()).map(({ url }) => new URL(url).pathname)
  })
  const codigo = await (await page.request.get("/sw.js")).text()
  const listados: string[] = JSON.parse(/const FILES = (\[.*\])/.exec(codigo)?.[1] ?? "[]")
  expect(guardados.toSorted()).toEqual(["/", ...listados].toSorted())
  await page.reload()
  await gerador.pronto()
  await gerador.janela("Escanear")
})

test("quem só passa pela página não baixa a cópia", async ({ gerador, page }) => {
  await gerador.campo("inputUrl").fill(LINK)
  await expect(page.getByRole("img", { name: "Prévia do seu QR Code" }).first()).toBeVisible()
  expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0)
})

test("imagem compartilhada com o aplicativo abre no leitor", async ({ gerador, page }) => {
  await gerador.campo("inputUrl").fill("primeiro código")
  await gerador.gerar()
  await copiaGuardada(page)
  const png = (await qrPng(LINK)).toString("base64")
  await page.evaluate((base64) => {
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))
    const arquivos = new DataTransfer()
    arquivos.items.add(new File([bytes], "conversa.png", { type: "image/png" }))
    const form = Object.assign(document.createElement("form"), { method: "post", action: "/compartilhar", enctype: "multipart/form-data" })
    const campo = Object.assign(document.createElement("input"), { type: "file", name: "imagem", files: arquivos.files })
    form.append(campo)
    document.body.append(form)
    form.submit()
  }, png)
  const leitor = page.getByRole("dialog")
  await expect(leitor.getByRole("link", { name: "Abrir" })).toHaveAttribute("href", LINK)
  await expect(page).toHaveURL(/\/$/)

  await page.keyboard.press("Escape")
  await expect(leitor).toBeHidden()
  await gerador.janela("Escanear")
  await expect(leitor.getByRole("link", { name: "Abrir" })).toBeHidden()
})

test("texto compartilhado abre no formulário certo", async ({ gerador, page }) => {
  await gerador.campo("inputUrl").fill("primeiro código")
  await gerador.gerar()
  await copiaGuardada(page)
  await page.evaluate(() => {
    const form = Object.assign(document.createElement("form"), { method: "post", action: "/compartilhar", enctype: "multipart/form-data" })
    form.append(Object.assign(document.createElement("input"), { name: "texto", value: "tel:+5511900000000" }))
    document.body.append(form)
    form.submit()
  })
  await expect(page.locator('input[name="tipo"][value="phone"]')).toBeChecked()
  await expect(gerador.campo("telefonePara")).toHaveValue(/11.*90000.*0000/)
})

test("atalhos abrem o tipo e o leitor, e o endereço volta ao normal", { tag: "@todos" }, async ({ gerador, page }) => {
  await gerador.abrir("/?tipo=pix")
  await expect(page.locator('input[name="tipo"][value="pix"]')).toBeChecked()
  await expect(gerador.campo("pixChave")).toBeVisible()
  await expect(page).toHaveURL(/\/$/)
  await gerador.abrir("/?abrir=leitor")
  await expect(page.getByRole("dialog", { name: "ESCANEAR." })).toBeVisible()
  await expect(page).toHaveURL(/\/$/)
})
