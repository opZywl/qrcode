"use client"

import Link from "next/link"
import { House, SearchX } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useDocumentTitle } from "@/hooks/use-document-title"
import { LOCALE_TAGS, type TranslationValue } from "@/lib/i18n"
import { HOME_PATH, usePageLanguage } from "@/lib/page-error"

const TEXTS = {
  title: { pt: "Página não encontrada", en: "Page not found", es: "Página no encontrada" },
  description: {
    pt: "Este endereço não existe ou mudou de lugar.",
    en: "This address does not exist or has moved.",
    es: "Esta dirección no existe o cambió de lugar.",
  },
  home: { pt: "Criar um QR Code", en: "Create a QR code", es: "Crear un código QR" },
} satisfies Record<string, TranslationValue>

export default function NotFound() {
  const language = usePageLanguage()
  useDocumentTitle(TEXTS.title[language])

  return (
    <main lang={LOCALE_TAGS[language]} className="flex min-h-dvh items-center justify-center p-4">
      <Card className="w-full max-w-md space-y-5 p-6">
        <div className="space-y-2">
          <SearchX aria-hidden className="size-6 text-muted-foreground" />
          <h1 className="text-2xl leading-tight font-bold text-tinta">{TEXTS.title[language]}</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">{TEXTS.description[language]}</p>
        </div>
        <Button asChild variant="primary" className="h-11 w-full sm:h-10 sm:w-auto">
          <Link href={HOME_PATH}>
            <House />
            {TEXTS.home[language]}
          </Link>
        </Button>
      </Card>
    </main>
  )
}
