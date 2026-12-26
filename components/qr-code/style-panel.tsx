"use client"

import { useState, type CSSProperties } from "react"
import { ChevronRight, Frame, Image as ImageIcon, ImagePlus, Palette, RefreshCw, Settings2, Shapes, SwatchBook, type LucideIcon } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { CompactStage } from "@/components/qr-code/stage"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useMediaQuery } from "@/hooks/use-media-query"
import { useQrScene } from "@/hooks/use-qr-scene"
import type { QrStudio } from "@/hooks/use-qr-studio"
import type { TranslationValue } from "@/lib/i18n"
import { hasBackground, hasFrame, hasLogo, isDefaultAppearance } from "@/lib/qr/look"
import { cn } from "@/lib/utils"
import { BackgroundTab } from "./style/background-tab"
import { ColorsTab } from "./style/colors-tab"
import { FrameTab } from "./style/frame-tab"
import { LogoTab } from "./style/logo-tab"
import { LooksTab } from "./style/looks-tab"
import { ShapeTab } from "./style/shape-tab"

interface StylePanelProps {
  studio: QrStudio
  exemplo: string
  onReset: () => void
}

type StyleTab = "visuais" | "cores" | "formato" | "logo" | "fundo" | "moldura"

const TABS: readonly { id: StyleTab; icon: LucideIcon; label: TranslationValue }[] = [
  { id: "visuais", icon: SwatchBook, label: { pt: "Visuais", en: "Looks", es: "Estilos" } },
  { id: "cores", icon: Palette, label: { pt: "Cores", en: "Colors", es: "Colores" } },
  { id: "formato", icon: Shapes, label: { pt: "Formato", en: "Shape", es: "Forma" } },
  { id: "logo", icon: ImagePlus, label: { pt: "Logo", en: "Logo", es: "Logo" } },
  { id: "fundo", icon: ImageIcon, label: { pt: "Fundo", en: "Photo", es: "Fondo" } },
  { id: "moldura", icon: Frame, label: { pt: "Moldura", en: "Frame", es: "Marco" } },
]

const DESKTOP = "(min-width: 1024px)"

function PhonePreview({ studio }: { studio: QrStudio }) {
  const { scene, nivel, carregando } = useQrScene(studio.palco.valor, studio.visual)
  return (
    <div className="sticky top-0 z-30 -mx-5 bg-background px-5 pt-1 pb-3 sm:-mx-6 sm:px-6 lg:hidden">
      <CompactStage scene={scene} estado={studio.palco.estado} nivel={nivel} carregando={carregando} comMoldura={hasFrame(studio.visual)} />
    </div>
  )
}

