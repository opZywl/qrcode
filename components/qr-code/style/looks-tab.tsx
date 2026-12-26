"use client"

import { useState } from "react"
import { Check, Frame, Image as ImageIcon, ImagePlus, Plus, RefreshCw, Trash2, X } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { QrThumb } from "@/components/qr-code/qr-thumb"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { sampleVisual } from "@/lib/qr/look"
import { READY_LOOKS, lookColors, lookShapes, usesLook, type ReadyLook } from "@/lib/qr/looks"
import { TEMPLATE_LIMIT } from "@/lib/qr/storage"
import type { QrAppearance, VisualTemplateQRCode } from "@/lib/qr/types"
import { PickTile } from "./pick-tile"
import { SectionTitle } from "./section-title"

interface LooksTabProps {
  aparencia: QrAppearance
  modelos: readonly VisualTemplateQRCode[]
  exemplo: string
  onChange: (patch: Partial<QrAppearance>) => void
  onSalvar: (nome: string, id?: string) => boolean
  onAplicar: (modelo: VisualTemplateQRCode) => void
  onApagar: (id: string) => void
}

const SAMPLE_TEXT = "¥$"
const SAMPLES = READY_LOOKS.map((look) => ({ ...sampleVisual({ ...lookColors(look), ...lookShapes(look) }), valorQR: SAMPLE_TEXT }))

function SavedLook({ modelo, exemplo, onSalvar, onAplicar, onApagar }: Pick<LooksTabProps, "exemplo" | "onSalvar" | "onAplicar" | "onApagar"> & { modelo: VisualTemplateQRCode }) {
  const { t } = useLanguage()
  const updateLabel = t({ pt: `Atualizar ${modelo.name} com o visual de agora`, en: `Update ${modelo.name} with the current design`, es: `Actualizar ${modelo.name} con el diseño actual` })
  const deleteLabel = t({ pt: `Apagar ${modelo.name}`, en: `Delete ${modelo.name}`, es: `Borrar ${modelo.name}` })

  return (
    <li className="flex items-center gap-3 rounded-xl border border-border p-2">
      <QrThumb entrada={{ ...modelo, valorQR: exemplo }} className="size-12 shrink-0" />
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="truncate text-sm font-medium" title={modelo.name}>
          {modelo.name}
        </p>
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="font-mono">{modelo.tamanho} px</span>
          {modelo.logoDataUri ? <ImagePlus role="img" aria-label="Logo" className="size-3.5" /> : null}
          {modelo.imagemFundo ? <ImageIcon role="img" aria-label={t({ pt: "Foto de fundo", en: "Background photo", es: "Foto de fondo" })} className="size-3.5" /> : null}
          {modelo.habilitarCustomizacaoFrame ? <Frame role="img" aria-label={t({ pt: "Moldura", en: "Frame", es: "Marco" })} className="size-3.5" /> : null}
        </p>
      </div>
      <div className="flex shrink-0 items-center">
        <Button type="button" className="mr-1 px-3" onClick={() => onAplicar(modelo)} aria-label={t({ pt: `Usar ${modelo.name}`, en: `Use ${modelo.name}`, es: `Usar ${modelo.name}` })}>
          <Check className="max-[399px]:hidden" />
          {t({ pt: "Usar", en: "Use", es: "Usar" })}
        </Button>
        <Button type="button" variant="ghost" size="icon" onClick={() => onSalvar(modelo.name, modelo.id)} aria-label={updateLabel} title={updateLabel}>
          <RefreshCw />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="hover:text-erro"
          onClick={() => onApagar(modelo.id)}
          aria-label={deleteLabel}
          title={deleteLabel}
        >
          <Trash2 />
        </Button>
      </div>
    </li>
  )
}

export function LooksTab({ aparencia, modelos, exemplo, onChange, onSalvar, onAplicar, onApagar }: LooksTabProps) {
  const { t } = useLanguage()
  const [nome, setNome] = useState<string | null>(null)
  const nameLabel = t({ pt: "Nome do modelo", en: "Template name", es: "Nombre del modelo" })
  const usar = (look: ReadyLook) => onChange({ ...lookColors(look), ...lookShapes(look) })

  const salvar = () => {
    if (onSalvar(nome ?? "")) {
      setNome(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-2">
        {READY_LOOKS.map((look, index) => (
          <PickTile key={look.id} active={usesLook(aparencia, look)} label={t(look.nome)} onClick={() => usar(look)}>
            <QrThumb entrada={SAMPLES[index]} className="size-full max-w-19 rounded-md border-0 bg-transparent p-0" />
          </PickTile>
        ))}
      </div>
      <div className="space-y-2">
        <div className="flex min-h-10 items-center justify-between gap-3">
          <SectionTitle>
            {t({ pt: "Seus modelos", en: "Your templates", es: "Tus modelos" })}
            {modelos.length > 0 ? (
              <Badge>
                {modelos.length}/{TEMPLATE_LIMIT}
              </Badge>
            ) : null}
          </SectionTitle>
          {nome === null ? (
            <Button type="button" className="px-3 text-[13px]" onClick={() => setNome("")}>
              <Plus />
              {t({ pt: "Salvar o visual de agora", en: "Save this design", es: "Guardar este diseño" })}
            </Button>
          ) : null}
        </div>
        {nome === null ? null : (
          <div className="flex animate-surge gap-2">
            <Input
              autoFocus
              type="text"
              maxLength={60}
              value={nome}
              autoComplete="off"
              placeholder={nameLabel}
              aria-label={nameLabel}
              onChange={(event) => setNome(event.target.value)}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) {
                  return
                }
                if (event.key === "Enter") {
                  event.preventDefault()
                  salvar()
                } else if (event.key === "Escape") {
                  setNome(null)
                }
              }}
              className="min-w-0 flex-1"
            />
            <Button type="button" variant="primary" className="h-11 shrink-0 sm:h-10" onClick={salvar}>
              {t({ pt: "Salvar", en: "Save", es: "Guardar" })}
            </Button>
            <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 sm:size-10" onClick={() => setNome(null)} aria-label={t({ pt: "Cancelar", en: "Cancel", es: "Cancelar" })}>
              <X />
            </Button>
          </div>
        )}
        {modelos.length > 0 ? (
          <ul className="space-y-2">
            {modelos.map((modelo) => (
              <SavedLook key={modelo.id} modelo={modelo} exemplo={exemplo} onSalvar={onSalvar} onAplicar={onAplicar} onApagar={onApagar} />
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  )
}
