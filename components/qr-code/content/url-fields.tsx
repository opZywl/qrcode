"use client"

import { useLayoutEffect, useRef, type KeyboardEvent } from "react"
import { ClipboardPaste, X } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { toast } from "@/hooks/use-toast"
import { MESSAGES } from "@/lib/messages"
import { hasSpaceInLink, mayBeWebAddress, normalizeUrlInput } from "@/lib/qr/url"
import { TextAreaField, Warning, type ContentFieldsProps } from "./fields"

export function UrlFields(form: ContentFieldsProps) {
  const { t } = useLanguage()
  const { inputUrl } = form.valores
  const areaRef = useRef<HTMLTextAreaElement>(null)

  useLayoutEffect(() => {
    const area = areaRef.current
    if (!area || CSS.supports("field-sizing", "content")) {
      return
    }
    area.style.height = "auto"
    area.style.height = `${area.scrollHeight + area.offsetHeight - area.clientHeight}px`
  }, [inputUrl])

  const handleBlur = () => {
    const normalized = normalizeUrlInput(inputUrl)
    if (normalized !== inputUrl) {
      form.onChange("inputUrl", normalized)
    }
  }

  const colar = async () => {
    try {
      const texto = (await navigator.clipboard.readText()).trim()
      if (texto) {
        form.onChange("inputUrl", normalizeUrlInput(texto))
      } else {
        toast({ title: t(MESSAGES.pasteEmpty) })
      }
    } catch {
      toast({ variant: "destructive", title: t(MESSAGES.pasteFailedTitle), description: t(MESSAGES.pasteFailed) })
    }
    areaRef.current?.focus()
  }

  const limpar = () => {
    form.onChange("inputUrl", "")
    areaRef.current?.focus()
  }

  const actionLabel = inputUrl
    ? t({ pt: "Limpar o campo", en: "Clear the field", es: "Limpiar el campo" })
    : t({ pt: "Colar", en: "Paste", es: "Pegar" })

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) {
      return
    }
    event.preventDefault()
    event.currentTarget.form?.requestSubmit()
  }

  return (
    <TextAreaField
      form={form}
      field="inputUrl"
      ref={areaRef}
      rows={1}
      label={t({ pt: "URL ou Texto para Codificar", en: "URL or Text to Encode", es: "URL o Texto para Codificar" })}
      placeholder={t({ pt: "Digite uma URL ou qualquer texto...", en: "Enter a URL or any text...", es: "Escribe una URL o cualquier texto..." })}
      hint={
        hasSpaceInLink(inputUrl) ? (
          <Warning>
            {t({
              pt: "Tem um espaço, então vai como texto. Se for tudo um link só, troque o espaço por %20.",
              en: "It has a space, so it goes as text. If it is all one link, replace the space with %20.",
              es: "Tiene un espacio, así que va como texto. Si todo es un solo enlace, cambia el espacio por %20.",
            })}
          </Warning>
        ) : mayBeWebAddress(inputUrl) ? (
          <Warning>
            {t({
              pt: "Vai como texto. Para virar link, comece com https://",
              en: "This goes as text. To make it a link, start with https://",
              es: "Va como texto. Para que sea un enlace, empieza con https://",
            })}
          </Warning>
        ) : undefined
      }
      trailing={
        <button
          type="button"
          onClick={inputUrl ? limpar : () => void colar()}
          aria-label={actionLabel}
          title={actionLabel}
          className="foco absolute top-0.5 right-0.5 flex size-11 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:text-tinta"
        >
          {inputUrl ? <X aria-hidden className="size-4" /> : <ClipboardPaste aria-hidden className="size-4" />}
        </button>
      }
      autoComplete="off"
      autoCapitalize="none"
      spellCheck={false}
      enterKeyHint="go"
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      className="block pr-12 field-sizing-content max-h-48 min-h-12 resize-none overflow-y-auto wrap-anywhere py-[11px] placeholder:overflow-hidden placeholder:text-ellipsis placeholder-shown:overflow-hidden placeholder-shown:whitespace-nowrap md:py-[13px]"
    />
  )
}
