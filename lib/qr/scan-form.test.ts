import { describe, expect, it } from "vitest"
import { buildQrPayload } from "./payload"
import { formFromScan } from "./scan-form"
import { DEFAULT_CONTENT, type QrContentFields, type TipoConteudoQR } from "./types"

const OPTIONS = { language: "pt", siteUrl: "https://exemplo.lucas-lima.xyz" } as const

function payload(tipo: TipoConteudoQR, fields: Partial<QrContentFields>) {
  const result = buildQrPayload(tipo, { ...DEFAULT_CONTENT, ...fields }, OPTIONS)
  if (!result.ok) {
    throw new Error(result.error)
  }
  return result.value
}

const RETURNS: [TipoConteudoQR, Partial<QrContentFields>][] = [
  ["wifi", { wifiSsid: "Cafe Demo; sala 2", wifiSenha: "senha:exemplo\\1", wifiEncriptacao: "WPA", wifiOculto: true }],
  ["wifi", { wifiSsid: "Aberta", wifiSenha: "", wifiEncriptacao: "nopass", wifiOculto: false }],
  ["whatsapp", { whatsappPara: "+5511900000000", whatsappMensagem: "Olá, tudo bem?" }],
  ["whatsappGroup", { whatsappGroupLink: "https://chat.whatsapp.com/ExemploDeConvite000000" }],
  ["phone", { telefonePara: "+5511900000000" }],
  ["sms", { smsPara: "+5511900000000", smsCorpo: "Oi: tudo bem?" }],
  ["email", { emailPara: "contato@lucas-lima.dev", emailAssunto: "Oi & tchau", emailCorpo: "Linha 1\nLinha 2" }],
  ["geo", { geoLatitude: "-23.55052", geoLongitude: "-46.633308" }],
  ["spotify", { spotifyUrl: "https://open.spotify.com/track/0000000000000000000000" }],
  ["zoom", { zoomUrl: "https://meet.google.com/aaa-bbbb-ccc" }],
  ["pix", { pixChave: "123e4567-e12b-12d1-a456-426655440000", pixNome: "Fulano de Tal", pixCidade: "Brasilia", pixValor: "10.50", pixDescricao: "Cafe" }],
]

describe("formFromScan", () => {
  it.each(RETURNS)("opens the %s form with the same content", (tipo, fields) => {
    const text = payload(tipo, fields)
    const form = formFromScan(text, OPTIONS)
    expect(form.tipo).toBe(tipo)
    expect(form.conteudo).toMatchObject(fields)
    expect(payload(form.tipo, form.conteudo)).toBe(text)
  })

  it.each([
    "um texto qualquer",
    "https://lucas-lima.xyz/projects",
    "WIFI:S:Rede;T:WPA;P:senha-de-exemplo;;",
    "WIFI:T:SAE;S:Rede;P:senha-de-exemplo;;",
    "tel:11 90000-0000",
    "geo:-23.5505200,-46.6333080",
    "sms:+5511900000000",
    "BEGIN:VCARD\nVERSION:3.0\nN:Lima;Lucas;;;\nFN:Lucas Lima\nEND:VCARD",
    "https://wa.me/5511900000000?text=Oi&lang=pt",
  ])("keeps %s as text when a form would change it", (text) => {
    expect(formFromScan(text, OPTIONS)).toEqual({ tipo: "url", conteudo: { inputUrl: text } })
  })
})
