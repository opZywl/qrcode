"use client"

import { useEffect } from "react"
import { LOCALE_TAGS, type TranslationValue } from "@/lib/i18n"
import { HOME_PATH, isLoadFailure, usePageLanguage, useSavedTheme } from "@/lib/page-error"

interface GlobalErrorProps {
  error: Error & { digest?: string }
  retry: () => void
}

const TEXTS = {
  title: { pt: "O site não abriu", en: "The site did not open", es: "El sitio no se abrió" },
  description: {
    pt: "Aconteceu um erro inesperado. Tente de novo. Seu histórico e seus modelos continuam salvos neste navegador.",
    en: "An unexpected error happened. Try again. Your history and templates are still saved in this browser.",
    es: "Ocurrió un error inesperado. Inténtalo de nuevo. Tu historial y tus modelos siguen guardados en este navegador.",
  },
  retry: { pt: "Tentar de novo", en: "Try again", es: "Intentar de nuevo" },
  home: { pt: "Ir para a página inicial", en: "Go to the home page", es: "Ir a la página de inicio" },
} satisfies Record<string, TranslationValue>

const STYLES = `
.erro-geral{--fundo:#110f10;--borda:#27272a;--linha:#1f1f22;--texto:#ededed;--apagado:#a1a1aa;--botao:#fafafa;--botao-texto:#18181b;margin:0;background:var(--fundo);color:var(--texto);font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;font-size:14px;line-height:1.6}
.erro-geral[data-tema="light"]{--fundo:#ffffff;--borda:#d4d4d8;--linha:#ececef;--texto:#1f1f22;--apagado:#66666f;--botao:#18181b;--botao-texto:#fafafa}
.erro-geral *{box-sizing:border-box}
.erro-geral main{display:flex;min-height:100vh;min-height:100dvh;align-items:center;justify-content:center;padding:16px}
.erro-geral section{width:100%;max-width:448px;padding:24px;border:1px solid var(--borda);border-radius:12px;box-shadow:inset 0 0 0 2px var(--fundo),inset 0 0 0 3px var(--linha)}
.erro-geral h1{margin:0 0 8px;font-size:24px;font-weight:700;line-height:1.2}
.erro-geral p{margin:0 0 20px;color:var(--apagado)}
.erro-geral nav{display:flex;flex-wrap:wrap;gap:8px}
.erro-geral button,.erro-geral a{display:inline-flex;flex:1 1 auto;min-height:44px;align-items:center;justify-content:center;padding:0 16px;border:1px solid var(--borda);border-radius:8px;background:transparent;color:var(--texto);font:inherit;font-weight:600;text-decoration:none;cursor:pointer}
.erro-geral button{border-color:var(--botao);background:var(--botao);color:var(--botao-texto)}
.erro-geral button:focus-visible,.erro-geral a:focus-visible{outline:2px solid #a855f7;outline-offset:2px}
`

export default function GlobalError({ error, retry }: GlobalErrorProps) {
  const language = usePageLanguage()
  const theme = useSavedTheme()

  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <html lang={LOCALE_TAGS[language]} style={{ colorScheme: theme }} suppressHydrationWarning>
      <head>
        <title>{TEXTS.title[language]}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style dangerouslySetInnerHTML={{ __html: STYLES }} />
      </head>
      <body className="erro-geral" data-tema={theme}>
        <main>
          <section role="alert">
            <h1>{TEXTS.title[language]}</h1>
            <p>{TEXTS.description[language]}</p>
            <nav>
              <button type="button" onClick={() => (isLoadFailure(error) ? window.location.reload() : retry())}>
                {TEXTS.retry[language]}
              </button>
              <a href={HOME_PATH}>{TEXTS.home[language]}</a>
            </nav>
          </section>
        </main>
      </body>
    </html>
  )
}
