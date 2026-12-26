"use client"

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react"
import { ReaderUnavailableError, type QrReader } from "@/lib/qr/reader"
import { createRegionCanvas, regionImage } from "@/lib/qr/render-region"
import { planCameraRegion } from "@/lib/qr/scan"
import {
  CAMERA_SCAN_INTERVAL_MS,
  cameraConstraints,
  cameraFailureFrom,
  createRepeatGate,
  DEFAULT_CAMERA,
  nextCamera,
  REPEAT_WINDOW_MS,
  type CameraChoice,
  type CameraFailure,
} from "@/lib/qr/scan-camera"
import type { ScanRead } from "@/lib/qr/scan-text"

export type CameraStatus = "idle" | "starting" | "active" | CameraFailure

interface UseCameraOptions {
  aberto: boolean
  reader: QrReader
  camera: CameraChoice
  onCameraChange: (camera: CameraChoice) => void
  startNow: boolean
  previousText: string | null
  onRead: (read: ScanRead) => void
}

interface Session {
  id: number
  camera: CameraChoice
}

interface Outcome {
  id: number
  status: "active" | CameraFailure
  hasTorch: boolean
  deviceIds: string[]
}

type TorchConstraint = MediaTrackConstraintSet & { torch?: boolean }

async function cameraAlreadyAllowed(): Promise<boolean> {
  try {
    const permission = await navigator.permissions.query({ name: "camera" as PermissionName })
    return permission.state === "granted"
  } catch {
    return false
  }
}

export function useCamera({ aberto, reader, camera, onCameraChange, startNow, previousText, onRead }: UseCameraOptions) {
  const [session, setSession] = useState<Session | null>(() => (startNow ? { id: 1, camera } : null))
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [torchSession, setTorchSession] = useState<number | null>(null)
  const [repeated, setRepeated] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const trackRef = useRef<MediaStreamTrack | null>(null)
  const nextId = useRef(2)

  const running = aberto && session !== null
  const current = running && outcome?.id === session.id ? outcome : null
  const status: CameraStatus = !running ? "idle" : (current?.status ?? "starting")

  const start = useCallback(() => {
    setSession({ id: nextId.current++, camera })
  }, [camera])

  const startIfAllowed = useEffectEvent(async (isIgnored: () => boolean) => {
    if ((await cameraAlreadyAllowed()) && !isIgnored() && document.visibilityState === "visible") {
      const id = nextId.current++
      setSession((existing) => existing ?? { id, camera })
    }
  })

  const change = useCallback(
    (next: CameraChoice) => {
      onCameraChange(next)
      setSession({ id: nextId.current++, camera: next })
    },
    [onCameraChange],
  )

  const openGate = useEffectEvent(() => createRepeatGate(previousText))
  const openDefault = useEffectEvent(() => change(DEFAULT_CAMERA))
  const forgetChoice = useEffectEvent(() => onCameraChange(DEFAULT_CAMERA))
  const deliver = useEffectEvent((read: ScanRead) => onRead(read))

  useEffect(() => {
    if (!aberto) {
      return
    }
    let ignored = false
    const isIgnored = () => ignored
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        setSession(null)
      } else {
        void startIfAllowed(isIgnored)
      }
    }
    void startIfAllowed(isIgnored)
    document.addEventListener("visibilitychange", onVisibilityChange)
    return () => {
      ignored = true
      document.removeEventListener("visibilitychange", onVisibilityChange)
    }
  }, [aberto])

  useEffect(() => {
    const video = videoRef.current
    if (!running || !session || !video) {
      return
    }

    const { id } = session
    const canvas = createRegionCanvas()
    const accept = openGate()
    let stopped = false
    let stream: MediaStream | null = null
    let request = 0
    let frame = 0
    let nextScanAt = 0
    let repeatedAt = -Infinity
    let reading = false

    const release = () => {
      stopped = true
      cancelAnimationFrame(request)
      stream?.getTracks().forEach((track) => track.stop())
      trackRef.current = null
      video.srcObject = null
    }

    const fail = (failure: CameraFailure) => {
      if (!stopped) {
        release()
        setOutcome({ id, status: failure, hasTorch: false, deviceIds: [] })
      }
    }

    const scan = async () => {
      const { videoWidth, videoHeight } = video
      const image = regionImage(canvas, video, videoWidth, videoHeight, planCameraRegion(videoWidth, videoHeight, frame++))
      const read = await reader.read({ kind: "frame", image })
      if (stopped) {
        return
      }
      const now = performance.now()
      const answer = accept(read ? read.text : null, now)
      if (answer === "new" && read) {
        release()
        deliver(read)
        return
      }
      if (answer === "repeated") {
        repeatedAt = now
      }
      setRepeated(now - repeatedAt < REPEAT_WINDOW_MS)
    }

    const loop = (time: number) => {
      if (stopped) {
        return
      }
      if (!reading && time >= nextScanAt && video.readyState >= video.HAVE_CURRENT_DATA && video.videoWidth > 0) {
        reading = true
        nextScanAt = time + CAMERA_SCAN_INTERVAL_MS
        scan()
          .catch((error: unknown) => fail(error instanceof ReaderUnavailableError ? "reader" : "error"))
          .finally(() => {
            reading = false
          })
      }
      request = requestAnimationFrame(loop)
    }

    const open = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        fail("unsupported")
        return
      }
      try {
        const opened = await navigator.mediaDevices.getUserMedia({ video: cameraConstraints(session.camera), audio: false })
        if (stopped) {
          opened.getTracks().forEach((track) => track.stop())
          return
        }
        stream = opened
        const [track] = opened.getVideoTracks()
        trackRef.current = track
        track.addEventListener("ended", () => fail("error"))
        video.srcObject = opened
        void video.play().catch(() => {})

        const devices = await navigator.mediaDevices.enumerateDevices().catch(() => [])
        if (stopped) {
          return
        }
        const capabilities = track.getCapabilities?.() as (MediaTrackCapabilities & { torch?: boolean }) | undefined
        setOutcome({
          id,
          status: "active",
          hasTorch: !!capabilities?.torch,
          deviceIds: devices.filter((device) => device.kind === "videoinput").map((device) => device.deviceId),
        })
        setRepeated(false)
        request = requestAnimationFrame(loop)
      } catch (error) {
        const failure = cameraFailureFrom(error instanceof DOMException ? error.name : undefined)
        if (stopped) {
          return
        }
        if (failure === "notFound" && session.camera.kind === "device") {
          openDefault()
          return
        }
        if (failure !== "denied") {
          forgetChoice()
        }
        fail(failure)
      }
    }

    void open()
    return release
  }, [reader, running, session])

  const switchCamera = useCallback(() => {
    change(nextCamera(camera, trackRef.current?.getSettings() ?? {}, current?.deviceIds ?? []))
  }, [camera, change, current])

  const torchOn = current !== null && torchSession === current.id

  const toggleTorch = useCallback(async () => {
    const track = trackRef.current
    if (!track || !current) {
      return
    }
    await track.applyConstraints({ advanced: [{ torch: !torchOn } as TorchConstraint] })
    setTorchSession(torchOn ? null : current.id)
  }, [current, torchOn])

  return {
    videoRef,
    status,
    start,
    switchCamera,
    toggleTorch,
    torchOn,
    hasTorch: current?.hasTorch ?? false,
    canSwitch: (current?.deviceIds.length ?? 0) > 1,
    repeated: status === "active" && repeated,
  }
}
