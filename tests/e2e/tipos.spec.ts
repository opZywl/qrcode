import { expect, test } from "./base"

const APPLE = "https://apps.apple.com/br/app/exemplo/id1234567890"
const ANDROID = "https://play.google.com/store/apps/details?id=xyz.lucaslima.exemplo"
const PIX = "123e4567-e12b-12d1-a456-426655440000"

const CASOS: { tipo: string; campos: Record<string, string>; espera: RegExp }[] = [
  { tipo: "url", campos: { inputUrl: "lucas-lima.xyz" }, espera: /^https:\/\/lucas-lima\.xyz\/?$/ },
  { tipo: "wifi", campos: { wifiSsid: "Cafe Demo; sala 2", wifiSenha: "senha:exemplo\\1" }, espera: /^WIFI:T:WPA;S:Cafe Demo\\; sala 2;P:senha\\:exemplo\\\\1;;$/ },
  { tipo: "whatsapp", campos: { whatsappPara: "(11) 90000-0000", whatsappMensagem: "Olá, tudo bem? ¥$" }, espera: /^https:\/\/wa\.me\/5511900000000\?text=Ol%C3%A1/ },
  { tipo: "whatsappGroup", campos: { whatsappGroupLink: "https://chat.whatsapp.com/ExemploDeConvite000000", whatsappGroupMensagem: "Bem-vindo ao grupo" }, espera: /^https:\/\/chat\.whatsapp\.com\/ExemploDeConvite000000$/ },
  { tipo: "phone", campos: { telefonePara: "+55 11 90000-0000" }, espera: /^tel:\+5511900000000$/ },
  { tipo: "vcard", campos: { vcardNome: "Lucas", vcardSobrenome: "Lima", vcardOrganizacao: "Zywl, dev", vcardEmail: "contato@lucas-lima.dev", vcardWebsite: "lucas-lima.xyz", vcardCidade: "São Paulo" }, espera: /BEGIN:VCARD[\s\S]*N:Lima;Lucas;;;[\s\S]*ORG:Zywl\\, dev[\s\S]*EMAIL:contato@lucas-lima\.dev[\s\S]*URL:https:\/\/lucas-lima\.xyz[\s\S]*END:VCARD/ },
  { tipo: "vevent", campos: { veventResumo: "Ensaio aberto", veventLocalizacao: "Sala 2", veventDataInicio: "2027-03-10", veventHoraInicio: "19:30", veventDataFim: "2027-03-10", veventHoraFim: "21:00" }, espera: /SUMMARY:Ensaio aberto\nLOCATION:Sala 2\nDTSTART:20270310T223000Z\nDTEND:20270311T000000Z/ },
  { tipo: "email", campos: { emailPara: "contato@lucas-lima.dev", emailAssunto: "Oi & tchau", emailCorpo: "Linha 1\nLinha 2" }, espera: /^mailto:contato@lucas-lima\.dev\?subject=Oi%20%26%20tchau&body=Linha%201%0D?%?0?A?Linha%202|^mailto:contato@lucas-lima\.dev\?subject=Oi%20%26%20tchau&body=Linha%201%0ALinha%202$/ },
  { tipo: "sms", campos: { smsPara: "11900000000", smsCorpo: "Oi, é o Zywl" }, espera: /^SMSTO:\+5511900000000:Oi, é o Zywl$/ },
  { tipo: "geo", campos: { geoLatitude: "-23.55052", geoLongitude: "-46.633308" }, espera: /^geo:-23\.55052,-46\.633308$/ },
  { tipo: "pix", campos: { pixChave: PIX, pixNome: "Fulano de Tal", pixCidade: "Brasília", pixValor: "10,50", pixDescricao: "Cafe" }, espera: /^000201[\s\S]*br\.gov\.bcb\.pix[\s\S]*123e4567-e12b-12d1-a456-426655440000[\s\S]*540510\.50[\s\S]*5913Fulano de Tal6008Brasilia[\s\S]*6304[0-9A-F]{4}$/ },
  { tipo: "appstore", campos: { appstoreIosUrl: APPLE, appstoreAndroidUrl: ANDROID, appstoreNome: "Exemplo" }, espera: /\/app\?/ },
  { tipo: "spotify", campos: { spotifyUrl: "https://open.spotify.com/track/0000000000000000000000", spotifyTitulo: "Música" }, espera: /^https:\/\/open\.spotify\.com\/track\/0{22}$/ },
  { tipo: "zoom", campos: { zoomUrl: "https://meet.google.com/aaa-bbbb-ccc", zoomTitulo: "Reunião" }, espera: /^https:\/\/meet\.google\.com\/aaa-bbbb-ccc$/ },
  { tipo: "menu", campos: { menuNome: "Cafe Demo", menuCategoria: "Bebidas", menuItens: "Café\nChá", menuPreco: "A partir de R$ 5,00" }, espera: /^RESTAURANTE: Cafe Demo\n\nCATEGORIA: Bebidas\n\nITENS:\nCafé\nChá\n\nPREÇOS: A partir de R\$ 5,00$/ },
  { tipo: "cupom", campos: { cupomCodigo: "ZYWL20", cupomValor: "20%", cupomValidade: "2027-12-31" }, espera: /^CUPOM: ZYWL20\nTIPO: DESCONTO\nVALOR: 20%\nVÁLIDO ATÉ: 31\/12\/2027$/ },
]

for (const { tipo, campos, espera } of CASOS) {
  test(`${tipo}: gera, baixa em PNG e SVG, e dois leitores leem de volta`, { tag: "@todos" }, async ({ gerador, page }) => {
    await gerador.tipo(tipo)
    for (const [campo, valor] of Object.entries(campos)) {
      await gerador.campo(campo).fill(valor)
    }
    await gerador.gerar()
    await gerador.leitura()

    await gerador.botao("Ver o conteúdo").click()
    if (tipo === "wifi") {
      await gerador.botao("Mostrar senha").last().click()
    }
    const mostrado = await page.locator("p.font-mono.break-all").evaluate((element) => element.textContent)
    expect(mostrado).toMatch(espera)

    for (const formato of ["PNG", "SVG"] as const) {
      const arquivo = await gerador.baixar(formato)
      expect(arquivo.nome).toMatch(new RegExp(`\\.${formato.toLowerCase()}$`))
      expect(arquivo.zxing, `${formato} no ZXing`).toBe(mostrado)
      expect(arquivo.jsqr, `${formato} no jsQR`).toBe(mostrado)
    }
  })
}
