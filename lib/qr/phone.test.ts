import { describe, expect, it } from "vitest"
import { formatPhone, normalizePhone, readPhone, readWhatsApp } from "./phone"

function value(reading: ReturnType<typeof readPhone>): string {
  return reading.ok ? reading.value : reading.problem
}

describe("normalizePhone", () => {
  it("tira a pontuação e mantém o + do começo", () => {
    expect(normalizePhone(" +55 (11) 9 9999-8888 ")).toBe("+5511999998888")
    expect(normalizePhone("(11) 9999-8888")).toBe("1199998888")
    expect(normalizePhone("(+55) 11 98888-7777")).toBe("+5511988887777")
  })
})

describe("readPhone", () => {
  it("completa número do Brasil com DDD", () => {
    for (const raw of ["(11) 98888-7777", "11 98888 7777", "011 98888-7777", "5511988887777", "+55 011 98888-7777", "0055 11 98888-7777"]) {
      expect(value(readPhone(raw))).toBe("+5511988887777")
    }
    expect(value(readPhone("(11) 3333-4444"))).toBe("+551133334444")
    expect(value(readPhone("55 99999-8888"))).toBe("+5555999998888")
    for (const raw of ["(11) 6123-4567", "011 6123-4567", "+55 11 6123-4567"]) {
      expect(value(readPhone(raw)), raw).toBe("+551161234567")
      expect(value(readWhatsApp(raw)), raw).toBe("+551161234567")
    }
  })

  it("mantém números curtos, 0800 e códigos", () => {
    expect(readPhone("190")).toEqual({ ok: true, value: "190", formatted: "190" })
    expect(readPhone("0800 123 4567")).toEqual({ ok: true, value: "08001234567", formatted: "0800 123 4567" })
    expect(value(readPhone("*144#"))).toBe("*144#")
    expect(value(readPhone("3333-4444"))).toBe("33334444")
  })

  it("recusa letras, dois números juntos e tamanho errado", () => {
    expect(value(readPhone("0800 FLORES"))).toBe("letters")
    expect(value(readPhone("11 98888-7777 ramal 123"))).toBe("letters")
    expect(value(readPhone("3333-4444 / 3333-5555"))).toBe("invalid")
    expect(value(readPhone("11 98888+7777"))).toBe("invalid")
    expect(value(readPhone("12"))).toBe("invalid")
    expect(value(readPhone("1".repeat(16)))).toBe("invalid")
    expect(value(readPhone("+55 98888-7777"))).toBe("areaCode")
    expect(value(readPhone("+55 10 98888-7777"))).toBe("invalid")
    expect(value(readPhone("  "))).toBe("empty")
  })

  it("aceita texto colado com marcas invisíveis e traço especial", () => {
    expect(value(readPhone("\u202a+55 11 98888\u20117777\u202c"))).toBe("+5511988887777")
  })

  it("recusa número com dígito a menos ou a mais em vez de criar outro", () => {
    for (const raw of ["11 98888-777", "11 8888-7777", "31 98888-77777", "10 98888-7777", "+55 11 98888-777", "+1 555 123 456", "+34 612 345 67"]) {
      expect(value(readPhone(raw)), raw).toBe("invalid")
      expect(value(readWhatsApp(raw)), raw).toBe("invalid")
    }
  })

  it("tira o código da operadora quando ele vem separado", () => {
    for (const raw of ["0 15 11 98888-7777", "015 (11) 98888-7777", "0-15-11-98888-7777", "0 15 11 9 8888 7777"]) {
      expect(value(readPhone(raw)), raw).toBe("+5511988887777")
      expect(value(readWhatsApp(raw)), raw).toBe("+5511988887777")
    }
    expect(value(readPhone("0 41 21 3333-4444"))).toBe("+552133334444")
    expect(value(readPhone("0 15 91 98888-7777"))).toBe("+5591988887777")
  })

  it("com 0 na frente e dígito a mais, não vira o número de outra pessoa", () => {
    for (const raw of ["(011) 98333-44445", "(011) 9833344445", "0119833344445", "011 98333-44445", "0 11 3333-4444 55", "0179328805757", "02311987000190"]) {
      expect(value(readPhone(raw)), raw).toBe("invalid")
      expect(value(readWhatsApp(raw)), raw).toBe("invalid")
    }
  })

  it("mantém os números de serviço", () => {
    expect(value(readPhone("0800 123 456"))).toBe("0800123456")
    expect(value(readPhone("0300 123 4567"))).toBe("03001234567")
    expect(value(readPhone("0303 123 4567"))).toBe("03031234567")
    expect(value(readPhone("4004-1234"))).toBe("40041234")
  })
})

