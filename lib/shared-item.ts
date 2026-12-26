const SHARED = "/recebido"

export async function takeShared(): Promise<File | string | null> {
  if (typeof caches === "undefined") {
    return null
  }
  const cache = await caches.open(SHARED)
  const saved = await cache.match(SHARED)
  if (!saved) {
    return null
  }
  await cache.delete(SHARED)
  const type = saved.headers.get("Content-Type") ?? ""
  return type.startsWith("text/") ? saved.text() : new File([await saved.blob()], "imagem", { type })
}
