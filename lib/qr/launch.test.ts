import { describe, expect, it } from "vitest"
import { readLaunch, withoutLaunch } from "./launch"

describe("atalhos do aplicativo", () => {
  it("abre o tipo pedido", () => {
    expect(readLaunch("?tipo=pix")).toEqual({ tipo: "pix", leitor: false, recebido: false })
  })

  it("abre o leitor, com ou sem imagem recebida", () => {
    expect(readLaunch("?abrir=leitor")).toEqual({ tipo: undefined, leitor: true, recebido: false })
    expect(readLaunch("?abrir=leitor&recebido=imagem")).toEqual({ tipo: undefined, leitor: true, recebido: true })
  })

  it.each(["", "?tipo=", "?tipo=constructor", "?abrir=historico", "?utm_source=x"])("ignora o que não conhece (%s)", (search) => {
    expect(readLaunch(search)).toEqual({ tipo: undefined, leitor: false, recebido: false })
  })

  it("limpa o endereço sem mexer no resto", () => {
    expect(withoutLaunch("https://site.teste/?tipo=pix&abrir=leitor&recebido=texto")).toBe("/")
    expect(withoutLaunch("https://site.teste/?utm_source=x&tipo=pix#topo")).toBe("/?utm_source=x#topo")
  })
})
