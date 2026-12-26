import { sameColor } from "./color"
import { DEFAULT_APPEARANCE, FRAMES_WITH_CUSTOM_TEXT, type EntradaQRCode, type QrAppearance, type VisualTemplateQRCode } from "./types"

export type VisualFields = Pick<
  EntradaQRCode,
  | "corFrente"
  | "corFundo"
  | "corCantos"
  | "formatoPontos"
  | "formatoCantos"
  | "tamanho"
  | "nivel"
  | "margem"
  | "habilitarCustomizacaoLogo"
  | "logoDataUri"
  | "logoTamanhoRatio"
  | "escavarLogo"
  | "habilitarCustomizacaoFundo"
  | "imagemFundo"
  | "habilitarCustomizacaoFrame"
  | "tipoFrameSelecionado"
  | "textoFrame"
>

type VisualSwitches = Pick<
  VisualTemplateQRCode,
  "habilitarCustomizacaoLogo" | "habilitarCustomizacaoFundo" | "habilitarCustomizacaoFrame"
>

export function hasLogo(fields: Pick<VisualFields, "habilitarCustomizacaoLogo" | "logoDataUri">): boolean {
  return !!fields.habilitarCustomizacaoLogo && !!fields.logoDataUri
}

export function hasBackground(fields: Pick<VisualFields, "habilitarCustomizacaoFundo" | "imagemFundo">): boolean {
  return !!fields.habilitarCustomizacaoFundo && !!fields.imagemFundo
}

export function hasFrame(fields: Pick<VisualFields, "habilitarCustomizacaoFrame" | "tipoFrameSelecionado">): boolean {
  return !!fields.habilitarCustomizacaoFrame && !!fields.tipoFrameSelecionado && fields.tipoFrameSelecionado !== "none"
}

function cornerColor({ corCantos, corFrente }: Pick<VisualFields, "corCantos" | "corFrente">): string {
  return corCantos && !sameColor(corCantos, corFrente) ? corCantos : ""
}

export function visualFrom(appearance: QrAppearance): VisualFields & VisualSwitches {
  const logo = hasLogo(appearance)
  const background = hasBackground(appearance)
  const frame = hasFrame(appearance)
  return {
    corFrente: appearance.corFrente,
    corFundo: appearance.corFundo,
    corCantos: cornerColor(appearance) || undefined,
    formatoPontos: appearance.formatoPontos,
    formatoCantos: appearance.formatoCantos,
    tamanho: appearance.tamanho,
    nivel: appearance.nivelCorrecaoErro,
    margem: appearance.zonaQuieta,
    habilitarCustomizacaoLogo: logo,
    logoDataUri: logo ? appearance.logoDataUri : undefined,
    logoTamanhoRatio: logo ? appearance.logoTamanhoRatio : undefined,
    escavarLogo: logo ? appearance.escavarLogo : undefined,
    habilitarCustomizacaoFundo: background,
    imagemFundo: background ? appearance.imagemFundo : undefined,
    habilitarCustomizacaoFrame: frame,
    tipoFrameSelecionado: frame ? appearance.tipoFrameSelecionado : "none",
    textoFrame: frame && FRAMES_WITH_CUSTOM_TEXT.includes(appearance.tipoFrameSelecionado) ? appearance.textoFrame || undefined : undefined,
  }
}

export function sampleVisual(patch: Partial<QrAppearance>): VisualFields {
  return visualFrom({ ...DEFAULT_APPEARANCE, tamanho: 256, zonaQuieta: 2, ...patch })
}

export function appearanceFrom(visual: VisualFields): QrAppearance {
  const logo = hasLogo(visual)
  const background = hasBackground(visual)
  const frame = hasFrame(visual)
  return {
    corFrente: visual.corFrente,
    corFundo: visual.corFundo,
    corCantos: cornerColor(visual),
    formatoPontos: visual.formatoPontos ?? "square",
    formatoCantos: visual.formatoCantos ?? "square",
    tamanho: visual.tamanho,
    nivelCorrecaoErro: visual.nivel,
    zonaQuieta: visual.margem,
    habilitarCustomizacaoLogo: logo,
    logoDataUri: logo ? (visual.logoDataUri ?? "") : "",
    logoTamanhoRatio: logo ? (visual.logoTamanhoRatio ?? DEFAULT_APPEARANCE.logoTamanhoRatio) : DEFAULT_APPEARANCE.logoTamanhoRatio,
    escavarLogo: logo ? (visual.escavarLogo ?? true) : true,
    habilitarCustomizacaoFundo: background,
    imagemFundo: background ? (visual.imagemFundo ?? "") : "",
    habilitarCustomizacaoFrame: frame,
    tipoFrameSelecionado: frame ? (visual.tipoFrameSelecionado ?? "none") : "none",
    textoFrame: frame ? (visual.textoFrame ?? "") : "",
  }
}

export function sameVisual(a: VisualFields, b: VisualFields): boolean {
  const left = appearanceFrom(a)
  const right = appearanceFrom(b)
  return (Object.keys(left) as (keyof QrAppearance)[]).every((key) =>
    key === "corFrente" || key === "corFundo" || key === "corCantos" ? sameColor(left[key], right[key]) : left[key] === right[key],
  )
}

export function isDefaultAppearance(appearance: QrAppearance): boolean {
  return sameVisual(visualFrom(appearance), visualFrom(DEFAULT_APPEARANCE)) && !appearance.logoDataUri && !appearance.imagemFundo
}
