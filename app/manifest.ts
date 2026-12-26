import type { MetadataRoute } from "next"
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site"
import { THEME_COLORS } from "@/lib/theme"

const ICON = [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }]

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: SITE_NAME,
    short_name: "QR Code ¥$",
    description: SITE_DESCRIPTION,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: THEME_COLORS.dark,
    theme_color: THEME_COLORS.dark,
    lang: "pt-BR",
    categories: ["utilities", "productivity"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/favicon.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Escanear", url: "/?abrir=leitor", icons: ICON },
      { name: "Pix", url: "/?tipo=pix", icons: ICON },
      { name: "Wi-Fi", url: "/?tipo=wifi", icons: ICON },
    ],
    share_target: {
      action: "/compartilhar",
      method: "POST",
      enctype: "multipart/form-data",
      params: {
        title: "titulo",
        text: "texto",
        url: "link",
        files: [{ name: "imagem", accept: ["image/png", "image/jpeg", "image/webp", "image/gif"] }],
      },
    },
    screenshots: [
      { src: "/telas/celular.webp", sizes: "780x1688", type: "image/webp", form_factor: "narrow", label: "Um código pronto, no celular" },
      { src: "/telas/computador.webp", sizes: "1440x900", type: "image/webp", form_factor: "wide", label: "O gerador em três colunas, no computador" },
    ],
  }
}
