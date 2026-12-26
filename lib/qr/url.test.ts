import { describe, expect, it } from "vitest"
import { hasSpaceInLink, isBrokenHttpText, isValidEmail, mayBeWebAddress, normalizeUrlInput, normalizeWhatsAppGroupLink, toHttpUrl, toLinkUrl, withAsciiHost } from "./url"

describe("normalizeUrlInput", () => {
  it("corrige e completa URLs", () => {
    expect(normalizeUrlInput("  https://a.com  ")).toBe("https://a.com")
    expect(normalizeUrlInput("https:example.com")).toBe("https://example.com")
    expect(normalizeUrlInput("http:/example.com")).toBe("http://example.com")
    expect(normalizeUrlInput("www.example.com.br/x")).toBe("https://www.example.com.br/x")
    expect(normalizeUrlInput("localhost:3000/teste")).toBe("http://localhost:3000/teste")
    expect(normalizeUrlInput("192.168.0.1")).toBe("http://192.168.0.1")
  })

  it("mantém textos e outros esquemas intactos", () => {
    expect(normalizeUrlInput("mailto:a@b.com")).toBe("mailto:a@b.com")
    expect(normalizeUrlInput("texto com espaço.com")).toBe("texto com espaço.com")
    expect(normalizeUrlInput("12:30")).toBe("12:30")
  })
})

describe("o que é link e o que é texto", () => {
  it("arquivo, abreviação e versão continuam como texto", () => {
    for (const text of ["relatorio.pdf", "README.md", "Sr.Silva", "fotos.zip", "Dr.No", "node.js", "v1.2", "300.1.1.1", "https"]) {
      expect(normalizeUrlInput(text)).toBe(text)
    }
  })

  it("endereço de site vira link", () => {
    expect(normalizeUrlInput("pão.com.br")).toBe("https://pão.com.br")
    expect(normalizeUrlInput("Exemplo.com")).toBe("https://Exemplo.com")
    expect(normalizeUrlInput("obsidian.md/ajuda")).toBe("https://obsidian.md/ajuda")
    expect(normalizeUrlInput("www.exemplo.zip")).toBe("https://www.exemplo.zip")
    expect(normalizeUrlInput("wa.me/5511988887777")).toBe("https://wa.me/5511988887777")
    expect(normalizeUrlInput("loja.app:8080/x")).toBe("https://loja.app:8080/x")
  })

  it("finais que também são palavras só valem em caixa única", () => {
    for (const site of ["minhaloja.menu", "lojadamaria.moda", "natal.promo", "studio.salon", "minha.casa", "CASA.MENU"]) {
      expect(normalizeUrlInput(site)).toBe(`https://${site}`)
    }
    for (const text of ["fim.Final", "ok.Bom", "Pedro.Pink", "promo.fim", "Joao.Silva", "arquivo.pdf", "999.999.999.999"]) {
      expect(normalizeUrlInput(text)).toBe(text)
    }
  })

  it("avisa quando um endereço raro ficaria como texto", () => {
    expect(mayBeWebAddress("barco.yachts")).toBe(true)
    expect(mayBeWebAddress("exemplo.com")).toBe(false)
    expect(mayBeWebAddress("relatorio.pdf")).toBe(false)
    expect(mayBeWebAddress("duas palavras.com")).toBe(false)
    expect(mayBeWebAddress("texto")).toBe(false)
  })

  it("avisa quando o espaço transforma o link em texto", () => {
    for (const text of ["https://exemplo.com/meu arquivo.pdf", "https://a.com veja isto", "www.exemplo.com/a b"]) {
      expect(hasSpaceInLink(text), text).toBe(true)
    }
    for (const text of ["https://exemplo.com/a", " https://exemplo.com ", "https://meu site.com", "veja https://a.com aqui", "texto comum"]) {
      expect(hasSpaceInLink(text), text).toBe(false)
    }
  })

  it("conserta http escrito errado", () => {
    expect(normalizeUrlInput("https//exemplo.com")).toBe("https://exemplo.com")
    expect(normalizeUrlInput("http://http://exemplo.com")).toBe("http://exemplo.com")
    expect(normalizeUrlInput("https://https//exemplo.com")).toBe("https://exemplo.com")
    expect(normalizeUrlInput("https://a.com/?u=http://b.com")).toBe("https://a.com/?u=http://b.com")
  })

  it("troca a barra invertida e tira a barra sobrando", () => {
    expect(normalizeUrlInput("https:\\\\exemplo.com")).toBe("https://exemplo.com")
    expect(normalizeUrlInput("https:/\\exemplo.com")).toBe("https://exemplo.com")
    expect(normalizeUrlInput("https:///exemplo.com")).toBe("https://exemplo.com")
    expect(normalizeUrlInput("https://exemplo.com\\pasta\\a?b=\\c")).toBe("https://exemplo.com/pasta/a?b=\\c")
  })

  it("recusa domínio com vírgula ou ponto sobrando", () => {
    for (const text of ["https://exemplo,com", "https://exemplo..com", "https://exemplo.com,", "https://(exemplo.com)", "https://exemplo,com veja"]) {
      expect(isBrokenHttpText(text), text).toBe(true)
      expect(toLinkUrl(text), text).toBeNull()
    }
    for (const text of ["https://exemplo.com.", "https://meu_site.exemplo.com", "http://[::1]:3000/a", "http://192.168.0.1", "https://pão.com.br/a,b"]) {
      expect(isBrokenHttpText(text), text).toBe(false)
    }
    expect(mayBeWebAddress("www.exemplo,com.br")).toBe(true)
  })

  it("frase que começa com um link continua texto, mesmo com pontuação depois dele", () => {
    for (const text of ["https://exemplo.com, nosso site novo", "https://exemplo.com; veja", "https://exemplo.com! Visite hoje", "https://exemplo.com, https://outro.exemplo.com", "https://exemplo.com... em breve"]) {
      expect(isBrokenHttpText(text), text).toBe(false)
      expect(toLinkUrl(text), text).toBeNull()
    }
    expect(isBrokenHttpText("https://meu, site.com")).toBe(true)
  })

  it("reconhece endereço quebrado", () => {
    expect(isBrokenHttpText("https://")).toBe(true)
    expect(isBrokenHttpText("https://meu site.com")).toBe(true)
    expect(isBrokenHttpText("http://servidor/pasta")).toBe(false)
    expect(isBrokenHttpText("https://a.com veja")).toBe(false)
    expect(isBrokenHttpText("texto")).toBe(false)
  })

  it("troca só o domínio com acento", () => {
    expect(withAsciiHost("https://pão.com.br/ação?x=é")).toBe("https://xn--po-sia.com.br/ação?x=é")
    expect(withAsciiHost("https://a.com/ação")).toBe("https://a.com/ação")
  })
})

