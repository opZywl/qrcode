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
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface ClearHistoryDialogProps {
  aberto: boolean
  onAbertoChange: (aberto: boolean) => void
  total: number
  favoritos: number
  onConfirmar: (manterFavoritos: boolean) => void
}

export function ClearHistoryDialog({ aberto, onAbertoChange, total, favoritos, onConfirmar }: ClearHistoryDialogProps) {
  const { t } = useLanguage()
  const canKeepFavorites = favoritos > 0 && favoritos < total

  return (
    <AlertDialog open={aberto} onOpenChange={onAbertoChange}>
      <AlertDialogContent>
        <div className="space-y-2">
          <AlertDialogTitle>{t({ pt: "Limpar o histórico?", en: "Clear the history?", es: "¿Borrar el historial?" })}</AlertDialogTitle>
          <AlertDialogDescription>
            {total === 1
              ? t({
                  pt: "O único QR Code salvo será apagado deste navegador.",
                  en: "The only saved QR code will be deleted from this browser.",
                  es: "Se borrará de este navegador el único código QR guardado.",
                })
              : t({
                  pt: `Os ${total} QR Codes salvos serão apagados deste navegador.`,
                  en: `All ${total} saved QR codes will be deleted from this browser.`,
                  es: `Se borrarán de este navegador los ${total} códigos QR guardados.`,
                })}{" "}
            {favoritos === 0
              ? null
              : favoritos === total
                ? total === 1
                  ? t({ pt: "Ele é favorito.", en: "It is a favorite.", es: "Es favorito." })
                  : t({ pt: "Todos são favoritos.", en: "All of them are favorites.", es: "Todos son favoritos." })
                : favoritos === 1
                  ? t({ pt: "1 deles é favorito.", en: "1 of them is a favorite.", es: "1 de ellos es favorito." })
                  : t({
                      pt: `${favoritos} deles são favoritos.`,
                      en: `${favoritos} of them are favorites.`,
                      es: `${favoritos} de ellos son favoritos.`,
                    })}{" "}
            {t({ pt: "Não dá para desfazer.", en: "This cannot be undone.", es: "No se puede deshacer." })}
          </AlertDialogDescription>
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>{t({ pt: "Cancelar", en: "Cancel", es: "Cancelar" })}</AlertDialogCancel>
          {canKeepFavorites ? (
            <AlertDialogAction className={cn(buttonVariants({ variant: "outline" }), "h-11 sm:h-10")} onClick={() => onConfirmar(true)}>
              {t({ pt: "Manter favoritos", en: "Keep favorites", es: "Conservar favoritos" })}
            </AlertDialogAction>
          ) : null}
          <AlertDialogAction onClick={() => onConfirmar(false)}>{t({ pt: "Apagar tudo", en: "Delete all", es: "Borrar todo" })}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
