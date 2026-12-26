import type { Metadata, Viewport } from "next"
import localFont from "next/font/local"
import type { ReactNode } from "react"
import { LanguageProvider } from "@/components/language-provider"
import { ThemeScript } from "@/components/theme-script"
import { Toaster } from "@/components/ui/toaster"
import { AUTHOR_NAME, LINKS, SITE_DESCRIPTION, SITE_NAME, getSiteUrl } from "@/lib/site"
import "./globals.css"

const textFont = localFont({
  src: "../public/fonts/spaceGroteskVariable.woff2",
  variable: "--fonte-texto",
  weight: "300 700",
  display: "swap",
})

const titleFont = localFont({
  src: "../public/fonts/glancyr700.woff2",
  variable: "--fonte-titulo",
  weight: "700",
  display: "swap",
})

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: SITE_NAME,
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: AUTHOR_NAME, url: LINKS.portfolio }],
  creator: AUTHOR_NAME,
  keywords: ["gerador de QR Code", "QR Code Pix", "QR Code Wi-Fi", "QR Code WhatsApp", "QR Code com logo", "vCard", "leitor de QR Code"],
  alternates: { canonical: "/" },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: { url: "/apple-touch-icon.png", sizes: "180x180" },
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    locale: "pt_BR",
    alternateLocale: ["en_US", "es_ES"],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false, email: false, address: false },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "dark light",
}

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="pt-BR" className={`dark ${textFont.variable} ${titleFont.variable}`} data-theme="dark" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body>
        <LanguageProvider>
          {children}
          <Toaster />
        </LanguageProvider>
      </body>
    </html>
  )
}
