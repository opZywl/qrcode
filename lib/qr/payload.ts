import { LOCALE_TAGS, type AppLanguage } from "@/lib/i18n"
import { readPhone, readWhatsApp, type PhoneProblem } from "./phone"
import { buildPixPayload, pixDescriptionLimit, toPixText, type PixError } from "./pix"
import { buildAppPageUrl, needsStore, readAndroidPackage, readAppleAppId } from "./stores"
import { CONTENT_FIELDS_BY_TYPE, DEFAULT_CONTENT, type CupomTipo, type NivelCorrecaoErro, type QrContentFields, type TipoConteudoQR } from "./types"
import { isBrokenHttpText, isValidEmail, normalizeUrlInput, normalizeWhatsAppGroupLink, toLinkUrl, withAsciiHost } from "./url"

export type PayloadError =
  | "urlRequired"
  | "urlInvalid"
  | "wifiSsidRequired"
  | "wifiPasswordRequired"
  | "wifiPasswordInvalid"
  | "vcardNameRequired"
  | "vcardPhoneInvalid"
  | "vcardEmailInvalid"
  | "vcardWebsiteInvalid"
  | "eventTitleRequired"
  | "eventDateRequired"
  | "eventStartTimeRequired"
  | "eventDateInvalid"
  | "eventEndBeforeStart"
  | "emailRequired"
  | "emailInvalid"
  | "smsRequired"
  | "smsInvalid"
  | "geoRequired"
  | "geoInvalid"
  | "whatsappRequired"
  | "whatsappInvalid"
  | "whatsappGroupRequired"
  | "whatsappGroupInvalid"
  | "phoneRequired"
  | "phoneInvalid"
  | "phoneLetters"
  | "phoneAreaCode"
  | PixError
  | "pixDescriptionTooLong"
  | "appstoreIosRequired"
  | "appstoreAndroidRequired"
  | "appstoreUrlInvalid"
  | "appstoreIosOfficial"
  | "appstoreAndroidOfficial"
  | "mediaUrlRequired"
  | "mediaUrlInvalid"
  | "meetingUrlRequired"
  | "meetingUrlInvalid"
  | "menuNameRequired"
  | "couponCodeRequired"
  | "couponDateInvalid"

type PayloadFailure = { ok: false; error: PayloadError; field: keyof QrContentFields }

export type PayloadResult = { ok: true; value: string; label: string } | PayloadFailure

export interface PayloadOptions {
  language: AppLanguage
  siteUrl: string
}

export const QR_BYTE_CAPACITY: Record<NivelCorrecaoErro, number> = {
  L: 2953,
  M: 2331,
  Q: 1663,
  H: 1273,
}

const TEXT_LABELS: Record<
  AppLanguage,
  {
    restaurant: string
    category: string
    description: string
    items: string
    prices: string
    coupon: string
    type: string
    value: string
    validUntil: string
    couponTypes: Record<CupomTipo, string>
  }
> = {
  pt: {
    restaurant: "RESTAURANTE",
    category: "CATEGORIA",
    description: "DESCRIÇÃO",
    items: "ITENS",
    prices: "PREÇOS",
    coupon: "CUPOM",
    type: "TIPO",
    value: "VALOR",
    validUntil: "VÁLIDO ATÉ",
    couponTypes: { desconto: "DESCONTO", frete: "FRETE GRÁTIS", produto: "PRODUTO GRÁTIS" },
  },
  en: {
    restaurant: "RESTAURANT",
    category: "CATEGORY",
    description: "DESCRIPTION",
    items: "ITEMS",
    prices: "PRICES",
    coupon: "COUPON",
    type: "TYPE",
    value: "VALUE",
    validUntil: "VALID UNTIL",
    couponTypes: { desconto: "DISCOUNT", frete: "FREE SHIPPING", produto: "FREE PRODUCT" },
  },
  es: {
    restaurant: "RESTAURANTE",
    category: "CATEGORÍA",
    description: "DESCRIPCIÓN",
    items: "ÍTEMS",
    prices: "PRECIOS",
    coupon: "CUPÓN",
    type: "TIPO",
    value: "VALOR",
    validUntil: "VÁLIDO HASTA",
    couponTypes: { desconto: "DESCUENTO", frete: "ENVÍO GRATIS", produto: "PRODUCTO GRATIS" },
  },
}

