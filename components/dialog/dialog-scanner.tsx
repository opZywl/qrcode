"use client"

import { useCallback, useEffect, useEffectEvent, useState, type DragEvent } from "react"
import { Camera, FileImage } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { CameraPanel } from "@/components/scanner/camera-panel"
import { ImagePanel } from "@/components/scanner/image-panel"
import { ScanHistory } from "@/components/scanner/scan-history"
import { ScanResult } from "@/components/scanner/scan-result"
import { useImageReader } from "@/components/scanner/use-image-reader"
import { useQrReader } from "@/components/scanner/use-qr-reader"
import { useScanFeedback } from "@/components/scanner/use-scan-feedback"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DEFAULT_CAMERA, type CameraChoice } from "@/lib/qr/scan-camera"
import type { ScanRead } from "@/lib/qr/scan-text"

export type ScannerTab = "camera" | "image"

interface DialogScannerProps {
  aberto: boolean
  onAbertoChange: (aberto: boolean) => void
  aba: ScannerTab
  onAbaChange: (aba: ScannerTab) => void
  onUsarConteudo: (texto: string) => void
  imagens: File[]
}

interface ScannerBodyProps extends DialogScannerProps {
  camera: CameraChoice
  onCameraChange: (camera: CameraChoice) => void
  soundOn: boolean
  onSoundChange: (soundOn: boolean) => void
}

const HISTORY_LIMIT = 5

function hasFiles(event: DragEvent) {
  return event.dataTransfer.types.includes("Files")
}

function ScannerBody({
  aberto,
  onAbertoChange,
  aba,
  onAbaChange,
  onUsarConteudo,
  imagens,
  camera,
  onCameraChange,
  soundOn,
  onSoundChange,
}: ScannerBodyProps) {
  const { t } = useLanguage()
  const { prepare, notify } = useScanFeedback(soundOn)
  const [cameraRead, setCameraRead] = useState<ScanRead | null>(null)
  const [previousText, setPreviousText] = useState<string | null>(null)
  const [readAnother, setReadAnother] = useState(false)
  const [history, setHistory] = useState<string[]>([])
  const [count, setCount] = useState(0)
  const [dragOver, setDragOver] = useState(false)

  const register = useCallback(
    (read: ScanRead) => {
      notify()
      setCount((current) => current + 1)
      if (read.legible) {
        setHistory((items) => [read.text, ...items.filter((item) => item !== read.text)].slice(0, HISTORY_LIMIT))
      }
    },
    [notify],
  )

  const reader = useQrReader()
  const image = useImageReader(aberto, reader, register)
  const { readFiles } = image

  const receiveFiles = useCallback(
    (files: File[]) => {
      prepare()
      onAbaChange("image")
      void readFiles(files)
    },
    [onAbaChange, prepare, readFiles],
  )

  const receiveShared = useEffectEvent(receiveFiles)

  useEffect(() => {
    if (imagens.length > 0) {
      receiveShared(imagens)
    }
  }, [imagens])

  useEffect(() => {
    if (!aberto) {
      return
    }
    const onPaste = (event: ClipboardEvent) => {
      const file = Array.from(event.clipboardData?.files ?? []).find((item) => item.type.startsWith("image/"))
      if (file) {
        event.preventDefault()
        receiveFiles([file])
      }
    }
    document.addEventListener("paste", onPaste)
    return () => document.removeEventListener("paste", onPaste)
  }, [aberto, receiveFiles])

  const changeTab = (value: string) => {
    setReadAnother(false)
    if (image.state.status === "reading") {
      image.reset()
    }
    onAbaChange(value as ScannerTab)
  }

  const sendText = (text: string) => {
    onUsarConteudo(text)
    onAbertoChange(false)
  }

  const clearHistory = () => {
    setHistory([])
    setCount(0)
    setPreviousText(null)
  }

  const result = aba === "camera" ? cameraRead : image.state.status === "found" ? image.state.read : null
  const listed = history.filter((item) => item !== result?.text)

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {t({ pt: "ESCANEAR.", en: "SCAN.", es: "ESCANEAR." })}
          {count > 0 && (
            <Badge>
              {count} {count === 1 ? t({ pt: "leitura", en: "scan", es: "lectura" }) : t({ pt: "leituras", en: "scans", es: "lecturas" })}
            </Badge>
          )}
        </DialogTitle>
        <DialogDescription>
          {t({
            pt: "Leia QR Codes pela câmera ou por uma imagem.",
            en: "Read QR codes with the camera or from an image.",
            es: "Lee códigos QR con la cámara o desde una imagen.",
          })}
        </DialogDescription>
      </DialogHeader>

      <DialogBody
        className="pb-[max(1rem,env(safe-area-inset-bottom))]"
        onDragOver={(event) => {
          if (hasFiles(event)) {
            event.preventDefault()
            setDragOver(true)
          }
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setDragOver(false)
          }
        }}
        onDrop={(event) => {
          if (hasFiles(event)) {
            event.preventDefault()
            setDragOver(false)
            const files = Array.from(event.dataTransfer.files)
            if (files.length > 0) {
              receiveFiles(files)
            }
          }
        }}
      >
        <Tabs value={aba} onValueChange={changeTab}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="camera">
              <Camera aria-hidden />
              {t({ pt: "Câmera", en: "Camera", es: "Cámara" })}
            </TabsTrigger>
            <TabsTrigger value="image">
              <FileImage aria-hidden />
              {t({ pt: "Imagem", en: "Image", es: "Imagen" })}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="camera">
            {cameraRead ? (
              <ScanResult
                read={cameraRead}
                onUse={sendText}
                onAgain={() => {
                  prepare()
                  setReadAnother(true)
                  setCameraRead(null)
                }}
              />
            ) : (
              <CameraPanel
                aberto={aberto}
                reader={reader}
                camera={camera}
                onCameraChange={onCameraChange}
                startNow={readAnother}
                previousText={previousText}
                soundOn={soundOn}
                onSoundChange={onSoundChange}
                onStart={prepare}
                onUseImage={() => changeTab("image")}
                onRead={(read) => {
                  setCameraRead(read)
                  setPreviousText(read.text)
                  register(read)
                }}
              />
            )}
          </TabsContent>

          <TabsContent value="image">
            <ImagePanel state={image.state} dragOver={dragOver} onFile={(file) => receiveFiles([file])}>
              {image.state.status === "found" && (
                <ScanResult key={image.state.url} read={image.state.read} onUse={sendText} onAgain={image.reset} />
              )}
            </ImagePanel>
          </TabsContent>
        </Tabs>

        {listed.length > 0 && <ScanHistory items={listed} onClear={clearHistory} />}
      </DialogBody>
    </>
  )
}

export function DialogScanner(props: DialogScannerProps) {
  const [camera, setCamera] = useState<CameraChoice>(DEFAULT_CAMERA)
  const [soundOn, setSoundOn] = useState(true)

  return (
    <Dialog open={props.aberto} onOpenChange={props.onAbertoChange}>
      <DialogContent>
        <ScannerBody {...props} camera={camera} onCameraChange={setCamera} soundOn={soundOn} onSoundChange={setSoundOn} />
      </DialogContent>
    </Dialog>
  )
}
