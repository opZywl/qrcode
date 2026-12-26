"use client"

import { useLanguage } from "@/components/language-provider"
import { readPhone, readWhatsApp } from "@/lib/qr/phone"
import { PAYLOAD_ERROR_MESSAGES } from "@/lib/qr/payload-messages"
import { Warning } from "./fields"

interface PhoneHintProps {
  value: string
  whatsapp?: boolean
}

const LOCAL_NUMBER_RE = /^[2-9]\d{7,8}$/

export function PhoneHint({ value, whatsapp = false }: PhoneHintProps) {
  const { t } = useLanguage()
  const reading = whatsapp ? readWhatsApp(value) : readPhone(value)
  const example = whatsapp
    ? t({
        pt: "Com DDD, ex.: (11) 98888-7777. Para outro país, comece com + e o código.",
        en: "With + and the country code, e.g. +1 555 123 4567.",
        es: "Con + y el código de país, p. ej. +34 612 345 678.",
      })
    : t({
        pt: "Com DDD, ex.: (11) 98888-7777. Também vale 0800, *144# e número curto.",
        en: "With + and the country code, e.g. +1 555 123 4567. Short numbers and codes also work.",
        es: "Con + y el código de país, p. ej. +34 612 345 678. También valen números cortos y códigos.",
      })

  if (!reading.ok) {
    if (reading.problem === "letters") {
      return <Warning>{t(PAYLOAD_ERROR_MESSAGES.phoneLetters)}</Warning>
    }
    return reading.problem === "areaCode" ? <Warning>{t(PAYLOAD_ERROR_MESSAGES.phoneAreaCode)}</Warning> : example
  }

  const label = t({ pt: "Número no QR", en: "Number in the QR", es: "Número en el QR" })
  return (
    <>
      {label}: <span className="font-medium text-foreground">{reading.formatted}</span>
      {LOCAL_NUMBER_RE.test(reading.value) ? (
        <Warning>
          {" "}
          {t({
            pt: "Sem DDD, só funciona na mesma região.",
            en: "Without an area code, it only works from the same region.",
            es: "Sin código de área, solo funciona desde la misma región.",
          })}
        </Warning>
      ) : null}
    </>
  )
}
