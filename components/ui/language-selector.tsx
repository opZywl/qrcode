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
  const [pedido, setPedido] = useState(false)

  const preparar = () => {
    languageMenuPart.prepare().catch(() => undefined)
  }

  const abrir = async () => {
    try {
      await languageMenuPart.prepare()
      setPedido(true)
    } catch {
      toast({ variant: "destructive", title: t(MESSAGES.panelFailedTitle), description: t(MESSAGES.panelFailed) })
    }
  }

  return Menu && pedido ? (
    createElement(Menu)
  ) : (
    <LanguageButton aria-haspopup="menu" aria-expanded={false} onClick={() => void abrir()} onPointerEnter={preparar} onFocus={preparar} />
  )
}
