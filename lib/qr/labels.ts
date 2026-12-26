import type { TranslationValue } from "@/lib/i18n"
import type { NivelCorrecaoErro, TipoConteudoQR, TipoFrame } from "./types"

export interface ContentTypeMeta {
  advanced: boolean
  name: TranslationValue
  short: TranslationValue
  description: TranslationValue
}

export const CONTENT_TYPE_META: Record<TipoConteudoQR, ContentTypeMeta> = {
  url: {
    advanced: false,
    name: { pt: "URL / Texto", en: "URL / Text", es: "URL / Texto" },
    short: { pt: "URL", en: "URL", es: "URL" },
    description: { pt: "Sites, links e texto", en: "Sites, links and text", es: "Sitios, enlaces y texto" },
  },
  wifi: {
    advanced: false,
    name: { pt: "WiFi", en: "WiFi", es: "WiFi" },
    short: { pt: "WiFi", en: "WiFi", es: "WiFi" },
    description: { pt: "Rede e senha", en: "Network and password", es: "Red y contraseña" },
  },
  whatsapp: {
    advanced: false,
    name: { pt: "WhatsApp", en: "WhatsApp", es: "WhatsApp" },
    short: { pt: "WhatsApp", en: "WhatsApp", es: "WhatsApp" },
    description: { pt: "Conversa direta", en: "Direct chat", es: "Chat directo" },
  },
  whatsappGroup: {
    advanced: false,
    name: { pt: "Grupo do WhatsApp", en: "WhatsApp group", es: "Grupo de WhatsApp" },
    short: { pt: "Grupo", en: "Group", es: "Grupo" },
    description: { pt: "Convite de grupo", en: "Group invite", es: "Invitación de grupo" },
  },
  phone: {
    advanced: false,
    name: { pt: "Telefone", en: "Phone", es: "Teléfono" },
    short: { pt: "Telefone", en: "Phone", es: "Teléfono" },
    description: { pt: "Chamada rápida", en: "Quick call", es: "Llamada rápida" },
  },
  vcard: {
    advanced: false,
    name: { pt: "Contato", en: "Contact", es: "Contacto" },
    short: { pt: "Contato", en: "Contact", es: "Contacto" },
    description: { pt: "Cartão de visita", en: "Business card", es: "Tarjeta de visita" },
  },
  vevent: {
    advanced: false,
    name: { pt: "Evento", en: "Event", es: "Evento" },
    short: { pt: "Evento", en: "Event", es: "Evento" },
    description: { pt: "Agenda e data", en: "Schedule and date", es: "Agenda y fecha" },
  },
  email: {
    advanced: false,
    name: { pt: "Email", en: "Email", es: "Correo" },
    short: { pt: "Email", en: "Email", es: "Correo" },
    description: { pt: "Mensagem pronta", en: "Pre-filled message", es: "Mensaje listo" },
  },
  sms: {
    advanced: false,
    name: { pt: "SMS", en: "SMS", es: "SMS" },
    short: { pt: "SMS", en: "SMS", es: "SMS" },
    description: { pt: "Texto curto", en: "Short text", es: "Texto corto" },
  },
  geo: {
    advanced: false,
    name: { pt: "Localização", en: "Location", es: "Ubicación" },
    short: { pt: "Localização", en: "Location", es: "Ubicación" },
    description: { pt: "Latitude e longitude", en: "Latitude and longitude", es: "Latitud y longitud" },
  },
  pix: {
    advanced: true,
    name: { pt: "PIX", en: "PIX", es: "PIX" },
    short: { pt: "PIX", en: "PIX", es: "PIX" },
    description: { pt: "Pagamento", en: "Payment", es: "Pago" },
  },
  appstore: {
    advanced: true,
    name: { pt: "App Store", en: "App Store", es: "App Store" },
    short: { pt: "App Store", en: "App Store", es: "App Store" },
    description: { pt: "iOS e Android", en: "iOS and Android", es: "iOS y Android" },
  },
  spotify: {
    advanced: true,
    name: { pt: "Música e vídeo", en: "Music and video", es: "Música y vídeo" },
    short: { pt: "Música", en: "Music", es: "Música" },
    description: { pt: "Spotify e YouTube", en: "Spotify and YouTube", es: "Spotify y YouTube" },
  },
  zoom: {
    advanced: true,
    name: { pt: "Videochamada", en: "Video call", es: "Videollamada" },
    short: { pt: "Videochamada", en: "Video call", es: "Videollamada" },
    description: { pt: "Zoom, Meet e Teams", en: "Zoom, Meet and Teams", es: "Zoom, Meet y Teams" },
  },
  menu: {
    advanced: true,
    name: { pt: "Menu", en: "Menu", es: "Menú" },
    short: { pt: "Menu", en: "Menu", es: "Menú" },
    description: { pt: "Cardápio em texto", en: "Text menu", es: "Carta en texto" },
  },
  cupom: {
    advanced: true,
    name: { pt: "Cupom", en: "Coupon", es: "Cupón" },
    short: { pt: "Cupom", en: "Coupon", es: "Cupón" },
    description: { pt: "Código promocional", en: "Promo code", es: "Código promocional" },
  },
}

export const ERROR_LEVEL_LABELS: Record<NivelCorrecaoErro, TranslationValue> = {
  L: { pt: "Baixo (~7%)", en: "Low (~7%)", es: "Bajo (~7%)" },
  M: { pt: "Médio (~15%)", en: "Medium (~15%)", es: "Medio (~15%)" },
  Q: { pt: "Alto (~25%)", en: "High (~25%)", es: "Alto (~25%)" },
  H: { pt: "Muito Alto (~30%)", en: "Very high (~30%)", es: "Muy alto (~30%)" },
}

export const FRAME_LABELS: Record<TipoFrame, TranslationValue> = {
  none: { pt: "Nenhuma", en: "None", es: "Ninguno" },
  simpleBorder: { pt: "Borda simples", en: "Simple border", es: "Borde simple" },
  textBottom: { pt: "Texto embaixo", en: "Text below", es: "Texto debajo" },
  scanMeBottom: { pt: "Scan me", en: "Scan me", es: "Scan me" },
  roundedBorderTextBottom: { pt: "Cartão com texto", en: "Card with text", es: "Tarjeta con texto" },
  topBottomText: { pt: "Dois textos", en: "Two texts", es: "Dos textos" },
  decorativeBorder: { pt: "Cantos de mira", en: "Viewfinder", es: "Visor" },
  modernFrame: { pt: "Moderna", en: "Modern", es: "Moderno" },
  classicFrame: { pt: "Clássica", en: "Classic", es: "Clásico" },
}
