import { describe, expect, it } from "vitest"
import { pageFiles } from "./offline-files"

describe("lista de arquivos da cópia que abre sem internet", () => {
  it("traz o que a página usa, e nada além disso", () => {
    expect(pageFiles(["media", "media/fonte.woff2", "chunks", "chunks/b.css", "chunks/a.js", "chunks/a.js.map", "abc123/_buildManifest.js"])).toEqual([
      "/_next/static/chunks/a.js",
      "/_next/static/chunks/b.css",
      "/_next/static/media/fonte.woff2",
    ])
  })

  it("entende a pasta que a Vercel usa e as barras do Windows", () => {
    expect(pageFiles(["immutable/chunks/a.js", "immutable\\media\\leitor.wasm"])).toEqual([
      "/_next/static/immutable/chunks/a.js",
      "/_next/static/immutable/media/leitor.wasm",
    ])
  })

  it("para o build quando não acha nenhum arquivo", () => {
    expect(() => pageFiles(["abc123/_buildManifest.js"])).toThrow("offline copy")
  })
})
