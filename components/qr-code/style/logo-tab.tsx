"use client"

import { useLanguage } from "@/components/language-provider"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { MAX_LOGO_RATIO, MIN_LOGO_RATIO } from "@/lib/qr/scene"
import type { QrAppearance } from "@/lib/qr/types"
import { ImagePicker } from "./image-picker"

interface LogoTabProps {
  aparencia: QrAppearance
  enviando: boolean
  onChange: (patch: Partial<QrAppearance>) => void
  onFile: (file: File) => void
  onRemove: () => void
}

const MIN_PERCENT = Math.round(MIN_LOGO_RATIO * 100)
const MAX_PERCENT = Math.round(MAX_LOGO_RATIO * 100)

export function LogoTab({ aparencia, enviando, onChange, onFile, onRemove }: LogoTabProps) {
  const { t } = useLanguage()
  const percent = Math.min(MAX_PERCENT, Math.max(MIN_PERCENT, Math.round(aparencia.logoTamanhoRatio * 100)))
  const sizeLabel = t({ pt: "Tamanho do logo", en: "Logo size", es: "Tamaño del logo" })

  return (
    <div className="space-y-4">
      <ImagePicker
        id="visual-logo-arquivo"
        image={aparencia.logoDataUri}
        busy={enviando}
        fit="contain"
        chooseLabel={t({ pt: "Escolher o logo", en: "Choose a logo", es: "Elegir el logo" })}
        changeLabel={t({ pt: "Trocar o logo", en: "Change the logo", es: "Cambiar el logo" })}
        removeLabel={t({ pt: "Tirar o logo", en: "Remove the logo", es: "Quitar el logo" })}
        hint={t({
          pt: "Fica no centro do código. PNG com fundo transparente é o ideal. Até 5 MB.",
          en: "It goes in the center of the code. A PNG with a transparent background is ideal. Up to 5 MB.",
          es: "Va en el centro del código. Lo ideal es un PNG con fondo transparente. Hasta 5 MB.",
        })}
        onFile={onFile}
        onRemove={onRemove}
      />
      {aparencia.logoDataUri ? (
        <div className="grid gap-x-6 gap-y-2 min-[480px]:grid-cols-2">
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[13px] leading-5 font-medium">{sizeLabel}</span>
              <span className="font-mono text-xs text-muted-foreground">{percent}%</span>
            </div>
            <Slider
              min={MIN_PERCENT}
              max={MAX_PERCENT}
              step={1}
              value={[percent]}
              onValueChange={([value]) => onChange({ logoTamanhoRatio: value / 100 })}
              aria-label={sizeLabel}
              valueText={`${percent}%`}
            />
          </div>
          <div className="flex min-h-10 items-center gap-3">
            <Checkbox
              id="visual-logo-limpar"
              checked={aparencia.escavarLogo}
              onCheckedChange={(checked) => onChange({ escavarLogo: checked === true })}
              aria-describedby="visual-logo-limpar-ajuda"
            />
            <Label htmlFor="visual-logo-limpar" className="flex min-h-10 flex-1 flex-col justify-center gap-0.5 text-[13px] leading-normal">
              {t({ pt: "Limpar atrás do logo", en: "Clear behind the logo", es: "Despejar detrás del logo" })}
              <span id="visual-logo-limpar-ajuda" className="text-xs font-normal text-muted-foreground">
                {t({
                  pt: "Tira os pontos que ficariam por baixo.",
                  en: "Removes the dots that would sit under it.",
                  es: "Quita los puntos que quedarían debajo.",
                })}
              </span>
            </Label>
          </div>
        </div>
      ) : null}
    </div>
  )
}
