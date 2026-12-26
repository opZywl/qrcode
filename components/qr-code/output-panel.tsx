"use client"

import { useEffect, useRef, useState, type MouseEvent } from "react"
import { Check, ChevronDown, ClipboardCopy, Download, Eye, EyeOff, History, QrCode, RotateCcw, Share2 } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { Stage } from "@/components/qr-code/stage"
import { Button } from "@/components/ui/button"
import { Notice } from "@/components/ui/notice"
import { useQrExport } from "@/hooks/use-qr-export"
import { useQrScene } from "@/hooks/use-qr-scene"
import type { QrStudio } from "@/hooks/use-qr-studio"
import { useSceneCheck } from "@/hooks/use-scene-check"
import { toast } from "@/hooks/use-toast"
import { MESSAGES } from "@/lib/messages"
import { hideWifiPassword } from "@/lib/qr/history-search"
import { hasBackground, hasFrame, isDefaultAppearance } from "@/lib/qr/look"
import { cn } from "@/lib/utils"

interface OutputPanelProps {
  studio: QrStudio
  formId: string
  onComecarDeNovo: () => void
}

function ReadingFailure({ comFoto }: { comFoto: boolean }) {
  const { t } = useLanguage()
  return (
    <Notice role="alert" variant="warning">
      <p className="font-medium">
        {t({ pt: "Este código não passou no teste de leitura.", en: "This code did not pass the reading test.", es: "Este código no pasó la prueba de lectura." })}
      </p>
      <p className="text-xs text-muted-foreground">
        {comFoto
          ? t({
              pt: "Troque a foto de fundo por uma mais lisa, diminua o logo ou use cores com mais contraste.",
              en: "Choose a plainer background photo, make the logo smaller or use colors with more contrast.",
              es: "Elige una foto de fondo más lisa, reduce el logo o usa colores con más contraste.",
            })
          : t({
              pt: "Diminua o logo, aumente a margem ou use cores com mais contraste.",
              en: "Make the logo smaller, add margin or use colors with more contrast.",
              es: "Reduce el logo, aumenta el margen o usa colores con más contraste.",
            })}
      </p>
    </Notice>
  )
}

