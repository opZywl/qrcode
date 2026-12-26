import { describe, expect, it } from "vitest"
import { visualFrom } from "./look"
import { FAVORITE_LIMIT, HISTORY_LIMIT, trimHistory } from "./storage"
import {
  contentChanged,
  contentFromEntry,
  livePayload,
  longestTextField,
  putBack,
  recordGeneration,
  restoreEntry,
  stageCode,
  syncEntry,
  tileFor,
  toggleFavorite,
  visualFromEntry,
  withVisibleType,
  type GeneratedCode,
  type GenerationInput,
} from "./studio"
import { DEFAULT_APPEARANCE, DEFAULT_CONTENT, type EntradaQRCode, type QrContentFields } from "./types"

const visual = visualFrom(DEFAULT_APPEARANCE)
const verde = visualFrom({ ...DEFAULT_APPEARANCE, corFrente: "#006600" })

function clock() {
  let next = 0
  return { agora: 1000, novoId: () => `novo-${++next}` }
}

function generate(historico: readonly EntradaQRCode[], valor: string, look = visual, conteudo: Partial<QrContentFields> = {}) {
  return recordGeneration(
    historico,
    { tipo: "url", valor, rotulo: valor, conteudo: { ...DEFAULT_CONTENT, inputUrl: valor, ...conteudo }, visual: look },
    clock(),
  )
}

function entry(id: string, patch: Partial<EntradaQRCode> = {}): EntradaQRCode {
  return { ...generate([], `https://${id}.dev`).entrada, id, ...patch }
}

describe("gerar e guardar", () => {
  it("cria um registro com o conteúdo e o visual", () => {
    const { historico, entrada } = generate([], "https://lucas-lima.xyz", verde)
    expect(historico).toEqual([entrada])
    expect(entrada).toMatchObject({ id: "novo-1", tipoConteudo: "url", inputUrl: "https://lucas-lima.xyz", corFrente: "#006600", favorite: false })
  })

  it("gerar o mesmo código de novo sobe o registro, sem duplicar", () => {
    const atual = [entry("b"), entry("a", { tags: ["loja"] })]
    const { historico, entrada } = generate(atual, "https://a.dev")
    expect(historico.map((item) => item.id)).toEqual(["a", "b"])
    expect(entrada.tags).toEqual(["loja"])
  })

  it("atualiza o visual do registro comum", () => {
    const { historico } = generate([entry("a")], "https://a.dev", verde)
    expect(historico).toHaveLength(1)
    expect(historico[0]).toMatchObject({ id: "a", corFrente: "#006600" })
  })

  it("nunca muda o visual de um favorito", () => {
    const favorito = entry("a", { favorite: true, tags: ["loja"] })
    const { historico, entrada } = generate([favorito], "https://a.dev", verde)
    expect(historico).toHaveLength(2)
    expect(historico[1]).toEqual(favorito)
    expect(entrada).toMatchObject({ id: "novo-1", favorite: false, tags: ["loja"], corFrente: "#006600" })
  })

  it("prefere o registro com o mesmo visual, mesmo sendo favorito", () => {
    const atual = [entry("comum", { valorQR: "https://a.dev", corFrente: "#ff0000" }), entry("a", { favorite: true })]
    expect(generate(atual, "https://a.dev").entrada).toMatchObject({ id: "a", favorite: true })
  })
})

function edits(item: EntradaQRCode, patch: Partial<Pick<GenerationInput, "visual" | "conteudo" | "rotulo">> = {}) {
  return { visual, conteudo: contentFromEntry(item), rotulo: item.inputOriginal, ...patch }
}

