"use client"

import { useRef, useState, type DragEvent } from "react"
import { LoaderCircle, Trash2, Upload } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { Button } from "@/components/ui/button"
import { IMAGE_ACCEPT } from "@/lib/qr/image"
import { cn } from "@/lib/utils"

interface ImagePickerProps {
  id: string
  image: string
  busy: boolean
  fit: "contain" | "cover"
  chooseLabel: string
  changeLabel: string
  removeLabel: string
  hint: string
  onFile: (file: File) => void
  onRemove: () => void
}

function hasFiles(event: DragEvent) {
  return event.dataTransfer.types.includes("Files")
}

export function ImagePicker({ id, image, busy, fit, chooseLabel, changeLabel, removeLabel, hint, onFile, onRemove }: ImagePickerProps) {
  const { t } = useLanguage()
  const inputRef = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)

  return (
    <div
      className="space-y-2"
      onDragOver={(event) => {
        if (hasFiles(event)) {
          event.preventDefault()
          setOver(true)
        }
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setOver(false)
        }
      }}
      onDrop={(event) => {
        if (hasFiles(event)) {
          event.preventDefault()
          setOver(false)
          const file = event.dataTransfer.files[0]
          if (file) {
            onFile(file)
          }
        }
      }}
    >
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={IMAGE_ACCEPT}
        tabIndex={-1}
        aria-hidden
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ""
          if (file) {
            onFile(file)
          }
        }}
      />
      <div className="flex items-center gap-2">
        {image ? (
          <span className={cn("flex size-16 shrink-0 overflow-hidden rounded-xl border border-border", fit === "contain" && "bg-white p-1.5")}>
            <img src={image} alt="" className={cn("size-full", fit === "contain" ? "object-contain" : "object-cover")} />
          </span>
        ) : null}
        <Button
          type="button"
          variant="ghost"
          aria-busy={busy}
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className={cn(
            "min-w-0 flex-1 rounded-xl border border-dashed border-border whitespace-normal text-foreground hover:border-linha-forte hover:bg-transparent",
            image ? "h-16" : "h-24 flex-col",
            over && "border-solid border-tinta bg-accent",
          )}
        >
          {busy ? <LoaderCircle className="animate-spin" /> : <Upload />}
          {busy ? t({ pt: "Preparando...", en: "Preparing...", es: "Preparando..." }) : image ? changeLabel : chooseLabel}
        </Button>
        {image ? (
          <Button
            type="button"
            size="icon"
            className="size-16 shrink-0 hover:text-erro"
            onClick={onRemove}
            aria-label={removeLabel}
            title={removeLabel}
          >
            <Trash2 />
          </Button>
        ) : null}
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>
    </div>
  )
}