export function utf8Length(value: string): number {
  return new TextEncoder().encode(value).length
}

export function fitsInQr(value: string, level: NivelCorrecaoErro): boolean {
  return utf8Length(value) <= QR_BYTE_CAPACITY[level]
}

function fail(error: PayloadError, field: keyof QrContentFields): PayloadFailure {
  return { ok: false, error, field }
}

function phoneError(problem: PhoneProblem, required: PayloadError, invalid: PayloadError): PayloadError {
  switch (problem) {
    case "empty":
      return required
    case "letters":
      return "phoneLetters"
    case "areaCode":
      return "phoneAreaCode"
    case "invalid":
      return invalid
  }
}

export function escapeWifi(value: string): string {
  return value.replace(/([\\;,":])/g, "\\$1")
}

export function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n")
}

function pad(value: number): string {
  return String(value).padStart(2, "0")
}

const FIRST_YEAR = 1900
const LAST_YEAR = 2999

function parseDateInput(value: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim())
  if (!match) {
    return null
  }
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const check = new Date(Date.UTC(year, month - 1, day))
  if (year < FIRST_YEAR || year > LAST_YEAR || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
    return null
  }
  return { year, month, day }
}

function parseTimeInput(value: string): { hours: number; minutes: number } | null {
  const match = /^(\d{2}):(\d{2})/.exec(value.trim())
  if (!match) {
    return null
  }
  const hours = Number(match[1])
  const minutes = Number(match[2])
  return hours < 24 && minutes < 60 ? { hours, minutes } : null
}

function formatUtcDateTime(date: Date): string {
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}00Z`
}

function formatUtcDate(date: Date): string {
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}`
}

function lines(entries: Array<string | false | null | undefined>): string {
  return entries.filter(Boolean).join("\n")
}

function buildUrl(fields: QrContentFields): PayloadResult {
  const value = normalizeUrlInput(fields.inputUrl)
  if (!value) {
    return fail("urlRequired", "inputUrl")
  }
  if (isBrokenHttpText(value)) {
    return fail("urlInvalid", "inputUrl")
  }
  return { ok: true, value: withAsciiHost(value), label: fields.inputUrl.trim() }
}

export function isValidWpaPassword(password: string): boolean {
  const bytes = utf8Length(password)
  return (bytes >= 8 && bytes <= 63) || /^[0-9a-f]{64}$/i.test(password)
}

function buildWifi(fields: QrContentFields): PayloadResult {
  const ssid = fields.wifiSsid
  if (!ssid.trim()) {
    return fail("wifiSsidRequired", "wifiSsid")
  }
  let value = `WIFI:T:${fields.wifiEncriptacao};S:${escapeWifi(ssid)};`
  if (fields.wifiEncriptacao !== "nopass") {
    if (!fields.wifiSenha) {
      return fail("wifiPasswordRequired", "wifiSenha")
    }
    if (fields.wifiEncriptacao === "WPA" && !isValidWpaPassword(fields.wifiSenha)) {
      return fail("wifiPasswordInvalid", "wifiSenha")
    }
    value += `P:${escapeWifi(fields.wifiSenha)};`
  }
  if (fields.wifiOculto) {
    value += "H:true;"
  }
  return { ok: true, value: `${value};`, label: ssid.trim() }
}

