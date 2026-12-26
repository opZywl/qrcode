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
  return isBrazilianMobile(national) || (/^\d{2}[2-9]\d{7}$/.test(national) && hasValidAreaCode(national))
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
  if (digits.startsWith("0") || digits.length < 8 || digits.length > 15) {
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

function completeBrazilian(digits: string): string | null {
  const national = digits.replace(/^0/, "")
  if (isBrazilianNumber(national)) {
    return `+55${national}`
  }
  if (/^55\d{10,11}$/.test(digits) && isBrazilianNumber(digits.slice(2))) {
    return `+${digits}`
  }
  return null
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

export function readPhone(raw: string): PhoneReading {
  const cleaned = clean(raw)
  if ("problem" in cleaned) {
    return failure(cleaned.problem)
  }
  const { text } = cleaned

  if (/[*#]/.test(text)) {
    const code = text.replace(/[^\d*#]/g, "")
    return code.length <= 40 && !text.includes("+") ? success(code) : failure("invalid")
  }

  const number = normalizePhone(text)
  if (number.startsWith("+")) {
    return readInternational(number.slice(1))
  }
  if (number.startsWith("00")) {
    return number.length >= 12 ? readInternational(number.slice(2)) : failure("invalid")
  }

  const brazilian = completeBrazilian(number)
  if (brazilian) {
    return success(brazilian)
  }
  return number.length >= 3 && number.length <= 15 ? success(number) : failure("invalid")
}

export function readWhatsApp(raw: string): PhoneReading {
  const cleaned = clean(raw)
  if ("problem" in cleaned) {
    return failure(cleaned.problem)
  }
  const { text } = cleaned
  if (/[*#]/.test(text)) {
    return failure("invalid")
  }

  const number = normalizePhone(text)
  if (number.startsWith("+")) {
    return readInternational(number.slice(1))
  }
  if (number.startsWith("00")) {
    return number.length >= 12 ? readInternational(number.slice(2)) : failure("invalid")
  }
  if (isTollFree(number.replace(/^0/, ""))) {
    return success(`+55${number.replace(/^0/, "")}`)
  }

  const brazilian = completeBrazilian(number)
  if (brazilian) {
    return success(brazilian)
  }
  if (number.length === 8 || number.length === 9) {
    return failure("areaCode")
  }
  if (number.length < 10 || number.startsWith("0") || (number.startsWith("1") && !/^1[2-9]\d{9}$/.test(number))) {
    return failure("invalid")
  }
  return readInternational(number)
}
