"use client"

import { Check, LoaderCircle, TriangleAlert } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { Discs } from "@/components/qr-code/discs"
import { QrSceneSvg } from "@/components/qr-code/qr-scene-svg"
import type { AppLanguage } from "@/lib/i18n"
import type { SceneCheck } from "@/lib/qr/check"
import type { QrScene } from "@/lib/qr/scene"
import type { StageState } from "@/lib/qr/studio"
import type { NivelCorrecaoErro } from "@/lib/qr/types"
import { cn } from "@/lib/utils"

interface StageProps {
  scene: QrScene | null
  estado: StageState
  nivel: NivelCorrecaoErro
  carregando: boolean
  comMoldura: boolean
}

interface FullStageProps extends StageProps {
  check: SceneCheck | "checking" | null
  vez: number
  className?: string
}

const MIN_PITCH = 4

const WORDS: Record<StageState, Record<AppLanguage, readonly [string, string]>> = {
  exemplo: { pt: ["EXEM", "PLO"], en: ["SAM", "PLE"], es: ["EJEM", "PLO"] },
  previa: { pt: ["PRÉ", "VIA"], en: ["PRE", "VIEW"], es: ["VISTA", "PREVIA"] },
  pronto: { pt: ["PRON", "TO."], en: ["REA", "DY."], es: ["LIS", "TO."] },
}

function plateWidth(scene: QrScene, side: number): number {
  const largest = Math.max(scene.width, scene.height)
  const steps = scene.nodes.some((node) => node.kind === "path" && node.crisp) ? 1 : 2
  const pitch = Math.floor((side * scene.code.module * steps) / largest) / steps
  return pitch >= MIN_PITCH ? (scene.width * pitch) / scene.code.module : (scene.width * side) / largest
}

function StageWord({ estado, className }: { estado: StageState; className?: string }) {
  const { language } = useLanguage()
  const [first, second] = WORDS[estado][language]
  return (
    <p aria-hidden className={cn("font-display", className, "leading-[0.95]")}>
      {first}
      <br />
      {second}
    </p>
  )
}

function StageData({ scene, nivel }: { scene: QrScene | null; nivel: NivelCorrecaoErro }) {
  const { t } = useLanguage()
  return (
    <p className="text-right font-mono text-xs leading-4 font-medium">
      {scene ? `${scene.width} × ${scene.height}` : ""}
      <br />
      <span title={t({ pt: "Correção de erro", en: "Error correction", es: "Corrección de errores" })}>{t({ pt: `correção ${nivel}`, en: `level ${nivel}`, es: `corrección ${nivel}` })}</span>
    </p>
  )
}

function Plate({ scene, estado, lado, comMoldura }: Pick<StageProps, "scene" | "estado" | "comMoldura"> & { lado: number }) {
  const { t } = useLanguage()
  const labels = {
    exemplo: t({ pt: "QR Code de exemplo", en: "Sample QR code", es: "Código QR de ejemplo" }),
    previa: t({ pt: "Prévia do seu QR Code", en: "Preview of your QR code", es: "Vista previa de tu código QR" }),
    pronto: t({ pt: "QR Code gerado", en: "Generated QR code", es: "Código QR generado" }),
  }
  return scene ? (
    <span className={cn("flex overflow-hidden", !comMoldura && "rounded-xl")}>
      <QrSceneSvg scene={scene} label={labels[estado]} style={{ width: plateWidth(scene, lado) }} className="h-auto max-w-full" />
    </span>
  ) : null
}

function ReadingChip({ check }: { check: FullStageProps["check"] }) {
  const { t } = useLanguage()
  const texts = {
    ok: t({ pt: "Leitura testada", en: "Reading tested", es: "Lectura probada" }),
    failed: t({ pt: "Não passou na leitura", en: "Did not pass the reading test", es: "No pasó la lectura" }),
    checking: t({ pt: "Testando a leitura", en: "Testing", es: "Probando la lectura" }),
    unavailable: t({ pt: "Teste com o celular", en: "Test it with your phone", es: "Pruébalo con el móvil" }),
  }

  return (
    <p role="status" className="flex min-h-9 items-center gap-2 rounded-xl bg-[#121212] px-3 text-xs font-semibold text-white">
      {check === "checking" ? <LoaderCircle aria-hidden className="size-3.5 animate-spin" /> : null}
      {check === "ok" ? <Check aria-hidden className="size-3.5" strokeWidth={3} /> : null}
      {check === "failed" ? <TriangleAlert aria-hidden className="size-3.5 text-[#fb7185]" /> : null}
      {check ? texts[check] : t({ pt: "O seu aparece quando você digitar", en: "Yours shows up as you type", es: "El tuyo aparece al escribir" })}
    </p>
  )
}

export function Stage({ scene, estado, nivel, check, vez, carregando, comMoldura, className }: FullStageProps) {
  return (
    <div className={cn("relative isolate flex flex-col overflow-hidden rounded-xl bg-palco p-4 text-[#18181b]", className)}>
      <Discs vez={vez} className="size-352" />
      <div className="flex items-start justify-between gap-3">
        <StageWord estado={estado} className="text-[2.2rem]" />
        <StageData scene={scene} nivel={nivel} />
      </div>
      <div className="flex min-h-72 flex-1 items-center justify-center py-5">
        <span key={vez} className={cn("flex max-w-full transition-opacity duration-300", vez > 0 && "animate-imprime", carregando && "opacity-40")}>
          <Plate scene={scene} estado={estado} lado={288} comMoldura={comMoldura} />
        </span>
      </div>
      <div className="flex items-end justify-between gap-3">
        <ReadingChip check={check} />
        <p aria-hidden lang="ja" className="text-xl leading-6 font-bold">
          符
          <br />
          号
        </p>
      </div>
    </div>
  )
}

export function CompactStage({ scene, estado, nivel, carregando, comMoldura }: StageProps) {
  return (
    <div className="relative isolate grid h-34 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 overflow-hidden rounded-xl bg-palco px-3.5 text-[#18181b]">
      <Discs className="size-200" />
      <StageWord estado={estado} className="self-start pt-3.5 text-xl" />
      <span className={cn("flex transition-opacity duration-300", carregando && "opacity-40")}>
        <Plate scene={scene} estado={estado} lado={112} comMoldura={comMoldura} />
      </span>
      <div className="self-end pb-3.5">
        <StageData scene={scene} nivel={nivel} />
      </div>
    </div>
  )
}
