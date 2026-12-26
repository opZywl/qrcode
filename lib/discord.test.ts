import { describe, expect, it } from "vitest"
import { buildDiscordMessage, formatBrasilia, isDiscordWebhookUrl } from "./discord"
import { FRAME_LABELS } from "./qr/labels"
import { LOCAL_ADDRESS, type QrEventPayload } from "./qr/monitoring"
import { FRAME_TYPES } from "./qr/types"

const EVENT: QrEventPayload = {
  tipo: "url",
  caracteres: 42,
  dominio: "loja.example",
  tamanho: 256,
  nivel: "H",
  margem: 4,
  corFrente: "#000000",
  corFundo: "#FFFFFF",
  logo: true,
  fundo: false,
  moldura: "textBottom",
  textoMoldura: true,
  idioma: "pt",
  dispositivo: "mobile",
}

describe("formatBrasilia", () => {
  it("usa o horário de Brasília independentemente do fuso do servidor", () => {
    const formatted = formatBrasilia(new Date("2026-09-29T16:59:16Z"))
    expect(formatted).toContain("29/09/2026")
    expect(formatted).toContain("13:59:16")
  })
})

describe("buildDiscordMessage", () => {
  it("monta o embed com timestamp nativo do Discord e sem menções", () => {
    const now = new Date("2026-09-29T16:59:16Z")
    const message = buildDiscordMessage(EVENT, "BR", now)
    const fields = Object.fromEntries(message.embeds[0].fields.map((field) => [field.name, field.value]))

    expect(message.allowed_mentions).toEqual({ parse: [] })
    expect(fields["Criado em"]).toContain("13:59:16 (horário de Brasília)")
    expect(fields["Criado em"]).toContain(`<t:${Math.floor(now.getTime() / 1000)}:F>`)
    expect(fields["Conteúdo"]).toBe("```loja.example (42 caracteres)```")
    expect(fields["Personalizações"]).toBe("Logo\nMoldura: Texto embaixo (texto próprio)")
    expect(fields["Origem"]).toBe("BR • Mobile • PT")
    expect(message.embeds[0].timestamp).toBe("2026-09-29T16:59:16.000Z")
  })
})

describe("campos do embed", () => {
  it("diz o domínio só quando há um, e o tamanho sempre", () => {
    const content = (patch: Partial<QrEventPayload>) =>
      buildDiscordMessage({ ...EVENT, ...patch }, "BR", new Date(0)).embeds[0].fields.find((field) => field.name === "Conteúdo")?.value
    expect(content({ dominio: null })).toBe("```42 caracteres```")
    expect(content({ dominio: null, caracteres: 1 })).toBe("```1 caractere```")
    expect(content({ dominio: LOCAL_ADDRESS })).toBe("```endereço local (42 caracteres)```")
  })

  it("usa os mesmos nomes de moldura da tela", () => {
    for (const moldura of FRAME_TYPES.filter((tipo) => tipo !== "none")) {
      const message = buildDiscordMessage({ ...EVENT, logo: false, moldura, textoMoldura: false }, "BR", new Date(0))
      expect(message.embeds[0].fields.find((field) => field.name === "Personalizações")?.value).toBe(`Moldura: ${FRAME_LABELS[moldura].pt}`)
    }
  })

  it("ignora país que não é um código de duas letras", () => {
    const origin = (country: string | null) =>
      buildDiscordMessage(EVENT, country, new Date(0)).embeds[0].fields.find((field) => field.name === "Origem")?.value
    expect(origin("[Abrir](https://evil.example)")).toBe("?? • Mobile • PT")
    expect(origin(null)).toBe("?? • Mobile • PT")
    expect(origin("pt")).toBe("PT • Mobile • PT")
  })
})

describe("isDiscordWebhookUrl", () => {
  it("aceita apenas URLs de webhook do Discord", () => {
    expect(isDiscordWebhookUrl("https://discord.com/api/webhooks/123456789012345678/abcdefghijklmnopqrstuvwxyz_-0123456789")).toBe(true)
    expect(isDiscordWebhookUrl("https://discordapp.com/api/webhooks/123456789012345678/abcdefghijklmnopqrstuvwxyz")).toBe(true)
    expect(isDiscordWebhookUrl("http://discord.com/api/webhooks/1/abc")).toBe(false)
    expect(isDiscordWebhookUrl("https://evil.com/api/webhooks/123456789012345678/abcdefghijklmnopqrstuvwxyz")).toBe(false)
    expect(isDiscordWebhookUrl(undefined)).toBe(false)
  })
})
