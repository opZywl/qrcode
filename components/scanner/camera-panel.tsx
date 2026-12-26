"use client"

import { Camera, CameraOff, Flashlight, ImageUp, LoaderCircle, RefreshCw, SwitchCamera, Volume2, VolumeX } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { Button } from "@/components/ui/button"
import { toast } from "@/hooks/use-toast"
import type { TranslationValue } from "@/lib/i18n"
import { MESSAGES } from "@/lib/messages"
import type { QrReader } from "@/lib/qr/reader"
import type { CameraChoice, CameraFailure } from "@/lib/qr/scan-camera"
import type { ScanRead } from "@/lib/qr/scan-text"
import { cn } from "@/lib/utils"
import { useCamera } from "./use-camera"

interface CameraPanelProps {
  aberto: boolean
  reader: QrReader
  camera: CameraChoice
  onCameraChange: (camera: CameraChoice) => void
  startNow: boolean
  previousText: string | null
  soundOn: boolean
  onSoundChange: (soundOn: boolean) => void
  onStart: () => void
  onUseImage: () => void
  onRead: (read: ScanRead) => void
}

const FAILURES: Record<CameraFailure, TranslationValue> = {
  denied: {
    pt: "Permissão de câmera negada. Libere o acesso nas configurações do navegador.",
    en: "Camera permission denied. Allow access in the browser settings.",
    es: "Permiso de cámara denegado. Permite el acceso en los ajustes del navegador.",
  },
  notFound: { pt: "Nenhuma câmera encontrada.", en: "No camera found.", es: "No se encontró ninguna cámara." },
  busy: {
    pt: "A câmera está em uso por outro aplicativo.",
    en: "The camera is being used by another app.",
    es: "Otra aplicación está usando la cámara.",
  },
  unsupported: {
    pt: "Este navegador não permite acesso à câmera aqui (é preciso HTTPS).",
    en: "This browser does not allow camera access here (HTTPS is required).",
    es: "Este navegador no permite acceder a la cámara aquí (se requiere HTTPS).",
  },
  error: { pt: "Não foi possível acessar a câmera.", en: "Could not access the camera.", es: "No se pudo acceder a la cámara." },
  reader: MESSAGES.panelFailed,
}

const UNAVAILABLE: TranslationValue = { pt: "Câmera indisponível", en: "Camera unavailable", es: "Cámara no disponible" }

const HANDLES = ["-top-1 -left-1", "-top-1 -right-1", "-bottom-1 -left-1", "-right-1 -bottom-1"]

