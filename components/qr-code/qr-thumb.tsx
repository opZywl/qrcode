"use client"

import { memo } from "react"
import { QrCode } from "lucide-react"
import { QrSceneSvg } from "@/components/qr-code/qr-scene-svg"
import { useQrScene } from "@/hooks/use-qr-scene"
import type { VisualFields } from "@/lib/qr/look"
import { cn } from "@/lib/utils"

interface QrThumbProps {
  entrada: VisualFields & { valorQR: string }
  className?: string
}

export const QrThumb = memo(function QrThumb({ entrada, className }: QrThumbProps) {
  const { scene } = useQrScene(entrada.valorQR, entrada)
  return (
    <span aria-hidden className={cn("flex items-center justify-center overflow-hidden rounded-md border border-border bg-muted p-0.5", className)}>
      {scene ? <QrSceneSvg scene={scene} className="max-h-full max-w-full" /> : <QrCode className="size-5 text-muted-foreground" />}
    </span>
  )
})
