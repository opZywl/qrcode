"use client"

import type { ComponentProps } from "react"
import { useLanguage } from "@/components/language-provider"
import { Button } from "@/components/ui/button"

export function LanguageButton(props: Omit<ComponentProps<typeof Button>, "children">) {
  const { language, t } = useLanguage()
  const label = t({ pt: "PT, idioma português", en: "EN, English language", es: "ES, idioma español" })

  return (
    <Button type="button" size="icon" aria-label={label} title={label} {...props}>
      <span aria-hidden className="text-[13px] leading-none font-bold">
        {language.toUpperCase()}
      </span>
    </Button>
  )
}
