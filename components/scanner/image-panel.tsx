"use client"

import { useRef, type ReactNode } from "react"
import { ClipboardPaste, ImageUp, LoaderCircle } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { Button } from "@/components/ui/button"
import { Notice } from "@/components/ui/notice"
import { toast } from "@/hooks/use-toast"
import type { TranslationValue } from "@/lib/i18n"
import { MESSAGES } from "@/lib/messages"
import { cn } from "@/lib/utils"
import type { ImageState } from "./use-image-reader"

interface ImagePanelProps {
  state: ImageState
  dragOver: boolean
  onFile: (file: File) => void
  children?: ReactNode
}

const FAILURES: Record<Extract<ImageState, { status: "failed" }>["reason"], { title: TranslationValue; text: TranslationValue }> = {
  type: {
    title: { pt: "Arquivo inválido", en: "Invalid file", es: "Archivo no válido" },
    text: { pt: "Selecione uma imagem.", en: "Choose an image.", es: "Elige una imagen." },
  },
  size: {
    title: { pt: "Arquivo muito grande", en: "File too large", es: "Archivo demasiado grande" },
    text: { pt: "Use uma imagem de até 10 MB.", en: "Use an image up to 10 MB.", es: "Usa una imagen de hasta 10 MB." },
  },
  open: {
    title: { pt: "Não foi possível abrir a imagem.", en: "Could not open the image.", es: "No se pudo abrir la imagen." },
    text: { pt: "Tente outro arquivo.", en: "Try another file.", es: "Prueba con otro archivo." },
  },
  reader: { title: MESSAGES.readerFailedTitle, text: MESSAGES.panelFailed },
}

const CHECKS: TranslationValue[] = [
  { pt: "O QR Code está visível e inteiro", en: "The QR code is visible and complete", es: "El código QR es visible y está completo" },
  { pt: "A imagem não está borrada", en: "The image is not blurry", es: "La imagen no está borrosa" },
  {
    pt: "Há contraste entre o QR e o fundo",
    en: "There is contrast between the QR and the background",
    es: "Hay contraste entre el QR y el fondo",
  },
  { pt: "O QR Code não está pequeno demais", en: "The QR code is not too small", es: "El código QR no es demasiado pequeño" },
]

export function ImagePanel({ state, dragOver, onFile, children }: ImagePanelProps) {
  const { t } = useLanguage()
  const inputRef = useRef<HTMLInputElement>(null)

  const paste = async () => {
    try {
      for (const item of await navigator.clipboard.read()) {
        const type = item.types.find((entry) => entry.startsWith("image/"))
        if (type) {
          const blob = await item.getType(type)
          onFile(new File([blob], "clipboard", { type }))
          return
        }
      }
      toast({
        variant: "destructive",
        title: t({ pt: "Nenhuma imagem", en: "No image", es: "Sin imagen" }),
        description: t({
          pt: "Não há imagem na área de transferência.",
          en: "There is no image in the clipboard.",
          es: "No hay ninguna imagen en el portapapeles.",
        }),
      })
    } catch {
      toast({
        variant: "destructive",
        title: t({ pt: "Não foi possível colar", en: "Could not paste", es: "No se pudo pegar" }),
        description: t({
          pt: "Use Ctrl+V com a janela em foco ou selecione o arquivo.",
          en: "Press Ctrl+V with this window focused or choose the file.",
          es: "Pulsa Ctrl+V con esta ventana activa o elige el archivo.",
        }),
      })
    }
  }

  return (
    <div className="space-y-4">
      {"url" in state && (
        <div className="relative flex items-center justify-center overflow-hidden rounded-xl border border-border bg-surface p-3">
          <img
            src={state.url}
            alt={t({ pt: "Imagem enviada para leitura", en: "Image sent for scanning", es: "Imagen enviada para escanear" })}
            className="max-h-[28dvh] max-w-full rounded-md bg-white object-contain"
          />
          {state.status === "reading" && (
            <div className="absolute inset-0 flex items-center justify-center gap-2 bg-background/80 text-sm" role="status">
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
              {t({ pt: "Procurando o QR Code...", en: "Looking for the QR code...", es: "Buscando el código QR..." })}
            </div>
          )}
        </div>
      )}

      {state.status === "failed" && (
        <Notice variant="error" role="alert">
          <p className="font-medium">{t(FAILURES[state.reason].title)}</p>
          <p className="text-muted-foreground">{t(FAILURES[state.reason].text)}</p>
        </Notice>
      )}

      {state.status === "notFound" && (
        <Notice variant="warning" role="alert">
          <p className="font-medium">
            {t({
              pt: "Nenhum QR Code foi detectado. Confira se:",
              en: "No QR code was detected. Check that:",
              es: "No se detectó ningún código QR. Comprueba que:",
            })}
          </p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-muted-foreground">
            {CHECKS.map((check) => (
              <li key={check.pt}>{t(check)}</li>
            ))}
          </ul>
          <p className="mt-2 text-muted-foreground">
            {t({
              pt: "Tente uma imagem mais nítida ou com o QR Code maior.",
              en: "Try a sharper image or one where the QR code is bigger.",
              es: "Prueba una imagen más nítida o con el código QR más grande.",
            })}
          </p>
        </Notice>
      )}

      {children}

      {state.status !== "found" && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className={cn(
              "foco flex w-full flex-col items-center gap-2 rounded-xl border border-dashed border-border px-4 py-8 text-center transition-colors hover:border-linha-forte",
              dragOver && "border-tinta bg-accent",
            )}
          >
            <ImageUp className="size-5" aria-hidden />
            <span className="text-sm font-medium">
              {dragOver ? (
                t({ pt: "Solte a imagem aqui!", en: "Drop the image here!", es: "¡Suelta la imagen aquí!" })
              ) : (
                <>
                  <span className="pointer-fine:hidden">{t({ pt: "Escolher uma imagem", en: "Choose an image", es: "Elegir una imagen" })}</span>
                  <span className="hidden pointer-fine:inline">
                    {t({
                      pt: "Arraste uma imagem ou clique para selecionar",
                      en: "Drag an image or click to choose one",
                      es: "Arrastra una imagen o haz clic para elegirla",
                    })}
                  </span>
                </>
              )}
            </span>
            <span className="text-xs text-muted-foreground">
              {t({ pt: "JPG, PNG, GIF ou WebP (máx. 10 MB)", en: "JPG, PNG, GIF or WebP (max 10 MB)", es: "JPG, PNG, GIF o WebP (máx. 10 MB)" })}
            </span>
          </button>

          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            tabIndex={-1}
            aria-hidden
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ""
              if (file) {
                onFile(file)
              }
            }}
          />

          <Button type="button" className="h-11 w-full" onClick={() => void paste()}>
            <ClipboardPaste aria-hidden />
            {t({ pt: "Colar da área de transferência", en: "Paste from clipboard", es: "Pegar del portapapeles" })}
          </Button>

          <p className="hidden text-center text-xs text-muted-foreground pointer-fine:block">
            {t({ pt: "Dica: você também pode usar", en: "Tip: you can also use", es: "Consejo: también puedes usar" })}{" "}
            <kbd className="rounded-md border border-border bg-surface px-1.5 py-0.5 font-mono">Ctrl+V</kbd>{" "}
            {t({ pt: "para colar imagens", en: "to paste images", es: "para pegar imágenes" })}
          </p>
        </div>
      )}
    </div>
  )
}
