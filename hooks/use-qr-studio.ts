import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react"
import { useLanguage } from "@/components/language-provider"
import { fieldId, type ChangeContentField } from "@/components/qr-code/content/fields"
import type { EarlyInput } from "@/hooks/use-early-input"
import { runsAsApp } from "@/hooks/use-install-prompt"
import { changeLibrary, useQrLibrary } from "@/hooks/use-qr-library"
import { toast, useToast } from "@/hooks/use-toast"
import type { TranslationValue } from "@/lib/i18n"
import { MESSAGES } from "@/lib/messages"
import { BACKGROUND_LIMITS, ImageReadFailure, LOGO_LIMITS, readImageFile } from "@/lib/qr/image"
import { withoutImages, type PersistResult, type QrLibrary } from "@/lib/qr/library"
import { appearanceFrom, sameVisual, visualFrom, type VisualFields } from "@/lib/qr/look"
import { strongestLevel, usableLevel } from "@/lib/qr/matrix"
import { buildQrEventPayload, type QrEventPayload } from "@/lib/qr/monitoring"
import { QR_BYTE_CAPACITY, buildQrPayload, utf8Length } from "@/lib/qr/payload"
import { PAYLOAD_ERROR_MESSAGES } from "@/lib/qr/payload-messages"
import { formFromScan } from "@/lib/qr/scan-form"
import { FAVORITE_LIMIT, TEMPLATE_LIMIT, createId, normalizeTags } from "@/lib/qr/storage"
import {
  contentFromEntry,
  livePayload,
  longestTextField,
  putBack,
  recordGeneration,
  replacesNotes,
  restoreEntry,
  saveNotes,
  stageCode,
  syncLook,
  tileFor,
  toggleFavorite,
  visualFromEntry,
  withVisibleType,
  type Clock,
  type GeneratedCode,
} from "@/lib/qr/studio"
import {
  DEFAULT_APPEARANCE,
  DEFAULT_CONTENT,
  contentDefaultsFor,
  pickContentFields,
  type EntradaQRCode,
  type QrAppearance,
  type QrContentFields,
  type TipoConteudoQR,
  type VisualTemplateQRCode,
} from "@/lib/qr/types"

interface Draft {
  tipo: TipoConteudoQR
  conteudo: QrContentFields
  aparencia: QrAppearance
  gerado: GeneratedCode | null
  erro: { field: keyof QrContentFields; texto: TranslationValue } | null
}

interface WaitingImages {
  imagens: ReadonlySet<string>
  chances: number
}

type UploadKind = "logo" | "fundo"

type NotesMoment = "campo" | "pausa" | "pedido"

const SYNC_DELAY_MS = 700
const NOTHING_WAITING: WaitingImages = { imagens: new Set(), chances: 0 }
const PHONE_QUERY = "(max-width: 767px)"
const INITIAL_DRAFT: Draft = {
  tipo: "url",
  conteudo: DEFAULT_CONTENT,
  aparencia: DEFAULT_APPEARANCE,
  gerado: null,
  erro: null,
}

function clock(): Clock {
  return { agora: Date.now(), novoId: createId }
}

function lostImages({ semImagem, novos }: PersistResult): TranslationValue[] {
  return [
    ...(semImagem.length > novos.length ? [MESSAGES.storageWithoutImages] : []),
    ...(novos.length > 0 ? [MESSAGES.storageWithoutNewImage] : []),
  ]
}

function reportGenerated(payload: QrEventPayload) {
  if (!navigator.onLine) {
    return
  }
  try {
    void fetch("/api/qr-events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
      credentials: "same-origin",
    }).catch(() => undefined)
  } catch {}
}

