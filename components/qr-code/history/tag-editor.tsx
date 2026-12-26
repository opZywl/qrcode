"use client"

import { useState } from "react"
import { useLanguage } from "@/components/language-provider"
import { Button } from "@/components/ui/button"
import { Field, hintId } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { MAX_TAG_LENGTH, MAX_TAGS, normalizeTags } from "@/lib/qr/storage"

interface TagEditorProps {
  entryId: string
  tags: string[]
  onSave: (tags: string[]) => void
  onCancel: () => void
}

export function TagEditor({ entryId, tags, onSave, onCancel }: TagEditorProps) {
  const { t } = useLanguage()
  const [draft, setDraft] = useState(tags.join(", "))
  const id = `etiquetas-${entryId}`
  const typed = Array.from(new Set(draft.split(",").map((tag) => tag.trim()).filter(Boolean)))
  const tooMany = typed.length > MAX_TAGS
  const tooLong = typed.some((tag) => tag.length > MAX_TAG_LENGTH)

  const save = () => {
    if (!tooMany && !tooLong) {
      onSave(normalizeTags(typed))
    }
  }

  const error = tooMany
    ? t({
        pt: `São ${typed.length} etiquetas. Deixe no máximo ${MAX_TAGS}.`,
        en: `There are ${typed.length} tags. Keep at most ${MAX_TAGS}.`,
        es: `Hay ${typed.length} etiquetas. Deja ${MAX_TAGS} como máximo.`,
      })
    : tooLong
      ? t({
          pt: `Cada etiqueta pode ter até ${MAX_TAG_LENGTH} caracteres.`,
          en: `Each tag can have up to ${MAX_TAG_LENGTH} characters.`,
          es: `Cada etiqueta puede tener hasta ${MAX_TAG_LENGTH} caracteres.`,
        })
      : null

  return (
    <div className="space-y-3 border-t border-border pt-3">
      <Field
        id={id}
        label={t({ pt: "Etiquetas", en: "Tags", es: "Etiquetas" })}
        hint={t({
          pt: `Separe por vírgula. Até ${MAX_TAGS} etiquetas de ${MAX_TAG_LENGTH} caracteres.`,
          en: `Separate with commas. Up to ${MAX_TAGS} tags of ${MAX_TAG_LENGTH} characters.`,
          es: `Sepáralas con comas. Hasta ${MAX_TAGS} etiquetas de ${MAX_TAG_LENGTH} caracteres.`,
        })}
        error={error}
      >
        <Input
          id={id}
          autoFocus
          autoComplete="off"
          enterKeyHint="done"
          value={draft}
          aria-describedby={hintId(id)}
          aria-invalid={!!error}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault()
              save()
            }
          }}
          placeholder={t({ pt: "Ex.: evento, cliente, casa", en: "E.g. event, client, home", es: "P. ej.: evento, cliente, casa" })}
        />
      </Field>
      <div className="flex gap-2 sm:justify-end">
        <Button type="button" className="flex-1 sm:flex-none" onClick={onCancel}>
          {t({ pt: "Cancelar", en: "Cancel", es: "Cancelar" })}
        </Button>
        <Button type="button" variant="primary" className="flex-1 sm:flex-none" disabled={!!error} onClick={save}>
          {t({ pt: "Salvar", en: "Save", es: "Guardar" })}
        </Button>
      </div>
    </div>
  )
}
