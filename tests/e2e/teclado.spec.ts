import { expect, test } from "./base"

test("gerar pelo teclado leva ao botão de baixar", async ({ gerador, page }) => {
  await gerador.campo("inputUrl").fill("teclado")
  await gerador.botao("Gerar QR Code").focus()
  await page.keyboard.press("Enter")
  await expect(gerador.botao("Baixar PNG")).toBeFocused()
})

test("janelas devolvem o foco para o botão que abriu", { tag: "@todos" }, async ({ gerador, page }) => {
  for (const nome of ["Escanear", "Tipos", "Histórico"] as const) {
    await gerador.botao(nome).focus()
    await page.keyboard.press("Enter")
    await expect(page.getByRole("dialog")).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(page.getByRole("dialog")).toBeHidden()
    await expect(gerador.botao(nome)).toBeFocused()
  }
})

test("as setas passam pelas abas do leitor, com uma leitura na tela", async ({ gerador, page }) => {
  const janela = await gerador.janela("Escanear")
  await expect(janela.getByRole("group", { name: /^QR Code lido/ })).toBeFocused()
  const camera = janela.getByRole("tab", { name: "Câmera" })
  const imagem = janela.getByRole("tab", { name: "Imagem" })
  await camera.focus()
  for (const [tecla, aba] of [["ArrowRight", imagem], ["ArrowLeft", camera], ["ArrowRight", imagem]] as const) {
    await page.keyboard.press(tecla)
    await expect(aba).toBeFocused()
    await expect(aba).toHaveAttribute("aria-selected", "true")
  }
})

test("apagar do histórico e desfazer só com o teclado", async ({ gerador, page }) => {
  await gerador.campo("inputUrl").fill("para apagar")
  await gerador.gerar()
  const janela = await gerador.janela("Histórico")
  await page.getByRole("button", { name: /^Apagar para apagar/ }).focus()
  await page.keyboard.press("Enter")
  await expect(gerador.botao("Desfazer")).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(janela.locator("ul.space-y-3 > li")).toHaveCount(1)
})

test("limpar, resetar e começar de novo nunca perdem o foco", async ({ gerador, page }) => {
  const semFoco = () => page.evaluate(() => document.activeElement === document.body)
  const confirma = async () => {
    await page.getByRole("alertdialog").getByRole("button").last().click()
    await expect(page.getByRole("alertdialog")).toBeHidden()
    expect(await semFoco()).toBe(false)
  }
  await gerador.tipo("wifi")
  await gerador.campo("wifiSsid").fill("Cafe Demo")
  await page.getByRole("button", { name: /^Limpar/ }).first().click()
  await confirma()
  await gerador.tipo("url")
  await page.locator("#visual-opcoes [role=tabpanel] .grid-cols-4 button").nth(6).click()
  await gerador.botao("Resetar").click()
  await confirma()
  await gerador.campo("inputUrl").fill("abc")
  await gerador.gerar()
  await gerador.botao("Começar de novo").click()
  await confirma()
})

for (const tecla of ["Enter", "ArrowDown"]) {
  test(`o menu de idioma abre com ${tecla} já na primeira vez, com o foco no idioma`, async ({ gerador }) => {
    const { page } = gerador
    const botao = page.getByRole("button", { name: "PT, idioma português" })
    await botao.focus()
    await page.keyboard.press(tecla)
    await expect(page.getByRole("menuitemradio", { name: "Português" })).toBeFocused()
    await page.keyboard.press("ArrowDown")
    await expect(page.getByRole("menuitemradio", { name: "English" })).toBeFocused()
    await page.keyboard.press("Escape")
    await expect(botao).toBeFocused()
  })
}
