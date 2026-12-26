import { describe, expect, it } from "vitest"
import { encodeMatrix, levelForLogo, strongestLevel, usableLevel } from "./matrix"

describe("nível de correção", () => {
  it("usa o escolhido quando o conteúdo cabe", () => {
    expect(usableLevel("https://lucas-lima.xyz", "L")).toBe("L")
    expect(usableLevel("https://lucas-lima.xyz", "H")).toBe("H")
  })

  it("desce só o necessário quando o conteúdo é grande", () => {
    expect(usableLevel("a".repeat(1500), "H")).toBe("Q")
    expect(usableLevel("a".repeat(2000), "H")).toBe("M")
    expect(usableLevel("a".repeat(2900), "Q")).toBe("L")
  })

  it("com logo, usa sempre o mais forte que cabe", () => {
    expect(levelForLogo("https://lucas-lima.xyz", "L")).toBe("H")
    expect(levelForLogo("a".repeat(1500), "L")).toBe("Q")
  })

  it("não inventa nível para o que não cabe", () => {
    expect(strongestLevel("a".repeat(3000))).toBeNull()
    expect(encodeMatrix("a".repeat(3000), "L")).toBeNull()
    expect(encodeMatrix("", "L")).toBeNull()
  })
})
