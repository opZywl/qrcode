import { describe, expect, it } from "vitest"
import { buildQrPayload, escapeText, escapeWifi, fitsInQr, hasAnyContent, QR_BYTE_CAPACITY, splitCoordinates } from "./payload"
import { PAYLOAD_ERROR_MESSAGES } from "./payload-messages"
import { CONTENT_TYPES, DEFAULT_CONTENT, type QrContentFields, type TipoConteudoQR } from "./types"

function build(tipo: TipoConteudoQR, patch: Partial<QrContentFields>, language: "pt" | "en" | "es" = "pt") {
  return buildQrPayload(tipo, { ...DEFAULT_CONTENT, ...patch }, { language, siteUrl: "https://qr.exemplo.com/" })
}

function valueOf(result: ReturnType<typeof build>): string {
  if (!result.ok) {
    throw new Error(`esperava sucesso, veio ${result.error}`)
  }
  return result.value
}

describe("url", () => {
  it("adiciona https em domínios e mantém texto livre", () => {
    expect(valueOf(build("url", { inputUrl: "example.com/a?b=1" }))).toBe("https://example.com/a?b=1")
    expect(valueOf(build("url", { inputUrl: "Olá mundo" }))).toBe("Olá mundo")
    expect(build("url", { inputUrl: "   " })).toEqual({ ok: false, error: "urlRequired", field: "inputUrl" })
  })
})

describe("wifi", () => {
  it("escapa caracteres especiais e omite senha quando aberta", () => {
    expect(escapeWifi('a;b,c:d"e\\')).toBe('a\\;b\\,c\\:d\\"e\\\\')
    expect(valueOf(build("wifi", { wifiSsid: "Casa;1", wifiSenha: "p:w45678", wifiEncriptacao: "WPA" }))).toBe(
      "WIFI:T:WPA;S:Casa\\;1;P:p\\:w45678;;",
    )
    expect(valueOf(build("wifi", { wifiSsid: "Aberta", wifiEncriptacao: "nopass", wifiOculto: true }))).toBe(
      "WIFI:T:nopass;S:Aberta;H:true;;",
    )
  })
})

describe("vcard", () => {
  it("gera vCard 3.0 só com os campos preenchidos", () => {
    const value = valueOf(
      build("vcard", { vcardNome: "Ana", vcardSobrenome: "Souza", vcardTelefone: "+55 (11) 98888-7777", vcardCidade: "São Paulo" }),
    )
    expect(value).toBe(
      [
        "BEGIN:VCARD",
        "VERSION:3.0",
        "N:Souza;Ana;;;",
        "FN:Ana Souza",
        "TEL;TYPE=WORK,VOICE:+5511988887777",
        "ADR;TYPE=WORK:;;;São Paulo;;;",
        "END:VCARD",
      ].join("\n"),
    )
  })

  it("escapa texto conforme a RFC", () => {
    expect(escapeText("a,b;c\\d\ne")).toBe("a\\,b\\;c\\\\d\\ne")
  })
})

describe("vevent", () => {
  it("converte o horário local para UTC", () => {
    const value = valueOf(
      build("vevent", {
        veventResumo: "Reunião",
        veventDataInicio: "2026-09-29",
        veventHoraInicio: "14:00",
        veventHoraFim: "15:30",
      }),
    )
    expect(value).toContain("DTSTART:20260929T170000Z")
    expect(value).toContain("DTEND:20260929T183000Z")
  })

  it("trata evento de dia inteiro com fim exclusivo", () => {
    const value = valueOf(
      build("vevent", { veventResumo: "Feriado", veventDataInicio: "2026-12-31", veventDiaTodo: true }),
    )
    expect(value).toContain("DTSTART;VALUE=DATE:20261231")
    expect(value).toContain("DTEND;VALUE=DATE:20270101")
  })

  it("assume 1 hora de duração sem hora de fim e valida a ordem", () => {
    expect(
      valueOf(build("vevent", { veventResumo: "A", veventDataInicio: "2026-01-10", veventHoraInicio: "23:30" })),
    ).toContain("DTEND:20260111T033000Z")
    expect(
      build("vevent", {
        veventResumo: "A",
        veventDataInicio: "2026-01-10",
        veventHoraInicio: "10:00",
        veventHoraFim: "09:00",
      }),
    ).toEqual({ ok: false, error: "eventEndBeforeStart", field: "veventHoraFim" })
    expect(build("vevent", { veventResumo: "A", veventDataInicio: "2026-02-30" })).toEqual({
      ok: false,
      error: "eventDateInvalid",
      field: "veventDataInicio",
    })
  })
})

