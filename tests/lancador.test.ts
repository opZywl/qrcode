import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

const ROOT = path.resolve(import.meta.dirname, "..")

const webhookRule = (file: string) => /^const WEBHOOK_RE = (.+)$/m.exec(readFileSync(path.join(ROOT, file), "utf8"))?.[1]

describe("dev.cmd", () => {
  it("abre em Node antigo o bastante para explicar qual versão falta", () => {
    expect(readFileSync(path.join(ROOT, "ferramentas/abrir.mjs"), "utf8")).not.toMatch(/\bawait\b/)
  })

  it("confere o endereço do Discord com a mesma regra do site", () => {
    expect(webhookRule("lib/discord.ts")).toContain("discord")
    expect(webhookRule("ferramentas/gerador.mjs")).toBe(webhookRule("lib/discord.ts"))
  })
})
