import { useEffect, useEffectEvent } from "react"
import { runsAsApp } from "@/hooks/use-install-prompt"
import { readLaunch, withoutLaunch } from "@/lib/qr/launch"
import type { TipoConteudoQR } from "@/lib/qr/types"
import { takeShared } from "@/lib/shared-item"

interface LaunchActions {
  onTipo: (tipo: TipoConteudoQR) => void
  onLeitor: (imagem: File | null) => void
  onTexto: (texto: string) => void
}

export function useLaunch({ onTipo, onLeitor, onTexto }: LaunchActions) {
  const start = useEffectEvent(async () => {
    const { tipo, leitor, recebido } = readLaunch(window.location.search)
    if (!tipo && !leitor && !recebido) {
      return
    }
    window.history.replaceState(null, "", withoutLaunch(window.location.href))
    if (tipo) {
      onTipo(tipo)
    }
    const item = recebido ? await takeShared().catch(() => null) : null
    if (!runsAsApp()) {
      return
    }
    if (typeof item === "string") {
      onTexto(item)
    } else if (leitor) {
      onLeitor(item)
    }
  })

  useEffect(() => {
    void start()
  }, [])
}
