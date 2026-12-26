import { describe, expect, it } from "vitest"
import { buildQrPayload } from "./payload"
import { maskSecrets, openableUrl, recognizeScan, scanType } from "./scan-content"
import { scanTitle, scanTypeName, summarizeScan } from "./scan-summary"
import { DEFAULT_CONTENT, type QrContentFields, type TipoConteudoQR } from "./types"

function generated(tipo: TipoConteudoQR, fields: Partial<QrContentFields>): string {
  const result = buildQrPayload(tipo, { ...DEFAULT_CONTENT, ...fields }, { language: "pt", siteUrl: "https://gerador.exemplo.com" })
  if (!result.ok) {
    throw new Error(`${tipo} deveria ser gerado`)
  }
  return result.value
}

function rows(text: string, language: "pt" | "en" | "es" = "pt") {
  return summarizeScan(recognizeScan(text), text, language).map(({ label, value }) => [label, value.replace(/\s/g, " ")])
}

describe("botão Abrir", () => {
  it("só aceita http ou https escrito por extenso", () => {
    expect(openableUrl("https://exemplo.com/a")?.host).toBe("exemplo.com")
    expect(openableUrl(" HTTP://exemplo.com ")?.protocol).toBe("http:")
    for (const text of [
      "Sr.Silva",
      "exemplo.com",
      "https//exemplo.com",
      "https:/exemplo.com",
      "https://",
      "https://meu site.com",
      "https://exemplo.com e mais texto",
      "http://http://exemplo.com",
      "https://banco.com.br@exemplo.net/",
      "javascript:alert(1)",
    ]) {
      expect(openableUrl(text), text).toBeNull()
    }
  })

  it("mostra o domínio inteiro, sem cortar o dono real", () => {
    expect(rows("https://www.banco.com.br.acesso-seguro.exemplo.net/entrar")).toEqual([
      ["Site", "www.banco.com.br.acesso-seguro.exemplo.net"],
    ])
  })
})

describe("reconhecimento do tipo", () => {
  it.each<[TipoConteudoQR, Partial<QrContentFields>]>([
    ["url", { inputUrl: "https://exemplo.com" }],
    ["url", { inputUrl: "Um texto qualquer" }],
    ["wifi", { wifiSsid: "Casa", wifiSenha: "12345678" }],
    ["whatsapp", { whatsappPara: "+55 11 99999-0000", whatsappMensagem: "Oi" }],
    ["whatsappGroup", { whatsappGroupLink: "https://chat.whatsapp.com/ABCDEFGHIJ1234567890ab" }],
    ["phone", { telefonePara: "+55 11 99999-0000" }],
    ["vcard", { vcardNome: "Ana", vcardSobrenome: "Souza" }],
    ["vevent", { veventResumo: "Festa", veventDataInicio: "2026-05-10" }],
    ["email", { emailPara: "ana@exemplo.com" }],
    ["sms", { smsPara: "+5511999990000", smsCorpo: "Oi" }],
    ["geo", { geoLatitude: "-23.55", geoLongitude: "-46.63" }],
    ["pix", { pixChave: "ana@exemplo.com", pixNome: "Ana Souza", pixCidade: "São Paulo" }],
    ["appstore", { appstorePlataforma: "ios", appstoreIosUrl: "https://apps.apple.com/br/app/id1" }],
    [
      "appstore",
      { appstoreIosUrl: "https://apps.apple.com/br/app/id123456789", appstoreAndroidUrl: "https://play.google.com/store/apps/details?id=com.exemplo.app" },
    ],
    ["spotify", { spotifyUrl: "https://open.spotify.com/track/1" }],
    ["spotify", { spotifyUrl: "https://youtu.be/abc" }],
    ["zoom", { zoomUrl: "https://us02web.zoom.us/j/123" }],
    ["zoom", { zoomUrl: "https://meet.google.com/abc-defg-hij" }],
    ["menu", { menuNome: "Cantina", menuItens: "Pizza" }],
    ["cupom", { cupomCodigo: "DEZ", cupomValor: "10%" }],
  ])("reconhece %s feito pelo próprio gerador: %o", (tipo, fields) => {
    expect(scanType(recognizeScan(generated(tipo, fields)))).toBe(tipo)
  })

  it("reconhece o formato antigo de aplicativo para iOS e Android", () => {
    expect(rows("APP:Meu app|iOS:https://apps.apple.com/app/id1|Android:https://play.google.com/store/apps/details?id=a.b")).toEqual([
      ["Aplicativo", "Meu app"],
    ])
  })

  it("dá nome certo a link e a texto", () => {
    expect(scanTypeName(recognizeScan("https://exemplo.com"), "pt")).toBe("Link")
    expect(scanTypeName(recognizeScan("Sr.Silva"), "pt")).toBe("Texto")
    expect(scanTypeName(recognizeScan("tel:190"), "es")).toBe("Teléfono")
  })

  it("não confunde domínio parecido", () => {
    expect(scanType(recognizeScan("https://notspotify.com/track/1"))).toBe("url")
    expect(scanType(recognizeScan("https://wa.me.exemplo.net/5511"))).toBe("url")
  })
})

