"use client"

import { useLanguage } from "@/components/language-provider"
import { Label } from "@/components/ui/label"
import { NumberInput } from "@/components/ui/number-input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import type { TranslationValue } from "@/lib/i18n"
import { ERROR_LEVEL_LABELS } from "@/lib/qr/labels"
import { findersPath, modulesPath } from "@/lib/qr/shape"
import {
  CORNER_SHAPES,
  DOT_SHAPES,
  ERROR_LEVELS,
  MARGIN_RANGE,
  SIZE_RANGE,
  type FormatoCantos,
  type FormatoPontos,
  type NivelCorrecaoErro,
  type QrAppearance,
} from "@/lib/qr/types"
import { PickTile } from "./pick-tile"
import { SectionTitle } from "./section-title"

interface ShapeTabProps {
  aparencia: QrAppearance
  nivelUsado: NivelCorrecaoErro
  onChange: (patch: Partial<QrAppearance>) => void
}

const DOT_NAMES: Record<FormatoPontos, TranslationValue> = {
  square: { pt: "Retos", en: "Square", es: "Rectos" },
  rounded: { pt: "Suaves", en: "Soft", es: "Suaves" },
  dots: { pt: "Bolinhas", en: "Dots", es: "Puntos" },
}

const CORNER_NAMES: Record<FormatoCantos, TranslationValue> = {
  square: { pt: "Retos", en: "Square", es: "Rectos" },
  rounded: { pt: "Suaves", en: "Soft", es: "Suaves" },
  circle: { pt: "Círculo", en: "Round", es: "Círculo" },
}

const PATTERN = ["1101101", "0111001", "1100111", "1011010", "0110111"]
const DOT_DRAWINGS = Object.fromEntries(
  DOT_SHAPES.map((shape) => [shape, modulesPath({ count: 7, filled: (column, row) => PATTERN[row]?.[column] === "1" }, shape, { x: 0, y: 0, cell: 6 })]),
) as Record<FormatoPontos, string>
const CORNER_DRAWINGS = Object.fromEntries(CORNER_SHAPES.map((shape) => [shape, findersPath(7, shape, { x: 0, y: 0, cell: 6 })])) as Record<FormatoCantos, string>

