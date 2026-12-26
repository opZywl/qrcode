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
  replacesNotes,
  saveNotes,
  stageCode,
  syncLook,
  tileFor,
  toggleFavorite,
  visualFromEntry,
  withVisibleType,
  type GeneratedCode,
} from "./studio"
import { DEFAULT_APPEARANCE, DEFAULT_CONTENT, type EntradaQRCode, type QrContentFields } from "./types"

const visual = visualFrom(DEFAULT_APPEARANCE)
const verde = visualFrom({ ...DEFAULT_APPEARANCE, corFrente: "#006600" })
const LOGO = "data:image/png;base64,bG9nbw=="
const comLogo = visualFrom({ ...DEFAULT_APPEARANCE, habilitarCustomizacaoLogo: true, logoDataUri: LOGO })
const NENHUMA: ReadonlySet<string> = new Set()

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

describe("mudar o visual depois de gerar", () => {
  it("guarda no mesmo registro", () => {
    const result = syncLook([entry("a")], "a", verde, NENHUMA, clock())
    expect(result.id).toBe("a")
    expect(result.historico[0].corFrente).toBe("#006600")
  })

  it("faz uma cópia quando o registro é favorito", () => {
    const favorito = entry("a", { favorite: true })
    const result = syncLook([favorito], "a", verde, NENHUMA, clock())
    expect(result.id).toBe("novo-1")
    expect(result.historico[1]).toBe(favorito)
    expect(result.historico[0]).toMatchObject({ corFrente: "#006600", favorite: false })
  })

  it("o logo que não tinha cabido entra no próprio favorito, sem criar outro item", () => {
    const favorito = entry("a", { favorite: true })
    expect(syncLook([favorito], "a", comLogo, new Set([LOGO]), clock())).toEqual({
      id: "a",
      historico: [{ ...favorito, ...comLogo }],
    })
    expect(syncLook([favorito], "a", comLogo, NENHUMA, clock()).historico).toHaveLength(2)
    expect(syncLook([favorito], "a", { ...comLogo, corFrente: "#006600" }, new Set([LOGO]), clock()).historico).toHaveLength(2)
  })

  it("não mexe quando nada mudou ou o registro foi apagado", () => {
    const historico = [entry("a")]
    expect(syncLook(historico, "a", visual, NENHUMA, clock()).historico).toBe(historico)
    expect(syncLook(historico, "sumiu", verde, NENHUMA, clock()).historico).toBe(historico)
  })

  it("lê do registro o mesmo visual que foi guardado", () => {
    expect(visualFromEntry(generate([], "https://a.dev", verde).entrada)).toEqual(verde)
  })
})

