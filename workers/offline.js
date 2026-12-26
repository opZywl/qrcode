const HOME = "/"
const PREFIX = "qrcode-"
const CACHE = PREFIX + VERSION
const STATIC = "/_next/static/"
const SLOW_NETWORK_MS = self.location.hostname === "localhost" ? 60000 : 4000
const SHARE = "/compartilhar"
const SHARED = "/recebido"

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
    await cache.put(HOME, await fetchHome())
    await Promise.all(FILES.map(async (file) => cache.put(file, await fetchFile(file))))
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

async function keepShared(content, type) {
  const cache = await caches.open(SHARED)
  await cache.put(SHARED, new Response(content, { headers: { "Content-Type": type } }))
}

async function receiveShare(request) {
  const form = await request.formData()
  const image = form.get("imagem")
  if (image instanceof File && image.size > 0) {
    await keepShared(image, image.type)
    return Response.redirect(`${HOME}?abrir=leitor&recebido=imagem`, 303)
  }
  const text = ["link", "texto", "titulo"].map((name) => form.get(name)).find((value) => typeof value === "string" && value.trim())
  if (text) {
    await keepShared(text.trim(), "text/plain;charset=utf-8")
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
