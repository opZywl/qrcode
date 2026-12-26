"use client"

import { useLanguage } from "@/components/language-provider"
import type { TipoConteudoQR } from "@/lib/qr/types"
import { FieldStack, TextAreaField, TextField, type ContentFieldsProps } from "./fields"
import { PhoneHint } from "./phone-hint"

export function EmailFields(form: ContentFieldsProps) {
  const { t } = useLanguage()
  return (
    <FieldStack>
      <TextField
        form={form}
        field="emailPara"
        required
        label={t({ pt: "Para", en: "To", es: "Para" })}
        placeholder={t({ pt: "destinatario@exemplo.com", en: "recipient@example.com", es: "destinatario@ejemplo.com" })}
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
      />
      <TextField
        form={form}
        field="emailAssunto"
        label={t({ pt: "Assunto", en: "Subject", es: "Asunto" })}
        placeholder={t({ pt: "Assunto do email", en: "Email subject", es: "Asunto del correo" })}
      />
      <TextAreaField
        form={form}
        field="emailCorpo"
        label={t({ pt: "Mensagem", en: "Message", es: "Mensaje" })}
        placeholder={t({ pt: "Corpo do email", en: "Email body", es: "Cuerpo del correo" })}
      />
    </FieldStack>
  )
}

export function SmsFields(form: ContentFieldsProps) {
  const { t } = useLanguage()
  return (
    <FieldStack>
      <TextField
        form={form}
        field="smsPara"
        required
        label={t({ pt: "Para", en: "To", es: "Para" })}
        hint={<PhoneHint value={form.valores.smsPara} />}
        placeholder={t({ pt: "(11) 98888-7777", en: "+1 555 123 4567", es: "+34 612 345 678" })}
        type="tel"
        autoComplete="tel"
      />
      <TextAreaField
        form={form}
        field="smsCorpo"
        label={t({ pt: "Mensagem", en: "Message", es: "Mensaje" })}
        placeholder={t({ pt: "Mensagem do SMS", en: "SMS message", es: "Mensaje SMS" })}
      />
    </FieldStack>
  )
}

export function PhoneFields(form: ContentFieldsProps) {
  const { t } = useLanguage()
  return (
    <TextField
      form={form}
      field="telefonePara"
      label={t({ pt: "Número de telefone", en: "Phone number", es: "Número de teléfono" })}
      hint={<PhoneHint value={form.valores.telefonePara} />}
      placeholder={t({ pt: "(11) 98888-7777", en: "+1 555 123 4567", es: "+34 612 345 678" })}
      type="tel"
      autoComplete="tel"
    />
  )
}

interface WhatsAppFieldsProps extends ContentFieldsProps {
  tipo: "whatsapp" | "whatsappGroup"
  onTipoChange: (tipo: TipoConteudoQR) => void
}

export function WhatsAppFields({ tipo, onTipoChange, ...form }: WhatsAppFieldsProps) {
  const { t } = useLanguage()
  const modes = [
    { value: "whatsapp", label: t({ pt: "Conversa", en: "Chat", es: "Chat" }) },
    { value: "whatsappGroup", label: t({ pt: "Grupo", en: "Group", es: "Grupo" }) },
  ] as const

  return (
    <FieldStack>
      <fieldset className="linha-dupla grid h-12 grid-cols-2 gap-1 rounded-xl p-1.5">
        <legend className="sr-only">{t({ pt: "Abrir no WhatsApp", en: "Open in WhatsApp", es: "Abrir en WhatsApp" })}</legend>
        {modes.map((mode) => (
          <label
            key={mode.value}
            className="flex cursor-pointer items-center justify-center rounded-lg text-sm font-medium text-muted-foreground transition-colors hover:text-tinta has-checked:bg-primary has-checked:font-semibold has-checked:text-primary-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
          >
            <input
              type="radio"
              name="whatsapp-modo"
              value={mode.value}
              checked={tipo === mode.value}
              onChange={() => onTipoChange(mode.value)}
              className="sr-only"
            />
            {mode.label}
          </label>
        ))}
      </fieldset>
      {tipo === "whatsapp" ? (
        <>
          <TextField
            form={form}
            field="whatsappPara"
            required
            label={t({ pt: "Número do WhatsApp", en: "WhatsApp number", es: "Número de WhatsApp" })}
            hint={<PhoneHint whatsapp value={form.valores.whatsappPara} />}
            placeholder={t({ pt: "(11) 98888-7777", en: "+1 555 123 4567", es: "+34 612 345 678" })}
            type="tel"
            autoComplete="tel"
          />
          <TextAreaField
            form={form}
            field="whatsappMensagem"
            label={t({ pt: "Mensagem", en: "Message", es: "Mensaje" })}
            placeholder={t({ pt: "Mensagem do WhatsApp", en: "WhatsApp message", es: "Mensaje de WhatsApp" })}
          />
        </>
      ) : (
        <>
          <TextField
            form={form}
            field="whatsappGroupLink"
            required
            label={t({ pt: "Link do grupo do WhatsApp", en: "WhatsApp group link", es: "Enlace del grupo de WhatsApp" })}
            hint={t({
              pt: "Cole o link de convite do grupo do WhatsApp.",
              en: "Paste the WhatsApp group invite link.",
              es: "Pega el enlace de invitación del grupo de WhatsApp.",
            })}
            placeholder="https://chat.whatsapp.com/..."
            inputMode="url"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
          />
          <TextAreaField
            form={form}
            field="whatsappGroupMensagem"
            label={t({ pt: "Mensagem de boas-vindas / validação", en: "Welcome / validation message", es: "Mensaje de bienvenida / validación" })}
            hint={t({
              pt: "Esta mensagem não vai no QR Code. Copie e cole no grupo ou na descrição dele.",
              en: "This message does not go in the QR code. Copy it and paste it in the group or its description.",
              es: "Este mensaje no va en el código QR. Cópialo y pégalo en el grupo o en su descripción.",
            })}
            placeholder={t({
              pt: "Por favor, preencha:\nRA:\nNome:\nSemestre:",
              en: "Please fill in:\nStudent ID:\nName:\nSemester:",
              es: "Por favor, completa:\nMatrícula:\nNombre:\nSemestre:",
            })}
            className="min-h-30"
          />
        </>
      )}
    </FieldStack>
  )
}
