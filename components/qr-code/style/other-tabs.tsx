"use client"

import type { QrStudio } from "@/hooks/use-qr-studio"
import type { NivelCorrecaoErro } from "@/lib/qr/types"
import { BackgroundTab } from "./background-tab"
import { ColorsTab } from "./colors-tab"
import { FrameTab } from "./frame-tab"
import { LogoTab } from "./logo-tab"
import { ShapeTab } from "./shape-tab"

export type OtherStyleTab = "cores" | "formato" | "logo" | "fundo" | "moldura"

interface OtherTabsProps {
  aba: OtherStyleTab
  studio: QrStudio
  nivel: NivelCorrecaoErro
}

export function OtherTabs({ aba, studio, nivel }: OtherTabsProps) {
  const { aparencia, enviando, mudarAparencia } = studio
  switch (aba) {
    case "cores":
      return <ColorsTab aparencia={aparencia} onChange={mudarAparencia} />
    case "formato":
      return <ShapeTab aparencia={aparencia} nivelUsado={nivel} onChange={mudarAparencia} />
    case "logo":
      return (
        <LogoTab
          aparencia={aparencia}
          enviando={enviando.logo}
          onChange={mudarAparencia}
          onFile={(file) => void studio.enviarImagem("logo", file)}
          onRemove={() => studio.tirarImagem("logo")}
        />
      )
    case "fundo":
      return (
        <BackgroundTab
          imagem={aparencia.imagemFundo}
          enviando={enviando.fundo}
          onFile={(file) => void studio.enviarImagem("fundo", file)}
          onRemove={() => studio.tirarImagem("fundo")}
        />
      )
    case "moldura":
      return <FrameTab aparencia={aparencia} onChange={mudarAparencia} />
  }
}