describe("rede Wi-Fi", () => {
  it("lê nome, segurança e senha com caracteres especiais", () => {
    const text = generated("wifi", { wifiSsid: "Casa;1", wifiSenha: 'a:b;c\\"d', wifiOculto: true })
    expect(recognizeScan(text)).toEqual({ kind: "wifi", ssid: "Casa;1", security: "WPA", password: 'a:b;c\\"d', hidden: true })
    expect(summarizeScan(recognizeScan(text), text, "pt")).toMatchObject([
      { label: "Nome da rede", value: "Casa;1" },
      { label: "Segurança", value: "WPA/WPA2/WPA3" },
      { label: "Senha", value: 'a:b;c\\"d', secret: true },
      { label: "Rede oculta", value: "Sim" },
    ])
  })

  it("aceita os campos em qualquer ordem, com aspas e sem segurança", () => {
    expect(recognizeScan('WIFI:S:"Casa";P:segredo;;')).toMatchObject({ ssid: "Casa", security: "WPA", password: "segredo" })
    expect(rows("WIFI:S:Aberta;;")).toEqual([
      ["Nome da rede", "Aberta"],
      ["Segurança", "Sem senha"],
    ])
  })

  it("esconde a senha no texto completo e na lista", () => {
    const text = "WIFI:T:WPA;S:P:asso;P:min\\;ha123;;"
    expect(maskSecrets(text)).toBe("WIFI:T:WPA;S:P:asso;P:••••••••;;")
    expect(maskSecrets(` ${text}`)).not.toContain("ha123")
    expect(scanTitle(recognizeScan(text), text)).toBe("P:asso")
    expect(scanTitle(recognizeScan("WIFI:P:segredo;;"), "WIFI:P:segredo;;")).not.toContain("segredo")
    expect(maskSecrets("https://exemplo.com/?P:1")).toBe("https://exemplo.com/?P:1")
  })
})

describe("PIX", () => {
  const fields = { pixChave: "ana@exemplo.com", pixNome: "Ana Souza", pixCidade: "São Paulo", pixDescricao: "Bolo" }

  it("mostra nome, cidade e valor", () => {
    expect(rows(generated("pix", { ...fields, pixValor: "1234,5" }))).toEqual([
      ["Nome", "Ana Souza"],
      ["Cidade", "Sao Paulo"],
      ["Valor", "R$ 1.234,50"],
      ["Chave PIX", "ana@exemplo.com"],
      ["Descrição", "Bolo"],
    ])
    expect(rows(generated("pix", fields))).toContainEqual(["Valor", "Definido na hora de pagar"])
  })

  it("não mostra dados de um código alterado", () => {
    const text = generated("pix", { ...fields, pixValor: "10" }).replace("Ana Souza", "Eva Souza")
    expect(recognizeScan(text)).toEqual({ kind: "pix", valid: false })
    expect(rows(text)).toEqual([])
  })
})

