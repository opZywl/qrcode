"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Eraser, History, LayoutGrid, QrCode, ScanLine, type LucideIcon } from "lucide-react"
import type { ResetDialogKind } from "@/components/dialog/dialog-reset"
import type { ScannerTab } from "@/components/dialog/dialog-scanner"
import { useLanguage } from "@/components/language-provider"
import { ContentForm, otherFieldsPart } from "@/components/qr-code/content-form"
import { GeneratorHeader } from "@/components/qr-code/generator-header"
import { NightCells } from "@/components/qr-code/night-cells"
import { OutputPanel } from "@/components/qr-code/output-panel"
import { StylePanel, styleTabsPart } from "@/components/qr-code/style-panel"
import { TypeSelector } from "@/components/qr-code/type-selector"
import { Button } from "@/components/ui/button"
import { languageMenuPart } from "@/components/ui/language-selector"
import { PanelBoundary } from "@/components/ui/panel-boundary"
import { toasterPart } from "@/components/ui/toaster"
import { useEarlyInput } from "@/hooks/use-early-input"
import { useIdleParts } from "@/hooks/use-idle-parts"
import "@/hooks/use-install-prompt"
import { useLaunch } from "@/hooks/use-launch"
import { useLazyPanel } from "@/hooks/use-lazy-panel"
import { useOfflineCopy } from "@/hooks/use-offline-copy"
import { useQrStudio } from "@/hooks/use-qr-studio"
import { CONTENT_TYPE_META } from "@/lib/qr/labels"
import { hasAnyContent } from "@/lib/qr/payload"
import { tileFor } from "@/lib/qr/studio"
import type { TipoConteudoQR } from "@/lib/qr/types"
import { AUTHOR_NAME, LINKS } from "@/lib/site"
import { cn } from "@/lib/utils"

const FORM_ID = "gerador"
const SINGLE_COLUMN = "(max-width: 1023px)"
const ESSENTIAL_PARTS = [toasterPart]
const IDLE_PARTS = [...ESSENTIAL_PARTS, otherFieldsPart, styleTabsPart, languageMenuPart]

const loadScanner = () => import("@/components/dialog/dialog-scanner").then((module) => module.DialogScanner)
const loadHistory = () => import("@/components/qr-code/history-panel").then((module) => module.HistoryPanel)
const loadSettings = () => import("@/components/dialog/dialog-settings").then((module) => module.DialogSettings)
const loadAbout = () => import("@/components/dialog/dialog-about").then((module) => module.DialogAbout)
const loadReset = () => import("@/components/dialog/dialog-reset").then((module) => module.DialogReset)

interface ActionButtonProps {
  icon: LucideIcon
  label: string
  onOpen: () => void
  onPrepare: () => void
}

function ActionButton({ icon: Icon, label, onOpen, onPrepare }: ActionButtonProps) {
  return (
    <Button
      type="button"
      className="h-11 min-w-0 rounded-xl bg-background px-1 text-[13px] max-[359px]:gap-1.5 max-[359px]:text-xs"
      onClick={onOpen}
      onPointerEnter={onPrepare}
      onFocus={onPrepare}
    >
      <Icon />
      <span className="truncate">{label}</span>
    </Button>
  )
}

