"use client"

import { Copy, Trash2 } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { TYPE_ICONS } from "@/components/qr-code/type-icons"
import { Button } from "@/components/ui/button"
import { recognizeScan, scanType } from "@/lib/qr/scan-content"
import { scanTitle } from "@/lib/qr/scan-summary"
import { copyText } from "./scan-actions"

interface ScanHistoryProps {
  items: string[]
  onClear: () => void
}

export function ScanHistory({ items, onClear }: ScanHistoryProps) {
  const { t } = useLanguage()

  return (
    <section className="mt-5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium">{t({ pt: "Últimas leituras", en: "Latest scans", es: "Últimas lecturas" })}</h3>
        <Button type="button" variant="ghost" className="px-3" onClick={onClear}>
          <Trash2 aria-hidden />
          {t({ pt: "Limpar", en: "Clear", es: "Borrar" })}
        </Button>
      </div>
      <ul className="space-y-1.5">
        {items.map((item) => {
          const content = recognizeScan(item)
          const Icon = TYPE_ICONS[scanType(content)]
          return (
            <li key={item}>
              <Button type="button" className="h-11 w-full justify-start px-3 font-normal" onClick={() => void copyText(item, t)}>
                <Icon className="text-muted-foreground" aria-hidden />
                <span className="min-w-0 flex-1 truncate text-left">{scanTitle(content, item)}</span>
                <span className="sr-only">{t({ pt: "Copiar", en: "Copy", es: "Copiar" })}</span>
                <Copy className="text-muted-foreground" aria-hidden />
              </Button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
