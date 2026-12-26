import type { Metadata } from "next"
import { headers } from "next/headers"
import Link from "next/link"
import { redirect } from "next/navigation"
import { Smartphone, TriangleAlert } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { LOCALE_TAGS, type TranslationValue } from "@/lib/i18n"
import { readAppPageParams, storeForUserAgent, type AppPageParams } from "@/lib/qr/stores"
import { SITE_TITLE } from "@/lib/site"
import { cn } from "@/lib/utils"
import { preferredLanguage } from "./preferred-language"

const TEXTS = {
  title: { pt: "Baixar o aplicativo", en: "Download the app", es: "Descargar la aplicación" },
  description: {
    pt: "Escolha a loja do seu celular.",
    en: "Choose your phone's store.",
    es: "Elige la tienda de tu móvil.",
  },
  ios: { pt: "Abrir na App Store (iPhone e iPad)", en: "Open in the App Store (iPhone and iPad)", es: "Abrir en la App Store (iPhone y iPad)" },
  android: { pt: "Abrir na Play Store (Android)", en: "Open in the Play Store (Android)", es: "Abrir en Play Store (Android)" },
  invalidTitle: { pt: "Link do aplicativo inválido", en: "Invalid app link", es: "Enlace de la aplicación no válido" },
  invalidDescription: {
    pt: "Este endereço está incompleto. Leia o QR Code de novo ou peça outro a quem criou.",
    en: "This address is incomplete. Scan the QR code again or ask its creator for a new one.",
    es: "Esta dirección está incompleta. Escanea el código QR de nuevo o pide otro a quien lo creó.",
  },
  home: { pt: "Ir para a página inicial", en: "Go to the home page", es: "Ir a la página de inicio" },
} satisfies Record<string, TranslationValue>

export async function generateMetadata(): Promise<Metadata> {
  const language = preferredLanguage((await headers()).get("accept-language"))
  return {
    title: `${TEXTS.title[language]} | ${SITE_TITLE[language]}`,
    robots: { index: false, follow: false },
    alternates: {},
  }
}

const linkClassName = cn(buttonVariants({ variant: "outline", size: "lg" }), "h-auto min-h-12 w-full whitespace-normal py-2 text-center")

export default async function AppDownloadPage({ searchParams }: { searchParams: Promise<AppPageParams> }) {
  const [params, requestHeaders] = await Promise.all([searchParams, headers()])
  const stores = readAppPageParams(params)
  const store = storeForUserAgent(requestHeaders.get("user-agent") ?? "")
  if (stores && store) {
    redirect(stores[store])
  }

  const language = preferredLanguage(requestHeaders.get("accept-language"))
  const Icon = stores ? Smartphone : TriangleAlert

  return (
    <main lang={LOCALE_TAGS[language]} className="flex min-h-dvh items-center justify-center p-4">
      <Card className="w-full max-w-lg space-y-6 p-6">
        <div className="flex items-start gap-3">
          <Icon aria-hidden className={cn("mt-0.5 size-6 shrink-0", !stores && "text-aviso")} />
          <div className="space-y-1">
            <h1 className="text-2xl leading-tight font-bold text-tinta">{TEXTS[stores ? "title" : "invalidTitle"][language]}</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">{TEXTS[stores ? "description" : "invalidDescription"][language]}</p>
          </div>
        </div>
        {stores ? (
          <div className="grid gap-3">
            <a href={stores.ios} rel="noreferrer" className={linkClassName}>
              {TEXTS.ios[language]}
            </a>
            <a href={stores.android} rel="noreferrer" className={linkClassName}>
              {TEXTS.android[language]}
            </a>
          </div>
        ) : (
          <Link href="/" className={linkClassName}>
            {TEXTS.home[language]}
          </Link>
        )}
      </Card>
    </main>
  )
}
