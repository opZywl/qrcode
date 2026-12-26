"use client"

import { useLanguage } from "@/components/language-provider"
import { Toast, ToastAction, ToastClose, ToastDescription, ToastProvider, ToastTitle, ToastViewport } from "@/components/ui/toast"
import { useToast } from "@/hooks/use-toast"

export function ToasterView() {
  const { toasts } = useToast()
  const { t } = useLanguage()
  const closeLabel = t({ pt: "Fechar aviso", en: "Close notice", es: "Cerrar aviso" })

  return (
    <ToastProvider duration={5000} label={t({ pt: "Aviso", en: "Notice", es: "Aviso" })}>
      {toasts.map(({ id, title, description, action, ...props }) => (
        <Toast key={id} {...props}>
          <div className="grid min-w-0 gap-0.5">
            {title ? <ToastTitle>{title}</ToastTitle> : null}
            {description ? <ToastDescription>{description}</ToastDescription> : null}
          </div>
          {action ? (
            <ToastAction altText={action.label} onClick={action.onClick}>
              {action.label}
            </ToastAction>
          ) : null}
          <ToastClose aria-label={closeLabel} />
        </Toast>
      ))}
      <ToastViewport />
    </ToastProvider>
  )
}