describe("número sem + fora do português", () => {
  it("nunca vira número do Brasil", () => {
    for (const raw of ["(212) 555-1234", "11 4444-5555", "55 1234 5678", "51 987 654 321", "11 98888-7777", "020 7946 0958"]) {
      for (const language of ["en", "es"] as const) {
        expect(value(readPhone(raw, language)), raw).toBe("invalid")
        expect(value(readWhatsApp(raw, language)), raw).toBe("invalid")
      }
    }
    expect(value(readWhatsApp("612 345 678", "es"))).toBe("invalid")
  })

  it("aceita o que já traz o país, número curto e número local", () => {
    expect(value(readPhone("1 (212) 555-1234", "en"))).toBe("+12125551234")
    expect(value(readWhatsApp("1-555-123-4567", "en"))).toBe("+15551234567")
    expect(value(readWhatsApp("55 11 98888-7777", "es"))).toBe("+5511988887777")
    expect(value(readWhatsApp("+55 11 98888-7777", "en"))).toBe("+5511988887777")
    expect(value(readPhone("911", "en"))).toBe("911")
    expect(value(readPhone("612 345 678", "es"))).toBe("612345678")
    expect(value(readPhone("0800 555 1234", "es"))).toBe("08005551234")
  })

  it("linha de atendimento de cada país fica como foi digitada", () => {
    const linhas = [
      ...["0810 555 1234", "01 8000 123 456", "600 123 4567", "800 123 4567", "1800 123 456", "1300 123 456", "0808 157 0192"],
      ...["0120-123-456", "1800 123 4567", "0345 600 1234", "0818 123 456", "0860 123 456", "0508 123 456"],
    ]
    for (const raw of linhas) {
      for (const language of ["en", "es"] as const) {
        expect(value(readPhone(raw, language)), raw).toBe(raw.replace(/\D/g, ""))
      }
    }
    expect(value(readWhatsApp("1800-555-1234", "en"))).toBe("+18005551234")
    for (const raw of ["1-800-555-1234", "+1800 555 1234", "(+1800) 555-1234", "00 1800 555 1234"]) {
      expect(value(readPhone(raw, "en")), raw).toBe("+18005551234")
    }
  })

  it("número com código de área pede o país, mesmo começando com 03 ou 08", () => {
    for (const raw of ["0341 456 7890", "0 81 3614-0669", "0813 6140 669", "0351 422 3344", "01202 123456"]) {
      for (const language of ["en", "es"] as const) {
        expect(value(readPhone(raw, language)), raw).toBe("invalid")
      }
    }
  })

  it("reconhece o 1 do país nas formas de escrever dos Estados Unidos", () => {
    const juntos = ["12125551234", "12125551234.", "1212-555-1234", "1212 555 1234", "(1212) 555-1234", "1212 5551234", "1212555-1234"]
    for (const raw of ["1 212 555 1234", "1-212-555-1234", "1.212.555.1234", "(1) 212 555 1234", ...juntos]) {
      expect(value(readPhone(raw, "en")), raw).toBe("+12125551234")
      expect(value(readWhatsApp(raw, "es")), raw).toBe("+12125551234")
    }
  })

  it("o 1 colado em outro agrupamento não é o país", () => {
    for (const raw of ["138 1234 5678", "138-1234-5678", "13 81 23 45 67 8"]) {
      expect(value(readPhone(raw, "en")), raw).toBe("invalid")
      expect(value(readWhatsApp(raw, "es")), raw).toBe("invalid")
    }
  })
})

describe("readWhatsApp", () => {
  it("aceita número de outro país só com +", () => {
    expect(value(readWhatsApp("+34 612 345 678"))).toBe("+34612345678")
    expect(value(readWhatsApp("+1 555 123 4567"))).toBe("+15551234567")
    expect(value(readWhatsApp("12 88888-7777"))).toBe("invalid")
    expect(value(readWhatsApp("0800 123 4567"))).toBe("+558001234567")
  })

  it("recusa o que apontaria para outro número", () => {
    expect(value(readWhatsApp("98888-7777"))).toBe("areaCode")
    expect(value(readWhatsApp("10988887777"))).toBe("invalid")
    expect(value(readWhatsApp("00988887777"))).toBe("invalid")
    expect(value(readWhatsApp("123"))).toBe("invalid")
    expect(value(readWhatsApp("*144#"))).toBe("invalid")
  })
})

describe("formatPhone", () => {
  it("mostra o número como a pessoa reconhece", () => {
    expect(formatPhone("+5511988887777")).toBe("+55 (11) 98888-7777")
    expect(formatPhone("+551133334444")).toBe("+55 (11) 3333-4444")
    expect(formatPhone("+15551234567")).toBe("+1 (555) 123-4567")
    expect(formatPhone("+34612345678")).toBe("+34612345678")
  })
})
