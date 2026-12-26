const SHARED = "/recebido"

const typeOf = (response: Response) => response.headers.get("Content-Type") ?? ""

export async function takeShared(): Promise<File[] | string> {
  if (typeof caches === "undefined") {
    return []
  }
  try {
    const saved = await (await caches.open(SHARED)).matchAll()
    const text = saved.find((response) => typeOf(response).startsWith("text/"))
    return await (text ? text.text() : Promise.all(saved.map(async (response) => new File([await response.blob()], "imagem", { type: typeOf(response) }))))
  } finally {
    await caches.delete(SHARED).catch(() => false)
  }
}
