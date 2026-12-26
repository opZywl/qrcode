import { describe, expect, it } from "vitest"
import {
  filterHistory,
  hideWifiPassword,
  historyContent,
  historySummary,
  historyTitle,
  listTags,
  normalizeSearch,
  type HistoryFilter,
} from "./history-search"
import { CONTENT_TYPE_META } from "./labels"
import { buildQrPayload, escapeWifi } from "./payload"
import { DEFAULT_CONTENT, pickContentFields, type EntradaQRCode, type QrContentFields, type TipoConteudoQR } from "./types"

function item(id: string, tipo: TipoConteudoQR, patch: Partial<QrContentFields>, extra: Partial<EntradaQRCode> = {}): EntradaQRCode {
  const fields = { ...DEFAULT_CONTENT, ...patch }
  const result = buildQrPayload(tipo, fields, { language: "pt", siteUrl: "https://gerador.example" })
  if (!result.ok) {
    throw new Error(result.error)
  }
  return {
    ...pickContentFields(tipo, fields),
    id,
    tipoConteudo: tipo,
    inputOriginal: result.label,
    valorQR: result.value,
    corFrente: "#000000",
    corFundo: "#FFFFFF",
    tamanho: 256,
    nivel: "H",
    margem: 4,
    timestamp: 0,
    ...extra,
  }
}

const HISTORY = [
  item("menu", "menu", { menuNome: "Café da Praça", menuItens: "Pão de queijo" }, { favorite: true, tags: ["Cliente"] }),
  item("zap", "whatsapp", { whatsappPara: "(11) 98888-7777", whatsappMensagem: "Olá, quero um orçamento" }, { tags: ["Época", "Cliente"] }),
  item("wifi", "wifi", { wifiSsid: "CasaDaAna", wifiSenha: "minhasenha123" }),
  item("texto", "url", { inputUrl: "WIFI:T:WPA;S:Escritório;P:outrasenha456;;" }),
  item("link", "url", { inputUrl: "https://site.example/p%C3%A1gina" }),
]

const NO_FILTER: HistoryFilter = { busca: "", soFavoritos: false, etiqueta: null }

function find(patch: Partial<HistoryFilter>): string[] {
  return filterHistory(HISTORY, { ...NO_FILTER, ...patch }, (tipo) => CONTENT_TYPE_META[tipo].name.pt).map((entry) => entry.id)
}

describe("busca do histórico", () => {
  it("ignora acento, maiúscula e espaço sobrando", () => {
    expect(normalizeSearch("  ÁÇÃO   Útil ")).toBe("acao util")
    expect(find({ busca: "cafe" })).toEqual(["menu"])
    expect(find({ busca: "CAFÉ  praça" })).toEqual(["menu"])
    expect(find({ busca: "pao de queijo" })).toEqual(["menu"])
  })

  it("acha na mensagem, no número, no link, no tipo e nas etiquetas", () => {
    expect(find({ busca: "orcamento" })).toEqual(["zap"])
    expect(find({ busca: "quero um" })).toEqual(["zap"])
    expect(find({ busca: "11988887777" })).toEqual(["zap"])
    expect(find({ busca: "wa.me" })).toEqual(["zap"])
    expect(find({ busca: "pagina" })).toEqual(["link"])
    expect(find({ busca: "wifi" })).toContain("wifi")
    expect(find({ busca: "epoca" })).toEqual(["zap"])
  })

  it("nunca acha pela senha do Wi-Fi", () => {
    expect(find({ busca: "minhasenha123" })).toEqual([])
    expect(find({ busca: "outrasenha456" })).toEqual([])
    expect(find({ busca: "casadaana" })).toEqual(["wifi"])
    expect(find({ busca: "escritorio" })).toEqual(["texto"])
  })

  it("combina busca, favoritos e etiqueta", () => {
    expect(find({})).toHaveLength(HISTORY.length)
    expect(find({ soFavoritos: true })).toEqual(["menu"])
    expect(find({ etiqueta: "Cliente" })).toEqual(["menu", "zap"])
    expect(find({ etiqueta: "Cliente", busca: "ola" })).toEqual(["zap"])
    expect(find({ etiqueta: "Época", soFavoritos: true })).toEqual([])
  })

  it("lista as etiquetas sem repetir, em ordem do idioma", () => {
    expect(listTags(HISTORY, "pt-BR")).toEqual(["Cliente", "Época"])
  })
})

describe("senha do Wi-Fi escondida", () => {
  it("mascara a senha em qualquer posição e com caracteres especiais", () => {
    expect(hideWifiPassword("WIFI:T:WPA;S:Casa;P:abc123;;")).toBe("WIFI:T:WPA;S:Casa;P:••••••;;")
    expect(hideWifiPassword("WIFI:P:abc123;S:Casa;T:WPA;;")).toBe("WIFI:P:••••••;S:Casa;T:WPA;;")
    expect(hideWifiPassword("wifi:s:Casa;p:abc123")).toBe("wifi:s:Casa;p:••••••")
    expect(hideWifiPassword("Use este: WIFI:T:WPA;S:Casa;P:abc123;;")).toBe("Use este: WIFI:T:WPA;S:Casa;P:••••••;;")
    for (const wifiSenha of ["a;b;segredo", "a\\;S:segredo", "x;S:segredo;;", 'a:"b",segredo', "segredo;"]) {
      const shown = hideWifiPassword(`WIFI:T:WPA;S:Casa;P:${escapeWifi(wifiSenha)};H:true;;`)
      expect(shown).toBe("WIFI:T:WPA;S:Casa;P:••••••;H:true;;")
    }
    expect(hideWifiPassword("WIFI:T:WPA;S:Casa;P:ab;segredo;;")).not.toContain("segredo")
  })

  it("não mexe em outros textos", () => {
    expect(hideWifiPassword("P: agua; S: suco")).toBe("P: agua; S: suco")
    expect(hideWifiPassword("WIFI:T:nopass;S:Praça;;")).toBe("WIFI:T:nopass;S:Praça;;")
  })

  it("vale para o título e para o resumo do item", () => {
    expect(historyTitle(HISTORY[3])).toBe("WIFI:T:WPA;S:Escritório;P:••••••;;")
    expect(historyTitle(HISTORY[2])).toBe("CasaDaAna")
    expect(historySummary(HISTORY[2])).toBe("")
    expect(historySummary(HISTORY[1])).toBe("Olá, quero um orçamento")
    const message = item("x", "sms", { smsPara: "11999998888", smsCorpo: "WIFI:S:Casa;P:segredo;;" })
    expect(historySummary(message)).toBe("WIFI:S:Casa;P:••••••;;")
  })

  it("mostra o conteúdo legível, sem a senha", () => {
    expect(historyContent(HISTORY[1])).toBe("https://wa.me/5511988887777?text=Olá, quero um orçamento")
    expect(historyContent(HISTORY[2])).toBe("WIFI:T:WPA;S:CasaDaAna;P:••••••;;")
    expect(historyContent(HISTORY[4])).toBe("https://site.example/p%C3%A1gina")
    const shared = item("x", "whatsapp", { whatsappPara: "11988887777", whatsappMensagem: "WIFI:S:Casa;P:segredo;;" })
    expect(historyContent(shared)).not.toContain("segredo")
    expect(filterHistory([shared], { ...NO_FILTER, busca: "segredo" }, () => "")).toEqual([])
  })
})
