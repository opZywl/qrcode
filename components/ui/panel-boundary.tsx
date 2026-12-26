"use client"

import type { ReactNode } from "react"
import { useLanguage } from "@/components/language-provider"
import { Button } from "@/components/ui/button"
import { ErrorBoundary } from "@/components/ui/error-boundary"
import { MESSAGES } from "@/lib/messages"

interface PanelBoundaryProps {
  onClose: () => void
  children: ReactNode
}

export function PanelBoundary({ onClose, children }: PanelBoundaryProps) {
  const { t } = useLanguage()

  return (
    <ErrorBoundary
      fallback={(tentarDeNovo) => (
        <div
          role="alert"
          className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl border border-erro/50 bg-popover p-4 text-sm"
        >
          <p>{t(MESSAGES.panelCrashed)}</p>
          <Button
            type="button"
            onClick={() => {
              onClose()
              tentarDeNovo()
            }}
          >
            {t({ pt: "Fechar", en: "Close", es: "Cerrar" })}
          </Button>
        </div>
      )}
    >
      {children}
    </ErrorBoundary>
  )
}
