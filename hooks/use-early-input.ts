import { useEffectEvent, useLayoutEffect, type RefObject } from "react"
import { fieldId } from "@/components/qr-code/content/fields"
import { CONTENT_TYPES, type TipoConteudoQR } from "@/lib/qr/types"

export interface EarlyInput {
  texto: string
  tipo: TipoConteudoQR | undefined
}

export function useEarlyInput(formRef: RefObject<HTMLFormElement | null>, onEarlyInput: (input: EarlyInput) => void) {
  const adopt = useEffectEvent(onEarlyInput)

  useLayoutEffect(() => {
    const { dataset } = document.documentElement
    const texto = document.querySelector<HTMLTextAreaElement>(`#${fieldId("inputUrl")}`)?.value ?? ""
    const marcado = document.querySelector<HTMLInputElement>('input[name="tipo"]:checked')?.value
    adopt({ texto, tipo: CONTENT_TYPES.find((tipo) => tipo === marcado) })

    const pedido = "gerar" in dataset
    delete dataset.gerar
    dataset.pronto = ""
    if (!pedido) {
      return
    }
    const frame = requestAnimationFrame(() => formRef.current?.requestSubmit())
    return () => cancelAnimationFrame(frame)
  }, [formRef])
}
