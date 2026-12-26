"use client"

import { useRef, useState } from "react"
import { Info, RotateCcw, Star, Tag, Trash2 } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { HistoryDetails } from "@/components/qr-code/history/history-details"
import { TagEditor } from "@/components/qr-code/history/tag-editor"
import { QrThumb } from "@/components/qr-code/qr-thumb"
import { TYPE_ICONS } from "@/components/qr-code/type-icons"
import { Button } from "@/components/ui/button"
import { historySummary, historyTitle } from "@/lib/qr/history-search"
import { CONTENT_TYPE_META } from "@/lib/qr/labels"
import type { EntradaQRCode } from "@/lib/qr/types"
import { cn } from "@/lib/utils"

interface HistoryItemProps {
  entrada: EntradaQRCode
  etiquetaAtiva: string | null
  onEtiquetaChange: (etiqueta: string | null) => void
  onUsar: () => void
  onFavoritar: () => void
  onSalvarEtiquetas: (tags: string[]) => void
  onApagar: () => void
}

export function HistoryItem({ entrada, etiquetaAtiva, onEtiquetaChange, onUsar, onFavoritar, onSalvarEtiquetas, onApagar }: HistoryItemProps) {
  const { t, localeTag } = useLanguage()
  const [aberto, setAberto] = useState<"etiquetas" | "detalhes" | null>(null)
  const tagButtonRef = useRef<HTMLButtonElement>(null)
  const TypeIcon = TYPE_ICONS[entrada.tipoConteudo]
  const title = historyTitle(entrada) || t({ pt: "Sem título", en: "Untitled", es: "Sin título" })
  const summary = historySummary(entrada)
  const tags = entrada.tags ?? []
  const detailsId = `detalhes-${entrada.id}`

  const toggle = (section: "etiquetas" | "detalhes") => setAberto((current) => (current === section ? null : section))

  const closeTags = () => {
    setAberto(null)
    tagButtonRef.current?.focus()
  }

  return (
    <li className="space-y-3 rounded-xl border border-border p-3">
      <div className="flex items-start gap-3">
        <QrThumb entrada={entrada} className="size-14 shrink-0" />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="truncate text-sm font-medium" title={title}>
            {title}
          </p>
          {summary ? <p className="truncate text-xs text-muted-foreground">{summary}</p> : null}
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 text-foreground">
              <TypeIcon aria-hidden className="size-3.5" />
              {t(CONTENT_TYPE_META[entrada.tipoConteudo].short)}
            </span>
            {entrada.timestamp > 0 ? (
              <time dateTime={new Date(entrada.timestamp).toISOString()} className="font-mono">
                {new Date(entrada.timestamp).toLocaleString(localeTag, { dateStyle: "short", timeStyle: "short" })}
              </time>
            ) : null}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="-mr-1 -mt-1 shrink-0"
          onClick={onFavoritar}
          aria-pressed={!!entrada.favorite}
          aria-label={t({ pt: "Favoritar", en: "Favorite", es: "Marcar como favorito" })}
          title={
            entrada.favorite
              ? t({ pt: "Tirar dos favoritos", en: "Remove from favorites", es: "Quitar de favoritos" })
              : t({ pt: "Favoritar", en: "Add to favorites", es: "Añadir a favoritos" })
          }
        >
          <Star className={cn(entrada.favorite && "fill-tinta text-tinta")} />
        </Button>
      </div>

      {tags.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {tags.map((tag) => {
            const active = tag === etiquetaAtiva
            return (
              <button
                key={tag}
                type="button"
                onClick={() => onEtiquetaChange(active ? null : tag)}
                aria-pressed={active}
                aria-label={t({ pt: `Filtrar pela etiqueta ${tag}`, en: `Filter by tag ${tag}`, es: `Filtrar por la etiqueta ${tag}` })}
                className={cn(
                  "foco inline-flex min-h-10 max-w-full items-center gap-1.5 rounded-lg border px-2.5 text-xs transition-colors sm:min-h-7",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border text-muted-foreground hover:border-linha-forte hover:text-foreground",
                )}
              >
                <Tag aria-hidden className="size-3 shrink-0" />
                <span className="truncate">{tag}</span>
              </button>
            )
          })}
        </div>
      ) : null}

      <div className="flex items-center gap-1">
        <Button type="button" className="min-w-0 flex-1 px-3 max-[359px]:[&_svg]:hidden sm:mr-auto sm:flex-none" onClick={onUsar}>
          <RotateCcw />
          {t({ pt: "Usar de novo", en: "Use again", es: "Usar de nuevo" })}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn("shrink-0", aberto === "detalhes" && "bg-accent text-foreground")}
          onClick={() => toggle("detalhes")}
          aria-expanded={aberto === "detalhes"}
          aria-controls={aberto === "detalhes" ? detailsId : undefined}
          aria-label={t({ pt: "Detalhes", en: "Details", es: "Detalles" })}
          title={t({ pt: "Detalhes", en: "Details", es: "Detalles" })}
        >
          <Info />
        </Button>
        <Button
          ref={tagButtonRef}
          type="button"
          variant="ghost"
          size="icon"
          className={cn("shrink-0", aberto === "etiquetas" && "bg-accent text-foreground")}
          onClick={() => toggle("etiquetas")}
          aria-expanded={aberto === "etiquetas"}
          aria-label={t({ pt: "Etiquetas", en: "Tags", es: "Etiquetas" })}
          title={t({ pt: "Etiquetas", en: "Tags", es: "Etiquetas" })}
        >
          <Tag />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="shrink-0 hover:text-erro"
          onClick={onApagar}
          aria-label={t({ pt: `Apagar ${title}`, en: `Delete ${title}`, es: `Borrar ${title}` })}
          title={t({ pt: "Apagar", en: "Delete", es: "Borrar" })}
        >
          <Trash2 />
        </Button>
      </div>

      {aberto === "detalhes" ? <HistoryDetails id={detailsId} entrada={entrada} /> : null}
      {aberto === "etiquetas" ? (
        <TagEditor
          entryId={entrada.id}
          tags={tags}
          onCancel={closeTags}
          onSave={(next) => {
            onSalvarEtiquetas(next)
            closeTags()
          }}
        />
      ) : null}
    </li>
  )
}
