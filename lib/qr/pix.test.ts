import { describe, expect, it } from "vitest"
import {
  buildPixPayload,
  crc16,
  formatPixKey,
  isValidCnpj,
  isValidCpf,
  mayBecomePixAmount,
  parsePixAmount,
  pixDescriptionLimit,
  readPixKey,
  toPixText,
} from "./pix"
import type { PixTipoChave } from "./types"

function detectPixKey(raw: string, choice?: PixTipoChave) {
  const reading = readPixKey(raw, choice)
  return reading.ok ? reading.key : null
}

const BACEN_EXAMPLE =
  "00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D"

describe("crc16", () => {
  it("calcula o CRC16-CCITT do exemplo do manual do BR Code", () => {
    expect(crc16(BACEN_EXAMPLE.slice(0, -4))).toBe("1D3D")
  })
})

describe("buildPixPayload", () => {
  it("gera exatamente o payload do exemplo oficial", () => {
    const result = buildPixPayload({
      key: "123e4567-e12b-12d1-a456-426655440000",
      name: "Fulano de Tal",
      city: "BRASILIA",
    })
    expect(result).toEqual({ ok: true, payload: BACEN_EXAMPLE, key: { type: "evp", value: "123e4567-e12b-12d1-a456-426655440000" } })
  })

  it("inclui valor, remove acentos e respeita os limites de nome e cidade", () => {
    const result = buildPixPayload({
      key: "529.982.247-25",
      name: "José da Conceição Albuquerque Filho",
      city: "São José dos Campos",
      amount: "10,5",
      description: "Pedido #123",
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.payload).toContain("540510.50")
    expect(result.payload).toContain("5925Jose da Conceicao Albuque60")
    expect(result.payload).toContain("6015Sao Jose dos Ca62")
    expect(result.payload).toContain("0211Pedido #123")
    expect(result.payload).toContain("011152998224725")
    expect(result.payload.slice(-4)).toBe(crc16(result.payload.slice(0, -4)))
  })

  it("mantém o campo 26 dentro de 99 caracteres com descrição longa", () => {
    const result = buildPixPayload({
      key: "123e4567-e12b-12d1-a456-426655440000",
      name: "Fulano",
      city: "Recife",
      description: "x".repeat(200),
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const length = Number(result.payload.slice(result.payload.indexOf("26") + 2, result.payload.indexOf("26") + 4))
    expect(length).toBeLessThanOrEqual(99)
  })

  it("valida campos obrigatórios e valor", () => {
    expect(buildPixPayload({ key: "", name: "A", city: "B" })).toEqual({ ok: false, error: "pixKeyRequired" })
    expect(buildPixPayload({ key: "abc", name: "A", city: "B" })).toEqual({ ok: false, error: "pixKeyInvalid" })
    expect(buildPixPayload({ key: "fulano@exemplo.com", name: " ", city: "B" })).toEqual({ ok: false, error: "pixNameRequired" })
    expect(buildPixPayload({ key: "fulano@exemplo.com", name: "A", city: "" })).toEqual({ ok: false, error: "pixCityRequired" })
    expect(buildPixPayload({ key: "fulano@exemplo.com", name: "A", city: "B", amount: "-1" })).toEqual({
      ok: false,
      error: "pixAmountInvalid",
    })
  })
})

describe("chave no automático", () => {
  it("detecta cada tipo de chave", () => {
    expect(detectPixKey("529.982.247-25")).toEqual({ type: "cpf", value: "52998224725" })
    expect(detectPixKey("52998224725")).toEqual({ type: "cpf", value: "52998224725" })
    expect(detectPixKey("11.222.333/0001-81")).toEqual({ type: "cnpj", value: "11222333000181" })
    expect(detectPixKey("Fulano@Exemplo.com")).toEqual({ type: "email", value: "fulano@exemplo.com" })
    expect(detectPixKey("+55 (11) 99999-8888")).toEqual({ type: "phone", value: "+5511999998888" })
    expect(detectPixKey("(11) 99999-8888")).toEqual({ type: "phone", value: "+5511999998888" })
    expect(detectPixKey("123E4567-E12B-12D1-A456-426655440000")?.type).toBe("evp")
  })

  it("rejeita CPF/CNPJ com dígito verificador errado e texto livre", () => {
    expect(detectPixKey("123.456.789-00")).toBeNull()
    expect(detectPixKey("11.222.333/0001-00")).toBeNull()
    expect(detectPixKey("minha chave")).toBeNull()
  })
})

describe("validação de documentos e valor", () => {
  it("valida CPF e CNPJ", () => {
    expect(isValidCpf("52998224725")).toBe(true)
    expect(isValidCpf("11111111111")).toBe(false)
    expect(isValidCnpj("11222333000181")).toBe(true)
    expect(isValidCnpj("00000000000000")).toBe(false)
  })

  it("normaliza valores em formato brasileiro e internacional", () => {
    expect(parsePixAmount("10")).toBe("10.00")
    expect(parsePixAmount("10,5")).toBe("10.50")
    expect(parsePixAmount("1.234,56")).toBe("1234.56")
    expect(parsePixAmount("R$ 99.90")).toBe("99.90")
    expect(parsePixAmount("0")).toBeNull()
    expect(parsePixAmount("1,234.56")).toBe("1234.56")
    expect(parsePixAmount("1.234")).toBe("1234.00")
    expect(parsePixAmount("1.234.567,8")).toBe("1234567.80")
    for (const amount of ["0.500", "0.001.000", "0,500.10", "1,234", "10.5,0", "1.50,00", "1.2345,00", "12.34.56", "1.234.56", "9".repeat(11), `1${"0".repeat(21)}`]) {
      expect(parsePixAmount(amount), amount).toBeNull()
    }
    expect(parsePixAmount("abc")).toBeNull()
  })
})

describe("valor enquanto a pessoa digita", () => {
  it("não reclama no meio de um valor certo", () => {
    for (const amount of ["1.234,56", "1,234.56", "1.234.567,89", "1,234,567.89", "10,50", "0,05", "R$ 1.234,56"]) {
      for (let length = 1; length <= amount.length; length++) {
        expect(mayBecomePixAmount(amount.slice(0, length)) || amount.slice(0, length) === "R", amount.slice(0, length)).toBe(true)
      }
    }
  })

  it("avisa quando já não tem conserto", () => {
    for (const amount of ["abc", "-5", "10,5,0", "1.50,00", "0,00", "1,2345", "1..", "12.34.56"]) {
      expect(mayBecomePixAmount(amount), amount).toBe(false)
    }
  })
})

describe("tipo da chave", () => {
  it("CPF com dígito errado não vira telefone", () => {
    expect(detectPixKey("52998224726")).toBeNull()
    expect(readPixKey("52998224726", "cpf")).toEqual({ ok: false, error: "pixCpfInvalid" })
  })

  it("no automático pede a escolha quando serve para CPF e celular", () => {
    expect(isValidCpf("11980000077")).toBe(true)
    expect(readPixKey("11980000077")).toEqual({ ok: false, error: "pixKeyAmbiguous" })
    expect(detectPixKey("11980000077", "cpf")).toEqual({ type: "cpf", value: "11980000077" })
    expect(detectPixKey("11980000077", "phone")).toEqual({ type: "phone", value: "+5511980000077" })
    expect(detectPixKey("119.800.000-77")?.type).toBe("cpf")
    expect(detectPixKey("(11) 98000-0077")?.type).toBe("phone")
    expect(detectPixKey("11 98000-0077")?.type).toBe("phone")
  })

  it("celular exige DDD que existe, 9 na terceira posição e Brasil", () => {
    for (const key of ["00988887777", "10988887777", "1133334444", "+1 555 123 4567", "+55 11 3333-4444"]) {
      expect(detectPixKey(key)).toBeNull()
      expect(readPixKey(key, "phone")).toEqual({ ok: false, error: "pixPhoneInvalid" })
    }
    expect(detectPixKey("5511988887777")).toEqual({ type: "phone", value: "+5511988887777" })
  })

  it("CNPJ que começa com 0 continua CNPJ, com ou sem pontuação", () => {
    for (const key of ["02311987000190", "02 311 987 0001 90", "02.311.987/0001-90"]) {
      expect(detectPixKey(key), key).toEqual({ type: "cnpj", value: "02311987000190" })
      expect(readPixKey(key, "phone"), key).toEqual({ ok: false, error: "pixPhoneInvalid" })
    }
  })

  it("respeita a escolha da pessoa", () => {
    expect(readPixKey("fulano@exemplo.com", "cnpj")).toEqual({ ok: false, error: "pixCnpjInvalid" })
    expect(readPixKey("529.982.247-25", "email")).toEqual({ ok: false, error: "pixEmailInvalid" })
    expect(readPixKey("abc", "evp")).toEqual({ ok: false, error: "pixEvpInvalid" })
    expect(readPixKey("josé@exemplo.com", "email")).toEqual({ ok: false, error: "pixEmailInvalid" })
    expect(readPixKey(" ", "cpf")).toEqual({ ok: false, error: "pixKeyRequired" })
  })

  it("aceita o CNPJ com letras do exemplo da Receita Federal", () => {
    expect(isValidCnpj("12ABC34501DE35")).toBe(true)
    expect(detectPixKey("12.abc.345/01de-35")).toEqual({ type: "cnpj", value: "12ABC34501DE35" })
    expect(detectPixKey("12.ABC.345/01DE-36")).toBeNull()
    expect(detectPixKey("12ABC34501DE35", "cnpj")?.type).toBe("cnpj")
  })

  it("mostra a chave formatada", () => {
    const format = (raw: string) => formatPixKey(detectPixKey(raw)!)
    expect(format("52998224725")).toBe("529.982.247-25")
    expect(format("11222333000181")).toBe("11.222.333/0001-81")
    expect(format("12ABC34501DE35")).toBe("12.ABC.345/01DE-35")
    expect(format("11987654321")).toBe("+55 (11) 98765-4321")
  })
})

describe("textos do PIX", () => {
  it("troca letras estrangeiras pelas equivalentes", () => {
    expect(toPixText("Łukasz Øre")).toBe("Lukasz Ore")
    expect(toPixText("Groß & Æsir — D’Ávila")).toBe("Gross & AEsir - D'Avila")
    expect(toPixText("李")).toBe("")
  })

  it("calcula o espaço da descrição pela chave", () => {
    expect(pixDescriptionLimit(null)).toBe(62)
    expect(pixDescriptionLimit(detectPixKey("52998224725"))).toBe(62)
    expect(pixDescriptionLimit(detectPixKey("123e4567-e12b-12d1-a456-426655440000"))).toBe(37)
    expect(pixDescriptionLimit({ type: "email", value: "a".repeat(75) })).toBe(0)
  })
})
