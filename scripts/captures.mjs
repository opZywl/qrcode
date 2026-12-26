import { mkdir, readFile, writeFile } from "node:fs/promises"
import { chromium } from "@playwright/test"
import sharp from "sharp"

const SIGNATURE = "lucas-lima.xyz"
const LINK = "https://lucas-lima.xyz"
const EMAIL = "contato@lucas-lima.dev"
const PIX_KEY = "123e4567-e12b-12d1-a456-426655440000"
const SITE = process.env.SITE ?? "http://localhost:3000"
const LOOKS = { soft: 0, classic: 1, lilac: 2, cream: 3, sky: 4, green: 5, pink: 6, gray: 7 }
const TABS = { looks: 0, colors: 1, shape: 2, logo: 3, background: 4, frame: 5 }
const DESKTOP = { viewport: { width: 1440, height: 900 } }
const DIALOG = { viewport: { width: 1152, height: 720 }, deviceScaleFactor: 1.25 }
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }

const CUP = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><circle cx="256" cy="256" r="256" fill="#fff2e4"/>
<g fill="none" stroke="#b4471f" stroke-width="30" stroke-linecap="round"><path d="M176 92c-22 24 22 40 0 66M240 78c-24 28 24 48 0 80M304 92c-22 24 22 40 0 66"/></g>
<g fill="none" stroke="#3b2417" stroke-width="34"><path d="M350 238h22a48 48 0 0 1 0 96h-30"/></g>
<path fill="#3b2417" d="M116 204h244v84c0 70-50 112-122 112s-122-42-122-112zM110 416h256a16 16 0 0 1 0 32H110a16 16 0 0 1 0-32z"/></svg>`

const LANGUAGES = {
  en: {
    locale: "en-US",
    folder: "docs/assets",
    password: "house-blend",
    frameText: "Save my contact",
    event: { veventResumo: "Coffee tasting", veventLocalizacao: "100 Example Street" },
    tags: "cafe, counter",
    tag: "Tags",
    favorite: "Favorite",
    images: "Image",
  },
  pt: {
    locale: "pt-BR",
    folder: "docs/assets/pt-BR",
    password: "cafe-da-casa",
    frameText: "Salve meu contato",
    event: { veventResumo: "Degustação de café", veventLocalizacao: "Rua de Exemplo, 100" },
    tags: "café, balcão",
    tag: "Etiquetas",
    favorite: "Favoritar",
    images: "Imagem",
  },
}

const root = new URL("../", import.meta.url)
const font = await readFile(new URL("public/fonts/spaceGroteskVariable.woff2", root), "base64")
const logo = await sharp(Buffer.from(CUP)).resize(512).png().toBuffer()
const browser = await chromium.launch({ channel: "chrome" })

async function open(screen, language, { theme = "dark", time = "2027-01-08T09:40:00-03:00" } = {}) {
  const context = await browser.newContext({ ...screen, locale: language.locale, timezoneId: "America/Sao_Paulo" })
  await context.addInitScript((chosen) => localStorage.setItem("theme", chosen), theme)
  await context.route("**/api/qr-events", (route) => route.fulfill({ status: 204 }))
  const page = await context.newPage()
  page.setDefaultTimeout(15_000)
  await page.clock.setFixedTime(new Date(time))
  await page.goto(SITE)
  await page.waitForTimeout(700)
  return page
}

async function pick(page, type) {
  await page.locator(`input[name="tipo"][value="${type}"]`).check({ force: true })
  await page.waitForTimeout(500)
}

async function fill(page, fields) {
  for (const [field, value] of Object.entries(fields)) await page.locator(`#campo-${field}`).fill(value)
  await page.waitForTimeout(400)
}

async function tab(page, name) {
  const toggle = page.locator('button[aria-controls="visual-opcoes"]')
  if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click()
  await page.locator("#visual-opcoes").getByRole("tab").nth(TABS[name]).click()
  await page.waitForTimeout(400)
}

async function look(page, name) {
  await tab(page, "looks")
  await page.locator("#visual-opcoes [role=tabpanel] .grid-cols-4 button").nth(LOOKS[name]).click()
  await page.waitForTimeout(400)
}

