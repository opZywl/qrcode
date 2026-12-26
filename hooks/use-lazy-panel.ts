import { useCallback, useState } from "react"
import { useLanguage } from "@/components/language-provider"
import { toast } from "@/hooks/use-toast"
import { MESSAGES } from "@/lib/messages"

let lastRequest = 0

export function useLazyPanel<T>(load: () => Promise<T>) {
  const { t } = useLanguage()
  const [Panel, setPanel] = useState<T | null>(null)
  const [aberto, setAberto] = useState(false)

  const preparar = useCallback(() => {
    load().catch(() => undefined)
  }, [load])

  const abrir = useCallback(async () => {
    const request = ++lastRequest
    try {
      const loaded = await load()
      setPanel(() => loaded)
      if (request === lastRequest) {
        setAberto(true)
      }
    } catch {
      if (request === lastRequest) {
        toast({ variant: "destructive", title: t(MESSAGES.panelFailedTitle), description: t(MESSAGES.panelFailed) })
      }
    }
  }, [load, t])

  return { Panel, aberto, setAberto, abrir, preparar }
}
