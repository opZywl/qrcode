"use client"

import type { ReactNode } from "react"
import { useLanguage } from "@/components/language-provider"
import { Button } from "@/components/ui/button"
import { ColorInput } from "@/components/ui/color-input"
import { Label } from "@/components/ui/label"
import { Notice } from "@/components/ui/notice"
import type { TranslationValue } from "@/lib/i18n"
import { colorIssue, sameColor, type ColorIssue } from "@/lib/qr/color"
import { READY_LOOKS, lookColors, usesColors, type ReadyLook } from "@/lib/qr/looks"
import { findersPath } from "@/lib/qr/shape"
import type { QrAppearance } from "@/lib/qr/types"
import { cn } from "@/lib/utils"

interface ColorsTabProps {
  aparencia: QrAppearance
  onChange: (patch: Partial<QrAppearance>) => void
}

const COLOR_ISSUES: Record<ColorIssue, TranslationValue> = {
  invisible: {
    pt: "As cores são quase iguais ao fundo: nenhum celular vai ler este código.",
    en: "The colors almost match the background: no phone will read this code.",
    es: "Los colores son casi iguales al fondo: ningún móvil leerá este código.",
  },
  lowContrast: {
    pt: "Pouco contraste com o fundo: alguns celulares podem não ler.",
    en: "Low contrast with the background: some phones may not read it.",
    es: "Poco contraste con el fondo: algunos móviles quizá no lo lean.",
  },
  inverted: {
    pt: "Código claro em fundo escuro: aplicativos mais antigos podem não ler.",
    en: "Light code on a dark background: older apps may not read it.",
    es: "Código claro sobre fondo oscuro: algunas apps antiguas quizá no lo lean.",
  },
}

const PALETTES = READY_LOOKS.filter((look, index) => READY_LOOKS.findIndex((other) => usesColors(other, look)) === index)
const EYE = { x: 1.5, y: 1.5, cell: 1 }

function Swatch({ look }: { look: ReadyLook }) {
  return (
    <svg viewBox="0 0 10 10" aria-hidden className="size-full rounded-lg" style={{ backgroundColor: look.corFundo }}>
      <path fillRule="evenodd" fill={look.corCantos || look.corFrente} d={findersPath(7, "rounded", EYE)} />
      <rect x={3.5} y={3.5} width={3} height={3} rx={0.95} fill={look.corFrente} />
    </svg>
  )
}

function ColorRow({ id, label, value, describedBy, onValueChange, action }: { id: string; label: string; value: string; describedBy?: string; onValueChange: (value: string) => void; action?: ReactNode }) {
  const { t } = useLanguage()
  return (
    <div className="flex min-w-0 items-center justify-between gap-3 min-[480px]:block min-[480px]:space-y-2">
      <span className="flex min-h-5 min-w-0 items-center gap-2">
        <Label htmlFor={id} className="truncate text-[13px] leading-5">
          {label}
        </Label>
        {action}
      </span>
      <div className="w-40 shrink-0 min-[480px]:w-auto">
        <ColorInput
          id={id}
          codeLabel={t({ pt: `Código: ${label}`, en: `Code: ${label}`, es: `Código: ${label}` })}
          value={value}
          describedBy={describedBy}
          onValueChange={onValueChange}
        />
      </div>
    </div>
  )
}

export function ColorsTab({ aparencia, onChange }: ColorsTabProps) {
  const { t } = useLanguage()
  const corners = aparencia.corCantos || aparencia.corFrente
  const issue = colorIssue(aparencia.corFrente, aparencia.corFundo) ?? colorIssue(corners, aparencia.corFundo)
  const describedBy = issue ? "visual-aviso-cores" : undefined

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-7 gap-2">
        {PALETTES.map((look) => {
          const name = t(look.id === "suave" ? { pt: "Preto", en: "Black", es: "Negro" } : look.nome)
          const active = usesColors(aparencia, look)
          return (
            <button
              key={look.id}
              type="button"
              title={name}
              aria-label={name}
              aria-pressed={active}
              onClick={() => onChange(lookColors(look))}
              className={cn(
                "foco aspect-square w-full max-w-14 justify-self-center rounded-xl border p-1 transition-colors duration-150 active:scale-95",
                active ? "border-tinta" : "border-border hover:border-linha-forte",
              )}
            >
              <Swatch look={look} />
            </button>
          )
        })}
      </div>
      <div className="grid gap-2 min-[480px]:grid-cols-3 min-[480px]:gap-3">
        <ColorRow
          id="visual-cor-frente"
          label={t({ pt: "Código", en: "Code", es: "Código" })}
          value={aparencia.corFrente}
          describedBy={describedBy}
          onValueChange={(corFrente) => onChange({ corFrente })}
        />
        <ColorRow
          id="visual-cor-fundo"
          label={t({ pt: "Fundo", en: "Background", es: "Fondo" })}
          value={aparencia.corFundo}
          describedBy={describedBy}
          onValueChange={(corFundo) => onChange({ corFundo })}
        />
        <ColorRow
          id="visual-cor-cantos"
          label={t({ pt: "Cantos", en: "Corners", es: "Esquinas" })}
          value={corners}
          describedBy={describedBy}
          onValueChange={(color) => onChange({ corCantos: sameColor(color, aparencia.corFrente) ? "" : color })}
          action={
            aparencia.corCantos && !sameColor(aparencia.corCantos, aparencia.corFrente) ? (
              <Button type="button" variant="link" className="-my-2.5 h-10 px-0 text-xs font-normal text-muted-foreground" onClick={() => onChange({ corCantos: "" })}>
                {t({ pt: "igualar", en: "match code", es: "igualar" })}
              </Button>
            ) : null
          }
        />
      </div>
      {issue ? (
        <Notice id="visual-aviso-cores" role="status" variant={issue === "invisible" ? "error" : "warning"} className="text-xs">
          {t(COLOR_ISSUES[issue])}
        </Notice>
      ) : null}
    </div>
  )
}
