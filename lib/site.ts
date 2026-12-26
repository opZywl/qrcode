export const SITE_NAME = "Gerador QR Code ¥$"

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
