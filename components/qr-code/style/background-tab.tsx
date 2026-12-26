"use client"

import { useLanguage } from "@/components/language-provider"
import { ImagePicker } from "./image-picker"

interface BackgroundTabProps {
  imagem: string
  enviando: boolean
  onFile: (file: File) => void
  onRemove: () => void
}

export function BackgroundTab({ imagem, enviando, onFile, onRemove }: BackgroundTabProps) {
  const { t } = useLanguage()
  return (
    <ImagePicker
      id="visual-fundo-arquivo"
      image={imagem}
      busy={enviando}
      fit="cover"
      chooseLabel={t({ pt: "Escolher a foto de fundo", en: "Choose a background photo", es: "Elegir la foto de fondo" })}
      changeLabel={t({ pt: "Trocar a foto", en: "Change the photo", es: "Cambiar la foto" })}
      removeLabel={t({ pt: "Tirar a foto de fundo", en: "Remove the background photo", es: "Quitar la foto de fondo" })}
      hint={t({
        pt: "A foto clareia sozinha até o código dar para ler. Até 10 MB.",
        en: "The photo is lightened until the code can be read. Up to 10 MB.",
        es: "La foto se aclara sola hasta que el código se pueda leer. Hasta 10 MB.",
      })}
      onFile={onFile}
      onRemove={onRemove}
    />
  )
}
