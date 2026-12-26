"use client"

import { useMemo } from "react"
import { useLanguage } from "@/components/language-provider"
import { QrThumb } from "@/components/qr-code/qr-thumb"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { FRAME_LABELS } from "@/lib/qr/labels"
import { sampleVisual } from "@/lib/qr/look"
import { DEFAULT_FRAME_TEXT } from "@/lib/qr/scene"
import { FRAMES_WITH_CUSTOM_TEXT, FRAME_TEXT_MAX, FRAME_TYPES, type QrAppearance } from "@/lib/qr/types"
import { PickTile } from "./pick-tile"

interface FrameTabProps {
  aparencia: QrAppearance
  onChange: (patch: Partial<QrAppearance>) => void
}

const SAMPLE_TEXT = "¥$"

export function FrameTab({ aparencia, onChange }: FrameTabProps) {
  const { t } = useLanguage()
  const { corCantos, corFrente, corFundo, formatoCantos, formatoPontos } = aparencia
  const selected = aparencia.habilitarCustomizacaoFrame ? aparencia.tipoFrameSelecionado : "none"

  const samples = useMemo(
    () =>
      FRAME_TYPES.map((tipo) => ({
        ...sampleVisual({
          corCantos,
          corFrente,
          corFundo,
          formatoCantos,
          formatoPontos,
          habilitarCustomizacaoFrame: true,
          tipoFrameSelecionado: tipo,
          textoFrame: tipo === "decorativeBorder" ? "QR CODE" : "",
        }),
        valorQR: SAMPLE_TEXT,
      })),
    [corCantos, corFrente, corFundo, formatoCantos, formatoPontos],
  )

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {FRAME_TYPES.map((tipo, index) => (
          <PickTile
            key={tipo}
            active={selected === tipo}
            label={t(FRAME_LABELS[tipo])}
            onClick={() => onChange({ tipoFrameSelecionado: tipo, habilitarCustomizacaoFrame: tipo !== "none" })}
          >
            <QrThumb entrada={samples[index]} className="h-16 w-full rounded-none border-0 bg-transparent p-0" />
          </PickTile>
        ))}
      </div>
      {FRAMES_WITH_CUSTOM_TEXT.includes(selected) ? (
        <Field
          id="visual-moldura-texto"
          label={t({ pt: "Texto da moldura", en: "Frame text", es: "Texto del marco" })}
          hint={t({
            pt: `Até ${FRAME_TEXT_MAX} letras.`,
            en: `Up to ${FRAME_TEXT_MAX} characters.`,
            es: `Hasta ${FRAME_TEXT_MAX} letras.`,
          })}
        >
          <Input
            id="visual-moldura-texto"
            type="text"
            maxLength={FRAME_TEXT_MAX}
            value={aparencia.textoFrame}
            onChange={(event) => onChange({ textoFrame: event.target.value })}
            placeholder={
              selected === "decorativeBorder" ? t({ pt: "Escreva se quiser um texto", en: "Type if you want a text", es: "Escribe si quieres un texto" }) : DEFAULT_FRAME_TEXT
            }
            aria-describedby="visual-moldura-texto-ajuda"
          />
        </Field>
      ) : null}
    </div>
  )
}
