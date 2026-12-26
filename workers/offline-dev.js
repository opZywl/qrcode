async function leave() {
  const tabs = await self.clients.matchAll({ type: "window" })
  await self.registration.unregister()
  await Promise.all(tabs.map((tab) => tab.navigate(tab.url)))
}

self.addEventListener("install", () => self.skipWaiting())
self.addEventListener("activate", (event) => event.waitUntil(leave()))