export function CameraPanel({
  aberto,
  reader,
  camera,
  onCameraChange,
  startNow,
  previousText,
  soundOn,
  onSoundChange,
  onStart,
  onUseImage,
  onRead,
}: CameraPanelProps) {
  const { t } = useLanguage()
  const { videoRef, status, start, switchCamera, toggleTorch, torchOn, hasTorch, canSwitch, repeated } = useCamera({
    aberto,
    reader,
    camera,
    onCameraChange,
    startNow,
    previousText,
    onRead,
  })

  const active = status === "active"
  const showsVideo = active || status === "starting"

  const handleStart = () => {
    onStart()
    start()
  }

  const handleTorch = async () => {
    try {
      await toggleTorch()
    } catch {
      toast({
        variant: "destructive",
        title: t({ pt: "Flash indisponível", en: "Flash unavailable", es: "Flash no disponible" }),
        description: t({
          pt: "Não foi possível controlar o flash.",
          en: "Could not control the flash.",
          es: "No se pudo controlar el flash.",
        }),
      })
    }
  }

  const switchLabel =
    camera.kind === "device"
      ? t({ pt: "Trocar câmera", en: "Switch camera", es: "Cambiar cámara" })
      : camera.facing === "environment"
        ? t({ pt: "Usar a frontal", en: "Use front", es: "Usar la frontal" })
        : t({ pt: "Usar a traseira", en: "Use rear", es: "Usar la trasera" })

  return (
    <div className="space-y-3">
      <div
        className={cn(
          "relative flex w-full items-center justify-center overflow-hidden rounded-xl border border-border bg-surface",
          showsVideo ? "aspect-square max-h-[52dvh] sm:aspect-4/3" : "min-h-48 p-5",
        )}
      >
        <video
          ref={videoRef}
          className={cn(
            "pointer-events-none absolute inset-0 size-full object-cover",
            !active && "opacity-0",
            camera.kind === "facing" && camera.facing === "user" && "-scale-x-100",
          )}
          autoPlay
          muted
          playsInline
          aria-hidden={!active}
          aria-label={t({ pt: "Imagem da câmera", en: "Camera view", es: "Imagen de la cámara" })}
        />

        {active && (
          <div className="pointer-events-none absolute aspect-square h-[70%] max-w-[80%] border border-quadro" aria-hidden>
            {HANDLES.map((handle) => (
              <span key={handle} className={cn("absolute size-[7px] border border-quadro bg-white", handle)} />
            ))}
          </div>
        )}

        {status === "starting" && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
            {t({ pt: "Iniciando câmera...", en: "Starting camera...", es: "Iniciando cámara..." })}
          </p>
        )}

        {status === "idle" && (
          <div className="flex max-w-xs flex-col items-center gap-4 text-center">
            <p className="text-sm text-muted-foreground">
              {t({
                pt: "A câmera só liga quando você tocar no botão. A imagem não sai do seu aparelho.",
                en: "The camera only turns on when you tap the button. The picture never leaves your device.",
                es: "La cámara solo se enciende cuando tocas el botón. La imagen no sale de tu dispositivo.",
              })}
            </p>
            <Button type="button" variant="primary" size="lg" onClick={handleStart}>
              <Camera aria-hidden />
              {t({ pt: "Usar a câmera", en: "Use the camera", es: "Usar la cámara" })}
            </Button>
          </div>
        )}

        {!showsVideo && status !== "idle" && (
          <div className="flex max-w-xs flex-col items-center gap-3 text-center" role="alert">
            <CameraOff className="size-6 text-erro" aria-hidden />
            <div className="space-y-1">
              <p className="text-sm font-medium">{t(status === "reader" ? MESSAGES.readerFailedTitle : UNAVAILABLE)}</p>
              <p className="text-sm text-muted-foreground">{t(FAILURES[status])}</p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <Button type="button" onClick={handleStart}>
                <RefreshCw aria-hidden />
                {t({ pt: "Tentar novamente", en: "Try again", es: "Intentar de nuevo" })}
              </Button>
              <Button type="button" onClick={onUseImage}>
                <ImageUp aria-hidden />
                {t({ pt: "Usar uma imagem", en: "Use an image", es: "Usar una imagen" })}
              </Button>
            </div>
          </div>
        )}
      </div>

      {active && (
        <>
          <p className="text-center text-sm text-muted-foreground" role="status">
            {repeated
              ? t({
                  pt: "Este código já foi lido. Aponte para outro.",
                  en: "This code was already read. Point at another one.",
                  es: "Este código ya se leyó. Apunta a otro.",
                })
              : t({
                  pt: "Procurando... Aponte a câmera para o QR Code.",
                  en: "Scanning... Point the camera at the QR code.",
                  es: "Buscando... Apunta la cámara al código QR.",
                })}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {canSwitch && (
              <Button type="button" className="px-3" onClick={switchCamera}>
                <SwitchCamera aria-hidden />
                {switchLabel}
              </Button>
            )}
            {hasTorch && (
              <Button type="button" variant={torchOn ? "primary" : "outline"} className="px-3" onClick={() => void handleTorch()} aria-pressed={torchOn}>
                <Flashlight aria-hidden />
                Flash
              </Button>
            )}
            <Button
              type="button"
              variant={soundOn ? "primary" : "outline"}
              className="px-3"
              onClick={() => onSoundChange(!soundOn)}
              aria-pressed={soundOn}
            >
              {soundOn ? <Volume2 aria-hidden /> : <VolumeX aria-hidden />}
              {t({ pt: "Som", en: "Sound", es: "Sonido" })}
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