function buildVCard(fields: QrContentFields, language: AppLanguage): PayloadResult {
  const firstName = fields.vcardNome.trim()
  const lastName = fields.vcardSobrenome.trim()
  const organization = fields.vcardOrganizacao.trim()
  if (!firstName && !lastName && !organization) {
    return fail("vcardNameRequired", "vcardNome")
  }

  const phone = readPhone(fields.vcardTelefone, language)
  if (!phone.ok && phone.problem !== "empty") {
    return fail(phoneError(phone.problem, "vcardPhoneInvalid", "vcardPhoneInvalid"), "vcardTelefone")
  }
  const email = fields.vcardEmail.trim()
  if (email && !isValidEmail(email)) {
    return fail("vcardEmailInvalid", "vcardEmail")
  }
  const website = fields.vcardWebsite.trim() ? toLinkUrl(fields.vcardWebsite) : null
  if (fields.vcardWebsite.trim() && !website) {
    return fail("vcardWebsiteInvalid", "vcardWebsite")
  }

  const fullName = `${firstName} ${lastName}`.trim() || organization
  const address = [fields.vcardEndereco, fields.vcardCidade, fields.vcardEstado, fields.vcardCep, fields.vcardPais].map(
    (part) => escapeText(part.trim()),
  )

  const value = lines([
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${escapeText(lastName)};${escapeText(firstName)};;;`,
    `FN:${escapeText(fullName)}`,
    organization && `ORG:${escapeText(organization)}`,
    fields.vcardTitulo.trim() && `TITLE:${escapeText(fields.vcardTitulo.trim())}`,
    phone.ok && `TEL;TYPE=WORK,VOICE:${phone.value}`,
    email && `EMAIL:${escapeText(email)}`,
    website && `URL:${website.pathname === "/" && !website.search && !website.hash ? website.origin : website.href}`,
    address.some(Boolean) && `ADR;TYPE=WORK:;;${address.join(";")}`,
    "END:VCARD",
  ])

  return { ok: true, value, label: fullName }
}

function buildEvent(fields: QrContentFields): PayloadResult {
  const summary = fields.veventResumo.trim()
  if (!summary) {
    return fail("eventTitleRequired", "veventResumo")
  }
  if (!fields.veventDataInicio.trim()) {
    return fail("eventDateRequired", "veventDataInicio")
  }

  const startDate = parseDateInput(fields.veventDataInicio)
  if (!startDate) {
    return fail("eventDateInvalid", "veventDataInicio")
  }
  const endDate = fields.veventDataFim.trim() ? parseDateInput(fields.veventDataFim) : startDate
  if (!endDate) {
    return fail("eventDateInvalid", "veventDataFim")
  }
  if (Date.UTC(endDate.year, endDate.month - 1, endDate.day) < Date.UTC(startDate.year, startDate.month - 1, startDate.day)) {
    return fail("eventEndBeforeStart", "veventDataFim")
  }
  if (!fields.veventDiaTodo && fields.veventHoraFim.trim() && !fields.veventHoraInicio.trim()) {
    return fail("eventStartTimeRequired", "veventHoraInicio")
  }

  const allDay = fields.veventDiaTodo || !fields.veventHoraInicio.trim()
  let dtStart: string
  let dtEnd: string

  if (allDay) {
    const start = new Date(Date.UTC(startDate.year, startDate.month - 1, startDate.day))
    const end = new Date(Date.UTC(endDate.year, endDate.month - 1, endDate.day + 1))
    dtStart = `DTSTART;VALUE=DATE:${formatUtcDate(start)}`
    dtEnd = `DTEND;VALUE=DATE:${formatUtcDate(end)}`
  } else {
    const startTime = parseTimeInput(fields.veventHoraInicio)
    const endTime = fields.veventHoraFim.trim() ? parseTimeInput(fields.veventHoraFim) : null
    if (!startTime) {
      return fail("eventDateInvalid", "veventHoraInicio")
    }
    if (fields.veventHoraFim.trim() && !endTime) {
      return fail("eventDateInvalid", "veventHoraFim")
    }

    const start = new Date(startDate.year, startDate.month - 1, startDate.day, startTime.hours, startTime.minutes)
    const end = endTime
      ? new Date(endDate.year, endDate.month - 1, endDate.day, endTime.hours, endTime.minutes)
      : new Date(
          new Date(endDate.year, endDate.month - 1, endDate.day, startTime.hours, startTime.minutes).getTime() +
            60 * 60 * 1000,
        )

    if (end <= start) {
      return fail("eventEndBeforeStart", "veventHoraFim")
    }
    dtStart = `DTSTART:${formatUtcDateTime(start)}`
    dtEnd = `DTEND:${formatUtcDateTime(end)}`
  }

  const value = lines([
    "BEGIN:VEVENT",
    `SUMMARY:${escapeText(summary)}`,
    fields.veventDescricao.trim() && `DESCRIPTION:${escapeText(fields.veventDescricao.trim())}`,
    fields.veventLocalizacao.trim() && `LOCATION:${escapeText(fields.veventLocalizacao.trim())}`,
    dtStart,
    dtEnd,
    "END:VEVENT",
  ])

  return { ok: true, value, label: summary }
}

function buildEmail(fields: QrContentFields): PayloadResult {
  const to = fields.emailPara.trim()
  if (!to) {
    return fail("emailRequired", "emailPara")
  }
  if (!isValidEmail(to)) {
    return fail("emailInvalid", "emailPara")
  }
  const params = [
    fields.emailAssunto.trim() && `subject=${encodeURIComponent(fields.emailAssunto.trim())}`,
    fields.emailCorpo.trim() && `body=${encodeURIComponent(fields.emailCorpo)}`,
  ].filter(Boolean)
  const address = encodeURI(to).replace(/[?&#]/g, encodeURIComponent)
  const value = `mailto:${address}${params.length ? `?${params.join("&")}` : ""}`
  return { ok: true, value, label: to }
}

function buildSms(fields: QrContentFields, language: AppLanguage): PayloadResult {
  const phone = readPhone(fields.smsPara, language)
  if (!phone.ok) {
    return fail(phoneError(phone.problem, "smsRequired", "smsInvalid"), "smsPara")
  }
  return { ok: true, value: `SMSTO:${phone.value}:${fields.smsCorpo}`, label: fields.smsPara.trim() }
}

function parseCoordinate(value: string, limit: number): string | null {
  const normalized = value.trim().replace(",", ".")
  if (!/^-?\d{1,3}(\.\d+)?$/.test(normalized)) {
    return null
  }
  const number = Number(normalized)
  if (!Number.isFinite(number) || Math.abs(number) > limit) {
    return null
  }
  const fixed = number.toFixed(6).replace(/\.?0+$/, "")
  return fixed === "-0" ? "0" : fixed
}

export function splitCoordinates(text: string): { latitude: string; longitude: string } | null {
  const value = text
    .trim()
    .replace(/^geo:/i, "")
    .replace(/^\(|\)$/g, "")
    .replace(/\u2212/g, "-")
    .trim()
  const match =
    /^(-?\d{1,3}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/.exec(value) ??
    /^(-?\d{1,3}(?:[.,]\d+)?)(?:\s*;\s*|,?\s+)(-?\d{1,3}(?:[.,]\d+)?)$/.exec(value)
  if (!match || /^-?\d{1,3},\d+$/.test(value)) {
    return null
  }
  return { latitude: match[1].replace(",", "."), longitude: match[2].replace(",", ".") }
}

function buildGeo(fields: QrContentFields): PayloadResult {
  const pair = fields.geoLongitude.trim() ? null : splitCoordinates(fields.geoLatitude)
  const latitudeText = pair?.latitude ?? fields.geoLatitude
  const longitudeText = pair?.longitude ?? fields.geoLongitude
  if (!latitudeText.trim()) {
    return fail("geoRequired", "geoLatitude")
  }
  if (!longitudeText.trim()) {
    return fail("geoRequired", "geoLongitude")
  }
  const latitude = parseCoordinate(latitudeText, 90)
  if (latitude === null) {
    return fail("geoInvalid", "geoLatitude")
  }
  const longitude = parseCoordinate(longitudeText, 180)
  if (longitude === null) {
    return fail("geoInvalid", "geoLongitude")
  }
  return {
    ok: true,
    value: `geo:${latitude},${longitude}`,
    label: `Lat: ${latitude}, Lon: ${longitude}`,
  }
}

function buildWhatsApp(fields: QrContentFields, language: AppLanguage): PayloadResult {
  const phone = readWhatsApp(fields.whatsappPara, language)
  if (!phone.ok) {
    return fail(phoneError(phone.problem, "whatsappRequired", "whatsappInvalid"), "whatsappPara")
  }
  const message = fields.whatsappMensagem.trim() ? `?text=${encodeURIComponent(fields.whatsappMensagem)}` : ""
  return { ok: true, value: `https://wa.me/${phone.value.slice(1)}${message}`, label: fields.whatsappPara.trim() }
}

function buildWhatsAppGroup(fields: QrContentFields): PayloadResult {
  if (!fields.whatsappGroupLink.trim()) {
    return fail("whatsappGroupRequired", "whatsappGroupLink")
  }
  const link = normalizeWhatsAppGroupLink(fields.whatsappGroupLink)
  if (!link) {
    return fail("whatsappGroupInvalid", "whatsappGroupLink")
  }
  return { ok: true, value: link, label: link }
}

function buildPhone(fields: QrContentFields, language: AppLanguage): PayloadResult {
  const phone = readPhone(fields.telefonePara, language)
  if (!phone.ok) {
    return fail(phoneError(phone.problem, "phoneRequired", "phoneInvalid"), "telefonePara")
  }
  return { ok: true, value: `tel:${phone.value.replace(/#/g, "%23")}`, label: fields.telefonePara.trim() }
}

function pixErrorField(error: PixError): keyof QrContentFields {
  switch (error) {
    case "pixNameRequired":
      return "pixNome"
    case "pixCityRequired":
      return "pixCidade"
    case "pixAmountInvalid":
      return "pixValor"
    case "pixKeyAmbiguous":
      return "pixTipoChave"
    default:
      return "pixChave"
  }
}

function buildPix(fields: QrContentFields): PayloadResult {
  const result = buildPixPayload({
    key: fields.pixChave,
    keyType: fields.pixTipoChave,
    name: fields.pixNome,
    city: fields.pixCidade,
    amount: fields.pixValor,
    description: fields.pixDescricao,
  })
  if (!result.ok) {
    return fail(result.error, pixErrorField(result.error))
  }
  if (toPixText(fields.pixDescricao).length > pixDescriptionLimit(result.key)) {
    return fail("pixDescriptionTooLong", "pixDescricao")
  }
  return { ok: true, value: result.payload, label: fields.pixChave.trim() }
}

function buildAppStore(fields: QrContentFields, siteUrl: string): PayloadResult {
  const needsIos = needsStore(fields.appstorePlataforma, "ios")
  const needsAndroid = needsStore(fields.appstorePlataforma, "android")

  if (needsIos && !fields.appstoreIosUrl.trim()) {
    return fail("appstoreIosRequired", "appstoreIosUrl")
  }
  if (needsAndroid && !fields.appstoreAndroidUrl.trim()) {
    return fail("appstoreAndroidRequired", "appstoreAndroidUrl")
  }

  const label = fields.appstoreNome.trim() || "App"
  if (needsIos && needsAndroid) {
    const appleId = readAppleAppId(fields.appstoreIosUrl)
    if (!appleId) {
      return fail("appstoreIosOfficial", "appstoreIosUrl")
    }
    const androidPackage = readAndroidPackage(fields.appstoreAndroidUrl)
    if (!androidPackage) {
      return fail("appstoreAndroidOfficial", "appstoreAndroidUrl")
    }
    return { ok: true, value: buildAppPageUrl(siteUrl, appleId, androidPackage), label }
  }

  const field = needsIos ? "appstoreIosUrl" : "appstoreAndroidUrl"
  const url = toLinkUrl(fields[field])
  return url ? { ok: true, value: url.href, label } : fail("appstoreUrlInvalid", field)
}

function buildMedia(fields: QrContentFields): PayloadResult {
  if (!fields.spotifyUrl.trim()) {
    return fail("mediaUrlRequired", "spotifyUrl")
  }
  const url = toLinkUrl(fields.spotifyUrl)
  if (!url) {
    return fail("mediaUrlInvalid", "spotifyUrl")
  }
  return { ok: true, value: url.href, label: fields.spotifyTitulo.trim() || url.href }
}

function buildMeeting(fields: QrContentFields): PayloadResult {
  if (!fields.zoomUrl.trim()) {
    return fail("meetingUrlRequired", "zoomUrl")
  }
  const url = toLinkUrl(fields.zoomUrl)
  if (!url) {
    return fail("meetingUrlInvalid", "zoomUrl")
  }
  return { ok: true, value: url.href, label: fields.zoomTitulo.trim() || url.href }
}

function buildMenu(fields: QrContentFields, language: AppLanguage): PayloadResult {
  const name = fields.menuNome.trim()
  if (!name) {
    return fail("menuNameRequired", "menuNome")
  }
  const labels = TEXT_LABELS[language]
  const value = [
    `${labels.restaurant}: ${name}`,
    fields.menuCategoria.trim() && `${labels.category}: ${fields.menuCategoria.trim()}`,
    fields.menuDescricao.trim() && `${labels.description}: ${fields.menuDescricao.trim()}`,
    fields.menuItens.trim() && `${labels.items}:\n${fields.menuItens.trim()}`,
    fields.menuPreco.trim() && `${labels.prices}: ${fields.menuPreco.trim()}`,
  ]
    .filter(Boolean)
    .join("\n\n")
  return { ok: true, value, label: name }
}

function buildCoupon(fields: QrContentFields, language: AppLanguage): PayloadResult {
  const code = fields.cupomCodigo.trim()
  if (!code) {
    return fail("couponCodeRequired", "cupomCodigo")
  }
  const labels = TEXT_LABELS[language]
  const validity = parseDateInput(fields.cupomValidade)
  if (fields.cupomValidade.trim() && !validity) {
    return fail("couponDateInvalid", "cupomValidade")
  }
  const validityLabel = validity
    ? new Date(validity.year, validity.month - 1, validity.day).toLocaleDateString(LOCALE_TAGS[language])
    : ""
  const value = lines([
    `${labels.coupon}: ${code}`,
    `${labels.type}: ${labels.couponTypes[fields.cupomTipo]}`,
    fields.cupomValor.trim() && `${labels.value}: ${fields.cupomValor.trim()}`,
    fields.cupomDescricao.trim() && `${labels.description}: ${fields.cupomDescricao.trim()}`,
    validityLabel && `${labels.validUntil}: ${validityLabel}`,
  ])
  return { ok: true, value, label: code }
}

export function buildQrPayload(tipo: TipoConteudoQR, fields: QrContentFields, options: PayloadOptions): PayloadResult {
  switch (tipo) {
    case "url":
      return buildUrl(fields)
    case "wifi":
      return buildWifi(fields)
    case "vcard":
      return buildVCard(fields, options.language)
    case "vevent":
      return buildEvent(fields)
    case "email":
      return buildEmail(fields)
    case "sms":
      return buildSms(fields, options.language)
    case "geo":
      return buildGeo(fields)
    case "whatsapp":
      return buildWhatsApp(fields, options.language)
    case "whatsappGroup":
      return buildWhatsAppGroup(fields)
    case "phone":
      return buildPhone(fields, options.language)
    case "pix":
      return buildPix(fields)
    case "appstore":
      return buildAppStore(fields, options.siteUrl)
    case "spotify":
      return buildMedia(fields)
    case "zoom":
      return buildMeeting(fields)
    case "menu":
      return buildMenu(fields, options.language)
    case "cupom":
      return buildCoupon(fields, options.language)
  }
}

export function hasAnyContent(tipo: TipoConteudoQR, fields: QrContentFields): boolean {
  return CONTENT_FIELDS_BY_TYPE[tipo].some((field) => fields[field] !== DEFAULT_CONTENT[field])
}
