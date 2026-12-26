import { useEffect, useEffectEvent } from "react"
import { runsAsApp } from "@/hooks/use-install-prompt"
import { readLaunch, withoutLaunch } from "@/lib/qr/launch"
import type { TipoConteudoQR } from "@/lib/qr/types"
import { takeShared } from "@/lib/shared-item"

interface LaunchActions {
  onTipo: (tipo: TipoConteudoQR) => void
  onLeitor: (imagens: File[]) => void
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
    const itens = recebido ? await takeShared().catch(() => []) : []
    if (!runsAsApp()) {
      return
    }
    if (typeof itens === "string") {
      onTexto(itens)
    } else if (leitor) {
      onLeitor(itens)
    }
  })

  useEffect(() => {
    void start()
  }, [])
}
