"use client"

import { useEffect } from "react"
import { House, RefreshCw, TriangleAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { LOCALE_TAGS, type TranslationValue } from "@/lib/i18n"
import { HOME_PATH, isLoadFailure, usePageLanguage } from "@/lib/page-error"

interface ErrorPageProps {
  error: Error & { digest?: string }
  retry: () => void
}

const TEXTS = {
  title: { pt: "Algo deu errado", en: "Something went wrong", es: "Algo salió mal" },
  description: {
    pt: "A página não abriu direito. Seu histórico e seus modelos continuam salvos neste navegador.",
    en: "The page did not open properly. Your history and templates are still saved in this browser.",
    es: "La página no se abrió bien. Tu historial y tus modelos siguen guardados en este navegador.",
  },
  loadFailure: {
    pt: "Não deu para baixar uma parte do site. Confira a internet e tente de novo. Seu histórico e seus modelos continuam salvos.",
    en: "Part of the site could not be downloaded. Check your internet connection and try again. Your history and templates are still saved.",
    es: "No se pudo descargar una parte del sitio. Revisa tu conexión a internet e inténtalo de nuevo. Tu historial y tus modelos siguen guardados.",
  },
  retry: { pt: "Tentar de novo", en: "Try again", es: "Intentar de nuevo" },
  home: { pt: "Ir para a página inicial", en: "Go to the home page", es: "Ir a la página de inicio" },
} satisfies Record<string, TranslationValue>

export default function ErrorPage({ error, retry }: ErrorPageProps) {
  const language = usePageLanguage()
  const loadFailure = isLoadFailure(error)

  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main lang={LOCALE_TAGS[language]} className="flex min-h-dvh items-center justify-center p-4">
      <Card role="alert" className="w-full max-w-md space-y-5 p-6">
        <div className="space-y-2">
          <TriangleAlert aria-hidden className="size-6 text-aviso" />
          <h1 className="text-2xl leading-tight font-bold text-tinta">{TEXTS.title[language]}</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">{(loadFailure ? TEXTS.loadFailure : TEXTS.description)[language]}</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button type="button" variant="primary" className="h-11 sm:h-10" onClick={() => (loadFailure ? window.location.reload() : retry())}>
            <RefreshCw />
            {TEXTS.retry[language]}
          </Button>
          <Button asChild className="h-11 sm:h-10">
            <a href={HOME_PATH}>
              <House />
              {TEXTS.home[language]}
            </a>
          </Button>
        </div>
      </Card>
    </main>
  )
}