describe("resumos", () => {
  it("contato do gerador e contato de outros programas", () => {
    expect(
      rows(
        generated("vcard", {
          vcardNome: "Ana",
          vcardSobrenome: "Souza",
          vcardOrganizacao: "Doces, Ltda",
          vcardTelefone: "+55 11 99999-0000",
          vcardEmail: "ana@exemplo.com",
          vcardEndereco: "Rua A; 10",
          vcardCidade: "Santos",
        }),
      ),
    ).toEqual([
      ["Nome", "Ana Souza"],
      ["Empresa", "Doces, Ltda"],
      ["Telefone", "+5511999990000"],
      ["Email", "ana@exemplo.com"],
      ["Endereço", "Rua A; 10, Santos"],
    ])
    const old = "BEGIN:VCARD\r\nVERSION:2.1\r\nN;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:Concei=C3=A7=C3=A3o;Jos=C3=\r\n=A9;;;\r\nTEL;CELL:123\r\nTEL;HOME:456\r\nEND:VCARD"
    expect(rows(old)).toEqual([
      ["Nome", "José Conceição"],
      ["Telefone", "123"],
      ["Telefone", "456"],
    ])
    expect(rows("MECARD:N:Souza,Ana;TEL:123;EMAIL:ana@exemplo.com;;")).toEqual([
      ["Nome", "Ana Souza"],
      ["Telefone", "123"],
      ["Email", "ana@exemplo.com"],
    ])
  })

  it("mantém o ponto e vírgula do fim do nome", () => {
    const text = generated("vcard", { vcardNome: "Ana;", vcardOrganizacao: "Doces;", vcardEndereco: "Rua A\\;", vcardCidade: "Santos;" })
    expect(recognizeScan(text)).toMatchObject({ name: "Ana;", organization: "Doces;", address: "Rua A\\;, Santos;" })
  })

  it("evento com hora, de dia inteiro e dentro de um calendário", () => {
    const timed = rows(
      generated("vevent", {
        veventResumo: "Festa",
        veventLocalizacao: "Rua A, 10",
        veventDataInicio: "2026-05-10",
        veventHoraInicio: "20:00",
        veventHoraFim: "22:30",
      }),
    )
    expect(timed).toEqual([
      ["Evento", "Festa"],
      ["Início", "10 de mai. de 2026, 20:00"],
      ["Fim", "10 de mai. de 2026, 22:30"],
      ["Local", "Rua A, 10"],
    ])
    expect(rows(generated("vevent", { veventResumo: "Feira", veventDataInicio: "2026-05-10", veventDataFim: "2026-05-12", veventDiaTodo: true }))).toEqual([
      ["Evento", "Feira"],
      ["Início", "10 de mai. de 2026"],
      ["Fim", "12 de mai. de 2026"],
    ])
    expect(rows(generated("vevent", { veventResumo: "Feira", veventDataInicio: "2026-05-10", veventDiaTodo: true }))).toHaveLength(2)
    const calendar = "BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nSUMMARY:Call\r\nDTSTART;TZID=America/New_York:20260510T090000\r\nEND:VEVENT\r\nEND:VCALENDAR"
    expect(rows(calendar)).toEqual([
      ["Evento", "Call"],
      ["Início", "10 de mai. de 2026, 09:00 (America/New_York)"],
    ])
  })

  it("mensagens, telefone e localização", () => {
    expect(rows(generated("email", { emailPara: "ana@exemplo.com", emailAssunto: "Olá & tchau", emailCorpo: "Linha 1\nLinha 2" }))).toEqual([
      ["Para", "ana@exemplo.com"],
      ["Assunto", "Olá & tchau"],
      ["Mensagem", "Linha 1 Linha 2"],
    ])
    expect(rows("MATMSG:TO:ana@exemplo.com;SUB:Oi;BODY:Tudo bem?;;")).toHaveLength(3)
    expect(rows(generated("sms", { smsPara: "+5511999990000", smsCorpo: "às 10:30" }))).toEqual([
      ["Para", "+5511999990000"],
      ["Mensagem", "às 10:30"],
    ])
    expect(rows("sms:123?body=Oi%20Ana")).toEqual([
      ["Para", "123"],
      ["Mensagem", "Oi Ana"],
    ])
    expect(rows("tel:+5511999990000", "en")).toEqual([["Phone", "+5511999990000"]])
    expect(rows(generated("geo", { geoLatitude: "-23,55", geoLongitude: "-46.63" }))).toEqual([
      ["Latitude", "-23.55"],
      ["Longitude", "-46.63"],
    ])
    expect(recognizeScan("geo:120,10")).toEqual({ kind: "text" })
    expect(rows(generated("whatsapp", { whatsappPara: "5511999990000", whatsappMensagem: "Olá" }))).toEqual([
      ["Site", "wa.me"],
      ["Telefone", "+5511999990000"],
      ["Mensagem", "Olá"],
    ])
  })

  it("corta o título longo da lista", () => {
    const text = "a".repeat(80)
    expect(scanTitle(recognizeScan(text), text)).toBe(`${"a".repeat(60)}…`)
  })
})