export function StylePanel({ studio, exemplo, onReset }: StylePanelProps) {
  const { t } = useLanguage()
  const desktop = useMediaQuery(DESKTOP)
  const [escolha, setEscolha] = useState<boolean | null>(null)
  const [aba, setAba] = useState<StyleTab>("visuais")
  const { aparencia, enviando, mudarAparencia, visual } = studio
  const { nivel } = useQrScene(studio.palco.valor, visual)
  const aberto = escolha ?? desktop
  const emUso: Partial<Record<StyleTab, boolean>> = { logo: hasLogo(aparencia), fundo: hasBackground(aparencia), moldura: hasFrame(aparencia) }

  return (
    <section aria-labelledby="visual-titulo">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          aria-expanded={aberto}
          aria-controls="visual-opcoes"
          onClick={() => setEscolha(!aberto)}
          className="foco group flex min-h-11 min-w-0 items-center gap-2.5 rounded-xl text-left sm:gap-3"
        >
          <span className="linha-dupla flex size-10 shrink-0 items-center justify-center rounded-xl bg-background xl:hidden">
            <Settings2 aria-hidden className="size-[1.125rem]" />
          </span>
          <span className="min-w-0">
            <span id="visual-titulo" role="heading" aria-level={2} className="block text-[15px] leading-5 font-bold text-tinta sm:text-base">
              <span className="xl:hidden">{t({ pt: "Personalizar Aparência", en: "Customize design", es: "Personalizar diseño" })}</span>
              <span className="hidden text-[2rem] leading-8 tracking-[-0.02em] xl:block">{t({ pt: "APARÊNCIA.", en: "DESIGN.", es: "DISEÑO." })}</span>
            </span>
            <span className="block truncate text-xs text-muted-foreground xl:mt-1 xl:font-mono">
              {t({ pt: "Cores, logo e moldura", en: "Colors, logo and frame", es: "Colores, logo y marco" })}
            </span>
          </span>
          <ChevronRight aria-hidden className={cn("size-5 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:text-foreground", aberto && "rotate-90")} />
        </button>
        <Button type="button" variant="ghost" className="shrink-0 px-2.5 text-[13px]" onClick={onReset} disabled={isDefaultAppearance(aparencia)}>
          <RefreshCw />
          <span className="max-[359px]:sr-only">{t({ pt: "Resetar", en: "Reset", es: "Restablecer" })}</span>
        </Button>
      </div>

      <div
        className={cn(
          "grid transition-[grid-template-rows] duration-300 ease-out",
          escolha === null ? "grid-rows-[0fr] lg:grid-rows-[1fr]" : escolha ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div
          id="visual-opcoes"
          className={cn(
            "-mx-5 min-h-0 overflow-clip px-5 transition-[visibility] duration-300 sm:-mx-6 sm:px-6",
            escolha === null ? "max-lg:invisible" : !escolha && "invisible",
          )}
        >
          <div className="pt-4">
            {aberto && !desktop ? <PhonePreview studio={studio} /> : null}
            <Tabs value={aba} onValueChange={(value) => setAba(value as StyleTab)}>
              <TabsList
                aria-labelledby="visual-titulo"
                style={{ "--aba": TABS.findIndex(({ id }) => id === aba) } as CSSProperties}
                className="relative grid h-15 w-full grid-cols-6 gap-1 p-1.5"
              >
                <span
                  aria-hidden
                  className="pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 w-[calc((100%-2rem)/6)] translate-x-[calc(var(--aba)*(100%+0.25rem))] rounded-lg bg-primary transition-[translate] duration-250 ease-[cubic-bezier(0.4,0,0.2,1)]"
                />
                {TABS.map(({ id, icon: Icon, label }) => (
                  <TabsTrigger
                    key={id}
                    value={id}
                    className="relative min-w-0 flex-col gap-0.5 rounded-lg px-0 text-[11px] leading-4 max-[359px]:text-[10px] data-[state=active]:bg-transparent"
                  >
                    <Icon aria-hidden />
                    <span className="max-w-full truncate">{t(label)}</span>
                    {emUso[id] ? (
                      <span className="absolute top-1.5 right-1/2 size-1.5 translate-x-4 rounded-full bg-current">
                        <span className="sr-only">{t({ pt: "em uso", en: "in use", es: "en uso" })}</span>
                      </span>
                    ) : null}
                  </TabsTrigger>
                ))}
              </TabsList>
              <TabsContent value="visuais" className="animate-surge rounded-lg">
                <LooksTab
                  aparencia={aparencia}
                  modelos={studio.modelos}
                  exemplo={exemplo}
                  onChange={mudarAparencia}
                  onSalvar={studio.salvarModelo}
                  onAplicar={studio.aplicarModelo}
                  onApagar={studio.apagarModelo}
                />
              </TabsContent>
              <TabsContent value="cores" className="animate-surge rounded-lg">
                <ColorsTab aparencia={aparencia} onChange={mudarAparencia} />
              </TabsContent>
              <TabsContent value="formato" className="animate-surge rounded-lg">
                <ShapeTab aparencia={aparencia} nivelUsado={nivel} onChange={mudarAparencia} />
              </TabsContent>
              <TabsContent value="logo" className="animate-surge rounded-lg">
                <LogoTab
                  aparencia={aparencia}
                  enviando={enviando.logo}
                  onChange={mudarAparencia}
                  onFile={(file) => void studio.enviarImagem("logo", file)}
                  onRemove={() => studio.tirarImagem("logo")}
                />
              </TabsContent>
              <TabsContent value="fundo" className="animate-surge rounded-lg">
                <BackgroundTab
                  imagem={aparencia.imagemFundo}
                  enviando={enviando.fundo}
                  onFile={(file) => void studio.enviarImagem("fundo", file)}
                  onRemove={() => studio.tirarImagem("fundo")}
                />
              </TabsContent>
              <TabsContent value="moldura" className="animate-surge rounded-lg">
                <FrameTab aparencia={aparencia} onChange={mudarAparencia} />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </section>
  )
}
