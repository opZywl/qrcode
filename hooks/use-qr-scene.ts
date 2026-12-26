import { useMemo } from "react"
import { useSceneImage } from "@/hooks/use-scene-image"
import { photoVeil } from "@/lib/qr/color"
import { hasBackground, hasFrame, hasLogo, type VisualFields } from "@/lib/qr/look"
import { encodeMatrix, levelForLogo, usableLevel } from "@/lib/qr/matrix"
import { measureFrameText } from "@/lib/qr/render"
import { buildScene, type QrScene } from "@/lib/qr/scene"
import type { NivelCorrecaoErro } from "@/lib/qr/types"

export interface QrSceneState {
  scene: QrScene | null
  nivel: NivelCorrecaoErro
  carregando: boolean
  imagemFalhou: boolean
}

export function useQrScene(valor: string, visual: VisualFields): QrSceneState {
  const comLogo = hasLogo(visual)
  const comFundo = hasBackground(visual)
  const comMoldura = hasFrame(visual)
  const logo = useSceneImage(comLogo ? visual.logoDataUri : undefined)
  const fundo = useSceneImage(comFundo ? visual.imagemFundo : undefined)
  const nivel = comLogo ? levelForLogo(valor, visual.nivel) : usableLevel(valor, visual.nivel)
  const matrix = useMemo(() => encodeMatrix(valor, nivel), [nivel, valor])

  const { corCantos, corFrente, corFundo, escavarLogo, formatoCantos, formatoPontos, logoTamanhoRatio, margem, tamanho, tipoFrameSelecionado, textoFrame } = visual

  const scene = useMemo(() => {
    if (!matrix) {
      return null
    }
    return buildScene({
      matrix,
      size: tamanho,
      margin: margem,
      dark: corFrente,
      light: corFundo,
      corners: corCantos,
      dotShape: formatoPontos,
      cornerShape: formatoCantos,
      logo: logo?.status === "ready" ? { image: logo.image, ratio: logoTamanhoRatio ?? 0.2, clear: escavarLogo ?? true } : null,
      background: fundo?.status === "ready" ? { image: fundo.image, veil: photoVeil(corFrente, corFundo, fundo.image.tone) } : null,
      frame: comMoldura ? { tipo: tipoFrameSelecionado ?? "none", texto: textoFrame ?? "" } : null,
      measure: measureFrameText,
    })
  }, [comMoldura, corCantos, corFrente, corFundo, escavarLogo, formatoCantos, formatoPontos, fundo, logo, logoTamanhoRatio, margem, matrix, tamanho, textoFrame, tipoFrameSelecionado])

  return {
    scene,
    nivel,
    carregando: logo?.status === "loading" || fundo?.status === "loading",
    imagemFalhou: logo?.status === "failed" || fundo?.status === "failed",
  }
}
