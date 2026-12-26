import type { TranslationValue } from "@/lib/i18n"
import { sameColor } from "./color"
import type { QrAppearance } from "./types"

type LookColors = Pick<QrAppearance, "corFrente" | "corFundo" | "corCantos">
type LookShapes = Pick<QrAppearance, "formatoPontos" | "formatoCantos">

export interface ReadyLook extends LookColors, LookShapes {
  id: string
  nome: TranslationValue
}

export const READY_LOOKS: readonly ReadyLook[] = [
  {
    id: "suave",
    nome: { pt: "Suave", en: "Soft", es: "Suave" },
    corFrente: "#000000",
    corFundo: "#ffffff",
    corCantos: "",
    formatoPontos: "rounded",
    formatoCantos: "rounded",
  },
  {
    id: "classico",
    nome: { pt: "Clássico", en: "Classic", es: "Clásico" },
    corFrente: "#000000",
    corFundo: "#ffffff",
    corCantos: "",
    formatoPontos: "square",
    formatoCantos: "square",
  },
  {
    id: "lilas",
    nome: { pt: "Lilás", en: "Lilac", es: "Lila" },
    corFrente: "#18181b",
    corFundo: "#dbbaf8",
    corCantos: "#6b21a8",
    formatoPontos: "dots",
    formatoCantos: "circle",
  },
  {
    id: "creme",
    nome: { pt: "Creme", en: "Cream", es: "Crema" },
    corFrente: "#3b2417",
    corFundo: "#fff2e4",
    corCantos: "#b4471f",
    formatoPontos: "square",
    formatoCantos: "rounded",
  },
  {
    id: "ceu",
    nome: { pt: "Céu", en: "Sky", es: "Cielo" },
    corFrente: "#172554",
    corFundo: "#dbeafe",
    corCantos: "#1d4ed8",
    formatoPontos: "rounded",
    formatoCantos: "circle",
  },
  {
    id: "verde",
    nome: { pt: "Verde", en: "Green", es: "Verde" },
    corFrente: "#14532d",
    corFundo: "#ffffff",
    corCantos: "#15803d",
    formatoPontos: "dots",
    formatoCantos: "rounded",
  },
  {
    id: "rosa",
    nome: { pt: "Rosa", en: "Pink", es: "Rosa" },
    corFrente: "#831843",
    corFundo: "#ffffff",
    corCantos: "#be185d",
    formatoPontos: "rounded",
    formatoCantos: "square",
  },
  {
    id: "cinza",
    nome: { pt: "Cinza", en: "Gray", es: "Gris" },
    corFrente: "#18181b",
    corFundo: "#d4d4d8",
    corCantos: "#3f3f46",
    formatoPontos: "square",
    formatoCantos: "circle",
  },
]

export function lookColors({ corFrente, corFundo, corCantos }: LookColors): LookColors {
  return { corFrente, corFundo, corCantos }
}

export function lookShapes({ formatoPontos, formatoCantos }: LookShapes): LookShapes {
  return { formatoPontos, formatoCantos }
}

export function usesColors(appearance: LookColors, look: LookColors): boolean {
  const corners = (colors: LookColors) => colors.corCantos || colors.corFrente
  return (
    sameColor(appearance.corFrente, look.corFrente) &&
    sameColor(appearance.corFundo, look.corFundo) &&
    sameColor(corners(appearance), corners(look))
  )
}

export function usesLook(appearance: LookColors & LookShapes, look: ReadyLook): boolean {
  return usesColors(appearance, look) && appearance.formatoPontos === look.formatoPontos && appearance.formatoCantos === look.formatoCantos
}