describe("toLinkUrl", () => {
  it("em campo de link aceita qualquer domínio e recusa espaço ou texto", () => {
    expect(toLinkUrl("loja.guitars")?.href).toBe("https://loja.guitars/")
    expect(toLinkUrl("minha loja.com")).toBeNull()
    expect(toLinkUrl("em-breve")).toBeNull()
    expect(toLinkUrl("https://em-breve")).toBeNull()
    expect(toLinkUrl("javascript:alert(1)")).toBeNull()
    expect(toLinkUrl("https://google.com@evil.com")).toBeNull()
  })
})

describe("toHttpUrl", () => {
  it("aceita apenas http(s) sem credenciais", () => {
    expect(toHttpUrl("example.com")?.href).toBe("https://example.com/")
    expect(toHttpUrl("javascript:alert(1)")).toBeNull()
    expect(toHttpUrl("data:text/html,<script>")).toBeNull()
    expect(toHttpUrl("https://google.com@evil.com")).toBeNull()
    expect(toHttpUrl("hello")).toBeNull()
  })
})

describe("auxiliares", () => {
  it("normaliza convites de grupo", () => {
    expect(normalizeWhatsAppGroupLink("https://chat.whatsapp.com/invite/AbCdEfGhIjKlMnOp")).toBe(
      "https://chat.whatsapp.com/AbCdEfGhIjKlMnOp",
    )
    expect(normalizeWhatsAppGroupLink("https://chat.whatsapp.com/")).toBeNull()
  })

  it("valida email", () => {
    for (const email of ["a@b.co", "ana.souza+loja@exemplo.com.br", "joão@pão.com.br", " ana@exemplo.com "]) {
      expect(isValidEmail(email), email).toBe(true)
    }
    for (const email of ["a@b", "ana@exemplo.com.", "ana@exemplo.com,", "<ana@exemplo.com>", "ana@exemplo,com.br", "mailto:ana@exemplo.com", "ana@exemplo..com", "ana@-exemplo.com"]) {
      expect(isValidEmail(email), email).toBe(false)
    }
  })
})
