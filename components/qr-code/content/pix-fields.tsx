"use client"

import type { ComponentProps } from "react"
import { useLanguage } from "@/components/language-provider"
import { Input } from "@/components/ui/input"
import { LOCALE_TAGS, type TranslationValue } from "@/lib/i18n"
import { PAYLOAD_ERROR_MESSAGES } from "@/lib/qr/payload-messages"
import {
  PIX_CITY_MAX,
  PIX_NAME_MAX,
  formatPixKey,
  parsePixAmount,
  pixDescriptionLimit,
  readPixKey,
  toPixText,
  type PixKeyType,
} from "@/lib/qr/pix"
import { PIX_KEY_CHOICES, type PixTipoChave } from "@/lib/qr/types"
import { ChoiceField } from "./choice-fields"
import { FieldPair, FieldStack, TextField, Warning, type ContentFieldsProps } from "./fields"

const CHOICE_LABELS: Record<PixTipoChave, TranslationValue> = {
  auto: { pt: "Descobrir sozinho", en: "Detect automatically", es: "Detectar automáticamente" },
  cpf: { pt: "CPF", en: "CPF", es: "CPF" },
  cnpj: { pt: "CNPJ", en: "CNPJ", es: "CNPJ" },
  phone: { pt: "Celular", en: "Mobile phone", es: "Móvil" },
  email: { pt: "Email", en: "Email", es: "Correo" },
  evp: { pt: "Aleatória", en: "Random", es: "Aleatoria" },
}

const KEY_INPUTS: Record<PixTipoChave, { placeholder: TranslationValue; inputMode?: ComponentProps<typeof Input>["inputMode"] }> = {
  auto: {
    placeholder: {
      pt: "CPF, CNPJ, email, celular ou chave aleatória",
      en: "CPF, CNPJ, email, mobile phone or random key",
      es: "CPF, CNPJ, correo, móvil o clave aleatoria",
    },
  },
  cpf: { placeholder: { pt: "000.000.000-00", en: "000.000.000-00", es: "000.000.000-00" }, inputMode: "numeric" },
  cnpj: { placeholder: { pt: "00.000.000/0000-00", en: "00.000.000/0000-00", es: "00.000.000/0000-00" } },
  phone: { placeholder: { pt: "(11) 98888-7777", en: "(11) 98888-7777", es: "(11) 98888-7777" }, inputMode: "tel" },
  email: { placeholder: { pt: "email@exemplo.com", en: "email@example.com", es: "correo@ejemplo.com" }, inputMode: "email" },
  evp: {
    placeholder: {
      pt: "123e4567-e89b-12d3-a456-426655440000",
      en: "123e4567-e89b-12d3-a456-426655440000",
      es: "123e4567-e89b-12d3-a456-426655440000",
    },
  },
}

const KEY_LENGTHS: Record<Exclude<PixKeyType, "email">, number> = { cpf: 11, cnpj: 14, phone: 11, evp: 36 }

function isStillTyping(raw: string, choice: PixTipoChave): boolean {
  const value = raw.trim()
  if (choice === "evp") {
    return value.length < KEY_LENGTHS.evp
  }
  if (choice === "email" || value.includes("@")) {
    return !/@[^@]+\.[^@]{2,}$/.test(value)
  }
  return value.replace(/[^\p{L}\p{N}]/gu, "").length < KEY_LENGTHS[choice === "auto" ? "cpf" : choice]
}

function PixKeyHint({ raw, choice }: { raw: string; choice: PixTipoChave }) {
  const { t } = useLanguage()
  if (!raw.trim()) {
    return t({
      pt: "Gera o PIX copia e cola oficial (BR Code), aceito pelos apps de banco.",
      en: "Creates the official PIX copy-and-paste code (BR Code) accepted by banking apps.",
      es: "Genera el código PIX oficial (BR Code) aceptado por las apps bancarias.",
    })
  }
  const reading = readPixKey(raw, choice)
  if (reading.ok) {
    return (
      <>
        {t(CHOICE_LABELS[reading.key.type])}: <span className="wrap-anywhere font-medium text-foreground">{formatPixKey(reading.key)}</span>
      </>
    )
  }
  return isStillTyping(raw, choice) ? (
    t({ pt: "Continue até completar a chave.", en: "Keep going until the key is complete.", es: "Sigue hasta completar la clave." })
  ) : (
    <Warning>{t(PAYLOAD_ERROR_MESSAGES[reading.error])}</Warning>
  )
}

function InTheQr({ children }: { children: string }) {
  const { t } = useLanguage()
  return (
    <>
      {t({ pt: "No QR vai", en: "In the QR", es: "En el QR va" })}: <span className="font-medium text-foreground">{children}</span>
    </>
  )
}