function EncodedContent({ valor, onComecarDeNovo }: { valor: string; onComecarDeNovo: () => void }) {
  const { t } = useLanguage()
  const [aberto, setAberto] = useState(false)
  const [senhaVisivel, setSenhaVisivel] = useState(false)
  const hidden = hideWifiPassword(valor)
  const temSenha = hidden !== valor

  return (
    <div>
      <div className="-mx-2 flex items-center justify-between">
        <Button type="button" variant="ghost" className="px-2 text-xs" aria-expanded={aberto} onClick={() => setAberto((current) => !current)}>
          <ChevronDown className={cn("transition-transform duration-200", !aberto && "-rotate-90")} />
          {t({ pt: "Ver o conteúdo", en: "See the content", es: "Ver el contenido" })}
        </Button>
        <Button type="button" variant="ghost" className="px-2 text-xs" onClick={onComecarDeNovo}>
          <RotateCcw />
          {t({ pt: "Começar de novo", en: "Start over", es: "Empezar de nuevo" })}
        </Button>
      </div>
      {aberto ? (
        <div className="animate-surge space-y-1">
          <p className="max-h-40 overflow-y-auto rounded-xl border border-border bg-surface px-3.5 py-2.5 font-mono text-[13px] break-all whitespace-pre-wrap scrollbar-thin">
            {temSenha && !senhaVisivel ? hidden : valor}
          </p>
          {temSenha ? (
            <Button type="button" variant="ghost" className="gap-1.5 px-2 text-xs" onClick={() => setSenhaVisivel((current) => !current)}>
              {senhaVisivel ? <EyeOff /> : <Eye />}
              {senhaVisivel ? t({ pt: "Esconder senha", en: "Hide password", es: "Ocultar contraseña" }) : t({ pt: "Mostrar senha", en: "Show password", es: "Mostrar contraseña" })}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function GroupMessage({ mensagem }: { mensagem: string }) {
  const { t } = useLanguage()

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(mensagem)
      toast({ title: t({ pt: "Mensagem copiada", en: "Message copied", es: "Mensaje copiado" }) })
    } catch {
      toast({ variant: "destructive", title: t(MESSAGES.error), description: t({ pt: "Não foi possível copiar.", en: "Could not copy.", es: "No se pudo copiar." }) })
    }
  }

  return (
    <div className="space-y-2 rounded-xl border border-border bg-surface p-3.5">
      <p className="text-sm font-semibold">{t({ pt: "Mensagem de boas-vindas", en: "Welcome message", es: "Mensaje de bienvenida" })}</p>
      <p className="text-sm wrap-break-word whitespace-pre-wrap text-muted-foreground">{mensagem}</p>
      <Button type="button" className="w-full" onClick={() => void copiar()}>
        <ClipboardCopy />
        {t({ pt: "Copiar mensagem", en: "Copy message", es: "Copiar mensaje" })}
      </Button>
    </div>
  )
}

export function OutputPanel({ studio, formId, onComecarDeNovo }: OutputPanelProps) {
  const { t } = useLanguage()
  const [copiado, setCopiado] = useState(false)
  const timer = useRef<number>(undefined)
  const { aparencia, conteudo, gerado, palco, podeGerar, tipo, visual } = studio
  const { estado, valor } = palco
  const { scene, nivel, carregando, imagemFalhou } = useQrScene(valor, visual)
  const testar = estado !== "exemplo" || !isDefaultAppearance(aparencia)
  const check = useSceneCheck(scene, valor, testar && !carregando)
  const { baixar, copiar, compartilhar } = useQrExport(scene, valor, gerado?.tipo ?? tipo)
  const pronto = estado === "pronto"
  const travado = !scene || carregando
  const mensagem = conteudo.whatsappGroupMensagem.trim()

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const copiarImagem = async () => {
    if (await copiar()) {
      setCopiado(true)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopiado(false), 2500)
    }
  }

  const guardarTroca = (event: MouseEvent<HTMLButtonElement>) => {
    const painel = event.currentTarget.parentElement
    studio.trocarAnotacoes()
    painel?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true })
  }

  return (
    <section aria-labelledby="codigo-titulo" className="flex flex-col gap-3 xl:h-full">
      <h2 id="codigo-titulo" className="sr-only">
        {t({ pt: "Seu QR Code", en: "Your QR code", es: "Tu código QR" })}
      </h2>

      <Stage
        scene={scene}
        estado={estado}
        nivel={nivel}
        check={testar ? check : null}
        vez={pronto ? (gerado?.vez ?? 0) : 0}
        carregando={carregando}
        comMoldura={hasFrame(visual)}
        className="xl:flex-1"
      />

      {testar && check === "failed" ? <ReadingFailure comFoto={hasBackground(visual)} /> : null}
      {imagemFalhou ? (
        <Notice role="alert" variant="error">
          {t({
            pt: "Uma das imagens não abriu. Escolha de novo em Personalizar Aparência.",
            en: "One of the images did not open. Choose it again in Customize design.",
            es: "Una de las imágenes no se abrió. Elígela de nuevo en Personalizar diseño.",
          })}
        </Notice>
      ) : null}
      {scene?.enlarged ? (
        <p className="text-xs leading-relaxed text-muted-foreground">
          {t({
            pt: `Aumentado para ${scene.width} px: menor que isso, os pontos não seriam lidos.`,
            en: `Enlarged to ${scene.width} px: any smaller and the dots could not be read.`,
            es: `Ampliado a ${scene.width} px: más pequeño, los puntos no se leerían.`,
          })}
        </p>
      ) : null}

      {pronto ? (
        <div className="animate-surge space-y-2">
          <div className="flex gap-2">
            <Button type="button" variant="primary" size="lg" className="flex-1 px-3" onClick={(event) => event.detail < 2 && void baixar("png")} disabled={travado}>
              <Download />
              {t({ pt: "Baixar PNG", en: "Download PNG", es: "Descargar PNG" })}
            </Button>
            <Button
              type="button"
              size="lg"
              title={t({ pt: "Para imprimir em qualquer tamanho", en: "For printing at any size", es: "Para imprimir en cualquier tamaño" })}
              aria-label={t({ pt: "Baixar SVG", en: "Download SVG", es: "Descargar SVG" })}
              onClick={(event) => event.detail < 2 && void baixar("svg")}
              disabled={travado}
            >
              SVG
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" className="h-11 rounded-xl px-2" onClick={() => void copiarImagem()} disabled={travado}>
              {copiado ? <Check /> : <ClipboardCopy />}
              {copiado ? t({ pt: "Copiado!", en: "Copied!", es: "¡Copiado!" }) : t({ pt: "Copiar", en: "Copy", es: "Copiar" })}
            </Button>
            <Button type="button" className="h-11 rounded-xl px-2" onClick={() => void compartilhar()} disabled={travado}>
              <Share2 />
              {t({ pt: "Compartilhar", en: "Share", es: "Compartir" })}
            </Button>
          </div>
          {studio.anotacaoTrocada ? (
            <Button type="button" className="h-11 w-full rounded-xl" onClick={guardarTroca}>
              <History />
              {t({ pt: "Atualizar no histórico", en: "Update in history", es: "Actualizar en el historial" })}
            </Button>
          ) : null}
          {gerado?.tipo === "whatsappGroup" && mensagem ? <GroupMessage mensagem={mensagem} /> : null}
          <EncodedContent key={valor} valor={valor} onComecarDeNovo={onComecarDeNovo} />
        </div>
      ) : (
        <Button type="submit" form={formId} variant={podeGerar ? "primary" : "outline"} size="lg" className="w-full">
          <QrCode />
          {t({ pt: "Gerar QR Code", en: "Generate QR code", es: "Generar código QR" })}
        </Button>
      )}
    </section>
  )
}
