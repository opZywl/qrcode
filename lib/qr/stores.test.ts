import { describe, expect, it } from "vitest"
import { buildAppPageUrl, isOtherService, readAndroidPackage, readAppleAppId, readAppPageParams, storeForUserAgent } from "./stores"

describe("links das lojas", () => {
  it("tira o id do app de cada loja", () => {
    expect(readAppleAppId("https://apps.apple.com/br/app/exemplo/id123456789?l=pt")).toBe("123456789")
    expect(readAppleAppId("apps.apple.com/app/id123456789")).toBe("123456789")
    expect(readAndroidPackage("https://play.google.com/store/apps/details?id=com.exemplo.app&hl=pt")).toBe("com.exemplo.app")
  })

  it("recusa outro domínio, link sem app e pacote malformado", () => {
    expect(readAppleAppId("https://evil.com/app/id123456789")).toBeNull()
    expect(readAppleAppId("https://apps.apple.com.evil.com/app/id123456789")).toBeNull()
    expect(readAppleAppId("https://apps.apple.com/br/developer/exemplo/123")).toBeNull()
    expect(readAndroidPackage("https://play.google.com/store/apps/dev?id=com.exemplo.app")).toBeNull()
    expect(readAndroidPackage("https://play.google.com/store/apps/details?id=x")).toBeNull()
  })

  it("monta o endereço da página que escolhe a loja", () => {
    expect(buildAppPageUrl("https://qr.exemplo.com/", "123456789", "com.exemplo.app")).toBe(
      "https://qr.exemplo.com/app?i=123456789&a=com.exemplo.app",
    )
  })
})

describe("readAppPageParams", () => {
  it("só devolve endereços das duas lojas", () => {
    expect(readAppPageParams({ i: "123456789", a: "com.exemplo.app" })).toEqual({
      ios: "https://apps.apple.com/app/id123456789",
      android: "https://play.google.com/store/apps/details?id=com.exemplo.app",
    })
  })

  it("recusa parâmetro ausente, repetido ou com endereço dentro", () => {
    const valid = { i: "123456789", a: "com.exemplo.app" }
    expect(readAppPageParams({})).toBeNull()
    expect(readAppPageParams({ ...valid, a: undefined })).toBeNull()
    expect(readAppPageParams({ ...valid, i: ["123456789", "1"] })).toBeNull()
    expect(readAppPageParams({ ...valid, i: "https://evil.com" })).toBeNull()
    expect(readAppPageParams({ ...valid, a: "com.exemplo.app&url=https://evil.com" })).toBeNull()
    expect(readAppPageParams({ ...valid, a: "com.exemplo.app\n" })).toBeNull()
    expect(readAppPageParams({ ...valid, a: "../evil.com" })).toBeNull()
  })
})

describe("storeForUserAgent", () => {
  it("escolhe a loja pelo aparelho", () => {
    expect(storeForUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)")).toBe("ios")
    expect(storeForUserAgent("Mozilla/5.0 (iPad; CPU OS 12_0 like Mac OS X)")).toBe("ios")
    expect(storeForUserAgent("Mozilla/5.0 (Linux; Android 16; Pixel 9)")).toBe("android")
    expect(storeForUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBeNull()
    expect(storeForUserAgent("")).toBeNull()
  })
})

describe("isOtherService", () => {
  it("avisa quando o link é de outro serviço", () => {
    expect(isOtherService("https://play.google.com/store/apps/details?id=a.b", "ios")).toBe(true)
    expect(isOtherService("https://google.com", "spotify")).toBe(true)
    expect(isOtherService("https://notspotify.com", "spotify")).toBe(true)
    expect(isOtherService("https://us02web.zoom.us/j/1", "zoom")).toBe(false)
    expect(isOtherService("https://music.youtube.com/watch?v=1", "youtube")).toBe(false)
    expect(isOtherService("", "meet")).toBe(false)
    expect(isOtherService("ainda digitando", "meet")).toBe(false)
  })
})
