"use client"

import { useLanguage } from "@/components/language-provider"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import type { TranslationValue } from "@/lib/i18n"

export type ResetDialogKind = "content" | "appearance" | "all"

interface DialogResetProps {
  aberto: boolean
  onAbertoChange: (aberto: boolean) => void
  onConfirmar: () => void
  tipo: ResetDialogKind
}

const TEXTS: Record<ResetDialogKind, { title: TranslationValue; description: TranslationValue; action: TranslationValue }> = {
  content: {
    title: { pt: "Limpar os campos?", en: "Clear the fields?", es: "¿Borrar los campos?" },
    description: {
      pt: "O que você preencheu no tipo atual será apagado. O visual continua como está.",
      en: "What you filled in for the current type will be erased. The design stays as it is.",
      es: "Se borrará lo que completaste en el tipo actual. El diseño queda como está.",
    },
    action: { pt: "Limpar campos", en: "Clear fields", es: "Borrar campos" },
  },
  appearance: {
    title: { pt: "Voltar o visual ao padrão?", en: "Reset the design?", es: "¿Restablecer el diseño?" },
    description: {
      pt: "Cores, tamanho, margem, correção de erro, logo, foto de fundo e moldura voltam ao padrão. O conteúdo que você preencheu fica.",
      en: "Colors, size, margin, error correction, logo, background photo and frame go back to default. The content you filled in stays.",
      es: "Los colores, el tamaño, el margen, la corrección de errores, el logo, la foto de fondo y el marco vuelven a su estado inicial. El contenido que completaste se conserva.",
    },
    action: { pt: "Voltar ao padrão", en: "Reset design", es: "Restablecer diseño" },
  },
  all: {
    title: { pt: "Começar do zero?", en: "Start over?", es: "¿Empezar de cero?" },
    description: {
      pt: "O QR Code atual, os campos e o visual serão limpos. O histórico e os modelos salvos continuam guardados.",
      en: "The current QR code, the fields and the design will be cleared. Your history and saved templates are kept.",
      es: "Se borrarán el código QR actual, los campos y el diseño. El historial y los modelos guardados se conservan.",
    },
    action: { pt: "Limpar tudo", en: "Clear everything", es: "Borrar todo" },
  },
}

export function DialogReset({ aberto, onAbertoChange, onConfirmar, tipo }: DialogResetProps) {
  const { t } = useLanguage()
  const texts = TEXTS[tipo]

  return (
    <AlertDialog open={aberto} onOpenChange={onAbertoChange}>
      <AlertDialogContent>
        <div className="space-y-2">
          <AlertDialogTitle>{t(texts.title)}</AlertDialogTitle>
          <AlertDialogDescription>{t(texts.description)}</AlertDialogDescription>
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>{t({ pt: "Cancelar", en: "Cancel", es: "Cancelar" })}</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirmar}>{t(texts.action)}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
