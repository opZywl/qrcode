"use client"

import type { ReactNode } from "react"
import { useLanguage } from "@/components/language-provider"
import type { TranslationValue } from "@/lib/i18n"
import { SERVICE_NAMES, isOtherService, mediaService, needsStore, type LinkService } from "@/lib/qr/stores"
import { APPSTORE_PLATFORMS, MEDIA_TYPES, MEETING_TYPES, type AppstorePlataforma, type SpotifyTipo } from "@/lib/qr/types"
import { ChoiceField } from "./choice-fields"
import { FieldStack, TextField, Warning, type ContentFieldsProps, type TextFieldName } from "./fields"

const APPSTORE_LABELS: Record<AppstorePlataforma, TranslationValue> = {
  ios: { pt: "iOS (App Store)", en: "iOS (App Store)", es: "iOS (App Store)" },
  android: { pt: "Android (Play Store)", en: "Android (Play Store)", es: "Android (Play Store)" },
  ambos: { pt: "Ambos", en: "Both", es: "Ambos" },
}

const MEDIA_LABELS: Record<SpotifyTipo, TranslationValue> = {
  track: { pt: "Música (Spotify)", en: "Song (Spotify)", es: "Canción (Spotify)" },
  album: { pt: "Álbum (Spotify)", en: "Album (Spotify)", es: "Álbum (Spotify)" },
  playlist: { pt: "Playlist (Spotify)", en: "Playlist (Spotify)", es: "Playlist (Spotify)" },
  artist: { pt: "Artista (Spotify)", en: "Artist (Spotify)", es: "Artista (Spotify)" },
  youtube: { pt: "Vídeo (YouTube)", en: "Video (YouTube)", es: "Vídeo (YouTube)" },
}

const MEETING_PLACEHOLDERS = {
  zoom: "https://zoom.us/j/...",
  meet: "https://meet.google.com/...",
  teams: "https://teams.microsoft.com/...",
} as const

interface LinkFieldProps {
  form: ContentFieldsProps
  field: TextFieldName
  service: LinkService
  label: ReactNode
  placeholder: string
}

function LinkField({ form, field, service, label, placeholder }: LinkFieldProps) {
  const { t } = useLanguage()
  const name = SERVICE_NAMES[service]
  const hint = isOtherService(form.valores[field], service) ? (
    <Warning>
      {t({
        pt: `Este link não parece ser do ${name}. Confira antes de gerar.`,
        en: `This link does not look like a ${name} link. Check it before generating.`,
        es: `Este enlace no parece ser de ${name}. Revísalo antes de generar.`,
      })}
    </Warning>
  ) : undefined
  return (
    <TextField
      form={form}
      field={field}
      required
      label={label}
      hint={hint}
      placeholder={placeholder}
      inputMode="url"
      autoComplete="off"
      autoCapitalize="none"
      spellCheck={false}
    />
  )
}

function useReferenceHint() {
  const { t } = useLanguage()
  return t({
    pt: "Não vai no QR Code. Serve para achar no histórico.",
    en: "Not part of the QR code. Helps you find it in the history.",
    es: "No va en el código QR. Sirve para encontrarlo en el historial.",
  })
}

export function AppStoreFields({ siteUrl, ...form }: ContentFieldsProps & { siteUrl: string }) {
  const { t } = useLanguage()
  const referenceHint = useReferenceHint()
  const { appstorePlataforma } = form.valores
  const page = `${siteUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "")}/app`
  return (
    <FieldStack>
      <TextField
        form={form}
        field="appstoreNome"
        label={t({ pt: "Nome do app", en: "App name", es: "Nombre de la app" })}
        hint={referenceHint}
        placeholder={t({ pt: "Nome do aplicativo", en: "Application name", es: "Nombre de la aplicación" })}
      />
      <ChoiceField
        form={form}
        field="appstorePlataforma"
        label={t({ pt: "Plataforma", en: "Platform", es: "Plataforma" })}
        hint={
          appstorePlataforma === "ambos"
            ? t({
                pt: `O QR Code abre ${page}, que leva cada aparelho para a loja certa.`,
                en: `The QR code opens ${page}, which takes each device to the right store.`,
                es: `El código QR abre ${page}, que lleva cada dispositivo a la tienda correcta.`,
              })
            : undefined
        }
        options={APPSTORE_PLATFORMS.map((value) => ({ value, label: t(APPSTORE_LABELS[value]) }))}
      />
      {needsStore(appstorePlataforma, "ios") ? (
        <LinkField
          form={form}
          field="appstoreIosUrl"
          service="ios"
          label={t({ pt: "URL da App Store (iOS)", en: "App Store URL (iOS)", es: "URL de App Store (iOS)" })}
          placeholder="https://apps.apple.com/app/..."
        />
      ) : null}
      {needsStore(appstorePlataforma, "android") ? (
        <LinkField
          form={form}
          field="appstoreAndroidUrl"
          service="android"
          label={t({ pt: "URL da Play Store (Android)", en: "Play Store URL (Android)", es: "URL de Play Store (Android)" })}
          placeholder="https://play.google.com/store/apps/details?id=..."
        />
      ) : null}
    </FieldStack>
  )
}