describe("contatos e mensagens", () => {
  it("monta mailto com parâmetros codificados", () => {
    expect(valueOf(build("email", { emailPara: "a@b.com", emailAssunto: "Olá & tchau", emailCorpo: "linha 1\nlinha 2" }))).toBe(
      "mailto:a@b.com?subject=Ol%C3%A1%20%26%20tchau&body=linha%201%0Alinha%202",
    )
    expect(valueOf(build("email", { emailPara: "a?b&c@d.com" }))).toBe("mailto:a%3Fb%26c@d.com")
    for (const emailPara of ["invalido", "ana@exemplo.com.", "Ana <ana@exemplo.com>"]) {
      expect(build("email", { emailPara })).toEqual({ ok: false, error: "emailInvalid", field: "emailPara" })
    }
  })

  it("preserva o + internacional em telefone e SMS", () => {
    expect(valueOf(build("phone", { telefonePara: "+55 (11) 99999-8888" }))).toBe("tel:+5511999998888")
    expect(valueOf(build("sms", { smsPara: "+1 555 555 0100", smsCorpo: "oi" }))).toBe("SMSTO:+15555550100:oi")
  })

  it("monta link do WhatsApp e valida o tamanho do número", () => {
    expect(valueOf(build("whatsapp", { whatsappPara: "+55 11 99999-8888", whatsappMensagem: "Olá!" }))).toBe(
      "https://wa.me/5511999998888?text=Ol%C3%A1!",
    )
    expect(valueOf(build("whatsapp", { whatsappPara: "5511999998888" }))).toBe("https://wa.me/5511999998888")
    expect(build("whatsapp", { whatsappPara: "123" })).toEqual({ ok: false, error: "whatsappInvalid", field: "whatsappPara" })
  })

  it("normaliza e valida convites de grupo", () => {
    expect(valueOf(build("whatsappGroup", { whatsappGroupLink: "chat.whatsapp.com/AbCdEfGhIjKlMnOpQrStUv?mode=r_c" }))).toBe(
      "https://chat.whatsapp.com/AbCdEfGhIjKlMnOpQrStUv",
    )
    expect(build("whatsappGroup", { whatsappGroupLink: "https://evil.com/AbCdEfGhIjKlMnOpQrStUv" })).toEqual({
      ok: false,
      error: "whatsappGroupInvalid",
      field: "whatsappGroupLink",
    })
  })
})

describe("geo", () => {
  it("valida faixas de latitude e longitude", () => {
    expect(valueOf(build("geo", { geoLatitude: "-23,5505", geoLongitude: "-46.6333" }))).toBe("geo:-23.5505,-46.6333")
    expect(build("geo", { geoLatitude: "91", geoLongitude: "0" })).toEqual({ ok: false, error: "geoInvalid", field: "geoLatitude" })
  })
})

describe("links", () => {
  it("aceita apenas http(s) para mídia, reunião e lojas", () => {
    expect(valueOf(build("spotify", { spotifyUrl: "open.spotify.com/track/1" }))).toBe("https://open.spotify.com/track/1")
    expect(build("zoom", { zoomUrl: "javascript:alert(1)" })).toEqual({ ok: false, error: "meetingUrlInvalid", field: "zoomUrl" })
    expect(build("appstore", { appstorePlataforma: "ios", appstoreIosUrl: "" })).toEqual({
      ok: false,
      error: "appstoreIosRequired",
      field: "appstoreIosUrl",
    })
    expect(
      valueOf(build("appstore", { appstorePlataforma: "android", appstoreAndroidUrl: "https://play.google.com/store/apps/details?id=x" })),
    ).toBe("https://play.google.com/store/apps/details?id=x")
  })
})

describe("textos traduzidos", () => {
  it("usa rótulos no idioma escolhido e não desloca a data do cupom", () => {
    const pt = valueOf(build("cupom", { cupomCodigo: "OFF10", cupomTipo: "frete", cupomValidade: "2026-09-30" }))
    expect(pt).toBe("CUPOM: OFF10\nTIPO: FRETE GRÁTIS\nVÁLIDO ATÉ: 30/09/2026")
    const en = valueOf(build("menu", { menuNome: "Casa", menuItens: "Pão" }, "en"))
    expect(en).toBe("RESTAURANT: Casa\n\nITEMS:\nPão")
  })
})

