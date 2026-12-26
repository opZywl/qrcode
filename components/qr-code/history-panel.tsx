"use client"

import { useMemo, useState } from "react"
import { History, Search, SearchX, Star, Trash2, Undo2 } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { ClearHistoryDialog } from "@/components/qr-code/history/clear-history-dialog"
import { HistoryItem } from "@/components/qr-code/history/history-item"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { MESSAGES } from "@/lib/messages"
import { filterHistory, listTags } from "@/lib/qr/history-search"
import { CONTENT_TYPE_META } from "@/lib/qr/labels"
import type { EntradaQRCode } from "@/lib/qr/types"
import { cn } from "@/lib/utils"

interface HistoryPanelProps {
  aberto: boolean
  onAbertoChange: (aberto: boolean) => void
  historico: readonly EntradaQRCode[]
  onLoadFromHistory: (entry: EntradaQRCode) => void
  onClearHistory: (manterFavoritos: boolean) => void
  onToggleFavorite: (id: string) => void
  onUpdateTags: (id: string, tags: string[]) => void
  onRemoveFromHistory: (id: string) => (() => void) | null
}

const ALL_TAGS = "todas"
const TAG_PREFIX = "etiqueta:"

export function HistoryPanel({
  aberto,
  onAbertoChange,
  historico,
  onLoadFromHistory,
  onClearHistory,
  onToggleFavorite,
  onUpdateTags,
  onRemoveFromHistory,
}: HistoryPanelProps) {
  const { t, localeTag } = useLanguage()
  const [busca, setBusca] = useState("")
  const [soFavoritos, setSoFavoritos] = useState(false)
  const [etiquetaEscolhida, setEtiquetaEscolhida] = useState<string | null>(null)
  const [limpeza, setLimpeza] = useState({ aberta: false, total: 0, favoritos: 0 })
  const [desfazer, setDesfazer] = useState<{ voltar: () => void; vez: number } | null>(null)

  const etiquetas = useMemo(() => listTags(historico, localeTag), [historico, localeTag])
  const etiqueta = etiquetaEscolhida !== null && etiquetas.includes(etiquetaEscolhida) ? etiquetaEscolhida : null
  const itens = useMemo(
    () => filterHistory(historico, { busca, soFavoritos, etiqueta }, (tipo) => t(CONTENT_TYPE_META[tipo].name)),
    [busca, etiqueta, historico, soFavoritos, t],
  )
  const filtrando = !!busca.trim() || soFavoritos || etiqueta !== null

  const mudarAberto = (proximo: boolean) => {
    if (!proximo) {
      setDesfazer(null)
    }
    onAbertoChange(proximo)
  }

  const apagar = (id: string) => {
    const voltar = onRemoveFromHistory(id)
    setDesfazer((current) => (voltar ? { voltar, vez: (current?.vez ?? 0) + 1 } : null))
  }

  const limparFiltros = () => {
    setBusca("")
    setSoFavoritos(false)
    setEtiquetaEscolhida(null)
  }

  return (
    <Dialog open={aberto} onOpenChange={mudarAberto}>
      <DialogContent
        className="sm:max-w-2xl"
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          if (event.currentTarget instanceof HTMLElement) {
            event.currentTarget.focus()
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>
            {t({ pt: "HISTÓRICO.", en: "HISTORY.", es: "HISTORIAL." })}
            {historico.length > 0 ? <Badge>{historico.length}</Badge> : null}
          </DialogTitle>
          <DialogDescription>
            {t({
              pt: "Os QR Codes que você gerou, salvos só neste navegador.",
              en: "The QR codes you generated, saved only in this browser.",
              es: "Los códigos QR que generaste, guardados solo en este navegador.",
            })}
          </DialogDescription>
        </DialogHeader>

        {historico.length > 0 ? (
          <div className="shrink-0 space-y-2 border-b border-border px-5 pt-1 pb-4 sm:px-6">
            <div className="relative">
              <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                autoComplete="off"
                enterKeyHint="search"
                value={busca}
                onChange={(event) => setBusca(event.target.value)}
                placeholder={t({ pt: "Buscar texto ou etiqueta", en: "Search text or tag", es: "Buscar texto o etiqueta" })}
                aria-label={t({ pt: "Buscar no histórico", en: "Search history", es: "Buscar en el historial" })}
                className="pl-9"
              />
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant={soFavoritos ? "primary" : "outline"}
                aria-pressed={soFavoritos}
                onClick={() => setSoFavoritos((current) => !current)}
                className="h-11 rounded-xl px-3.5 sm:h-10"
              >
                <Star className={cn(soFavoritos && "fill-current")} />
                {t({ pt: "Favoritos", en: "Favorites", es: "Favoritos" })}
              </Button>
              {etiquetas.length > 0 ? (
                <Select
                  value={etiqueta === null ? ALL_TAGS : `${TAG_PREFIX}${etiqueta}`}
                  onValueChange={(value) => setEtiquetaEscolhida(value === ALL_TAGS ? null : value.slice(TAG_PREFIX.length))}
                >
                  <SelectTrigger
                    className="min-w-0 flex-1 sm:max-w-60"
                    aria-label={t({ pt: "Filtrar por etiqueta", en: "Filter by tag", es: "Filtrar por etiqueta" })}
                  >
                    <SelectValue>{etiqueta ?? t({ pt: "Todas as etiquetas", en: "All tags", es: "Todas las etiquetas" })}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_TAGS}>{t({ pt: "Todas as etiquetas", en: "All tags", es: "Todas las etiquetas" })}</SelectItem>
                    {etiquetas.map((tag) => (
                      <SelectItem key={tag} value={`${TAG_PREFIX}${tag}`}>
                        {tag}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : null}
            </div>
            <p role="status" className={cn("text-xs text-muted-foreground", !filtrando && "sr-only")}>
              {filtrando
                ? t({
                    pt: `Mostrando ${itens.length} de ${historico.length}`,
                    en: `Showing ${itens.length} of ${historico.length}`,
                    es: `Mostrando ${itens.length} de ${historico.length}`,
                  })
                : null}
            </p>
          </div>
        ) : null}

        <DialogBody className="py-4">
          {historico.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-2 py-12 text-center">
              <History aria-hidden className="size-8 text-muted-foreground" />
              <p className="text-base font-semibold">{t({ pt: "Nenhum QR Code ainda", en: "No QR codes yet", es: "Todavía no hay códigos QR" })}</p>
              <p className="max-w-xs text-sm text-muted-foreground">
                {t({
                  pt: "Gere o primeiro e ele aparece aqui, pronto para usar de novo.",
                  en: "Generate the first one and it shows up here, ready to use again.",
                  es: "Genera el primero y aparecerá aquí, listo para usarlo de nuevo.",
                })}
              </p>
            </div>
          ) : itens.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-2 py-12 text-center">
              <SearchX aria-hidden className="size-8 text-muted-foreground" />
              <p className="text-base font-semibold">{t({ pt: "Nada encontrado", en: "Nothing found", es: "No se encontró nada" })}</p>
              <p className="max-w-xs text-sm text-muted-foreground">
                {t({
                  pt: "Tente outra palavra ou limpe os filtros.",
                  en: "Try another word or clear the filters.",
                  es: "Prueba con otra palabra o borra los filtros.",
                })}
              </p>
              <Button type="button" className="mt-2" onClick={limparFiltros}>
                {t({ pt: "Limpar filtros", en: "Clear filters", es: "Borrar filtros" })}
              </Button>
            </div>
          ) : (
            <ul className="space-y-3">
              {itens.map((entrada) => (
                <HistoryItem
                  key={entrada.id}
                  entrada={entrada}
                  etiquetaAtiva={etiqueta}
                  onEtiquetaChange={setEtiquetaEscolhida}
                  onUsar={() => {
                    onLoadFromHistory(entrada)
                    mudarAberto(false)
                  }}
                  onFavoritar={() => onToggleFavorite(entrada.id)}
                  onSalvarEtiquetas={(tags) => onUpdateTags(entrada.id, tags)}
                  onApagar={() => apagar(entrada.id)}
                />
              ))}
            </ul>
          )}
        </DialogBody>

        {historico.length > 0 || desfazer ? (
          <DialogFooter className="sm:items-center">
            <div role="status" className="sm:mr-auto">
              {desfazer ? (
                <div key={desfazer.vez} className="flex animate-surge items-center justify-between gap-4 text-sm">
                  {t(MESSAGES.historyItemRemovedTitle)}
                  <Button
                    type="button"
                    autoFocus
                    onClick={() => {
                      desfazer.voltar()
                      setDesfazer(null)
                    }}
                  >
                    <Undo2 />
                    {t(MESSAGES.undo)}
                  </Button>
                </div>
              ) : null}
            </div>
            {historico.length > 0 ? (
              <Button
                type="button"
                variant="ghost"
                className="h-11 text-erro hover:text-erro sm:h-10"
                onClick={() =>
                  setLimpeza({ aberta: true, total: historico.length, favoritos: historico.filter((entrada) => entrada.favorite).length })
                }
              >
                <Trash2 />
                {t({ pt: "Limpar histórico", en: "Clear history", es: "Borrar historial" })}
              </Button>
            ) : null}
          </DialogFooter>
        ) : null}

        <ClearHistoryDialog
          aberto={limpeza.aberta}
          onAbertoChange={(aberta) => setLimpeza((current) => ({ ...current, aberta }))}
          total={limpeza.total}
          favoritos={limpeza.favoritos}
          onConfirmar={(manterFavoritos) => {
            setDesfazer(null)
            onClearHistory(manterFavoritos)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}
