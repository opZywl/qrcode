"use client"

import { useState } from "react"
import { Eye, EyeOff } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { WIFI_ENCRYPTIONS } from "@/lib/qr/types"
import { CheckField, ChoiceField } from "./choice-fields"
import { FieldStack, TextField, Warning, type ContentFieldsProps } from "./fields"

export function WifiFields(form: ContentFieldsProps) {
  const { t } = useLanguage()
  const [visible, setVisible] = useState(false)
  const { wifiSsid, wifiSenha, wifiEncriptacao } = form.valores
  const open = wifiEncriptacao === "nopass"
  const labels = {
    WPA: "WPA/WPA2/WPA3",
    WEP: "WEP",
    nopass: t({ pt: "Sem senha", en: "No password", es: "Sin contraseña" }),
  }

  const passwordHint = open
    ? t({ pt: "Rede aberta: não precisa de senha.", en: "Open network: no password needed.", es: "Red abierta: no necesita contraseña." })
    : wifiEncriptacao === "WPA"
      ? t({ pt: "De 8 a 63 caracteres.", en: "8 to 63 characters.", es: "De 8 a 63 caracteres." })
      : undefined

  const spaceHint = (value: string) =>
    value !== value.trim() ? (
      <Warning>
        {t({
          pt: "Há um espaço no começo ou no fim. Ele vai no QR: apague se não fizer parte.",
          en: "There is a space at the start or at the end. It goes in the QR: delete it if it doesn't belong.",
          es: "Hay un espacio al principio o al final. Va en el QR: bórralo si no forma parte.",
        })}
      </Warning>
    ) : undefined

  return (
    <FieldStack>
      <TextField
        form={form}
        field="wifiSsid"
        required
        hint={spaceHint(wifiSsid)}
        label={t({ pt: "Nome da rede (SSID)", en: "Network name (SSID)", es: "Nombre de la red (SSID)" })}
        placeholder={t({ pt: "Nome da rede Wi-Fi", en: "Wi-Fi network name", es: "Nombre de la red Wi-Fi" })}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
      />
      <TextField
        form={form}
        field="wifiSenha"
        required={!open}
        label={t({ pt: "Senha", en: "Password", es: "Contraseña" })}
        hint={(open ? undefined : spaceHint(wifiSenha)) ?? passwordHint}
        placeholder={t({ pt: "Senha da rede", en: "Network password", es: "Contraseña de la red" })}
        type={visible ? "text" : "password"}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        disabled={open}
        className="pr-12"
        trailing={
          <button
            type="button"
            onClick={() => setVisible((current) => !current)}
            disabled={open}
            aria-label={
              visible
                ? t({ pt: "Ocultar senha", en: "Hide password", es: "Ocultar contraseña" })
                : t({ pt: "Mostrar senha", en: "Show password", es: "Mostrar contraseña" })
            }
            className="foco absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:text-tinta disabled:opacity-40"
          >
            {visible ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
          </button>
        }
      />
      <ChoiceField
        form={form}
        field="wifiEncriptacao"
        label={t({ pt: "Tipo de segurança", en: "Security type", es: "Tipo de seguridad" })}
        options={WIFI_ENCRYPTIONS.map((value) => ({ value, label: labels[value] }))}
      />
      <CheckField form={form} field="wifiOculto" label={t({ pt: "Rede oculta", en: "Hidden network", es: "Red oculta" })} />
    </FieldStack>
  )
}