async function generate(page) {
  await page.locator('button[type="submit"]:visible').first().click()
  await page.waitForTimeout(1900)
}

const closeToasts = (page) => page.addStyleTag({ content: "[data-radix-toast-viewport], ol[tabindex='-1'] { display: none !important }" })

const wifi = (language) => ({ wifiSsid: "Cafe Demo", wifiSenha: language.password })
const contact = { vcardNome: "Lucas", vcardSobrenome: "Lima", vcardEmail: EMAIL, vcardWebsite: LINK }
const pix = { pixChave: PIX_KEY, pixNome: "Fulano de Tal", pixCidade: "Brasília", pixValor: "10,00" }
const event = (language) => ({
  ...language.event,
  veventDataInicio: "2027-01-15",
  veventHoraInicio: "19:00",
  veventDataFim: "2027-01-15",
  veventHoraFim: "21:00",
})

const shots = {
  async "01-tipo"(language) {
    const page = await open(DESKTOP, language)
    await pick(page, "wifi")
    await fill(page, wifi(language))
    return page
  },
  async "02-visual"(language) {
    const page = await open(DESKTOP, language)
    await fill(page, { inputUrl: LINK })
    await look(page, "cream")
    await tab(page, "logo")
    await page.locator('#visual-opcoes input[type="file"]').setInputFiles({ name: "cup.png", mimeType: "image/png", buffer: logo })
    await page.locator("#visual-opcoes [role=slider]").press("End")
    await page.waitForTimeout(1200)
    return page
  },
  async "03-moldura"(language) {
    const page = await open(DESKTOP, language)
    await pick(page, "vcard")
    await fill(page, contact)
    await look(page, "sky")
    await tab(page, "frame")
    await page.locator("#visual-opcoes [role=tabpanel] .grid-cols-3 button").nth(4).click()
    await page.locator("#visual-moldura-texto").fill(language.frameText)
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }))
    await page.waitForTimeout(600)
    return page
  },
  async "04-pronto"(language) {
    const page = await open(DESKTOP, language)
    await pick(page, "vevent")
    await fill(page, event(language))
    await look(page, "green")
    await generate(page)
    return page
  },
  async "05-leitor"(language) {
    const page = await open(DESKTOP, language)
    await pick(page, "wifi")
    await fill(page, wifi(language))
    await generate(page)
    const [download] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("Enter")])
    const image = await readFile(await download.path())
    await page.context().close()
    const reader = await open(DIALOG, language)
    await reader.locator("button.h-11.min-w-0").nth(0).click()
    await reader.getByRole("tab", { name: language.images }).click()
    await reader.locator('[role=dialog] input[type="file"]').setInputFiles({ name: "wifi.png", mimeType: "image/png", buffer: image })
    await reader.waitForTimeout(1500)
    return reader
  },
  async "06-historico"(language) {
    const page = await open(DIALOG, language, { time: "2027-01-06T10:12:00-03:00" })
    const steps = [
      ["vcard", contact, "sky", "2027-01-06T10:12:00-03:00"],
      ["url", { inputUrl: LINK }, "lilac", "2027-01-07T15:30:00-03:00"],
      ["vevent", event(language), "cream", "2027-01-08T09:05:00-03:00"],
      ["wifi", wifi(language), "soft", "2027-01-08T09:40:00-03:00"],
    ]
    for (const [type, fields, chosen, time] of steps) {
      await page.clock.setFixedTime(new Date(time))
      await pick(page, type)
      await fill(page, fields)
      await look(page, chosen)
      await generate(page)
    }
    await page.locator("button.h-11.min-w-0").nth(2).click()
    const item = page.locator("[role=dialog] ul.space-y-3 > li").first()
    await item.getByRole("button", { name: language.favorite }).click()
    await item.getByRole("button", { name: language.tag }).click()
    await item.getByRole("textbox").fill(language.tags)
    await item.getByRole("textbox").press("Enter")
    await page.waitForTimeout(500)
    await item.evaluate((node) => {
      let box = node.parentElement
      while (box && box.scrollTop === 0) box = box.parentElement
      if (box) box.scrollTop = 0
    })
    return page
  },
}