function PixTextHint({ raw, max }: { raw: string; max: number }) {
  const { t } = useLanguage()
  const text = toPixText(raw, max)
  if (!text) {
    return <Warning>{t({ pt: "Use letras de A a Z.", en: "Use letters A to Z.", es: "Usa letras de la A a la Z." })}</Warning>
  }
  return <InTheQr>{text}</InTheQr>
}

function PixAmountHint({ raw }: { raw: string }) {
  const { t, language } = useLanguage()
  const amount = parsePixAmount(raw)
  if (amount) {
    return <InTheQr>{new Intl.NumberFormat(LOCALE_TAGS[language], { style: "currency", currency: "BRL" }).format(Number(amount))}</InTheQr>
  }
  return /[^\d.,]|[.,].*[.,]/.test(raw.replace(/^\s*R\$|\s/gi, "")) ? <Warning>{t(PAYLOAD_ERROR_MESSAGES.pixAmountInvalid)}</Warning> : undefined
}

function needsTextHint(raw: string, max: number): boolean {
  return raw.trim() !== "" && toPixText(raw, max) !== raw.trim()
}

export function PixFields(form: ContentFieldsProps) {
  const { t } = useLanguage()
  const { pixChave, pixTipoChave, pixNome, pixCidade, pixValor, pixDescricao } = form.valores
  const keyInput = KEY_INPUTS[pixTipoChave]
  const reading = readPixKey(pixChave, pixTipoChave)
  const limit = pixDescriptionLimit(reading.ok ? reading.key : null)
  const used = toPixText(pixDescricao).length
  const counter = t({ pt: `${used} de ${limit} caracteres`, en: `${used} of ${limit} characters`, es: `${used} de ${limit} caracteres` })

  return (
    <FieldStack>
      <ChoiceField
        form={form}
        field="pixTipoChave"
        label={t({ pt: "Tipo de chave", en: "Key type", es: "Tipo de clave" })}
        options={PIX_KEY_CHOICES.map((value) => ({ value, label: t(CHOICE_LABELS[value]) }))}
      />
      <TextField
        form={form}
        field="pixChave"
        required
        label={t({ pt: "Chave PIX", en: "PIX key", es: "Clave PIX" })}
        hint={<PixKeyHint raw={pixChave} choice={pixTipoChave} />}
        placeholder={t(keyInput.placeholder)}
        inputMode={keyInput.inputMode}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
      />
      <TextField
        form={form}
        field="pixNome"
        required
        label={t({ pt: "Nome do beneficiário", en: "Recipient name", es: "Nombre del beneficiario" })}
        hint={needsTextHint(pixNome, PIX_NAME_MAX) ? <PixTextHint raw={pixNome} max={PIX_NAME_MAX} /> : undefined}
        placeholder={t({ pt: "Nome completo", en: "Full name", es: "Nombre completo" })}
        maxLength={60}
        autoComplete="name"
      />
      <FieldPair>
        <TextField
          form={form}
          field="pixCidade"
          required
          label={t({ pt: "Cidade", en: "City", es: "Ciudad" })}
          hint={needsTextHint(pixCidade, PIX_CITY_MAX) ? <PixTextHint raw={pixCidade} max={PIX_CITY_MAX} /> : undefined}
          placeholder={t({ pt: "Cidade do beneficiário", en: "Recipient city", es: "Ciudad del beneficiario" })}
          maxLength={40}
          autoComplete="address-level2"
        />
        <TextField
          form={form}
          field="pixValor"
          label={t({ pt: "Valor (opcional)", en: "Amount (optional)", es: "Importe (opcional)" })}
          hint={pixValor.trim() ? <PixAmountHint raw={pixValor} /> : undefined}
          placeholder={t({ pt: "0,00", en: "0.00", es: "0,00" })}
          inputMode="decimal"
          autoComplete="off"
        />
      </FieldPair>
      <TextField
        form={form}
        field="pixDescricao"
        label={t({ pt: "Descrição (opcional)", en: "Description (optional)", es: "Descripción (opcional)" })}
        hint={
          limit === 0 ? (
            <Warning>
              {t({
                pt: "Esta chave é longa e não sobra espaço para descrição.",
                en: "This key is long and leaves no room for a description.",
                es: "Esta clave es larga y no deja espacio para una descripción.",
              })}
            </Warning>
          ) : used > limit ? (
            <Warning>{counter}</Warning>
          ) : needsTextHint(pixDescricao, limit) ? (
            <>
              <PixTextHint raw={pixDescricao} max={limit} /> ({counter})
            </>
          ) : (
            counter
          )
        }
        placeholder={t({ pt: "Descrição do pagamento", en: "Payment description", es: "Descripción del pago" })}
        autoComplete="off"
      />
    </FieldStack>
  )
}