describe("capacidade e campos obrigatórios", () => {
  it("respeita o limite do nível de correção", () => {
    expect(fitsInQr("a".repeat(QR_BYTE_CAPACITY.H), "H")).toBe(true)
    expect(fitsInQr("a".repeat(QR_BYTE_CAPACITY.H + 1), "H")).toBe(false)
    expect(fitsInQr("é".repeat(700), "H")).toBe(false)
  })

  it("mostra Limpar quando algum campo do tipo saiu do padrão", () => {
    for (const tipo of CONTENT_TYPES) {
      expect(hasAnyContent(tipo, DEFAULT_CONTENT)).toBe(false)
    }
    expect(hasAnyContent("whatsappGroup", { ...DEFAULT_CONTENT, whatsappGroupMensagem: "x" })).toBe(true)
    expect(hasAnyContent("pix", { ...DEFAULT_CONTENT, pixTipoChave: "cpf" })).toBe(true)
    expect(hasAnyContent("wifi", { ...DEFAULT_CONTENT, wifiOculto: true })).toBe(true)
    expect(hasAnyContent("url", { ...DEFAULT_CONTENT, wifiSsid: "Casa" })).toBe(false)
  })

  it("todo tipo vazio aponta o campo que falta e tem mensagem nos três idiomas", () => {
    for (const tipo of CONTENT_TYPES) {
      const result = build(tipo, {})
      expect(result.ok).toBe(false)
      if (result.ok) continue
      expect(DEFAULT_CONTENT).toHaveProperty(result.field)
      expect(Object.values(PAYLOAD_ERROR_MESSAGES[result.error]).every(Boolean)).toBe(true)
    }
  })
})

describe("texto e link", () => {
  it("não transforma arquivo nem abreviação em link", () => {
    for (const text of ["relatorio.pdf", "README.md", "Sr.Silva", "Dr.No"]) {
      expect(valueOf(build("url", { inputUrl: text }))).toBe(text)
    }
  })

  it("aceita domínio com acento e recusa endereço quebrado", () => {
    expect(valueOf(build("url", { inputUrl: "pão.com.br/ofertas" }))).toBe("https://xn--po-sia.com.br/ofertas")
    expect(valueOf(build("url", { inputUrl: "https//exemplo.com" }))).toBe("https://exemplo.com")
    expect(valueOf(build("url", { inputUrl: "http://http://exemplo.com" }))).toBe("http://exemplo.com")
    expect(valueOf(build("url", { inputUrl: "https://a.com veja isto" }))).toBe("https://a.com veja isto")
    expect(valueOf(build("url", { inputUrl: "https:\\\\exemplo.com\\a" }))).toBe("https://exemplo.com/a")
    for (const text of ["https://", "https://meu site.com", "https://exemplo,com"]) {
      expect(build("url", { inputUrl: text })).toEqual({ ok: false, error: "urlInvalid", field: "inputUrl" })
    }
  })

  it("mantém as quebras de linha do texto", () => {
    expect(valueOf(build("url", { inputUrl: "linha 1\nlinha 2" }))).toBe("linha 1\nlinha 2")
  })
})

describe("senha e nome do Wi-Fi", () => {
  it("exige senha válida em WPA e deixa a rede aberta sem senha", () => {
    const wifi = (patch: Partial<QrContentFields>) => build("wifi", { wifiSsid: "Casa", ...patch })
    expect(wifi({})).toEqual({ ok: false, error: "wifiPasswordRequired", field: "wifiSenha" })
    expect(wifi({ wifiSenha: "1234" })).toEqual({ ok: false, error: "wifiPasswordInvalid", field: "wifiSenha" })
    expect(wifi({ wifiSenha: "g".repeat(64) })).toEqual({ ok: false, error: "wifiPasswordInvalid", field: "wifiSenha" })
    expect(wifi({ wifiSenha: "a".repeat(63) }).ok).toBe(true)
    expect(wifi({ wifiSenha: "a1".repeat(32) }).ok).toBe(true)
    expect(wifi({ wifiSenha: "abcde", wifiEncriptacao: "WEP" }).ok).toBe(true)
    expect(wifi({ wifiEncriptacao: "nopass" }).ok).toBe(true)
  })

  it("mantém os espaços do nome da rede", () => {
    expect(valueOf(build("wifi", { wifiSsid: "Casa ", wifiSenha: "12345678" }))).toBe("WIFI:T:WPA;S:Casa ;P:12345678;;")
    expect(build("wifi", { wifiSsid: "  " })).toEqual({ ok: false, error: "wifiSsidRequired", field: "wifiSsid" })
  })
})

