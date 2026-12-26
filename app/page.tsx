import { EarlySubmitScript } from "@/components/early-submit-script"
import { LanguageScript } from "@/components/language-script"
import { QrGenerator } from "@/components/qr-code/qr-generator"
import { AUTHOR_NAME, LINKS, SITE_DESCRIPTION, SITE_NAME, getSiteUrl } from "@/lib/site"

export default function HomePage() {
  const siteUrl = getSiteUrl()
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: SITE_NAME,
    description: SITE_DESCRIPTION,
    url: siteUrl,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    browserRequirements: "JavaScript",
    inLanguage: ["pt-BR", "en-US", "es-ES"],
    isAccessibleForFree: true,
    license: `${LINKS.repository}/blob/main/LICENSE`,
    offers: { "@type": "Offer", price: "0", priceCurrency: "BRL" },
    author: { "@type": "Person", name: AUTHOR_NAME, url: LINKS.portfolio },
  }

  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <LanguageScript />
      <EarlySubmitScript />
      <noscript>
        <p className="p-6 text-center text-sm">
          Ative o JavaScript para criar o QR Code. / Turn on JavaScript to create the QR code. / Activa JavaScript para crear el código QR.
        </p>
      </noscript>
      <QrGenerator siteUrl={siteUrl} />
    </main>
  )
}