describe("anotações escritas depois de gerar", () => {
  const link = { zoomUrl: "https://zoom.us/j/1", valorQR: "https://zoom.us/j/1" }
  const reuniao = (patch: Partial<EntradaQRCode> = {}) => entry("a", { tipoConteudo: "zoom", ...link, ...patch })
  const gerado = (registro: EntradaQRCode): GeneratedCode => ({
    id: registro.id,
    tipo: registro.tipoConteudo,
    valor: registro.valorQR,
    conteudo: contentFromEntry(registro),
    visual,
    vez: 1,
  })
  const titulo = (conteudo: QrContentFields) => conteudo.zoomTitulo || conteudo.zoomUrl
  const escreve = (registro: EntradaQRCode, campos: Partial<QrContentFields>, replace = false, atual = registro) =>
    saveNotes([entry("b"), atual], gerado(registro), { ...contentFromEntry(registro), ...campos }, titulo, replace)

  it("guarda no lugar o que estava vazio, mesmo em favorito", () => {
    const campos = { zoomTitulo: "Aula de violão", zoomId: "123", zoomSenha: "abc" }
    const { historico, escritas } = escreve(reuniao({ favorite: true }), campos)
    expect(escritas).toEqual(campos)
    expect(historico.map((item) => item.id)).toEqual(["b", "a"])
    expect(historico[1]).toMatchObject({ ...campos, favorite: true, inputOriginal: "Aula de violão" })
  })

  it("não troca sozinho o que o registro já tinha, e avisa que falta guardar", () => {
    const registro = reuniao({ zoomTitulo: "Aula de violão", inputOriginal: "Aula de violão" })
    const campos = { zoomTitulo: "Reunião do condomínio", zoomId: "222" }
    const { historico, escritas } = escreve(registro, campos)
    expect(escritas).toEqual({})
    expect(historico[1]).toBe(registro)
    expect(replacesNotes(historico, gerado(registro), { ...contentFromEntry(registro), ...campos })).toBe(true)
    expect(replacesNotes([registro], gerado(registro), { ...contentFromEntry(registro), zoomId: "222" })).toBe(false)
  })

  it("troca quando a pessoa pede", () => {
    const registro = reuniao({ zoomTitulo: "Aula de violao", inputOriginal: "Aula de violao", favorite: true })
    expect(escreve(registro, { zoomTitulo: "Aula de violão" }, true).historico[1]).toMatchObject({ zoomTitulo: "Aula de violão", inputOriginal: "Aula de violão", favorite: true })
    expect(escreve(registro, { zoomTitulo: "" }, true).historico[1]).toMatchObject({ zoomTitulo: "", inputOriginal: "https://zoom.us/j/1" })
  })

  it("trocar a plataforma não impede de guardar o título que estava vazio", () => {
    const registro = reuniao({ zoomTipo: "zoom" })
    const campos = { zoomTipo: "meet", zoomTitulo: "Reunião de janeiro" } as const
    const { historico, escritas } = escreve(registro, campos)
    expect(escritas).toEqual({ zoomTitulo: "Reunião de janeiro" })
    expect(historico[1]).toMatchObject({ zoomTipo: "zoom", inputOriginal: "Reunião de janeiro" })
    expect(replacesNotes(historico, gerado(registro), { ...contentFromEntry(registro), ...campos })).toBe(true)
    expect(escreve(registro, campos, true).historico[1]).toMatchObject(campos)
  })

  it("oferece guardar o acento do Pix, que não muda o código", () => {
    const registro = entry("a", { tipoConteudo: "pix", pixChave: "contato@lucas-lima.dev", pixNome: "Joao", pixCidade: "Belem" })
    const conteudo = { ...contentFromEntry(registro), pixNome: "João", pixCidade: "Belém" }
    expect(replacesNotes([registro], gerado(registro), conteudo)).toBe(true)
    expect(escreve(registro, { pixNome: "João" }).escritas).toEqual({})
    expect(escreve(registro, { pixNome: "João" }, true).historico[1].pixNome).toBe("João")
    expect(replacesNotes([registro], gerado(registro), { ...conteudo, pixNome: "Joao ", pixCidade: "Belem", pixTipoChave: "email" })).toBe(false)
  })

  it("o texto guardado no meio da digitação continua sendo completado", () => {
    const registro = reuniao()
    const metade = { ...registro, zoomTitulo: "Reuni" }
    const digitando = { ...gerado(metade), rascunho: { zoomTitulo: "Reuni" } }
    const inteiro = { ...contentFromEntry(metade), zoomTitulo: "Reunião de janeiro" }
    expect(replacesNotes([metade], digitando, inteiro)).toBe(false)
    expect(saveNotes([metade], digitando, inteiro, titulo, false).historico[0].zoomTitulo).toBe("Reunião de janeiro")
    expect(replacesNotes([{ ...metade, zoomTitulo: "Outra aba" }], digitando, inteiro)).toBe(true)
    expect(replacesNotes([metade], gerado(metade), inteiro)).toBe(true)
  })

  it("não devolve o texto antigo por cima do que outra aba guardou", () => {
    const registro = reuniao({ zoomTitulo: "Aula de violão" })
    for (const zoomTitulo of ["Aula de violão, turma B", ""]) {
      const { historico } = escreve(registro, {}, true, { ...registro, zoomTitulo })
      expect(historico[1].zoomTitulo).toBe(zoomTitulo)
    }
  })

  it("mantém o nome quando o conteúdo não passa mais nas regras", () => {
    const registro = reuniao({ inputOriginal: "nome antigo" })
    const { historico } = saveNotes([registro], gerado(registro), { ...contentFromEntry(registro), zoomId: "9" }, () => undefined, false)
    expect(historico[0]).toMatchObject({ inputOriginal: "nome antigo", zoomId: "9" })
  })

  it("não faz nada sem mudança ou sem o registro", () => {
    const registro = reuniao()
    const historico = [registro]
    expect(saveNotes(historico, gerado(registro), contentFromEntry(registro), titulo, true).historico).toBe(historico)
    expect(saveNotes([], gerado(registro), { ...contentFromEntry(registro), zoomId: "9" }, titulo, true)).toEqual({ historico: [], escritas: {} })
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
    visual,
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
    visual,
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