describe("campos do contato", () => {
  it("recusa email, site e telefone inválidos no campo certo", () => {
    const contact = (patch: Partial<QrContentFields>) => build("vcard", { vcardNome: "Ana", ...patch })
    expect(contact({ vcardEmail: "nao-e-email" })).toMatchObject({ error: "vcardEmailInvalid", field: "vcardEmail" })
    expect(contact({ vcardWebsite: "minha loja.com" })).toMatchObject({ error: "vcardWebsiteInvalid", field: "vcardWebsite" })
    expect(contact({ vcardWebsite: "em breve" })).toMatchObject({ error: "vcardWebsiteInvalid" })
    expect(contact({ vcardTelefone: "a combinar" })).toMatchObject({ error: "phoneLetters", field: "vcardTelefone" })
    expect(valueOf(contact({ vcardWebsite: "loja.com" }))).toContain("URL:https://loja.com\n")
    expect(valueOf(contact({}))).not.toContain("TEL")
  })
})

describe("horário do evento", () => {
  const event = (patch: Partial<QrContentFields>) => build("vevent", { veventResumo: "A", veventDataInicio: "2026-01-10", ...patch })

  it("pede a hora de início quando só há hora de fim", () => {
    expect(event({ veventHoraFim: "18:00" })).toEqual({ ok: false, error: "eventStartTimeRequired", field: "veventHoraInicio" })
    expect(event({ veventHoraFim: "18:00", veventDiaTodo: true }).ok).toBe(true)
  })

  it("recusa ano que não existe no calendário do celular", () => {
    for (const year of ["0202", "0026", "1500", "9999"]) {
      expect(event({ veventDataInicio: `${year}-03-10` }), year).toEqual({ ok: false, error: "eventDateInvalid", field: "veventDataInicio" })
      expect(build("cupom", { cupomCodigo: "DEZ", cupomValidade: `${year}-03-10` }), year).toEqual({
        ok: false,
        error: "couponDateInvalid",
        field: "cupomValidade",
      })
    }
  })

  it("aponta o campo que falta ou que está errado", () => {
    expect(build("vevent", { veventResumo: "A" })).toEqual({ ok: false, error: "eventDateRequired", field: "veventDataInicio" })
    expect(event({ veventDataFim: "2026-01-09" })).toEqual({ ok: false, error: "eventEndBeforeStart", field: "veventDataFim" })
    expect(event({ veventDataFim: "2026-02-31" })).toEqual({ ok: false, error: "eventDateInvalid", field: "veventDataFim" })
  })
})

describe("números de telefone", () => {
  it("completa o 55 do WhatsApp quando o DDD existe", () => {
    expect(valueOf(build("whatsapp", { whatsappPara: "(11) 98888-7777" }))).toBe("https://wa.me/5511988887777")
    expect(valueOf(build("whatsapp", { whatsappPara: "011 98888-7777" }))).toBe("https://wa.me/5511988887777")
    expect(build("whatsapp", { whatsappPara: "98888-7777" })).toEqual({ ok: false, error: "phoneAreaCode", field: "whatsappPara" })
  })

  it("em inglês e espanhol pede o código do país em todos os tipos", () => {
    const number = "(212) 555-1234"
    expect(build("whatsapp", { whatsappPara: number }, "en")).toEqual({ ok: false, error: "whatsappInvalid", field: "whatsappPara" })
    expect(build("phone", { telefonePara: number }, "en")).toEqual({ ok: false, error: "phoneInvalid", field: "telefonePara" })
    expect(build("sms", { smsPara: number }, "es")).toEqual({ ok: false, error: "smsInvalid", field: "smsPara" })
    expect(build("vcard", { vcardNome: "Ana", vcardTelefone: number }, "es")).toMatchObject({ error: "vcardPhoneInvalid" })
    expect(valueOf(build("pix", { pixChave: "(21) 98888-7777", pixNome: "Ana", pixCidade: "Rio" }, "en"))).toContain("0114+5521988887777")
  })

  it("não troca o número por outro em telefone e SMS", () => {
    expect(valueOf(build("phone", { telefonePara: "(+55) 11 98888-7777" }))).toBe("tel:+5511988887777")
    expect(valueOf(build("phone", { telefonePara: "*144#" }))).toBe("tel:*144%23")
    expect(valueOf(build("sms", { smsPara: "11 98888-7777", smsCorpo: "" }))).toBe("SMSTO:+5511988887777:")
    for (const number of ["11 98888-7777 ramal 123", "(11) 3333-4444 r. 22", "0800 FLORES"]) {
      expect(build("phone", { telefonePara: number })).toEqual({ ok: false, error: "phoneLetters", field: "telefonePara" })
    }
  })
})

