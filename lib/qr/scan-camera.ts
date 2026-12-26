export type CameraFailure = "denied" | "notFound" | "busy" | "unsupported" | "error" | "reader"

export type CameraFacing = "user" | "environment"

export type CameraChoice = { kind: "facing"; facing: CameraFacing } | { kind: "device"; deviceId: string }

export const DEFAULT_CAMERA: CameraChoice = { kind: "facing", facing: "environment" }
export const CAMERA_SCAN_INTERVAL_MS = 80
export const REPEAT_WINDOW_MS = 2000

export function cameraFailureFrom(errorName: string | undefined): CameraFailure {
  switch (errorName) {
    case "NotAllowedError":
    case "SecurityError":
      return "denied"
    case "NotFoundError":
    case "OverconstrainedError":
      return "notFound"
    case "NotReadableError":
    case "AbortError":
      return "busy"
    default:
      return "error"
  }
}

export function cameraConstraints(choice: CameraChoice): MediaTrackConstraints {
  const size = { width: { ideal: 1280 }, height: { ideal: 720 } }
  return choice.kind === "facing"
    ? { facingMode: { ideal: choice.facing }, ...size }
    : { deviceId: { exact: choice.deviceId }, ...size }
}

export function nextCamera(
  choice: CameraChoice,
  track: { facingMode?: string; deviceId?: string },
  deviceIds: readonly string[],
): CameraChoice {
  if (choice.kind === "facing" && track.facingMode) {
    return { kind: "facing", facing: choice.facing === "environment" ? "user" : "environment" }
  }
  const ids = deviceIds.filter(Boolean)
  if (ids.length === 0) {
    return choice
  }
  return { kind: "device", deviceId: ids[(ids.indexOf(track.deviceId ?? "") + 1) % ids.length] }
}

export type GateAnswer = "none" | "repeated" | "new"

export function createRepeatGate(previous: string | null, windowMs = REPEAT_WINDOW_MS) {
  let known = previous
  let seenAt: number | null = null

  return (text: string | null, now: number): GateAnswer => {
    seenAt ??= now
    if (known !== null && now - seenAt > windowMs) {
      known = null
    }
    if (text === null) {
      return "none"
    }
    seenAt = now
    if (text === known) {
      return "repeated"
    }
    known = text
    return "new"
  }
}
