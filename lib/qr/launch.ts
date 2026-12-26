import { CONTENT_TYPES, type TipoConteudoQR } from "./types"

export interface Launch {
  tipo: TipoConteudoQR | undefined
  leitor: boolean
  recebido: boolean
}

export const LAUNCH_PARAMS = ["tipo", "abrir", "recebido"] as const

export function readLaunch(search: string): Launch {
  const params = new URLSearchParams(search)
  const pedido = params.get("tipo")
  return {
    tipo: CONTENT_TYPES.find((tipo) => tipo === pedido),
    leitor: params.get("abrir") === "leitor",
    recebido: params.has("recebido"),
  }
}

export function withoutLaunch(url: string): string {
  const clean = new URL(url)
  LAUNCH_PARAMS.forEach((name) => clean.searchParams.delete(name))
  return `${clean.pathname}${clean.search}${clean.hash}`
}
