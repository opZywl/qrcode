import { LOCALE_TAGS, type AppLanguage, type TranslationValue } from "@/lib/i18n"
import { CONTENT_TYPE_META } from "./labels"
import { maskSecrets, openableUrl, scanType, type ScannedContent, type ScannedDate } from "./scan-content"

export interface ScanRow {
  id: string
  label: string
  value: string
  secret?: boolean
}

const LABELS = {
  site: { pt: "Site", en: "Website", es: "Sitio" },
  network: { pt: "Nome da rede", en: "Network name", es: "Nombre de la red" },
  security: { pt: "Segurança", en: "Security", es: "Seguridad" },
  password: { pt: "Senha", en: "Password", es: "Contraseña" },
  hidden: { pt: "Rede oculta", en: "Hidden network", es: "Red oculta" },
  name: { pt: "Nome", en: "Name", es: "Nombre" },
  city: { pt: "Cidade", en: "City", es: "Ciudad" },
  amount: { pt: "Valor", en: "Amount", es: "Importe" },
  key: { pt: "Chave PIX", en: "PIX key", es: "Clave PIX" },
  description: { pt: "Descrição", en: "Description", es: "Descripción" },
  organization: { pt: "Empresa", en: "Company", es: "Empresa" },
  role: { pt: "Cargo", en: "Job title", es: "Cargo" },
  phone: { pt: "Telefone", en: "Phone", es: "Teléfono" },
  email: { pt: "Email", en: "Email", es: "Correo" },
  address: { pt: "Endereço", en: "Address", es: "Dirección" },
  event: { pt: "Evento", en: "Event", es: "Evento" },
  start: { pt: "Início", en: "Starts", es: "Inicio" },
  end: { pt: "Fim", en: "Ends", es: "Fin" },
  place: { pt: "Local", en: "Location", es: "Lugar" },
  to: { pt: "Para", en: "To", es: "Para" },
  subject: { pt: "Assunto", en: "Subject", es: "Asunto" },
  message: { pt: "Mensagem", en: "Message", es: "Mensaje" },
  latitude: { pt: "Latitude", en: "Latitude", es: "Latitud" },
  longitude: { pt: "Longitude", en: "Longitude", es: "Longitud" },
  app: { pt: "Aplicativo", en: "App", es: "Aplicación" },
  code: { pt: "Código", en: "Code", es: "Código" },
} satisfies Record<string, TranslationValue>

const NO_PASSWORD: TranslationValue = { pt: "Sem senha", en: "No password", es: "Sin contraseña" }
const YES: TranslationValue = { pt: "Sim", en: "Yes", es: "Sí" }
const OPEN_AMOUNT: TranslationValue = { pt: "Definido na hora de pagar", en: "Set when paying", es: "Se define al pagar" }
const PLAIN_TEXT: TranslationValue = { pt: "Texto", en: "Text", es: "Texto" }
const LINK: TranslationValue = { pt: "Link", en: "Link", es: "Enlace" }

const TITLE_LENGTH = 60

function securityName(security: string): TranslationValue {
  const value = security.toUpperCase()
  if (value === "NOPASS") {
    return NO_PASSWORD
  }
  const name = value === "WPA" || value === "WPA2" ? "WPA/WPA2/WPA3" : value === "SAE" || value === "WPA3" ? "WPA3" : security
  return { pt: name, en: name, es: name }
}

function formatDate({ date, allDay, timeZone }: ScannedDate, language: AppLanguage): string {
  const text = new Intl.DateTimeFormat(LOCALE_TAGS[language], allDay ? { dateStyle: "medium" } : { dateStyle: "medium", timeStyle: "short" }).format(date)
  return timeZone ? `${text} (${timeZone})` : text
}

export function scanTypeName(content: ScannedContent, language: AppLanguage): string {
  if (content.kind === "text") {
    return PLAIN_TEXT[language]
  }
  if (content.kind === "link" && content.tipo === "url") {
    return LINK[language]
  }
  return CONTENT_TYPE_META[scanType(content)].name[language]
}

export function summarizeScan(content: ScannedContent, text: string, language: AppLanguage): ScanRow[] {
  const rows: ScanRow[] = []
  const add = (id: keyof typeof LABELS, value: string, secret = false) => {
    if (value.trim()) {
      rows.push({ id: `${id}-${rows.length}`, label: LABELS[id][language], value, ...(secret && { secret }) })
    }
  }

  switch (content.kind) {
    case "text":
      break
    case "link":
      add("site", openableUrl(text)?.host ?? "")
      break
    case "wifi":
      add("network", content.ssid)
      add("security", securityName(content.security)[language])
      add("password", content.password, true)
      add("hidden", content.hidden ? YES[language] : "")
      break
    case "whatsapp":
      add("site", openableUrl(text)?.host ?? "")
      add("phone", content.number)
      add("message", content.message)
      break
    case "phone":
      add("phone", content.number)
      break
    case "sms":
      add("to", content.number)
      add("message", content.message)
      break
    case "email":
      add("to", content.to)
      add("subject", content.subject)
      add("message", content.body)
      break
    case "geo":
      add("latitude", String(content.latitude))
      add("longitude", String(content.longitude))
      add("place", content.place)
      break
    case "vcard":
      add("name", content.name)
      add("organization", content.organization)
      add("role", content.role)
      content.phones.forEach((phone) => add("phone", phone))
      content.emails.forEach((email) => add("email", email))
      content.websites.forEach((website) => add("site", website))
      add("address", content.address)
      break
    case "vevent":
      add("event", content.summary)
      add("start", content.start ? formatDate(content.start, language) : "")
      add("end", content.end ? formatDate(content.end, language) : "")
      add("place", content.location)
      add("description", content.description)
      break
    case "pix":
      if (content.valid) {
        add("name", content.name)
        add("city", content.city)
        add(
          "amount",
          content.amount === null
            ? OPEN_AMOUNT[language]
            : new Intl.NumberFormat(LOCALE_TAGS[language], { style: "currency", currency: "BRL" }).format(content.amount),
        )
        add("key", content.key)
        add("description", content.description)
      }
      break
    case "appstore":
      add("app", content.name)
      break
    case "menu":
      add("name", content.name)
      break
    case "cupom":
      add("code", content.code)
      break
  }
  return rows
}

export function scanTitle(content: ScannedContent, text: string): string {
  const title =
    content.kind === "wifi"
      ? content.ssid
      : content.kind === "vcard"
        ? content.name
        : content.kind === "vevent"
          ? content.summary
          : content.kind === "pix" && content.valid
            ? content.name
            : ""
  const characters = [...(title.trim() || maskSecrets(text).replace(/\s+/g, " ").trim())]
  return characters.length > TITLE_LENGTH ? `${characters.slice(0, TITLE_LENGTH).join("")}…` : characters.join("")
}
