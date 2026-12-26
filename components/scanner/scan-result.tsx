"use client"

import { useEffect, useId, useRef, useState } from "react"
import { Check, ChevronDown, Copy, Download, ExternalLink, Eye, EyeOff, QrCode, ScanLine } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { TYPE_ICONS } from "@/components/qr-code/type-icons"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Notice } from "@/components/ui/notice"
import { maskSecrets, openableUrl, recognizeScan, scanType } from "@/lib/qr/scan-content"
import { scanTypeName, summarizeScan } from "@/lib/qr/scan-summary"
import type { ScanRead } from "@/lib/qr/scan-text"
import { cn } from "@/lib/utils"
import { copyText, downloadText } from "./scan-actions"

interface ScanResultProps {
  read: ScanRead
  onUse: (text: string) => void
  onAgain: () => void
}

const focused = new WeakSet<ScanRead>()

export function ScanResult({ read, onUse, onAgain }: ScanResultProps) {
  const { t, language } = useLanguage()
  const [revealed, setRevealed] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const textId = useId()

  useEffect(() => {
    if (!focused.has(read)) {
      focused.add(read)
      cardRef.current?.focus()
    }
  }, [read])

  const { text, legible } = read
  const content = recognizeScan(text)
  const rows = legible ? summarizeScan(content, text, language) : []
  const url = legible ? openableUrl(text) : null
  const masked = maskSecrets(text)
  const showsText = url !== null || rows.length === 0 || expanded
  const Icon = TYPE_ICONS[scanType(content)]

  return (
    <Card ref={cardRef} tabIndex={-1} role="group" aria-labelledby={titleId} className="space-y-4 p-4 outline-hidden">
      <div id={titleId} className="flex items-center gap-3">
        <span
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-xl",
            legible ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
          )}
        >
          {legible ? <Icon className="size-5" aria-hidden /> : <QrCode className="size-5" aria-hidden />}
        </span>
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <Check aria-hidden className="size-3.5" strokeWidth={3} />
            {t({ pt: "QR Code lido", en: "QR code read", es: "Código QR leído" })}
          </p>
          <p className="text-base font-semibold">
            {legible ? scanTypeName(content, language) : t({ pt: "Dados que não são texto", en: "Data that is not text", es: "Datos que no son texto" })}
          </p>
        </div>
      </div>

      {!legible && (
        <Notice variant="warning">
          {t({
            pt: "O código foi lido, mas o conteúdo não é um texto que dê para mostrar aqui.",
            en: "The code was read, but its content is not text that can be shown here.",
            es: "El código se leyó, pero el contenido no es un texto que se pueda mostrar aquí.",
          })}{" "}
          {t({ pt: "Tamanho:", en: "Size:", es: "Tamaño:" })} {read.bytes} bytes.
        </Notice>
      )}

      {content.kind === "pix" && !content.valid && (
        <Notice variant="warning">
          {t({
            pt: "Não deu para conferir os dados deste PIX. Ele pode estar incompleto. Veja nome e valor no app do banco antes de pagar.",
            en: "The details of this PIX could not be checked. It may be incomplete. Check the name and amount in your bank app before paying.",
            es: "No se pudieron comprobar los datos de este PIX. Puede estar incompleto. Revisa el nombre y el importe en la app del banco antes de pagar.",
          })}
        </Notice>
      )}

      {rows.length > 0 && (
        <dl className="space-y-3">
          {rows.map((row) => (
            <div key={row.id}>
              <dt className="text-xs text-muted-foreground">{row.label}</dt>
              {row.secret ? (
                <dd className="flex items-center gap-1">
                  <span className="min-w-0 flex-1 font-mono text-sm wrap-anywhere">
                    {revealed ? (
                      row.value
                    ) : (
                      <>
                        <span aria-hidden>••••••••</span>
                        <span className="sr-only">{t({ pt: "Senha escondida", en: "Hidden password", es: "Contraseña oculta" })}</span>
                      </>
                    )}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setRevealed(!revealed)}
                    aria-label={
                      revealed
                        ? t({ pt: "Ocultar senha", en: "Hide password", es: "Ocultar contraseña" })
                        : t({ pt: "Mostrar senha", en: "Show password", es: "Mostrar contraseña" })
                    }
                  >
                    {revealed ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => void copyText(row.value, t)}
                    aria-label={t({ pt: "Copiar senha", en: "Copy password", es: "Copiar contraseña" })}
                  >
                    <Copy aria-hidden />
                  </Button>
                </dd>
              ) : (
                <dd className="text-sm whitespace-pre-wrap wrap-anywhere">{row.value}</dd>
              )}
            </div>
          ))}
        </dl>
      )}

      {legible && rows.length > 0 && !url && (
        <Button
          type="button"
          variant="ghost"
          className="-mx-2 px-2"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          aria-controls={expanded ? textId : undefined}
        >
          <ChevronDown className={cn("transition-transform", expanded && "rotate-180")} aria-hidden />
          {expanded
            ? t({ pt: "Esconder texto completo", en: "Hide full text", es: "Ocultar texto completo" })
            : t({ pt: "Ver texto completo", en: "Show full text", es: "Ver texto completo" })}
        </Button>
      )}

      {legible && showsText && (
        <p id={textId} className="rounded-xl border border-border bg-surface p-3.5 font-mono text-sm whitespace-pre-wrap wrap-anywhere">
          {revealed ? text : masked}
        </p>
      )}

      <div className="grid grid-cols-2 gap-2">
        {url && (
          <Button asChild variant="primary" className="col-span-2 h-11">
            <a href={url.href} target="_blank" rel="noopener noreferrer nofollow">
              <ExternalLink aria-hidden />
              {t({ pt: "Abrir", en: "Open", es: "Abrir" })}
            </a>
          </Button>
        )}
        {legible && (
          <>
            <Button type="button" className="h-11" onClick={() => void copyText(text, t)}>
              <Copy aria-hidden />
              {t({ pt: "Copiar", en: "Copy", es: "Copiar" })}
            </Button>
            <Button type="button" className="h-11" onClick={() => downloadText(text)}>
              <Download aria-hidden />
              {t({ pt: "Baixar", en: "Download", es: "Descargar" })}
            </Button>
            <Button type="button" className="col-span-2 h-11" onClick={() => onUse(text)}>
              <QrCode aria-hidden />
              {t({ pt: "Usar no gerador", en: "Use in the generator", es: "Usar en el generador" })}
            </Button>
          </>
        )}
        <Button type="button" className="col-span-2 h-11" onClick={onAgain}>
          <ScanLine aria-hidden />
          {t({ pt: "Ler outro", en: "Read another", es: "Leer otro" })}
        </Button>
      </div>
    </Card>
  )
}
