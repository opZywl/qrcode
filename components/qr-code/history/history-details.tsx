"use client"

import type { ReactNode } from "react"
import { useLanguage } from "@/components/language-provider"
import { historyContent } from "@/lib/qr/history-search"
import { ERROR_LEVEL_LABELS, FRAME_LABELS } from "@/lib/qr/labels"
import type { EntradaQRCode } from "@/lib/qr/types"

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="flex min-w-0 items-center gap-1.5 text-right">{children}</dd>
    </div>
  )
}

function ColorValue({ color }: { color: string }) {
  return (
    <>
      <span aria-hidden className="size-3.5 rounded-sm border border-linha-forte" style={{ backgroundColor: color }} />
      <span className="font-mono uppercase">{color}</span>
    </>
  )
}

export function HistoryDetails({ id, entrada }: { id: string; entrada: EntradaQRCode }) {
  const { t, localeTag } = useLanguage()
  const frame = entrada.habilitarCustomizacaoFrame && entrada.tipoFrameSelecionado ? entrada.tipoFrameSelecionado : "none"
  const extras = [
    entrada.habilitarCustomizacaoLogo && entrada.logoDataUri && t({ pt: "Logo", en: "Logo", es: "Logo" }),
    entrada.habilitarCustomizacaoFundo && entrada.imagemFundo && t({ pt: "Foto de fundo", en: "Background photo", es: "Foto de fondo" }),
    frame !== "none" && `${t({ pt: "Moldura", en: "Frame", es: "Marco" })}: ${t(FRAME_LABELS[frame])}`,
  ].filter((extra): extra is string => !!extra)

  return (
    <div id={id} className="space-y-3 border-t border-border pt-3 text-xs">
      <div className="space-y-1">
        <p className="text-muted-foreground">{t({ pt: "Conteúdo", en: "Content", es: "Contenido" })}</p>
        <p className="whitespace-pre-wrap wrap-anywhere">{historyContent(entrada)}</p>
      </div>
      <dl className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
        <Row label={t({ pt: "Cor do código", en: "Code color", es: "Color del código" })}>
          <ColorValue color={entrada.corFrente} />
        </Row>
        <Row label={t({ pt: "Cor do fundo", en: "Background color", es: "Color del fondo" })}>
          <ColorValue color={entrada.corFundo} />
        </Row>
        <Row label={t({ pt: "Tamanho", en: "Size", es: "Tamaño" })}>
          <span className="font-mono">{entrada.tamanho} px</span>
        </Row>
        <Row label={t({ pt: "Margem", en: "Margin", es: "Margen" })}>
          <span className="font-mono">{entrada.margem}</span>
        </Row>
        <Row label={t({ pt: "Correção de erro", en: "Error correction", es: "Corrección de errores" })}>{t(ERROR_LEVEL_LABELS[entrada.nivel])}</Row>
        {entrada.timestamp > 0 ? (
          <Row label={t({ pt: "Criado em", en: "Created", es: "Creado" })}>
            <span className="font-mono">{new Date(entrada.timestamp).toLocaleString(localeTag, { dateStyle: "short", timeStyle: "short" })}</span>
          </Row>
        ) : null}
        {extras.length > 0 ? <Row label={t({ pt: "Visual", en: "Design", es: "Diseño" })}>{extras.join(", ")}</Row> : null}
      </dl>
    </div>
  )
}
