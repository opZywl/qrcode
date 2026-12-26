const HOME = "/"
const PREFIX = "qrcode-"
const CACHE = PREFIX + VERSION
const STATIC = "/_next/static/"
const SLOW_NETWORK_MS = self.location.hostname === "localhost" ? 60000 : 4000
const SHARE = "/compartilhar"
const SHARED = "/recebido"
const SHARED_LIMIT = 10

async function fetchHome() {
  const response = await fetch(HOME, { cache: "reload" })
  const html = await response.clone().text()
  const used = html.match(/\/_next\/static\/[\w./~-]+\.(?:js|css|woff2)/g) ?? []
  if (!response.ok || used.length === 0 || used.some((file) => !FILES.includes(file))) {
    throw new Error("home")
  }
  return response
}

async function fetchFile(file) {
  const saved = file.startsWith(STATIC) ? await caches.match(file) : undefined
  const response = saved ?? (await fetch(file))
  if (!response.ok || response.headers.get("Content-Type")?.includes("text/html")) {
    throw new Error(file)
  }
  return response
}

async function saveCopy() {
  const cache = await caches.open(CACHE)
  try {
    const home = await fetchHome()
    await Promise.all(FILES.map(async (file) => cache.put(file, await fetchFile(file))))
    await cache.put(HOME, home)
  } catch (error) {
    await caches.delete(CACHE)
    throw error
  }
}

async function install() {
  await saveCopy()
  await self.skipWaiting()
}

async function restoreCopy() {
  if (!(await caches.match(HOME, { cacheName: CACHE }))) {
    await saveCopy()
  }
}

async function activate() {
  const older = (await caches.keys()).filter((name) => name.startsWith(PREFIX) && name !== CACHE)
  await Promise.all(older.slice(0, -1).map((name) => caches.delete(name)))
  await self.clients.claim()
}

async function findSaved(file) {
  try {
    return (await caches.match(file, { cacheName: CACHE })) ?? (await caches.match(file))
  } catch {
    return undefined
  }
}

async function openHome(event) {
  if (!new URL(event.request.url).searchParams.has("recebido")) {
    event.waitUntil(caches.delete(SHARED).catch(() => undefined))
  }
  const online = fetch(event.request)
  const settled = online.catch(() => undefined)
  event.waitUntil(settled)
  const first = await Promise.race([settled, new Promise((resolve) => setTimeout(resolve, SLOW_NETWORK_MS))])
  if (first?.ok || first?.type === "opaqueredirect") {
    event.waitUntil(restoreCopy().catch(() => undefined))
    return first
  }
  return (await findSaved(HOME)) ?? first ?? online
}

async function openFile(request, pathname) {
  const online = pathname.startsWith(STATIC) ? undefined : await fetch(request).catch(() => undefined)
  if (online?.ok) {
    return online
  }
  const saved = await findSaved(pathname)
  return saved ? new Response(saved.body, saved) : (online ?? fetch(request))
}

async function keepShared(items) {
  await caches.delete(SHARED)
  const cache = await caches.open(SHARED)
  for (const [index, item] of items.entries()) {
    const type = item instanceof File ? item.type : "text/plain;charset=utf-8"
    await cache.put(`${SHARED}/${index}`, new Response(item, { headers: { "Content-Type": type } }))
  }
}

async function receiveShare(request) {
  const form = await request.formData()
  const images = form.getAll("imagem").filter((item) => item instanceof File && item.size > 0)
  if (images.length > 0) {
    await keepShared(images.slice(0, SHARED_LIMIT))
    return Response.redirect(`${HOME}?abrir=leitor&recebido=imagem`, 303)
  }
  const text = ["link", "texto", "titulo"].map((name) => form.get(name)).find((value) => typeof value === "string" && value.trim())
  if (text) {
    await keepShared([text.trim()])
    return Response.redirect(`${HOME}?recebido=texto`, 303)
  }
  return Response.redirect(HOME, 303)
}

self.addEventListener("install", (event) => event.waitUntil(install()))
self.addEventListener("activate", (event) => event.waitUntil(activate()))
self.addEventListener("fetch", (event) => {
  const { request } = event
  const { origin, pathname } = new URL(request.url)
  if (origin !== self.location.origin) {
    return
  }
  if (request.method === "POST" && pathname === SHARE) {
    event.respondWith(receiveShare(request).catch(() => Response.redirect(`${HOME}?abrir=leitor`, 303)))
  }
  if (request.method !== "GET") {
    return
  }
  if (request.mode === "navigate") {
    if (pathname === HOME) {
      event.respondWith(openHome(event))
    }
  } else if (pathname.startsWith(STATIC) || FILES.includes(pathname)) {
    event.respondWith(openFile(request, pathname))
  }
})
