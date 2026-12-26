import { buildQrPayload, type PayloadOptions } from "./payload"
import { recognizeScan } from "./scan-content"
import { DEFAULT_CONTENT, WIFI_ENCRYPTIONS, type QrContentFields, type TipoConteudoQR } from "./types"

export interface ScannedForm {
  tipo: TipoConteudoQR
  conteudo: Partial<QrContentFields>
}

function readForm(text: string): ScannedForm | null {
  const content = recognizeScan(text)
  switch (content.kind) {
    case "wifi": {
      const wifiEncriptacao = WIFI_ENCRYPTIONS.find((option) => option === content.security)
      return wifiEncriptacao
        ? { tipo: "wifi", conteudo: { wifiSsid: content.ssid, wifiSenha: content.password, wifiEncriptacao, wifiOculto: content.hidden } }
        : null
    }
    case "whatsapp":
      return { tipo: "whatsapp", conteudo: { whatsappPara: content.number, whatsappMensagem: content.message } }
    case "phone":
      return { tipo: "phone", conteudo: { telefonePara: content.number } }
    case "sms":
      return { tipo: "sms", conteudo: { smsPara: content.number, smsCorpo: content.message } }
    case "email":
      return { tipo: "email", conteudo: { emailPara: content.to, emailAssunto: content.subject, emailCorpo: content.body } }
    case "geo":
      return { tipo: "geo", conteudo: { geoLatitude: String(content.latitude), geoLongitude: String(content.longitude) } }
    case "pix":
      return content.valid
        ? {
            tipo: "pix",
            conteudo: {
              pixChave: content.key,
              pixNome: content.name,
              pixCidade: content.city,
              pixValor: content.amount === null ? "" : content.amount.toFixed(2),
              pixDescricao: content.description,
            },
          }
        : null
    case "link":
      switch (content.tipo) {
        case "whatsappGroup":
          return { tipo: "whatsappGroup", conteudo: { whatsappGroupLink: text } }
        case "spotify":
          return { tipo: "spotify", conteudo: { spotifyUrl: text } }
        case "zoom":
          return { tipo: "zoom", conteudo: { zoomUrl: text } }
        default:
          return null
      }
    default:
      return null
  }
}

export function formFromScan(text: string, options: PayloadOptions): ScannedForm {
  const form = readForm(text)
  if (form) {
    const rebuilt = buildQrPayload(form.tipo, { ...DEFAULT_CONTENT, ...form.conteudo }, options)
    if (rebuilt.ok && rebuilt.value === text) {
      return form
    }
  }
  return { tipo: "url", conteudo: { inputUrl: text } }
}
