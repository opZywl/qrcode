const HTTP_SCHEME_RE = /^https?:\/\//i
const REPEATED_SCHEME_RE = /^(?:https?:\/\/)+(?=https?:?\/\/)/i
const WRITTEN_SCHEME_RE = /^(https?)(?::[\\/]*|[\\/]{2,})(?=[^\\/\s])/i
const HOST_RE = /^(?:[a-z0-9_-]+(?:\.[a-z0-9_-]+)*\.?|\[[0-9a-f:.]+\])$/i
const IPV4_RE = /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)(:\d{1,5})?([/?#]\S*)?$/
const SENTENCE_END_RE = /[.,;:!?)"'”’»…]+$/
const LOCALHOST_RE = /^localhost(:\d{1,5})?([/?#]\S*)?$/i
const LABEL = "[\\p{L}\\p{N}](?:[\\p{L}\\p{M}\\p{N}-]{0,61}[\\p{L}\\p{M}\\p{N}])?"
const DOMAIN_RE = new RegExp(`^((?:${LABEL}\\.)+)(\\p{L}[\\p{L}\\p{M}\\p{N}-]{1,62})(:\\d{1,5})?([/?#]\\S*)?$`, "u")
const EMAIL_RE = new RegExp(`^[^\\s@<>()\\[\\]\\\\,;:"]+@(?:${LABEL}\\.)+\\p{L}[\\p{L}\\p{M}\\p{N}-]{1,62}$`, "u")

const COUNTRY_ENDINGS = new Set(
  (
    "ac ad ae af ag ai al am ao aq ar as at au aw ax az ba bb bd be bf bg bh bi bj bm bn bo br bs bt bw by bz " +
    "ca cc cd cf cg ch ci ck cl cm cn co cr cu cv cw cx cy cz de dj dk dm do dz ec ee eg er es et eu fi fj fk fm fo fr " +
    "ga gb gd ge gf gg gh gi gl gm gn gp gq gr gs gt gu gw gy hk hm hn hr ht hu id ie il im in io iq ir is it je jm jo jp " +
    "ke kg kh ki km kn kp kr kw ky kz la lb lc li lk lr ls lt lu lv ly ma mc md me mg mh mk ml mm mn mo mp mq mr ms mt mu mv mw mx my mz " +
    "na nc ne nf ng ni nl no np nr nu nz om pa pe pf pg ph pk pl pm pn pr ps pt pw py qa re ro rs ru rw " +
    "sa sb sc sd se sg sh si sj sk sl sm sn so sr ss st su sv sx sy sz tc td tf tg th tj tk tl tm tn to tr tt tv tw tz " +
    "ua ug uk us uy uz va vc ve vg vi vn vu wf ws ye yt za zm zw"
  ).split(" "),
)

const COMMON_ENDINGS = new Set(
  (
    "com net org edu gov mil int info biz name pro mobi tel jobs travel museum coop aero cat asia post arpa " +
    "app dev page web site website online store shop shopping tech cloud digital blog news media agency studio design art photo photos " +
    "photography gallery video film music live stream tv radio fm link click xyz top vip club fun games game bet casino social chat " +
    "email host hosting space world today life style fashion beauty health care clinic dental doctor fit fitness yoga run bike " +
    "food restaurant cafe coffee bar pub pizza kitchen recipes wine beer eco green bio organic farm garden pet vet " +
    "company business services solutions systems software computer network consulting partners group global international ventures " +
    "capital finance financial bank money cash credit insurance tax legal law lawyer attorney academy school college university " +
    "education courses training institute foundation charity church community center city town house homes realestate estate property " +
    "rent rentals apartments construction builders engineering energy solar auto cars car taxi delivery express supply supplies tools " +
    "toys gift gifts kids baby family wedding party events tickets show theater football soccer tennis golf surf ski " +
    "hotel hotels holiday vacations tours flights cruises voyage camp zone one works work team expert guru ninja plus best cool love " +
    "wiki guide review reviews report press reisen berlin london paris nyc miami rio lat ltd ltda llc inc gmbh zip mov new now moe ink icu"
  ).split(" "),
)

const WORD_ENDINGS = new Set(
  (
    "casa uno bom final moda promo sale menu rest salon spa hair makeup clothing shoes jewelry band dance audio dog marketing market " +
    "support help rocks win voto gratis soy futbol tienda viajes vuelos hoteles abogado latino luxe villas lol deals discount cards " +
    "catering cleaning coupons domains equipment flowers florist furniture graphics healthcare hospital immo land lighting management " +
    "parts pics pictures pink place plumbing properties repair rip security select surgery tattoo tips trade trading tube vision watch"
  ).split(" "),
)

const FILE_ENDINGS = new Set(["md", "py", "sh", "ps", "zip", "mov"])

function looksLikeWebAddress(value: string): boolean {
  const match = DOMAIN_RE.exec(value)
  if (!match) {
    return false
  }
  const [, labels, ending, , rest] = match
  const lower = ending.toLowerCase()
  if (labels.toLowerCase().startsWith("www.") || lower.startsWith("xn--")) {
    return true
  }
  const singleCase = ending === lower || ending === ending.toUpperCase()
  const known = COMMON_ENDINGS.has(lower) || (singleCase && (COUNTRY_ENDINGS.has(lower) || WORD_ENDINGS.has(lower)))
  if (rest?.startsWith("/")) {
    return known || (ending === lower && ending.length > 4)
  }
  const isFileName = FILE_ENDINGS.has(lower) && labels.split(".").length === 2
  return known && !isFileName
}

export function normalizeUrlInput(raw: string): string {
  const value = raw.trim().replace(REPEATED_SCHEME_RE, "")
  if (!value || /\s/.test(value)) {
    return value
  }

  const link = value.replace(WRITTEN_SCHEME_RE, "$1://")
  if (HTTP_SCHEME_RE.test(link)) {
    return link.replace(/^[^?#]*/, (address) => address.replace(/\\/g, "/"))
  }

  if (LOCALHOST_RE.test(value) || IPV4_RE.test(value)) {
    return `http://${value}`
  }

  return looksLikeWebAddress(value) ? `https://${value}` : value
}

export function mayBeWebAddress(raw: string): boolean {
  const value = raw.trim()
  const looksTyped = DOMAIN_RE.test(value) || /^www\.\S+$/i.test(value)
  return looksTyped && normalizeUrlInput(value) === value && !/\.(?:pdf|docx?|xlsx?|pptx?|txt|csv|png|jpe?g|gif|svg|webp|mp[34]|zip|rar|md|js|ts|py|sh|ps)$/i.test(value)
}

export function hasSpaceInLink(raw: string): boolean {
  const value = raw.trim()
  return /^(?:https?:\/\/|www\.)\S+\s/i.test(value) && !isBrokenHttpText(value)
}

function parseHttpUrl(value: string): URL | null {
  if (!HTTP_SCHEME_RE.test(value)) {
    return null
  }

  try {
    const url = new URL(value)
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null
    }
    if (!HOST_RE.test(url.hostname) || url.username || url.password) {
      return null
    }
    return url
  } catch {
    return null
  }
}

export function toHttpUrl(raw: string): URL | null {
  return parseHttpUrl(normalizeUrlInput(raw))
}

export function toLinkUrl(raw: string): URL | null {
  const normalized = normalizeUrlInput(raw)
  if (/\s/.test(normalized)) {
    return null
  }
  const url = parseHttpUrl(DOMAIN_RE.test(normalized) ? `https://${normalized}` : normalized)
  return url && (url.hostname.includes(".") || url.hostname === "localhost") ? url : null
}

export function isBrokenHttpText(value: string): boolean {
  if (!HTTP_SCHEME_RE.test(value)) {
    return false
  }
  const [start] = value.split(/\s/, 1)
  const hasMoreText = start !== value
  try {
    const { hostname } = new URL(hasMoreText ? start.replace(SENTENCE_END_RE, "") : start)
    return !HOST_RE.test(hostname) || (hasMoreText && !hostname.includes(".") && hostname !== "localhost")
  } catch {
    return true
  }
}

export function withAsciiHost(value: string): string {
  const match = /^(https?:\/\/)([^/?#\s]+)(\S*)$/i.exec(value)
  if (!match || !/[^\x20-\x7E]/.test(match[2])) {
    return value
  }
  const url = parseHttpUrl(value)
  return url ? `${match[1].toLowerCase()}${url.host}${match[3]}` : value
}

export function normalizeWhatsAppGroupLink(raw: string): string | null {
  const url = toHttpUrl(raw)
  if (!url || url.hostname.toLowerCase() !== "chat.whatsapp.com") {
    return null
  }

  const code = url.pathname.replace(/^\/+|\/+$/g, "").replace(/^invite\//i, "")
  if (!/^[A-Za-z0-9_-]{10,64}$/.test(code)) {
    return null
  }

  return `https://chat.whatsapp.com/${code}`
}

export function isValidEmail(value: string): boolean {
  return EMAIL_RE.test(value.trim())
}
