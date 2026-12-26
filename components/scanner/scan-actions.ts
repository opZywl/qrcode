import type { TranslationValue } from "@/lib/i18n"
import { toast } from "@/hooks/use-toast"

export async function copyText(value: string, t: (value: TranslationValue) => string) {
  try {
    await navigator.clipboard.writeText(value)
    toast({
      title: t({ pt: "Copiado", en: "Copied", es: "Copiado" }),
      description: t({ pt: "Conteúdo copiado.", en: "Content copied.", es: "Contenido copiado." }),
    })
  } catch {
    toast({
      variant: "destructive",
      title: t({ pt: "Erro", en: "Error", es: "Error" }),
      description: t({ pt: "Não foi possível copiar.", en: "Could not copy.", es: "No se pudo copiar." }),
    })
  }
}

export function downloadText(value: string) {
  const url = URL.createObjectURL(new Blob([value], { type: "text/plain;charset=utf-8" }))
  const link = document.createElement("a")
  link.href = url
  link.download = `qr_result_${Date.now()}.txt`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
