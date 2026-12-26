import { describe, expect, it } from "vitest"
import { buildQrEventPayload, parseQrEventPayload, summarizeForLog } from "./monitoring"
import { buildQrPayload } from "./payload"
import { CONTENT_TYPES, DEFAULT_CONTENT, pickContentFields, type EntradaQRCode, type QrContentFields, type TipoConteudoQR } from "./types"

function entry(patch: Partial<EntradaQRCode>): EntradaQRCode {
  return {
    id: "1",
    tipoConteudo: "url",
    inputOriginal: "",
    valorQR: "",
    corFrente: "#000000",
    corFundo: "#FFFFFF",
    tamanho: 256,
    nivel: "H",
    margem: 4,
    timestamp: 0,
    ...patch,
  }
}

function generated(tipo: TipoConteudoQR, patch: Partial<QrContentFields>): EntradaQRCode {
  const fields = { ...DEFAULT_CONTENT, ...patch }
  const result = buildQrPayload(tipo, fields, { language: "pt", siteUrl: "https://gerador.example" })
  if (!result.ok) {
    throw new Error(`${tipo}: ${result.error}`)
  }
  return entry({ ...pickContentFields(tipo, fields), tipoConteudo: tipo, inputOriginal: result.label, valorQR: result.value })
}

const SAMPLES: Record<TipoConteudoQR, { fields: Partial<QrContentFields>; domain?: string; secrets: string[] }> = {
  url: {
    fields: { inputUrl: "https://loja.example/redefinir/tokenprivado99?chave=abc777#topo" },
    domain: "loja.example",
    secrets: ["redefinir", "tokenprivado99", "abc777", "topo"],
  },
  wifi: {
    fields: { wifiSsid: "CasaDaAna", wifiSenha: "minhasenha123" },
    secrets: ["CasaDaAna", "minhasenha123"],
  },
  whatsapp: {
    fields: { whatsappPara: "+55 11 98888-7777", whatsappMensagem: "Quero um orçamento" },
    secrets: ["98888", "7777", "orçamento"],
  },
  whatsappGroup: {
    fields: { whatsappGroupLink: "https://chat.whatsapp.com/AbCdEf1234567890", whatsappGroupMensagem: "Entre no grupo da rua" },
    secrets: ["AbCdEf1234567890", "grupo da rua"],
  },
  phone: { fields: { telefonePara: "+55 11 3333-4444" }, secrets: ["3333", "4444"] },
  vcard: {
    fields: {
      vcardNome: "Marilda",
      vcardSobrenome: "Fonseca",
      vcardOrganizacao: "Padaria Sol",
      vcardTitulo: "Gerente",
      vcardTelefone: "11 95555-6666",
      vcardEmail: "marilda@padaria.example",
      vcardWebsite: "padaria.example",
      vcardEndereco: "Rua das Flores 10",
      vcardCidade: "Campinas",
      vcardCep: "13000-111",
    },
    secrets: ["Marilda", "Fonseca", "Padaria", "Gerente", "95555", "Flores", "Campinas", "13000"],
  },
  vevent: {
    fields: {
      veventResumo: "Consulta médica",
      veventDescricao: "Levar exames",
      veventLocalizacao: "Clínica Vida",
      veventDataInicio: "2031-05-17",
      veventHoraInicio: "14:30",
    },
    secrets: ["Consulta", "exames", "Clínica", "2031", "14:30"],
  },
  email: {
    fields: { emailPara: "fulano@empresa.example", emailAssunto: "Proposta sigilosa", emailCorpo: "Segue o contrato" },
    secrets: ["fulano", "empresa.example", "sigilosa", "contrato"],
  },
  sms: {
    fields: { smsPara: "11 97777-1212", smsCorpo: "Cheguei em casa" },
    secrets: ["97777", "1212", "Cheguei"],
  },
  geo: { fields: { geoLatitude: "-23.55052", geoLongitude: "-46.633308" }, secrets: ["23.5", "46.6", "-23", "-46"] },
  pix: {
    fields: { pixChave: "+5511966665555", pixNome: "Joaquim Prado", pixCidade: "Santos", pixValor: "731,45", pixDescricao: "Aluguel" },
    secrets: ["96666", "5555", "Joaquim", "Santos", "731", "Aluguel"],
  },
  appstore: {
    fields: { appstorePlataforma: "ios", appstoreIosUrl: "https://apps.apple.com/br/app/segredo/id987654", appstoreNome: "AppDaEmpresa" },
    domain: "apps.apple.com",
    secrets: ["segredo", "987654", "AppDaEmpresa"],
  },
  spotify: {
    fields: { spotifyUrl: "https://open.spotify.com/track/xyz123abc", spotifyTitulo: "Canção Favorita", spotifyArtista: "Banda Rara" },
    domain: "open.spotify.com",
    secrets: ["xyz123abc", "Canção", "Banda"],
  },
  zoom: {
    fields: { zoomUrl: "https://zoom.example/j/81234567890?pwd=segredo55", zoomId: "812 3456 7890", zoomSenha: "segredo55", zoomTitulo: "Reunião da diretoria" },
    domain: "zoom.example",
    secrets: ["81234567890", "3456", "segredo55", "diretoria"],
  },
  menu: {
    fields: { menuNome: "Cantina da Vó", menuItens: "Lasanha", menuPreco: "R$ 48,90", menuDescricao: "Massas", menuCategoria: "Italiana" },
    secrets: ["Cantina", "Lasanha", "48,90", "Massas", "Italiana"],
  },
  cupom: {
    fields: { cupomCodigo: "VIP2077", cupomTipo: "frete", cupomValor: "R$ 63", cupomDescricao: "Só para amigos", cupomValidade: "2031-08-09" },
    secrets: ["VIP2077", "63", "amigos", "2031"],
  },
}