export function ShapeTab({ aparencia, nivelUsado, onChange }: ShapeTabProps) {
  const { t } = useLanguage()
  const sizeLabel = t({ pt: "Tamanho", en: "Size", es: "Tamaño" })

  return (
    <div className="space-y-5">
      <div className="grid gap-4 min-[480px]:grid-cols-2">
        <section aria-labelledby="visual-pontos" className="space-y-2">
          <SectionTitle id="visual-pontos">{t({ pt: "Pontos", en: "Dots", es: "Puntos" })}</SectionTitle>
          <div className="grid grid-cols-3 gap-2">
            {DOT_SHAPES.map((shape) => (
              <PickTile key={shape} active={aparencia.formatoPontos === shape} label={t(DOT_NAMES[shape])} onClick={() => onChange({ formatoPontos: shape })}>
                <svg viewBox="0 0 42 30" aria-hidden className="h-9 w-auto text-foreground">
                  <path fillRule="evenodd" fill="currentColor" d={DOT_DRAWINGS[shape]} />
                </svg>
              </PickTile>
            ))}
          </div>
        </section>
        <section aria-labelledby="visual-cantos" className="space-y-2">
          <SectionTitle id="visual-cantos">{t({ pt: "Cantos", en: "Corners", es: "Esquinas" })}</SectionTitle>
          <div className="grid grid-cols-3 gap-2">
            {CORNER_SHAPES.map((shape) => (
              <PickTile key={shape} active={aparencia.formatoCantos === shape} label={t(CORNER_NAMES[shape])} onClick={() => onChange({ formatoCantos: shape })}>
                <svg viewBox="0 0 42 42" aria-hidden className="h-9 w-auto text-foreground">
                  <path fillRule="evenodd" fill="currentColor" d={CORNER_DRAWINGS[shape]} />
                </svg>
              </PickTile>
            ))}
          </div>
        </section>
      </div>

      <div className="grid gap-4 min-[480px]:grid-cols-[minmax(0,1fr)_4rem_12.25rem] min-[480px]:gap-3 md:grid-cols-[minmax(0,1fr)_4rem_10.75rem]">
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-3 min-[480px]:h-5 min-[480px]:gap-2">
            <Label htmlFor="visual-tamanho" className="text-[13px] leading-5">
              {sizeLabel}
            </Label>
            <span className="flex items-center gap-1.5 min-[480px]:gap-1">
              <NumberInput
                id="visual-tamanho"
                value={aparencia.tamanho}
                min={SIZE_RANGE.min}
                max={SIZE_RANGE.max}
                onValueChange={(tamanho) => onChange({ tamanho })}
                className="h-10 w-18 [appearance:textfield] px-2 text-right font-mono min-[480px]:h-7 min-[480px]:w-14 min-[480px]:px-1.5 sm:h-7 md:w-12 md:text-xs [&::-webkit-inner-spin-button]:appearance-none"
              />
              <span className="text-xs text-muted-foreground">px</span>
            </span>
          </div>
          <Slider
            min={SIZE_RANGE.min}
            max={SIZE_RANGE.max}
            step={2}
            value={[aparencia.tamanho]}
            onValueChange={([tamanho]) => onChange({ tamanho })}
            aria-label={sizeLabel}
            valueText={`${aparencia.tamanho} px`}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 min-[480px]:contents">
          <div className="min-w-0 space-y-2">
            <Label htmlFor="visual-margem" className="block text-[13px] leading-5">
              {t({ pt: "Margem", en: "Margin", es: "Margen" })}
            </Label>
            <NumberInput id="visual-margem" value={aparencia.zonaQuieta} min={MARGIN_RANGE.min} max={MARGIN_RANGE.max} onValueChange={(zonaQuieta) => onChange({ zonaQuieta })} />
          </div>
          <div className="min-w-0 space-y-2">
            <Label htmlFor="visual-correcao" className="block text-[13px] leading-5">
              {t({ pt: "Correção de erro", en: "Error correction", es: "Corrección" })}
            </Label>
            <Select value={aparencia.nivelCorrecaoErro} onValueChange={(nivel) => onChange({ nivelCorrecaoErro: nivel as NivelCorrecaoErro })}>
              <SelectTrigger id="visual-correcao" className="min-[480px]:px-3">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ERROR_LEVELS.map((level) => (
                  <SelectItem key={level} value={level}>
                    {t(ERROR_LEVEL_LABELS[level])}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {nivelUsado !== aparencia.nivelCorrecaoErro ? (
        <p role="status" className="text-xs leading-relaxed text-muted-foreground">
          {ERROR_LEVELS.indexOf(nivelUsado) > ERROR_LEVELS.indexOf(aparencia.nivelCorrecaoErro)
            ? t({
                pt: `Com logo, o código usa a correção ${nivelUsado}, a mais forte que cabe.`,
                en: `With a logo, the code uses ${nivelUsado} correction, the strongest that fits.`,
                es: `Con logo, el código usa la corrección ${nivelUsado}, la más fuerte que cabe.`,
              })
            : t({
                pt: `O conteúdo é grande, então o código usa a correção ${nivelUsado}.`,
                en: `The content is large, so the code uses ${nivelUsado} correction.`,
                es: `El contenido es grande, así que el código usa la corrección ${nivelUsado}.`,
              })}
        </p>
      ) : null}
      {aparencia.zonaQuieta < 2 ? (
        <p className="text-xs leading-relaxed text-aviso">
          {t({
            pt: "Sem margem, o código precisa de espaço vazio em volta para ser lido.",
            en: "Without a margin, the code needs empty space around it to be read.",
            es: "Sin margen, el código necesita espacio vacío alrededor para leerse.",
          })}
        </p>
      ) : null}
    </div>
  )
}
