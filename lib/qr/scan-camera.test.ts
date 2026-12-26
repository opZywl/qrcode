import { describe, expect, it } from "vitest"
import { cameraConstraints, cameraFailureFrom, createRepeatGate, DEFAULT_CAMERA, nextCamera } from "./scan-camera"

describe("aviso da câmera", () => {
  it("avisa uma vez só enquanto o mesmo código está no quadro", () => {
    const gate = createRepeatGate(null)
    const answers = Array.from({ length: 100 }, (_, index) => gate("a", index * 125))
    expect(answers.filter((answer) => answer === "new")).toHaveLength(1)
    expect(answers[0]).toBe("new")
  })

  it("não repete o código anterior depois de Ler outro", () => {
    const gate = createRepeatGate("a")
    expect(gate(null, 5000)).toBe("none")
    expect(gate("a", 5200)).toBe("repeated")
    expect(gate(null, 6000)).toBe("none")
    expect(gate("a", 7000)).toBe("repeated")
    expect(gate("b", 7100)).toBe("new")
  })

  it("lê de novo quando o código sai do quadro e volta", () => {
    const gate = createRepeatGate("a")
    expect(gate("a", 0)).toBe("repeated")
    expect(gate(null, 2500)).toBe("none")
    expect(gate("a", 2600)).toBe("new")
  })
})

describe("escolha da câmera", () => {
  it("alterna frontal e traseira no celular", () => {
    const front = nextCamera(DEFAULT_CAMERA, { facingMode: "environment", deviceId: "1" }, ["1", "2"])
    expect(front).toEqual({ kind: "facing", facing: "user" })
    expect(nextCamera(front, { facingMode: "user" }, ["1", "2"])).toEqual(DEFAULT_CAMERA)
  })

  it("passa de uma câmera para a outra no computador", () => {
    const second = nextCamera(DEFAULT_CAMERA, { deviceId: "1" }, ["1", "2"])
    expect(second).toEqual({ kind: "device", deviceId: "2" })
    expect(nextCamera(second, { deviceId: "2" }, ["1", "2"])).toEqual({ kind: "device", deviceId: "1" })
    expect(cameraConstraints(second)).toMatchObject({ deviceId: { exact: "2" } })
    expect(nextCamera(DEFAULT_CAMERA, {}, [""])).toEqual(DEFAULT_CAMERA)
  })

  it("traduz o erro do navegador", () => {
    expect(cameraFailureFrom("NotAllowedError")).toBe("denied")
    expect(cameraFailureFrom("OverconstrainedError")).toBe("notFound")
    expect(cameraFailureFrom("NotReadableError")).toBe("busy")
    expect(cameraFailureFrom(undefined)).toBe("error")
  })
})