export function MediaFields(form: ContentFieldsProps) {
  const { t } = useLanguage()
  const referenceHint = useReferenceHint()
  const service = mediaService(form.valores.spotifyTipo)
  const name = SERVICE_NAMES[service]
  return (
    <FieldStack>
      <ChoiceField
        form={form}
        field="spotifyTipo"
        label={t({ pt: "Tipo de conteúdo", en: "Content type", es: "Tipo de contenido" })}
        options={MEDIA_TYPES.map((value) => ({ value, label: t(MEDIA_LABELS[value]) }))}
      />
      <LinkField
        form={form}
        field="spotifyUrl"
        service={service}
        label={t({ pt: `URL do ${name}`, en: `${name} URL`, es: `URL de ${name}` })}
        placeholder={service === "youtube" ? "https://youtube.com/watch?v=..." : "https://open.spotify.com/..."}
      />
      <TextField
        form={form}
        field="spotifyTitulo"
        label={t({ pt: "Título", en: "Title", es: "Título" })}
        placeholder={t({ pt: "Nome da música, álbum ou playlist", en: "Song, album or playlist name", es: "Nombre de la canción, álbum o playlist" })}
      />
      <TextField
        form={form}
        field="spotifyArtista"
        label={t({ pt: "Artista/Canal", en: "Artist/Channel", es: "Artista/Canal" })}
        hint={referenceHint}
        placeholder={t({ pt: "Nome do artista ou canal", en: "Artist or channel name", es: "Nombre del artista o canal" })}
      />
    </FieldStack>
  )
}

export function MeetingFields(form: ContentFieldsProps) {
  const { t } = useLanguage()
  const { zoomTipo } = form.valores
  return (
    <FieldStack>
      <ChoiceField
        form={form}
        field="zoomTipo"
        label={t({ pt: "Plataforma", en: "Platform", es: "Plataforma" })}
        options={MEETING_TYPES.map((value) => ({ value, label: SERVICE_NAMES[value] }))}
      />
      <TextField
        form={form}
        field="zoomTitulo"
        label={t({ pt: "Título da reunião", en: "Meeting title", es: "Título de la reunión" })}
        placeholder={t({ pt: "Nome da reunião", en: "Meeting name", es: "Nombre de la reunión" })}
      />
      <LinkField
        form={form}
        field="zoomUrl"
        service={zoomTipo}
        label={t({ pt: "URL da reunião", en: "Meeting URL", es: "URL de la reunión" })}
        placeholder={MEETING_PLACEHOLDERS[zoomTipo]}
      />
      {zoomTipo === "zoom" ? (
        <>
          <TextField
            form={form}
            field="zoomId"
            label={t({ pt: "ID da reunião (opcional)", en: "Meeting ID (optional)", es: "ID de la reunión (opcional)" })}
            placeholder="123 456 7890"
            autoComplete="off"
          />
          <TextField
            form={form}
            field="zoomSenha"
            label={t({ pt: "Senha (opcional)", en: "Passcode (optional)", es: "Contraseña (opcional)" })}
            hint={t({
              pt: "O QR Code abre a URL; ID e senha ficam salvos só como referência.",
              en: "The QR code opens the URL; ID and passcode are kept only for reference.",
              es: "El código QR abre la URL; el ID y la contraseña se guardan solo como referencia.",
            })}
            placeholder={t({ pt: "Senha da reunião", en: "Meeting passcode", es: "Contraseña de la reunión" })}
            type="password"
            autoComplete="off"
          />
        </>
      ) : null}
    </FieldStack>
  )
}