describe("mudar o visual ou as anotações depois de gerar", () => {
  it("guarda no mesmo registro", () => {
    const result = syncEntry([entry("a")], "a", edits(entry("a"), { visual: verde }), clock())
    expect(result.id).toBe("a")
    expect(result.historico[0].corFrente).toBe("#006600")
  })

  it("faz uma cópia quando o registro é favorito", () => {
    const favorito = entry("a", { favorite: true })
    const result = syncEntry([favorito], "a", edits(favorito, { visual: verde }), clock())
    expect(result.id).toBe("novo-1")
    expect(result.historico[1]).toEqual(favorito)
    expect(result.historico[0]).toMatchObject({ corFrente: "#006600", favorite: false })
  })

  it("não mexe quando nada mudou ou o registro foi apagado", () => {
    const historico = [entry("a")]
    expect(syncEntry(historico, "a", edits(entry("a"), { rotulo: "outro título" }), clock()).historico).toBe(historico)
    expect(syncEntry(historico, "sumiu", edits(entry("a"), { visual: verde }), clock()).historico).toBe(historico)
  })

  it("guarda título, ID e senha escritos depois, sem duplicar o favorito", () => {
    const reuniao = entry("a", { tipoConteudo: "zoom", zoomUrl: "https://zoom.us/j/1", favorite: true })
    const conteudo = { ...contentFromEntry(reuniao), zoomTitulo: "Aula de violão", zoomId: "123", zoomSenha: "abc" }
    const { historico, id } = syncEntry([reuniao, entry("b")], "a", edits(reuniao, { conteudo, rotulo: "Aula de violão" }), clock())
    expect(id).toBe("a")
    expect(historico).toHaveLength(2)
    expect(historico[0]).toMatchObject({ favorite: true, inputOriginal: "Aula de violão", zoomTitulo: "Aula de violão", zoomId: "123", zoomSenha: "abc" })
    const copia = syncEntry([reuniao], "a", edits(reuniao, { conteudo, rotulo: "Aula de violão", visual: verde }), clock())
    expect(copia.historico.map((item) => [item.id, item.zoomTitulo, item.corFrente])).toEqual([
      ["novo-1", "Aula de violão", "#006600"],
      ["a", "Aula de violão", "#000000"],
    ])
  })

  it("lê do registro o mesmo visual que foi guardado", () => {
    expect(visualFromEntry(generate([], "https://a.dev", verde).entrada)).toEqual(verde)
  })
})

describe("favoritos", () => {
  it("tirar a estrela de um favorito antigo não faz ele sumir", () => {
    const recentes = Array.from({ length: HISTORY_LIMIT }, (_, index) => entry(`q${index}`))
    const next = trimHistory(toggleFavorite([...recentes, entry("antigo", { favorite: true })], "antigo"))
    expect(next[0]).toMatchObject({ id: "antigo", favorite: false })
    expect(next).toHaveLength(HISTORY_LIMIT)
  })

  it("mantém a posição quando cabe", () => {
    const next = toggleFavorite([entry("a"), entry("b")], "b")
    expect(next.map((item) => [item.id, item.favorite])).toEqual([
      ["a", false],
      ["b", true],
    ])
  })
})

describe("desfazer no histórico", () => {
  const favoritos = Array.from({ length: FAVORITE_LIMIT }, (_, index) => entry(`f${index}`, { favorite: true }))

  it("com os favoritos cheios, volta sem a estrela e não derruba outro favorito", () => {
    const { historico, semEstrela } = restoreEntry(favoritos, entry("apagado", { favorite: true }), 0)
    expect(semEstrela).toBe(true)
    expect(historico.find((item) => item.id === "apagado")?.favorite).toBe(false)
    expect(trimHistory(historico).filter((item) => item.favorite)).toHaveLength(FAVORITE_LIMIT)
  })

  it("volta ao lugar dele e nunca some pelo limite do histórico", () => {
    expect(restoreEntry([entry("a"), entry("c")], entry("b", { favorite: true }), 1)).toMatchObject({
      historico: [{ id: "a" }, { id: "b", favorite: true }, { id: "c" }],
      semEstrela: false,
    })
    const cheio = Array.from({ length: HISTORY_LIMIT }, (_, index) => entry(`q${index}`))
    expect(trimHistory(restoreEntry(cheio, entry("apagado"), HISTORY_LIMIT).historico)[0].id).toBe("apagado")
  })
})

describe("aviso de dados mudados", () => {
  const gerado: GeneratedCode = {
    id: "a",
    tipo: "whatsappGroup",
    valor: "https://chat.whatsapp.com/abc",
    conteudo: { whatsappGroupLink: "https://chat.whatsapp.com/abc", whatsappGroupMensagem: "" },
    vez: 1,
  }
  const conteudo = { ...DEFAULT_CONTENT, whatsappGroupLink: "https://chat.whatsapp.com/abc" }

  it("compara só o que entra no código", () => {
    expect(contentChanged(gerado, "whatsappGroup", conteudo)).toBe(false)
    expect(contentChanged(gerado, "whatsappGroup", { ...conteudo, whatsappGroupMensagem: "Oi" })).toBe(false)
    expect(contentChanged(gerado, "whatsappGroup", { ...conteudo, whatsappGroupLink: "https://chat.whatsapp.com/xyz" })).toBe(true)
  })

  it("trocar de tipo também avisa", () => {
    expect(contentChanged(gerado, "url", conteudo)).toBe(true)
  })
})