describe("resumo sem dado pessoal", () => {
  it.each(CONTENT_TYPES)("%s: manda só o domínio, se for link, e o tamanho", (tipo) => {
    const { fields, domain, secrets } = SAMPLES[tipo]
    const item = generated(tipo, fields)
    const payload = buildQrEventPayload(
      { ...item, habilitarCustomizacaoFrame: true, tipoFrameSelecionado: "textBottom", textoFrame: "Texto da moldura", tags: ["Etiqueta particular"] },
      "pt",
      "mobile",
    )
    const count = `${Array.from(item.valorQR).length} caracteres`
    const sent = JSON.stringify({ ...payload, resumo: payload.resumo.replace(count, "") }).toLowerCase()

    expect(payload.resumo).toBe(domain ? `${domain} (${count})` : count)
    for (const secret of [...secrets, "Texto da moldura", "Etiqueta particular"]) {
      expect(sent).not.toContain(secret.toLowerCase())
    }
  })

  it("não descreve o que foi colado no campo de texto", () => {
    const pasted: [string, string | null][] = [
      ["WIFI:T:WPA;S:Casa;P:minhasenha123;;", null],
      ["otpauth://totp/Conta?secret=ABC", null],
      ["00020126360014br.gov.bcb.pix0114+5511999998888", null],
      ["Senha do cofre: 4821", null],
      ["ana@site.example", null],
      ["javascript:alert(1)", null],
      ["https://ana:segredo@site.example/p", null],
      ["https://wa.me/5511988887777", "wa.me"],
      ["http://192.168.0.15/painel", "endereço local"],
      ["localhost:3000/admin", "endereço local"],
    ]
    for (const [text, domain] of pasted) {
      const item = generated("url", { inputUrl: text })
      const count = `${Array.from(item.valorQR).length} caracteres`
      expect(summarizeForLog(item)).toBe(domain ? `${domain} (${count})` : count)
    }
  })

  it("não diz o tipo da chave PIX nem se a rede tem senha", () => {
    expect(summarizeForLog(generated("pix", { pixChave: "529.982.247-25", pixNome: "Ana", pixCidade: "Santos" }))).toMatch(/^\d+ caracteres$/)
    expect(summarizeForLog(generated("wifi", { wifiSsid: "Praça", wifiEncriptacao: "nopass" }))).toMatch(/^\d+ caracteres$/)
    expect(summarizeForLog(generated("url", { inputUrl: "a" }))).toBe("1 caractere")
  })
})

describe("payload do evento", () => {
  it("é validado de ponta a ponta", () => {
    const payload = buildQrEventPayload(generated("wifi", { wifiSsid: "Rede", wifiSenha: "minhasenha123" }), "pt", "desktop")
    expect(parseQrEventPayload(JSON.parse(JSON.stringify(payload)))).toEqual(payload)
  })

  it("avisa só se a moldura tem texto próprio", () => {
    const frame = (patch: Partial<EntradaQRCode>) => {
      const { moldura, textoMoldura } = buildQrEventPayload(entry({ valorQR: "oi", ...patch }), "pt", "mobile")
      return { moldura, textoMoldura }
    }
    const active = { habilitarCustomizacaoFrame: true, textoFrame: "[Abrir](https://evil.example)" }
    expect(frame({ ...active, tipoFrameSelecionado: "textBottom" })).toEqual({ moldura: "textBottom", textoMoldura: true })
    expect(frame({ ...active, tipoFrameSelecionado: "textBottom", textoFrame: "  " })).toEqual({ moldura: "textBottom", textoMoldura: false })
    expect(frame({ ...active, tipoFrameSelecionado: "simpleBorder" })).toEqual({ moldura: "simpleBorder", textoMoldura: false })
    expect(frame({ ...active, tipoFrameSelecionado: "textBottom", habilitarCustomizacaoFrame: false })).toEqual({
      moldura: "none",
      textoMoldura: false,
    })
  })

  it("rejeita campos inválidos", () => {
    const payload = buildQrEventPayload(entry({ valorQR: "https://a.com" }), "pt", "mobile")
    expect(parseQrEventPayload({ ...payload, tipo: "hack" })).toBeNull()
    expect(parseQrEventPayload({ ...payload, corFrente: "red" })).toBeNull()
    expect(parseQrEventPayload({ ...payload, textoMoldura: "Promo" })).toBeNull()
    expect(parseQrEventPayload(null)).toBeNull()
    expect(parseQrEventPayload({ ...payload, resumo: "x".repeat(5000) })?.resumo.length).toBe(200)
  })
})
