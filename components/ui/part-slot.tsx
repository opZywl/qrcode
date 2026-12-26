"use client"

import { createElement, useCallback, useEffect, useState, type ComponentType } from "react"
import { RotateCcw } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { Button } from "@/components/ui/button"
import { Notice } from "@/components/ui/notice"
import { MESSAGES } from "@/lib/messages"
import { usePart, type Part } from "@/lib/part"
import { cn } from "@/lib/utils"

interface PartSlotProps<P extends object> {
  part: Part<ComponentType<P>>
  props: P
  waitClassName?: string
}

export function PartSlot<P extends object>({ part, props, waitClassName }: PartSlotProps<P>) {
  const { t } = useLanguage()
  const Loaded = usePart(part)
  const [falhou, setFalhou] = useState(false)

  const buscar = useCallback(() => {
    part.prepare().catch(() => setFalhou(true))
  }, [part])

  useEffect(buscar, [buscar])

  if (Loaded) {
    return createElement(Loaded, props)
  }
  if (falhou) {
    return (
      <Notice variant="error" role="alert">
        <p className="font-medium">{t(MESSAGES.panelFailedTitle)}</p>
        <p className="text-muted-foreground">{t(MESSAGES.panelFailed)}</p>
        <Button
          type="button"
          className="mt-3"
          onClick={() => {
            setFalhou(false)
            buscar()
          }}
        >
          <RotateCcw />
          {t({ pt: "Tentar de novo", en: "Try again", es: "Intentar de nuevo" })}
        </Button>
      </Notice>
    )
  }
  return <div aria-busy="true" className={cn("min-h-40", waitClassName)} />
}