describe("carregar do histórico", () => {
  it("usa o texto inteiro, mesmo quando o título foi cortado", () => {
    const texto = "a".repeat(900)
    const { entrada } = generate([], texto)
    expect(contentFromEntry({ ...entrada, inputOriginal: texto.slice(0, 500) }).inputUrl).toBe(texto)
    expect(contentFromEntry({ ...entrada, inputOriginal: "corte", inputUrl: undefined }).inputUrl).toBe(texto)
  })

  it("não deixa restos do conteúdo anterior", () => {
    expect(contentFromEntry(entry("a", { wifiSsid: "Casa" })).wifiSsid).toBe("")
  })

  it("desfazer devolve o item ao lugar dele, uma vez só", () => {
    const lista = [entry("a"), entry("c")]
    expect(putBack(lista, entry("b"), 1).map((item) => item.id)).toEqual(["a", "b", "c"])
    expect(putBack(lista, entry("a"), 1).map((item) => item.id)).toEqual(["a", "c"])
    expect(putBack(lista, entry("z"), 9).map((item) => item.id)).toEqual(["a", "c", "z"])
  })
})

describe("tipos na tela", () => {
  it("grupo acende o bloco do WhatsApp quando não tem bloco próprio", () => {
    expect(tileFor("whatsappGroup", ["url", "whatsapp"])).toBe("whatsapp")
    expect(tileFor("whatsappGroup", ["whatsapp", "whatsappGroup"])).toBe("whatsappGroup")
    expect(tileFor("whatsapp", ["whatsappGroup"])).toBe("whatsappGroup")
    expect(tileFor("pix", ["url"])).toBeNull()
  })

  it("mostra o tipo escondido na ordem certa quando ele vem do histórico", () => {
    expect(withVisibleType("wifi", ["url", "pix"])).toEqual(["url", "wifi", "pix"])
    const visiveis = ["url", "whatsapp"] as const
    expect(withVisibleType("whatsappGroup", visiveis)).toBe(visiveis)
  })

  it("aponta o campo mais longo quando o conteúdo não cabe", () => {
    expect(longestTextField("email", { ...DEFAULT_CONTENT, emailPara: "a@b.dev", emailCorpo: "x".repeat(50) })).toBe("emailCorpo")
    expect(longestTextField("url", DEFAULT_CONTENT)).toBe("inputUrl")
  })
})

describe("o código que aparece na tela", () => {
  const options = { language: "pt", siteUrl: "https://exemplo.dev" } as const
  const digitado = (inputUrl: string): QrContentFields => ({ ...DEFAULT_CONTENT, inputUrl })
  const ver = (gerado: GeneratedCode | null, conteudo: QrContentFields) =>
    stageCode(gerado, "url", conteudo, livePayload("url", conteudo, options)?.valor ?? null, options.siteUrl)
  const pronto: GeneratedCode = {
    id: "a",
    tipo: "url",
    valor: "https://lucas-lima.xyz",
    conteudo: { inputUrl: "https://lucas-lima.xyz" },
    vez: 1,
  }

  it("sem nada digitado, mostra o exemplo", () => {
    expect(ver(null, DEFAULT_CONTENT)).toEqual({ estado: "exemplo", valor: options.siteUrl })
  })

  it("mostra a prévia enquanto a pessoa digita", () => {
    expect(ver(null, digitado("lucas-lima.xyz"))).toEqual({ estado: "previa", valor: "https://lucas-lima.xyz" })
  })

  it("depois de gerar, continua pronto até o conteúdo mudar de verdade", () => {
    expect(ver(pronto, digitado("https://lucas-lima.xyz"))).toEqual({ estado: "pronto", valor: pronto.valor })
    expect(ver(pronto, digitado(" lucas-lima.xyz "))).toEqual({ estado: "pronto", valor: pronto.valor })
    expect(ver(pronto, digitado("https://lucas-lima.xyz/projects"))).toEqual({ estado: "previa", valor: "https://lucas-lima.xyz/projects" })
    expect(ver(pronto, digitado(""))).toEqual({ estado: "exemplo", valor: options.siteUrl })
  })

  it("conteúdo que não cabe em um código não vira prévia", () => {
    expect(livePayload("url", digitado("a".repeat(3000)), options)).toBeNull()
  })
})
