"use client"

import { QrCode } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { Button } from "@/components/ui/button"
import { GithubIcon } from "@/components/ui/icons"
import { LanguageSelector } from "@/components/ui/language-selector"
import { ThemeToggle } from "@/components/ui/theme-toggle"
import { useDocumentTitle } from "@/hooks/use-document-title"
import { SITE_TITLE } from "@/lib/site"

interface GeneratorHeaderProps {
  onAbout: () => void
  onPrepareAbout: () => void
}

const TITLE_LINES = {
  pt: ["GERADOR", "QR CODE ¥$"],
  en: ["QR CODE ¥$", "GENERATOR"],
  es: ["GENERADOR", "QR ¥$"],
} as const

export function GeneratorHeader({ onAbout, onPrepareAbout }: GeneratorHeaderProps) {
  const { t, language } = useLanguage()
  const aboutLabel = t({ pt: "Sobre o projeto e GitHub", en: "About the project and GitHub", es: "Sobre el proyecto y GitHub" })
  const [first, second] = TITLE_LINES[language]
  const title = t(SITE_TITLE)
  useDocumentTitle(title)

  return (
    <header className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 xl:gap-y-4">
      <QrCode aria-hidden strokeWidth={2.25} className="hidden size-11 xl:block" />
      <div className="flex min-w-0 items-start gap-2.5 xl:order-last xl:col-span-2">
        <QrCode aria-hidden strokeWidth={2.25} className="size-9 shrink-0 max-[339px]:hidden sm:size-11 xl:hidden" />
        <div className="min-w-0">
          <h1
            aria-label={title}
            className="text-[clamp(1.2rem,calc(11.67vw-1.1rem),1.75rem)] leading-none font-bold tracking-[-0.02em] text-tinta sm:text-[2.125rem] xl:text-[2.75rem]"
          >
            {first}
            <br />
            {second}
          </h1>
        </div>
      </div>
      <div className="flex shrink-0 gap-1">
        <Button type="button" size="icon" aria-label={aboutLabel} title={aboutLabel} onClick={onAbout} onPointerEnter={onPrepareAbout} onFocus={onPrepareAbout}>
          <GithubIcon className="size-[1.125rem]!" />
        </Button>
        <LanguageSelector />
        <ThemeToggle />
      </div>
      <p className="col-span-2 mt-2.5 max-w-72 text-[13px] leading-[1.125rem] text-muted-foreground sm:max-w-none xl:order-last xl:mt-0 xl:max-w-64 xl:text-sm">
        {t({
          pt: "Crie códigos QR personalizados para diferentes tipos de conteúdo",
          en: "Create custom QR codes for different types of content",
          es: "Crea códigos QR personalizados para distintos tipos de contenido",
        })}
      </p>
    </header>
  )
}
