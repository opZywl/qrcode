import type { AppLanguage } from "@/lib/i18n"

export type PhoneProblem = "empty" | "letters" | "invalid" | "areaCode"

export type PhoneReading = { ok: true; value: string; formatted: string } | { ok: false; problem: PhoneProblem }

const AREA_CODES = new Set(
  (
    "11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 51 53 54 55 " +
    "61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 91 92 93 94 95 96 97 98 99"
  ).split(" "),
)

const INVISIBLE_RE = /[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g
const DASHES_RE = /[\u2010-\u2015\u2212]/g
const PLUS_AT_START_RE = /^[\s(]*\+/
const ALLOWED_RE = /^[\d\s()+.*#-]+$/
const NORTH_AMERICAN_RE = /^1[2-9]\d{9}$/
const SPANISH_RE = /^34[5-9]\d{8}$/
const CARRIER_RE = /^0[\s.-]*\d{2}[\s.()-]+(\d{2}[\s.()-]+(?:9[\s.-]*)?\d{4}[\s.-]*\d{4})$/
const SHORT_RE = /^\d{3,9}$/
const SERVICE_RE = /^0(?:[3589]00|303)\d{6,7}$/
const SERVICES_ABROAD = [
  "0(?:303|330|333|343|344|345|370|371|808|810|843|844|845|870|871)\\d{6,7}",
  "(?:0120|0508|0818|0860|0861|1300)\\d{6}",
  "1800\\d{6,7}",
  "[68]00\\d{7}",
  "01800\\d{7,8}",
]
const SERVICE_ABROAD_RE = new RegExp(`^(?:${SERVICES_ABROAD.join("|")})$`)
const TOLL_FREE_ABROAD_RE = /^[^\d+]*1800\D/
const COUNTRY_ONE_RE = /^\D*1(?:\D|\d{10}\D*$|\d{3}\D+\d{3}\D*\d{4}\D*$|\d{6}\D+\d{4}\D*$)/

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "")
  if (!digits) {
    return ""
  }
  return PLUS_AT_START_RE.test(raw) ? `+${digits}` : digits
}

export function hasValidAreaCode(national: string): boolean {
  return AREA_CODES.has(national.slice(0, 2))
}

export function isBrazilianMobile(national: string): boolean {
  return /^\d{2}9\d{8}$/.test(national) && hasValidAreaCode(national)
}

function isBrazilianNumber(national: string): boolean {
  return isBrazilianMobile(national) || (/^\d{2}[2-6]\d{7}$/.test(national) && hasValidAreaCode(national))
}

function isTollFree(national: string): boolean {
  return /^800\d{7}$/.test(national)
}

export function formatPhone(value: string): string {
  const brazilian = /^\+55(\d{2})(\d{4,5})(\d{4})$/.exec(value)
  if (brazilian && isBrazilianNumber(value.slice(3))) {
    return `+55 (${brazilian[1]}) ${brazilian[2]}-${brazilian[3]}`
  }
  const tollFree = /^(\+55|0)800(\d{3})(\d{4})$/.exec(value)
  if (tollFree) {
    return `${tollFree[1] === "0" ? "0800" : "+55 800"} ${tollFree[2]} ${tollFree[3]}`
  }
  const northAmerican = /^\+1(\d{3})(\d{3})(\d{4})$/.exec(value)
  if (northAmerican) {
    return `+1 (${northAmerican[1]}) ${northAmerican[2]}-${northAmerican[3]}`
  }
  return value
}

function success(value: string): PhoneReading {
  return { ok: true, value, formatted: formatPhone(value) }
}

function failure(problem: PhoneProblem): PhoneReading {
  return { ok: false, problem }
}

function readInternational(digits: string): PhoneReading {
  const incomplete = (digits.startsWith("1") && !NORTH_AMERICAN_RE.test(digits)) || (digits.startsWith("34") && !SPANISH_RE.test(digits))
  if (incomplete || digits.startsWith("0") || digits.length < 8 || digits.length > 15) {
    return failure("invalid")
  }
  if (!digits.startsWith("55")) {
    return success(`+${digits}`)
  }
  const national = digits.slice(2).replace(/^0/, "")
  if (isBrazilianNumber(national) || isTollFree(national)) {
    return success(`+55${national}`)
  }
  return failure(national.length === 8 || national.length === 9 ? "areaCode" : "invalid")
}

function completeNumber(digits: string, text: string, language: AppLanguage): string | null {
  const afterCountry = /^55(\d{10,11})$/.exec(digits)?.[1] ?? ""
  if (language !== "pt") {
    const isNorthAmerican = NORTH_AMERICAN_RE.test(digits) && COUNTRY_ONE_RE.test(text) && !isBrazilianNumber(digits)
    return isNorthAmerican || isBrazilianNumber(afterCountry) ? `+${digits}` : null
  }
  const national = [digits.replace(/^0/, ""), afterCountry].find(isBrazilianNumber)
  return national ? `+55${national}` : null
}

function toNumber(text: string, language: AppLanguage): string {
  return normalizePhone((language === "pt" && CARRIER_RE.exec(text)?.[1]) || text)
}

function dialsAsTyped(number: string, language: AppLanguage): boolean {
  return SHORT_RE.test(number) || SERVICE_RE.test(number) || (language !== "pt" && SERVICE_ABROAD_RE.test(number))
}

function readComplete(number: string, text: string, language: AppLanguage): PhoneReading | null {
  if (number.startsWith("+")) {
    return readInternational(number.slice(1))
  }
  if (number.startsWith("00")) {
    return number.length >= 12 ? readInternational(number.slice(2)) : failure("invalid")
  }
  const complete = completeNumber(number, text, language)
  return complete ? success(complete) : null
}

function clean(raw: string): { text: string } | { problem: PhoneProblem } {
  const text = raw.replace(INVISIBLE_RE, "").replace(DASHES_RE, "-").trim()
  if (!text) {
    return { problem: "empty" }
  }
  if (/\p{L}/u.test(text)) {
    return { problem: "letters" }
  }
  const plusCount = text.split("+").length - 1
  if (!ALLOWED_RE.test(text) || !/\d/.test(text) || plusCount > 1 || (plusCount === 1 && !PLUS_AT_START_RE.test(text))) {
    return { problem: "invalid" }
  }
  return { text }
}

export function readPhone(raw: string, language: AppLanguage = "pt"): PhoneReading {
  const cleaned = clean(raw)
  if ("problem" in cleaned) {
    return failure(cleaned.problem)
  }
  const { text } = cleaned

  if (/[*#]/.test(text)) {
    const code = text.replace(/[^\d*#]/g, "")
    return code.length <= 40 && !text.includes("+") ? success(code) : failure("invalid")
  }

  const number = toNumber(text, language)
  const complete = TOLL_FREE_ABROAD_RE.test(text) ? null : readComplete(number, text, language)
  return complete ?? (dialsAsTyped(number, language) ? success(number) : failure("invalid"))
}

export function readWhatsApp(raw: string, language: AppLanguage = "pt"): PhoneReading {
  const cleaned = clean(raw)
  if ("problem" in cleaned) {
    return failure(cleaned.problem)
  }
  const { text } = cleaned
  if (/[*#]/.test(text)) {
    return failure("invalid")
  }

  const number = toNumber(text, language)
  const complete = readComplete(number, text, language)
  if (complete || language !== "pt") {
    return complete ?? failure("invalid")
  }
  const national = number.replace(/^0/, "")
  if (isTollFree(national)) {
    return success(`+55${national}`)
  }
  return failure(number.length === 8 || number.length === 9 ? "areaCode" : "invalid")
}