export function QrGenerator({ siteUrl }: { siteUrl: string }) {
  const { t, localeTag } = useLanguage()
  const history = useLazyPanel(loadHistory)
  const studio = useQrStudio(siteUrl, history.aberto)
  useIdleParts(IDLE_PARTS, ESSENTIAL_PARTS)
  const scanner = useLazyPanel(loadScanner)
  const settings = useLazyPanel(loadSettings)
  const about = useLazyPanel(loadAbout)
  const reset = useLazyPanel(loadReset)
  const [aba, setAba] = useState<ScannerTab>("camera")
  const [imagensRecebidas, setImagensRecebidas] = useState<File[]>([])
  const [tipoReset, setTipoReset] = useState<ResetDialogKind>("content")
  const formRef = useRef<HTMLFormElement>(null)
  const outputRef = useRef<HTMLDivElement>(null)
  const { conteudo, gerado, tipo } = studio
  const vez = gerado?.vez
  const chamarGerar = studio.podeGerar && studio.palco.estado !== "pronto"
  useEarlyInput(formRef, studio.adotarDigitado)

  useEffect(() => {
    if (!vez) {
      return
    }
    if (document.activeElement === document.body) {
      outputRef.current?.querySelector<HTMLElement>("button:not(:disabled)")?.focus({ preventScroll: true })
    }
    if (window.matchMedia(SINGLE_COLUMN).matches) {
      outputRef.current?.scrollIntoView({ block: "start" })
    }
  }, [vez])

  const mostrarCampos = useCallback(() => {
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ block: "nearest" }))
  }, [])

  const escolherTipo = (next: TipoConteudoQR) => {
    studio.mudarTipo(next)
    mostrarCampos()
  }

  const usarLeitura = (texto: string) => {
    studio.usarTexto(texto)
    mostrarCampos()
  }

  useOfflineCopy(studio.historico.length > 0 || scanner.Panel !== null)
  useLaunch({
    onTipo: studio.abrirTipo,
    onTexto: usarLeitura,
    onLeitor: (imagens) => {
      if (imagens.length > 0) {
        setAba("image")
        setImagensRecebidas(imagens)
      }
      void scanner.abrir()
    },
  })

  const mudarLeitor = (aberto: boolean) => {
    scanner.setAberto(aberto)
    if (!aberto) {
      setImagensRecebidas([])
    }
  }

  const pedirReset = (kind: ResetDialogKind) => {
    setTipoReset(kind)
    void reset.abrir()
  }

  const confirmarReset = () => {
    if (tipoReset === "content") {
      studio.limparConteudo()
    } else if (tipoReset === "appearance") {
      studio.voltarAparencia()
    } else {
      studio.comecarDeNovo()
    }
  }

  const generatedNotice = t({ pt: "QR Code gerado", en: "QR code generated", es: "Código QR generado" })
  const clearButton = (className: string) =>
    tipo !== "url" && hasAnyContent(tipo, conteudo) ? (
      <Button type="button" variant="ghost" className={cn("gap-1.5 px-2.5 text-xs", className)} onClick={() => pedirReset("content")} onPointerEnter={reset.preparar}>
        <Eraser />
        {t({ pt: "Limpar", en: "Clear", es: "Limpiar" })}
      </Button>
    ) : null

  return (
    <div className="relative isolate flex min-h-dvh flex-col items-center sm:justify-center sm:p-6">
      <NightCells />

      <div className="flex w-full flex-1 flex-col max-sm:px-5 sm:max-w-xl sm:flex-none lg:max-w-5xl xl:max-w-[75rem]">
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_22.5rem] lg:grid-rows-[auto_1fr] lg:gap-x-8 xl:min-h-[43rem] xl:grid-cols-[22.5rem_minmax(0,1fr)_24rem] xl:grid-rows-1 xl:gap-x-3">
          <div className="space-y-4 pt-[max(1rem,env(safe-area-inset-top))] sm:pt-0 xl:moldura xl:sticky xl:top-6 xl:self-start xl:p-4">
            <GeneratorHeader onAbout={() => void about.abrir()} onPrepareAbout={about.preparar} />
            <div className="grid grid-cols-3 gap-2">
              <ActionButton icon={ScanLine} label={t({ pt: "Escanear", en: "Scan", es: "Escanear" })} onOpen={() => void scanner.abrir()} onPrepare={scanner.preparar} />
              <ActionButton icon={LayoutGrid} label={t({ pt: "Tipos", en: "Types", es: "Tipos" })} onOpen={() => void settings.abrir()} onPrepare={settings.preparar} />
              <ActionButton icon={History} label={t({ pt: "Histórico", en: "History", es: "Historial" })} onOpen={() => void history.abrir()} onPrepare={history.preparar} />
            </div>
            <TypeSelector ativo={tileFor(tipo, studio.tiposVisiveis)} visiveis={studio.tiposVisiveis} onChange={escolherTipo} />
          </div>

          <div className="flex min-w-0 flex-col pt-5 xl:gap-3 xl:pt-0">
            <form
              ref={formRef}
              id={FORM_ID}
              noValidate
              className="scroll-my-24 lg:scroll-my-4 xl:moldura xl:p-5"
              onSubmit={(event) => {
                event.preventDefault()
                studio.gerar()
              }}
              onBlur={(event) => {
                if (event.target !== document.activeElement) {
                  studio.guardarAnotacoes()
                }
              }}
            >
              <div className="mb-5 hidden min-h-12 items-start justify-between gap-3 xl:flex">
                <div className="min-w-0">
                  <h2 className="truncate text-[2rem] leading-8 font-bold tracking-[-0.02em] text-tinta">{`${t(CONTENT_TYPE_META[tipo].short).toLocaleUpperCase(localeTag)}.`}</h2>
                  <p className="mt-1 truncate font-mono text-xs text-muted-foreground">{t(CONTENT_TYPE_META[tipo].description)}</p>
                </div>
                {clearButton("-mt-1 -mr-2 shrink-0")}
              </div>
              <div key={tipo === "whatsappGroup" ? "whatsapp" : tipo} className="animate-surge">
                <ContentForm
                  tipo={tipo}
                  valores={conteudo}
                  erro={studio.erro}
                  siteUrl={siteUrl}
                  onChange={studio.mudarConteudo}
                  onTipoChange={studio.mudarTipo}
                />
              </div>
              <div className={cn("flex items-center justify-end xl:hidden", tipo === "url" ? "h-6" : "h-10")}>{clearButton("")}</div>
            </form>

            <div className="border-t border-border pt-4 pb-4 lg:pb-0 xl:moldura xl:flex-1 xl:p-5">
              <StylePanel studio={studio} exemplo={siteUrl} onReset={() => pedirReset("appearance")} />
            </div>

            <div
              className={cn(
                "-mx-5 mt-auto px-5 pt-1 pb-5 sm:-mx-6 sm:px-6 lg:hidden",
                chamarGerar && "sticky bottom-0 z-30 border-t border-border bg-background pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]",
              )}
            >
              <Button type="submit" form={FORM_ID} variant={chamarGerar ? "primary" : "outline"} size="lg" className="w-full">
                <QrCode />
                {t({ pt: "Gerar QR Code", en: "Generate QR code", es: "Generar código QR" })}
              </Button>
            </div>
          </div>

          <div ref={outputRef} className={cn("scroll-mt-4 pt-4 pb-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:block lg:py-0 xl:col-start-3 xl:row-span-1", !gerado && "hidden")}>
            <div className="lg:sticky lg:top-6 xl:h-[clamp(34rem,calc(100dvh-3rem),43.875rem)]">
              <OutputPanel studio={studio} formId={FORM_ID} onComecarDeNovo={() => pedirReset("all")} />
            </div>
          </div>
        </div>
        <p role="status" className="sr-only">
          {vez ? `${generatedNotice}${vez % 2 ? "" : "\u00a0"}` : ""}
        </p>

        <footer className="mt-auto border-t border-border py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:border-t-0 sm:pt-6 sm:pb-0">
          <p className="text-center font-mono text-xs text-muted-foreground">
            {t({ pt: "Feito por", en: "Made by", es: "Hecho por" })}{" "}
            <a
              href={LINKS.portfolio}
              target="_blank"
              rel="noopener noreferrer"
              className="foco relative rounded-xs border-b border-border pb-0.5 text-foreground transition-colors after:absolute after:-inset-x-2 after:-inset-y-3 hover:border-foreground hover:text-tinta"
            >
              {AUTHOR_NAME}
            </a>
          </p>
        </footer>
      </div>

      {scanner.Panel ? (
        <PanelBoundary onClose={() => mudarLeitor(false)}>
          <scanner.Panel
            aberto={scanner.aberto}
            onAbertoChange={mudarLeitor}
            aba={aba}
            onAbaChange={setAba}
            onUsarConteudo={usarLeitura}
            imagens={imagensRecebidas}
          />
        </PanelBoundary>
      ) : null}
      {history.Panel ? (
        <PanelBoundary onClose={() => history.setAberto(false)}>
          <history.Panel
            aberto={history.aberto}
            onAbertoChange={history.setAberto}
            historico={studio.historico}
            onLoadFromHistory={studio.usarDoHistorico}
            onClearHistory={studio.limparHistorico}
            onToggleFavorite={studio.alternarFavorito}
            onUpdateTags={studio.salvarEtiquetas}
            onRemoveFromHistory={studio.apagarDoHistorico}
          />
        </PanelBoundary>
      ) : null}
      {settings.Panel ? (
        <PanelBoundary onClose={() => settings.setAberto(false)}>
          <settings.Panel
            aberto={settings.aberto}
            onAbertoChange={settings.setAberto}
            tiposVisiveis={studio.tiposVisiveis}
            onTiposVisiveisChange={studio.mudarTiposVisiveis}
          />
        </PanelBoundary>
      ) : null}
      {about.Panel ? (
        <PanelBoundary onClose={() => about.setAberto(false)}>
          <about.Panel aberto={about.aberto} onAbertoChange={about.setAberto} />
        </PanelBoundary>
      ) : null}
      {reset.Panel ? (
        <PanelBoundary onClose={() => reset.setAberto(false)}>
          <reset.Panel aberto={reset.aberto} onAbertoChange={reset.setAberto} onConfirmar={confirmarReset} tipo={tipoReset} />
        </PanelBoundary>
      ) : null}
    </div>
  )
}
