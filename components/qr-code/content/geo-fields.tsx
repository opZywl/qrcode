"use client"

import { useState, type ClipboardEvent } from "react"
import { LoaderCircle, MapPin } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { Button } from "@/components/ui/button"
import { Notice } from "@/components/ui/notice"
import { toast } from "@/hooks/use-toast"
import type { TranslationValue } from "@/lib/i18n"
import { splitCoordinates } from "@/lib/qr/payload"
import { FieldPair, FieldStack, TextField, type ContentFieldsProps } from "./fields"

const LOCATION_ERRORS = {
  unsupported: {
    pt: "Seu navegador não suporta geolocalização.",
    en: "Your browser does not support geolocation.",
    es: "Tu navegador no admite geolocalización.",
  },
  denied: {
    pt: "Permissão negada. Libere a localização nas configurações do navegador.",
    en: "Permission denied. Allow location access in the browser settings.",
    es: "Permiso denegado. Permite la ubicación en los ajustes del navegador.",
  },
  unavailable: {
    pt: "Localização indisponível. Ligue a localização do aparelho e tente de novo.",
    en: "Location unavailable. Turn on location on your device and try again.",
    es: "Ubicación no disponible. Activa la ubicación del dispositivo e inténtalo de nuevo.",
  },
  timeout: {
    pt: "Tempo esgotado ao obter a localização. Tente de novo.",
    en: "Timed out getting the location. Try again.",
    es: "Se agotó el tiempo al obtener la ubicación. Inténtalo de nuevo.",
  },
} satisfies Record<string, TranslationValue>

type LocationState = "idle" | "loading" | keyof typeof LOCATION_ERRORS

function errorState(error: GeolocationPositionError): keyof typeof LOCATION_ERRORS {
  if (error.code === error.PERMISSION_DENIED) {
    return "denied"
  }
  return error.code === error.TIMEOUT ? "timeout" : "unavailable"
}

export function GeoFields(form: ContentFieldsProps) {
  const { t } = useLanguage()
  const [state, setState] = useState<LocationState>("idle")
  const loading = state === "loading"

  const fill = (latitude: string, longitude: string) => {
    form.onChange("geoLatitude", latitude)
    form.onChange("geoLongitude", longitude)
  }

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pair = splitCoordinates(event.clipboardData.getData("text"))
    if (pair) {
      event.preventDefault()
      fill(pair.latitude, pair.longitude)
    }
  }

  const handleBlur = () => {
    const pair = form.valores.geoLongitude.trim() ? null : splitCoordinates(form.valores.geoLatitude)
    if (pair) {
      fill(pair.latitude, pair.longitude)
    }
  }

  const handleLocate = () => {
    if (!("geolocation" in navigator)) {
      setState("unsupported")
      return
    }
    setState("loading")
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const latitude = coords.latitude.toFixed(6)
        const longitude = coords.longitude.toFixed(6)
        fill(latitude, longitude)
        setState("idle")
        toast({
          title: t({ pt: "Localização obtida", en: "Location found", es: "Ubicación obtenida" }),
          description: `Lat: ${latitude}, Lon: ${longitude}`,
        })
      },
      (error) => setState(errorState(error)),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    )
  }

  return (
    <FieldStack>
      <FieldPair>
        <TextField
          form={form}
          field="geoLatitude"
          required
          label="Latitude"
          hint={t({
            pt: "Pode colar as duas juntas: -23.5505, -46.6333",
            en: "You can paste both at once: -23.5505, -46.6333",
            es: "Puedes pegar las dos juntas: -23.5505, -46.6333",
          })}
          placeholder="-23.5505"
          autoComplete="off"
          onPaste={handlePaste}
          onBlur={handleBlur}
        />
        <TextField form={form} field="geoLongitude" required label="Longitude" placeholder="-46.6333" autoComplete="off" />
      </FieldPair>
      <div className="space-y-2">
        <Button type="button" onClick={handleLocate} disabled={loading} aria-busy={loading} className="h-11 w-full">
          {loading ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <MapPin aria-hidden className="size-4" />}
          {loading
            ? t({ pt: "Localizando...", en: "Locating...", es: "Localizando..." })
            : t({ pt: "Usar minha localização", en: "Use my location", es: "Usar mi ubicación" })}
        </Button>
        <div aria-live="polite">
          {state === "idle" || state === "loading" ? (
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t({
                pt: "Preenche automaticamente com a sua localização atual.",
                en: "Fills in your current location automatically.",
                es: "Rellena automáticamente con tu ubicación actual.",
              })}
            </p>
          ) : (
            <Notice variant="error">{t(LOCATION_ERRORS[state])}</Notice>
          )}
        </div>
      </div>
    </FieldStack>
  )
}
