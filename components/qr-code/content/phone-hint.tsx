"use client"

import { useLanguage } from "@/components/language-provider"
import { readPhone, readWhatsApp } from "@/lib/qr/phone"
import { PAYLOAD_ERROR_MESSAGES } from "@/lib/qr/payload-messages"
import { Warning } from "./fields"

interface PhoneHintProps {
  value: string
  whatsapp?: boolean
}

const LOCAL_NUMBER_RE = /^[2-9]\d{6,8}$/
const WITHOUT_COUNTRY_RE = /^\d{7,}$/

export function PhoneHint({ value, whatsapp = false }: PhoneHintProps) {
  const { t, language } = useLanguage()
  const reading = whatsapp ? readWhatsApp(value, language) : readPhone(value, language)
  const example = whatsapp
    ? t({
        pt: "Com DDD, ex.: (11) 98888-7777. Para outro país, comece com + e o código.",
        en: "With + and the country code, e.g. +1 555 123 4567.",
        es: "Con + y el código de país, p. ej. +34 612 345 678.",
      })
    : t({
        pt: "Com DDD, ex.: (11) 98888-7777. Também vale 0800, *144# e número curto. Para outro país, comece com + e o código.",
        en: "With + and the country code, e.g. +1 555 123 4567. Short numbers and codes also work.",
        es: "Con + y el código de país, p. ej. +34 612 345 678. También valen números cortos y códigos.",
      })

  if (!reading.ok) {
    if (reading.problem === "letters") {
      return <Warning>{t(PAYLOAD_ERROR_MESSAGES.phoneLetters)}</Warning>
    }
    return reading.problem === "areaCode" ? <Warning>{t(PAYLOAD_ERROR_MESSAGES.phoneAreaCode)}</Warning> : example
  }

  const soPerto = (language === "pt" ? LOCAL_NUMBER_RE : WITHOUT_COUNTRY_RE).test(reading.value)
  const label = t({ pt: "Número no QR", en: "Number in the QR", es: "Número en el QR" })
  return (
    <>
      {label}: <span className="font-medium text-foreground">{reading.formatted}</span>
      {soPerto ? (
        <Warning>
          {" "}
          {t({
            pt: "Sem DDD, só funciona na mesma região.",
            en: "Without + and the country code, it only works in the same region or country.",
            es: "Sin + y el código de país, solo funciona en la misma región o país.",
          })}
        </Warning>
      ) : null}
    </>
  )
}