describe("coordenadas", () => {
  it("usa seis casas e nunca notação científica", () => {
    expect(valueOf(build("geo", { geoLatitude: "0.0000005", geoLongitude: "0" }))).toBe("geo:0,0")
    expect(valueOf(build("geo", { geoLatitude: "0.0000012", geoLongitude: "0" }))).toBe("geo:0.000001,0")
    expect(valueOf(build("geo", { geoLatitude: "-0.0000001", geoLongitude: "100" }))).toBe("geo:0,100")
    expect(valueOf(build("geo", { geoLatitude: "10.500000", geoLongitude: "-46.63330899" }))).toBe("geo:10.5,-46.633309")
  })

  it("separa o par colado em um campo só", () => {
    const expected = { latitude: "-23.5505", longitude: "-46.6333" }
    for (const text of ["-23.5505, -46.6333", "-23.5505,-46.6333", "geo:-23.5505,-46.6333", "(-23.5505, -46.6333)", "-23,5505; -46,6333", "-23,5505, -46,6333"]) {
      expect(splitCoordinates(text)).toEqual(expected)
    }
    expect(splitCoordinates("-23,55")).toBeNull()
    expect(splitCoordinates("-23.55")).toBeNull()
    expect(valueOf(build("geo", { geoLatitude: "-23.5505, -46.6333" }))).toBe("geo:-23.5505,-46.6333")
    expect(build("geo", { geoLatitude: "1" })).toEqual({ ok: false, error: "geoRequired", field: "geoLongitude" })
  })
})

describe("PIX no formulário", () => {
  const pix = (patch: Partial<QrContentFields>) => build("pix", { pixNome: "Ana", pixCidade: "Recife", ...patch })

  it("pede o tipo quando o número serve para CPF e celular", () => {
    expect(pix({ pixChave: "11980000077" })).toEqual({ ok: false, error: "pixKeyAmbiguous", field: "pixTipoChave" })
    expect(valueOf(pix({ pixChave: "11980000077", pixTipoChave: "cpf" }))).toContain("011111980000077")
    expect(valueOf(pix({ pixChave: "11980000077", pixTipoChave: "phone" }))).toContain("0114+5511980000077")
  })

  it("recusa descrição maior que o espaço da chave em vez de cortar", () => {
    const pixChave = "123e4567-e12b-12d1-a456-426655440000"
    expect(pix({ pixChave, pixDescricao: "x".repeat(38) })).toEqual({ ok: false, error: "pixDescriptionTooLong", field: "pixDescricao" })
    expect(valueOf(pix({ pixChave, pixDescricao: "x".repeat(37) }))).toContain(`0237${"x".repeat(37)}`)
  })
})

describe("lojas de aplicativo", () => {
  const ios = "https://apps.apple.com/br/app/exemplo/id123456789"
  const android = "https://play.google.com/store/apps/details?id=com.exemplo.app&hl=pt"

  it("em ambos aponta para a página que escolhe a loja", () => {
    expect(valueOf(build("appstore", { appstoreIosUrl: ios, appstoreAndroidUrl: android }))).toBe(
      "https://qr.exemplo.com/app?i=123456789&a=com.exemplo.app",
    )
  })

  it("em ambos exige as lojas oficiais e em uma só aceita outro link", () => {
    expect(build("appstore", { appstoreIosUrl: android, appstoreAndroidUrl: android })).toEqual({
      ok: false,
      error: "appstoreIosOfficial",
      field: "appstoreIosUrl",
    })
    expect(build("appstore", { appstoreIosUrl: ios, appstoreAndroidUrl: "https://exemplo.com/app.apk" })).toEqual({
      ok: false,
      error: "appstoreAndroidOfficial",
      field: "appstoreAndroidUrl",
    })
    expect(valueOf(build("appstore", { appstorePlataforma: "android", appstoreAndroidUrl: "exemplo.com/app" }))).toBe("https://exemplo.com/app")
  })
})
