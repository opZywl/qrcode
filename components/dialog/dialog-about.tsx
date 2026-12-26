"use client"

import { Bug, Download, ExternalLink, FolderGit2, UserRound } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { Button } from "@/components/ui/button"
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { install, runsAsApp, useInstallState } from "@/hooks/use-install-prompt"
import type { TranslationValue } from "@/lib/i18n"
import { LINKS } from "@/lib/site"

interface DialogAboutProps {
  aberto: boolean
  onAbertoChange: (aberto: boolean) => void
}

const ITEMS = [
  {
    icon: FolderGit2,
    href: LINKS.repository,
    title: { pt: "Código do projeto", en: "Project code", es: "Código del proyecto" },
    description: { pt: "Aberto, com licença MIT", en: "Open source, MIT license", es: "Abierto, con licencia MIT" },
  },
  {
    icon: UserRound,
    href: LINKS.portfolio,
    title: { pt: "Portfólio", en: "Portfolio", es: "Portafolio" },
    description: { pt: "Outros projetos do Lucas Lima", en: "Other projects by Lucas Lima", es: "Otros proyectos de Lucas Lima" },
  },
  {
    icon: Bug,
    href: LINKS.report,
    title: { pt: "Avisar de um problema", en: "Report a problem", es: "Informar de un problema" },
    description: { pt: "Abre uma issue no GitHub", en: "Opens an issue on GitHub", es: "Abre una issue en GitHub" },
  },
] satisfies { icon: typeof Bug; href: string; title: TranslationValue; description: TranslationValue }[]

const PRIVACY: readonly TranslationValue[] = [
  {
    pt: "O QR Code é montado no seu navegador. O que você digita e as imagens que escolhe não são enviados.",
    en: "The QR code is built in your browser. What you type and the images you choose are not sent.",
    es: "El código QR se crea en tu navegador. Lo que escribes y las imágenes que eliges no se envían.",
  },
  {
    pt: "O histórico e os modelos ficam salvos só neste navegador.",
    en: "Your history and templates are saved only in this browser.",
    es: "El historial y los modelos se guardan solo en este navegador.",
  },
  {
    pt: "Para saber o que é mais usado, o site recebe um resumo de cada código gerado: tipo, site do link (só o domínio), número de caracteres, visual, idioma, aparelho e país.",
    en: "To learn what is used the most, the site receives a summary of each generated code: type, website of the link (domain only), number of characters, design, language, device and country.",
    es: "Para saber qué se usa más, el sitio recibe un resumen de cada código generado: tipo, sitio del enlace (solo el dominio), número de caracteres, diseño, idioma, dispositivo y país.",
  },
]

export function DialogAbout({ aberto, onAbertoChange }: DialogAboutProps) {
  const { t } = useLanguage()
  const instalacao = useInstallState()

  return (
    <Dialog open={aberto} onOpenChange={onAbertoChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {t({ pt: "SOBRE.", en: "ABOUT.", es: "SOBRE." })}
          </DialogTitle>
          <DialogDescription>
            {t({ pt: "Feito por Lucas Lima, de graça e sem cadastro.", en: "Made by Lucas Lima, free and with no sign-up.", es: "Hecho por Lucas Lima, gratis y sin registro." })}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-5">
          <ul className="space-y-2">
            {ITEMS.map(({ icon: Icon, href, title, description }) => (
              <li key={href}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="foco flex items-center gap-3 rounded-xl border border-border p-3.5 transition-colors hover:border-linha-forte hover:text-tinta"
                >
                  <Icon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{t(title)}</span>
                    <span className="block text-xs text-muted-foreground">{t(description)}</span>
                  </span>
                  <ExternalLink aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                </a>
              </li>
            ))}
          </ul>
          <section aria-labelledby="aplicativo-titulo" className="space-y-2">
            <h3 id="aplicativo-titulo" className="text-sm font-semibold">
              {t({ pt: "Como aplicativo", en: "As an app", es: "Como aplicación" })}
            </h3>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {t({
                pt: "Depois do primeiro código, ele abre e funciona sem internet. Instalado no Android, também lê as imagens que você mandar pelo botão Compartilhar.",
                en: "After the first code, it opens and works with no internet. Installed on Android, it also reads the images you send with the Share button.",
                es: "Después del primer código, se abre y funciona sin internet. Instalado en Android, también lee las imágenes que envíes con el botón Compartir.",
              })}
            </p>
            {instalacao === "available" ? (
              <Button type="button" className="h-11 w-full sm:h-10" onClick={() => void install()}>
                <Download />
                {t({ pt: "Instalar", en: "Install", es: "Instalar" })}
              </Button>
            ) : instalacao === "asked" || runsAsApp() ? null : (
              <p className="text-sm leading-relaxed text-muted-foreground">
                {t({
                  pt: "Para instalar, use o menu do navegador. No iPhone: Compartilhar e Adicionar à Tela de Início.",
                  en: "To install it, use the browser menu. On iPhone: Share, then Add to Home Screen.",
                  es: "Para instalarla, usa el menú del navegador. En iPhone: Compartir y Añadir a pantalla de inicio.",
                })}
              </p>
            )}
          </section>
          <section aria-labelledby="privacidade-titulo" className="space-y-2">
            <h3 id="privacidade-titulo" className="text-sm font-semibold">
              {t({ pt: "Seus dados", en: "Your data", es: "Tus datos" })}
            </h3>
            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted-foreground">
              {PRIVACY.map((item) => (
                <li key={item.en}>{t(item)}</li>
              ))}
            </ul>
          </section>
        </DialogBody>
      </DialogContent>
    </Dialog>
  )
}
