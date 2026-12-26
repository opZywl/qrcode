"use client"

import { createElement, useState } from "react"
import { useLanguage } from "@/components/language-provider"
import { LanguageButton } from "@/components/ui/language-button"
import { toast } from "@/hooks/use-toast"
import { MESSAGES } from "@/lib/messages"
import { createPart, usePart } from "@/lib/part"

export const languageMenuPart = createPart(() => import("./language-menu").then((module) => module.LanguageMenu))

export function LanguageSelector() {
  const { t } = useLanguage()
  const Menu = usePart(languageMenuPart)
  const [aberto, setAberto] = useState<{ comTeclado: boolean } | null>(null)

  const preparar = () => {
    languageMenuPart.prepare().catch(() => undefined)
  }

  const abrir = async (comTeclado: boolean) => {
    try {
      await languageMenuPart.prepare()
      setAberto({ comTeclado })
    } catch {
      toast({ variant: "destructive", title: t(MESSAGES.panelFailedTitle), description: t(MESSAGES.panelFailed) })
    }
  }

  return Menu && aberto ? (
    createElement(Menu, aberto)
  ) : (
    <LanguageButton
      aria-haspopup="menu"
      aria-expanded={false}
      onClick={(event) => void abrir(event.detail === 0)}
      onKeyDown={(event) => {
        if (event.key === "ArrowDown") {
          event.preventDefault()
          void abrir(true)
        }
      }}
      onPointerEnter={preparar}
      onFocus={preparar}
    />
  )
}
