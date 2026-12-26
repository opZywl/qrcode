import type { AppLanguage, TranslationValue } from "@/lib/i18n"

export const SITE_TITLE: TranslationValue = {
  pt: "Gerador QR Code ¥$",
  en: "QR Code Generator ¥$",
  es: "Generador QR ¥$",
}

export const SITE_TITLE_LINES: Record<AppLanguage, readonly [string, string]> = {
  pt: ["GERADOR", "QR CODE ¥$"],
  en: ["QR CODE ¥$", "GENERATOR"],
  es: ["GENERADOR", "QR ¥$"],
}

export const SITE_NAME = SITE_TITLE.pt

export const SITE_DESCRIPTION =
  "Crie QR Codes de link, Pix, Wi-Fi, WhatsApp, contato, evento e mais. Escolha cores, logo e moldura e baixe em PNG ou SVG, de graça e sem cadastro."

export const AUTHOR_NAME = "Lucas Lima"

export const LINKS = {
  portfolio: "https://lucas-lima.xyz",
  profile: "https://github.com/opZywl",
  repository: "https://github.com/opZywl/qrcode",
  report: "https://github.com/opZywl/qrcode/issues/new/choose",
} as const

export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim()
  if (explicit) {
    return explicit.replace(/\/+$/, "")
  }
  const vercelProduction = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim()
  if (vercelProduction) {
    return `https://${vercelProduction}`
  }
  return "http://localhost:3000"
}