export function useQrStudio(siteUrl: string, historicoAberto: boolean) {
  const { t, language } = useLanguage()
  const { toasts } = useToast()
  const library = useQrLibrary()
  const [draft, setDraft] = useState<Draft>(INITIAL_DRAFT)
  const [enviando, setEnviando] = useState<Record<UploadKind, boolean>>({ logo: false, fundo: false })
  const [espera, setEspera] = useState(NOTHING_WAITING)
  const falhaAvisada = useRef(false)
  const pedidos = useRef<Record<UploadKind, number>>({ logo: 0, fundo: 0 })
  const vezes = useRef(0)

  const { aparencia, conteudo, gerado } = draft
  const tipo = tileFor(draft.tipo, library.tiposVisiveis) ? draft.tipo : library.tiposVisiveis[0]
  const valorGerado = gerado?.valor

  const visual = useMemo(() => {
    const look = visualFrom(aparencia)
    return valorGerado ? { ...look, nivel: usableLevel(valorGerado, look.nivel) } : look
  }, [aparencia, valorGerado])
  const podeDesfazer = historicoAberto || toasts.some(({ open, action }) => open && action)
  const visualPossivel = useMemo(
    () => (espera.chances > 0 && !podeDesfazer ? visual : withoutImages(visual, espera.imagens)),
    [espera, podeDesfazer, visual],
  )

  const conteudoAdiado = useDeferredValue(conteudo)
  const vivo = useMemo(() => livePayload(tipo, conteudoAdiado, { language, siteUrl }), [conteudoAdiado, language, siteUrl, tipo])
  const { estado, valor } = stageCode(gerado, tipo, conteudo, vivo?.valor ?? null, siteUrl)
  const visualPendente = !!gerado && estado === "pronto" && !sameVisual(gerado.visual, visualPossivel)
  const anotacaoTrocada = useMemo(
    () => !!gerado && estado === "pronto" && replacesNotes(library.historico, gerado, conteudo),
    [conteudo, estado, gerado, library.historico],
  )
  const palco = useMemo(() => ({ estado, valor }), [estado, valor])

  const erro = useMemo(() => draft.erro && { field: draft.erro.field, message: t(draft.erro.texto) }, [draft.erro, t])

  const avisarGravacao = useCallback(
    (gravacao: PersistResult, pedido?: TranslationValue) => {
      const { status, semImagem } = gravacao
      const falhou = status === "failed"
      if (semImagem.length > 0) {
        setEspera((current) => ({ ...current, imagens: new Set([...current.imagens, ...semImagem]) }))
      }
      if (pedido && !falhou) {
        toast({ title: t(pedido), description: lostImages(gravacao).map(t).join(" ") || undefined })
        return
      }
      if (falhou ? falhaAvisada.current && !pedido : semImagem.length === 0) {
        return
      }
      falhaAvisada.current ||= falhou
      toast({
        variant: falhou ? "destructive" : "default",
        title: t(MESSAGES.storageTitle),
        description: falhou ? t(MESSAGES.storageFailed) : lostImages(gravacao).map(t).join(" "),
      })
    },
    [t],
  )

  const salvar = useCallback(
    (change: (current: QrLibrary) => QrLibrary) => {
      avisarGravacao(changeLibrary((current) => ({ library: change(current), result: undefined })).gravacao)
    },
    [avisarGravacao],
  )

  useEffect(() => {
    if (draft.erro) {
      document.getElementById(fieldId(draft.erro.field))?.focus()
    }
  }, [draft.erro])

  const abrirEspaco = useCallback((quantos: 1 | -1) => {
    setEspera((current) => ({ ...current, chances: Math.max(0, current.chances + quantos) }))
  }, [])

  const guardarVisual = useCallback(
    (desejado: VisualFields) => {
      if (!gerado || estado !== "pronto" || sameVisual(gerado.visual, desejado)) {
        return
      }
      const { gravacao, result: id } = changeLibrary((current) => {
        const synced = syncLook(current.historico, gerado.id, desejado, espera.imagens, clock())
        return {
          library: synced.historico === current.historico ? current : { ...current, historico: synced.historico },
          result: synced.id,
        }
      })
      if (desejado === visual) {
        setEspera(NOTHING_WAITING)
      }
      avisarGravacao(gravacao)
      const guardado = withoutImages(desejado, new Set(gravacao.semImagem))
      setDraft((current) =>
        current.gerado?.id === gerado.id ? { ...current, gerado: { ...current.gerado, id, visual: guardado } } : current,
      )
    },
    [avisarGravacao, espera.imagens, estado, gerado, visual],
  )

  const gravarAnotacoes = useCallback(
    (momento: NotesMoment) => {
      const nomear = (campos: QrContentFields) => livePayload(tipo, campos, { language, siteUrl })
      if (!gerado || stageCode(gerado, tipo, conteudo, nomear(conteudo)?.valor ?? null, siteUrl).estado !== "pronto") {
        return
      }
      const { gravacao, result: escritas } = changeLibrary((current) => {
        const { historico, escritas } = saveNotes(current.historico, gerado, conteudo, (campos) => nomear(campos)?.rotulo, momento === "pedido")
        return { library: historico === current.historico ? current : { ...current, historico }, result: escritas }
      })
      const escreveu = Object.keys(escritas).length > 0
      if (escreveu) {
        avisarGravacao(gravacao, momento === "pedido" ? MESSAGES.historyUpdatedTitle : undefined)
      }
      if (escreveu || gerado.rascunho) {
        setDraft((current) => {
          if (current.gerado?.id !== gerado.id) {
            return current
          }
          const { conteudo: anterior, rascunho } = current.gerado
          return {
            ...current,
            gerado: {
              ...current.gerado,
              conteudo: { ...anterior, ...escritas },
              rascunho: momento === "pausa" ? { ...rascunho, ...escritas } : undefined,
            },
          }
        })
      }
    },
    [avisarGravacao, conteudo, gerado, language, siteUrl, tipo],
  )

  const guardarAnotacoes = useCallback(() => gravarAnotacoes("campo"), [gravarAnotacoes])

  const trocarAnotacoes = useCallback(() => gravarAnotacoes("pedido"), [gravarAnotacoes])

  useEffect(() => {
    if (!visualPendente) {
      return
    }
    const timer = window.setTimeout(() => guardarVisual(visualPossivel), SYNC_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [guardarVisual, visualPendente, visualPossivel])

  useEffect(() => {
    let saiu = false
    const aoSair = () => {
      saiu = true
      gravarAnotacoes("pausa")
      guardarVisual(espera.chances > 0 ? visual : visualPossivel)
    }
    const aoEsconder = () => {
      if (document.visibilityState === "hidden" && !saiu) {
        gravarAnotacoes("pausa")
        guardarVisual(visualPossivel)
      }
    }
    window.addEventListener("pagehide", aoSair)
    document.addEventListener("visibilitychange", aoEsconder)
    return () => {
      window.removeEventListener("pagehide", aoSair)
      document.removeEventListener("visibilitychange", aoEsconder)
    }
  }, [espera.chances, gravarAnotacoes, guardarVisual, visual, visualPossivel])

  const mudarConteudo = useCallback<ChangeContentField>((field, value) => {
    setDraft((current) => ({ ...current, conteudo: { ...current.conteudo, [field]: value }, erro: null }))
  }, [])

  const adotarDigitado = useCallback(({ texto, tipo: marcado }: EarlyInput) => {
    setDraft((current) => {
      const novoTipo = marcado ?? current.tipo
      return novoTipo === current.tipo && texto === current.conteudo.inputUrl
        ? current
        : { ...current, tipo: novoTipo, conteudo: { ...current.conteudo, inputUrl: texto } }
    })
  }, [])

  const mudarTipo = useCallback((next: TipoConteudoQR) => {
    setDraft((current) => ({ ...current, tipo: next, erro: null }))
  }, [])

  const cancelarEnvio = useCallback((kind: UploadKind) => {
    pedidos.current[kind] += 1
    setEnviando((current) => (current[kind] ? { ...current, [kind]: false } : current))
  }, [])

  const cancelarEnvios = useCallback(() => {
    cancelarEnvio("logo")
    cancelarEnvio("fundo")
  }, [cancelarEnvio])

  const mudarAparencia = useCallback(
    (patch: Partial<QrAppearance>) => {
      if (patch.logoDataUri === "" || patch.habilitarCustomizacaoLogo === false) {
        cancelarEnvio("logo")
      }
      if (patch.imagemFundo === "" || patch.habilitarCustomizacaoFundo === false) {
        cancelarEnvio("fundo")
      }
      if (patch.logoDataUri || patch.imagemFundo) {
        abrirEspaco(1)
      }
      setDraft((current) => ({ ...current, aparencia: { ...current.aparencia, ...patch } }))
    },
    [abrirEspaco, cancelarEnvio],
  )

  const gerar = useCallback(() => {
    const result = buildQrPayload(tipo, conteudo, { language, siteUrl })
    if (!result.ok) {
      setDraft((current) => ({ ...current, erro: { field: result.field, texto: PAYLOAD_ERROR_MESSAGES[result.error] } }))
      return
    }
    if (!strongestLevel(result.value)) {
      setDraft((current) => ({
        ...current,
        erro: { field: longestTextField(tipo, conteudo), texto: MESSAGES.payloadTooLong(utf8Length(result.value), QR_BYTE_CAPACITY.L) },
      }))
      return
    }

    const nivel = usableLevel(result.value, aparencia.nivelCorrecaoErro)
    const usado: QrContentFields = tipo === "url" ? { ...conteudo, inputUrl: result.value } : conteudo
    const { gravacao, result: entrada } = changeLibrary((current) => {
      const recorded = recordGeneration(
        current.historico,
        { tipo, valor: result.value, rotulo: result.label, conteudo: usado, visual: { ...visualFrom(aparencia), nivel } },
        clock(),
      )
      return { library: { ...current, historico: recorded.historico }, result: recorded.entrada }
    })

    vezes.current += 1
    setDraft((current) => ({
      ...current,
      tipo,
      conteudo: usado,
      aparencia: { ...current.aparencia, nivelCorrecaoErro: nivel },
      erro: null,
      gerado: {
        id: entrada.id,
        tipo,
        valor: result.value,
        conteudo: pickContentFields(tipo, usado),
        visual: withoutImages(visualFromEntry(entrada), new Set(gravacao.semImagem)),
        vez: vezes.current,
      },
    }))

    if (nivel !== aparencia.nivelCorrecaoErro) {
      toast({ title: t(MESSAGES.levelLoweredTitle), description: t(MESSAGES.levelLowered(nivel)) })
    }
    setEspera(NOTHING_WAITING)
    avisarGravacao(gravacao)
    reportGenerated(buildQrEventPayload(entrada, language, window.matchMedia(PHONE_QUERY).matches ? "mobile" : "desktop"))
  }, [aparencia, avisarGravacao, conteudo, language, siteUrl, t, tipo])

  const limparConteudo = useCallback(() => {
    setDraft((current) => ({
      ...current,
      conteudo: { ...current.conteudo, ...contentDefaultsFor(tipo) },
      gerado: null,
      erro: null,
    }))
    toast({ title: t(MESSAGES.contentClearedTitle) })
  }, [t, tipo])

  const tirarImagem = useCallback(
    (kind: UploadKind) => {
      const imagem = kind === "logo" ? aparencia.logoDataUri : aparencia.imagemFundo
      const mostrar = (href: string) =>
        mudarAparencia(
          kind === "logo" ? { logoDataUri: href, habilitarCustomizacaoLogo: !!href } : { imagemFundo: href, habilitarCustomizacaoFundo: !!href },
        )
      mostrar("")
      if (imagem) {
        toast({ title: t(MESSAGES.imageRemovedTitle), action: { label: t(MESSAGES.undo), onClick: () => mostrar(imagem) } })
      }
    },
    [aparencia.imagemFundo, aparencia.logoDataUri, mudarAparencia, t],
  )

  const voltarAparencia = useCallback(() => {
    cancelarEnvios()
    setDraft((current) => ({ ...current, aparencia: DEFAULT_APPEARANCE }))
    toast({ title: t(MESSAGES.appearanceResetTitle) })
  }, [cancelarEnvios, t])

  const comecarDeNovo = useCallback(() => {
    cancelarEnvios()
    setDraft({ ...INITIAL_DRAFT, tipo: library.tiposVisiveis[0] })
    toast({ title: t(MESSAGES.allResetTitle) })
  }, [cancelarEnvios, library.tiposVisiveis, t])

  const usarTexto = useCallback(
    (texto: string) => {
      const lido = formFromScan(texto, { language, siteUrl })
      setDraft((current) => ({
        ...current,
        tipo: lido.tipo,
        conteudo: { ...current.conteudo, ...contentDefaultsFor(lido.tipo), ...lido.conteudo },
        gerado: null,
        erro: null,
      }))
      salvar((current) => ({ ...current, tiposVisiveis: withVisibleType(lido.tipo, current.tiposVisiveis) }))
    },
    [language, salvar, siteUrl],
  )

  const abrirTipo = useCallback(
    (next: TipoConteudoQR) => {
      mudarTipo(next)
      if (runsAsApp()) {
        salvar((current) => ({ ...current, tiposVisiveis: withVisibleType(next, current.tiposVisiveis) }))
      }
    },
    [mudarTipo, salvar],
  )

  const usarDoHistorico = useCallback(
    (entrada: EntradaQRCode) => {
      const campos = pickContentFields(entrada.tipoConteudo, contentFromEntry(entrada))
      cancelarEnvios()
      setEspera(NOTHING_WAITING)
      vezes.current += 1
      const vez = vezes.current
      const visualGuardado = visualFromEntry(entrada)
      setDraft((current) => ({
        tipo: entrada.tipoConteudo,
        conteudo: { ...current.conteudo, ...campos },
        aparencia: appearanceFrom(visualGuardado),
        erro: null,
        gerado: { id: entrada.id, tipo: entrada.tipoConteudo, valor: entrada.valorQR, conteudo: campos, visual: visualGuardado, vez },
      }))
      salvar((current) => ({ ...current, tiposVisiveis: withVisibleType(entrada.tipoConteudo, current.tiposVisiveis) }))
      toast({ title: t(MESSAGES.historyLoadedTitle), description: t(MESSAGES.historyLoaded) })
    },
    [cancelarEnvios, salvar, t],
  )

  const limparHistorico = useCallback(
    (manterFavoritos: boolean) => {
      salvar((current) => ({ ...current, historico: manterFavoritos ? current.historico.filter((entry) => entry.favorite) : [] }))
      abrirEspaco(1)
      toast({
        title: t(MESSAGES.historyClearedTitle),
        description: manterFavoritos ? t(MESSAGES.historyClearedKeepingFavorites) : undefined,
      })
    },
    [abrirEspaco, salvar, t],
  )

  const alternarFavorito = useCallback(
    (id: string) => {
      const { gravacao, result: cheio } = changeLibrary((current) => {
        const entry = current.historico.find((item) => item.id === id)
        const full = !entry?.favorite && current.historico.filter((item) => item.favorite).length >= FAVORITE_LIMIT
        return !entry || full
          ? { library: current, result: full }
          : { library: { ...current, historico: toggleFavorite(current.historico, id) }, result: false }
      })
      avisarGravacao(gravacao)
      if (cheio) {
        toast({ variant: "destructive", title: t(MESSAGES.favoriteLimitTitle), description: t(MESSAGES.favoriteLimit(FAVORITE_LIMIT)) })
      }
    },
    [avisarGravacao, t],
  )

  const salvarEtiquetas = useCallback(
    (id: string, tags: string[]) => {
      salvar((current) => ({
        ...current,
        historico: current.historico.map((entry) => (entry.id === id ? { ...entry, tags: normalizeTags(tags) } : entry)),
      }))
    },
    [salvar],
  )

  const apagarDoHistorico = useCallback(
    (id: string): (() => void) | null => {
      const { gravacao, result: posicao } = changeLibrary((current) => ({
        library: { ...current, historico: current.historico.filter((entry) => entry.id !== id) },
        result: current.historico.findIndex((entry) => entry.id === id),
      }))
      avisarGravacao(gravacao)
      abrirEspaco(1)
      const apagado = library.historico.find((entry) => entry.id === id)
      if (!apagado || posicao < 0) {
        return null
      }
      return () => {
        abrirEspaco(-1)
        const volta = changeLibrary((current) => {
          const { historico, semEstrela } = restoreEntry(current.historico, apagado, posicao)
          return { library: { ...current, historico }, result: semEstrela }
        })
        avisarGravacao(volta.gravacao)
        if (volta.result) {
          toast({ title: t(MESSAGES.favoriteLimitTitle), description: t(MESSAGES.restoredWithoutStar(FAVORITE_LIMIT)) })
        }
      }
    },
    [abrirEspaco, avisarGravacao, library.historico, t],
  )

  const mudarTiposVisiveis = useCallback(
    (tipos: readonly TipoConteudoQR[]) => {
      salvar((current) => ({ ...current, tiposVisiveis: tipos }))
    },
    [salvar],
  )

  const salvarModelo = useCallback(
    (nome: string, id?: string): boolean => {
      const { gravacao, result: situacao } = changeLibrary((current) => {
        const existing = id ? current.templatesVisuais.find((item) => item.id === id) : undefined
        if (!existing && current.templatesVisuais.length >= TEMPLATE_LIMIT) {
          return { library: current, result: "cheio" as const }
        }
        const agora = Date.now()
        const usados = new Set(current.templatesVisuais.map((item) => item.name))
        let numero = 1
        while (usados.has(t(MESSAGES.templateName(numero)))) {
          numero += 1
        }
        const modelo: VisualTemplateQRCode = {
          ...visualFrom(aparencia),
          id: existing?.id ?? createId(),
          name: nome.trim().slice(0, 60) || existing?.name || t(MESSAGES.templateName(numero)),
          createdAt: existing?.createdAt ?? agora,
          updatedAt: agora,
        }
        const lista = existing
          ? current.templatesVisuais.map((item) => (item.id === modelo.id ? modelo : item))
          : [modelo, ...current.templatesVisuais]
        return { library: { ...current, templatesVisuais: lista }, result: existing ? ("atualizado" as const) : ("salvo" as const) }
      })
      if (situacao === "cheio") {
        toast({ variant: "destructive", title: t(MESSAGES.templateLimitTitle), description: t(MESSAGES.templateLimit(TEMPLATE_LIMIT)) })
        return false
      }
      if (gravacao.status === "failed") {
        toast({ variant: "destructive", title: t(MESSAGES.storageTitle), description: t(MESSAGES.storageFailed) })
      } else {
        toast({
          title: t(situacao === "salvo" ? MESSAGES.templateSavedTitle : MESSAGES.templateUpdatedTitle),
          description: lostImages(gravacao).map(t).join(" ") || undefined,
        })
      }
      return true
    },
    [aparencia, t],
  )

  const aplicarModelo = useCallback(
    (modelo: VisualTemplateQRCode) => {
      const anterior = aparencia
      cancelarEnvios()
      setDraft((current) => ({ ...current, aparencia: appearanceFrom(modelo) }))
      toast({
        title: t(MESSAGES.templateAppliedTitle),
        description: modelo.name,
        action: { label: t(MESSAGES.undo), onClick: () => setDraft((current) => ({ ...current, aparencia: anterior })) },
      })
    },
    [aparencia, cancelarEnvios, t],
  )

  const apagarModelo = useCallback(
    (id: string) => {
      const posicao = library.templatesVisuais.findIndex((item) => item.id === id)
      const modelo = library.templatesVisuais[posicao]
      if (!modelo) {
        return
      }
      salvar((current) => ({ ...current, templatesVisuais: current.templatesVisuais.filter((item) => item.id !== id) }))
      abrirEspaco(1)
      toast({
        title: t(MESSAGES.templateRemovedTitle),
        description: modelo.name,
        action: {
          label: t(MESSAGES.undo),
          onClick: () => {
            abrirEspaco(-1)
            const volta = changeLibrary((current) => {
              const cheio = current.templatesVisuais.length >= TEMPLATE_LIMIT
              return {
                library: cheio ? current : { ...current, templatesVisuais: putBack(current.templatesVisuais, modelo, posicao) },
                result: cheio,
              }
            })
            avisarGravacao(volta.gravacao)
            if (volta.result) {
              toast({ variant: "destructive", title: t(MESSAGES.templateLimitTitle), description: t(MESSAGES.templateLimit(TEMPLATE_LIMIT)) })
            }
          },
        },
      })
    },
    [abrirEspaco, avisarGravacao, library.templatesVisuais, salvar, t],
  )

  const enviarImagem = useCallback(
    async (kind: UploadKind, file: File) => {
      pedidos.current[kind] += 1
      const pedido = pedidos.current[kind]
      const limits = kind === "logo" ? LOGO_LIMITS : BACKGROUND_LIMITS
      setEnviando((current) => ({ ...current, [kind]: true }))
      try {
        const imagem = await readImageFile(file, limits)
        if (pedido === pedidos.current[kind]) {
          mudarAparencia(
            kind === "logo"
              ? { logoDataUri: imagem, habilitarCustomizacaoLogo: true }
              : { imagemFundo: imagem, habilitarCustomizacaoFundo: true },
          )
        }
      } catch (error) {
        if (pedido === pedidos.current[kind]) {
          const reason = error instanceof ImageReadFailure ? error.reason : "decode"
          toast({
            variant: "destructive",
            title: t(MESSAGES.uploadErrorTitle),
            description: t(
              reason === "unsupported"
                ? MESSAGES.uploadUnsupported
                : reason === "tooLarge"
                  ? MESSAGES.uploadTooLarge(Math.round(limits.maxBytes / (1024 * 1024)))
                  : MESSAGES.uploadDecode,
            ),
          })
        }
      } finally {
        if (pedido === pedidos.current[kind]) {
          setEnviando((current) => ({ ...current, [kind]: false }))
        }
      }
    },
    [mudarAparencia, t],
  )

  return {
    tipo,
    conteudo,
    aparencia,
    visual,
    gerado,
    erro,
    palco,
    podeGerar: vivo !== null,
    anotacaoTrocada,
    guardarAnotacoes,
    trocarAnotacoes,
    adotarDigitado,
    enviando,
    historico: library.historico,
    modelos: library.templatesVisuais,
    tiposVisiveis: library.tiposVisiveis,
    mudarConteudo,
    mudarTipo,
    abrirTipo,
    mudarAparencia,
    gerar,
    limparConteudo,
    voltarAparencia,
    comecarDeNovo,
    usarTexto,
    usarDoHistorico,
    limparHistorico,
    alternarFavorito,
    salvarEtiquetas,
    apagarDoHistorico,
    mudarTiposVisiveis,
    salvarModelo,
    aplicarModelo,
    apagarModelo,
    enviarImagem,
    tirarImagem,
  }
}

export type QrStudio = ReturnType<typeof useQrStudio>