const phones = [
  async (language) => open(PHONE, language),
  async (language) => {
    const page = await open(PHONE, language)
    await pick(page, "pix")
    await fill(page, pix)
    return page
  },
  async (language) => {
    const page = await open(PHONE, language, { theme: "light" })
    await fill(page, { inputUrl: LINK })
    await look(page, "sky")
    await page
      .locator('button[aria-controls="visual-opcoes"]')
      .evaluate((button) => window.scrollBy({ top: button.getBoundingClientRect().top - 270, behavior: "instant" }))
    await page.waitForTimeout(400)
    return page
  },
  async (language) => {
    const page = await open(PHONE, language, { theme: "light" })
    await fill(page, { inputUrl: LINK })
    await look(page, "sky")
    await page.locator('button[aria-controls="visual-opcoes"]').click()
    await generate(page)
    return page
  },
]

const installScreens = {
  celular: phones[3],
  computador: shots["04-pronto"],
}

async function photo(making) {
  const page = await making
  await closeToasts(page)
  await page.mouse.move(2, 2)
  await page.evaluate(() => {
    document.activeElement?.blur()
    return document.fonts.ready.then(() => undefined)
  })
  await page.waitForTimeout(300)
  const png = await page.screenshot()
  await page.context().close()
  return png
}

async function sign(pictures, { width, gap = 0, radius = 0, pad = 0 }) {
  const page = await browser.newPage({ viewport: { width, height: 400 } })
  await page.setContent(`<style>
    @font-face { font-family: Grotesk; font-weight: 300 700; src: url(data:font/woff2;base64,${font}) }
    body { margin: 0; background: #110f10; color: #fafafa; font: 600 19px Grotesk }
    main { display: flex; gap: ${gap}px; padding: ${pad}px ${pad}px 0 }
    img { display: block; flex: 1; min-width: 0; border-radius: ${radius}px; ${pad ? "outline: 1px solid #27272a" : ""} }
    p { margin: 0; padding: 15px ${pad || 26}px 17px; text-align: right; ${pad ? "" : "border-top: 1px solid #27272a"} }
  </style><main>${pictures.map((png) => `<img src="data:image/png;base64,${png.toString("base64")}">`).join("")}</main><p>${SIGNATURE}</p>`)
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  const png = await page.locator("body").screenshot()
  await page.close()
  return png
}

async function save(name, png) {
  const file = await sharp(png).webp({ quality: 84, effort: 6 }).toBuffer()
  await writeFile(new URL(name, root), file)
  console.log(`${name} ${Math.round(file.length / 1024)} KB`)
}

try {
  const wanted = process.argv.slice(2)
  const languages = Object.entries(LANGUAGES).filter(([code]) => !wanted.some((name) => name in LANGUAGES) || wanted.includes(code))
  const chosen = (name) => wanted.every((other) => other in LANGUAGES) || wanted.includes(name)
  const names = [...Object.keys(shots), "celular"].filter(chosen)
  const jobs = []
  if (chosen("telas")) {
    await mkdir(new URL("public/telas/", root), { recursive: true })
    for (const [name, screen] of Object.entries(installScreens)) {
      jobs.push(async () => save(`public/telas/${name}.webp`, await photo(screen(LANGUAGES.pt))))
    }
  }
  for (const [, language] of languages) {
    await mkdir(new URL(`${language.folder}/`, root), { recursive: true })
    for (const name of names) {
      const file = `${language.folder}/${name}.webp`
      jobs.push(async () => {
        if (name !== "celular") return save(file, await sign([await photo(shots[name](language))], { width: 1440 }))
        const pictures = []
        for (const phone of phones) pictures.push(await photo(phone(language)))
        return save(file, await sign(pictures, { width: 1600, gap: 26, radius: 30, pad: 34 }))
      })
    }
  }
  await Promise.all(Array.from({ length: 3 }, async () => {
    while (jobs.length) await jobs.shift()()
  }))
} finally {
  await browser.close()
}
