import { useCallback } from "react"
import { useLanguage } from "@/components/language-provider"
import { toast } from "@/hooks/use-toast"
import { MESSAGES } from "@/lib/messages"
import { canCopyImage, copyPng, downloadBlob, exportFileName, type ExportFormat } from "@/lib/qr/export"
import { sceneToPng } from "@/lib/qr/render"
import { sceneToSvg, type QrScene } from "@/lib/qr/scene"
import type { TipoConteudoQR } from "@/lib/qr/types"

export function useQrExport(scene: QrScene | null, valor: string, tipo: TipoConteudoQR) {
  const { t } = useLanguage()

  const baixar = useCallback(
    async (format: ExportFormat) => {
      if (!scene) {
        return
      }
      const filename = exportFileName(tipo, format, new Date())
      try {
        downloadBlob(
          format === "png" ? await sceneToPng(scene) : new Blob([sceneToSvg(scene, t(MESSAGES.shareTitle))], { type: "image/svg+xml;charset=utf-8" }),
          filename,
        )
        toast({ title: t(MESSAGES.downloadDoneTitle), description: filename })
      } catch {
        toast({ variant: "destructive", title: t(MESSAGES.error), description: t(MESSAGES.downloadFailed) })
      }
    },
    [scene, t, tipo],
  )

  const copiar = useCallback(async (): Promise<boolean> => {
    if (!scene) {
      return false
    }
    if (canCopyImage()) {
      try {
        await copyPng(sceneToPng(scene))
        toast({ title: t(MESSAGES.imageCopiedTitle), description: t(MESSAGES.imageCopied) })
        return true
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(valor)
      toast({ title: t(MESSAGES.textCopiedTitle), description: t(MESSAGES.textCopiedFallback) })
      return true
    } catch {
      toast({ variant: "destructive", title: t(MESSAGES.error), description: t(MESSAGES.copyFailed) })
      return false
    }
  }, [scene, t, valor])

  const compartilhar = useCallback(async () => {
    if (!scene) {
      return
    }
    const png = sceneToPng(scene)

    if (typeof navigator.share === "function") {
      try {
        const file = new File([await png], exportFileName(tipo, "png", new Date()), { type: "image/png" })
        const sharesFiles = navigator.canShare?.({ files: [file] }) ?? false
        await navigator.share(sharesFiles ? { files: [file], title: t(MESSAGES.shareTitle) } : { title: t(MESSAGES.shareTitle), text: valor })
        if (!sharesFiles) {
          toast({ title: t(MESSAGES.sharedTextTitle), description: t(MESSAGES.sharedText) })
        }
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return
        }
      }
    }

    if (canCopyImage()) {
      try {
        await copyPng(png)
        toast({ title: t(MESSAGES.imageCopiedTitle), description: t(MESSAGES.shareFallbackImage) })
        return
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(valor)
      toast({ title: t(MESSAGES.textCopiedTitle), description: t(MESSAGES.shareFallbackText) })
    } catch {
      toast({ variant: "destructive", title: t(MESSAGES.error), description: t(MESSAGES.shareFailed) })
    }
  }, [scene, t, tipo, valor])

  return { baixar, copiar, compartilhar }
}
