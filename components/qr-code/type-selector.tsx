"use client"

import type { CSSProperties } from "react"
import { useLanguage } from "@/components/language-provider"
import { Discs } from "@/components/qr-code/discs"
import { TYPE_ICONS } from "@/components/qr-code/type-icons"
import { CONTENT_TYPE_META } from "@/lib/qr/labels"
import { CONTENT_TYPES, type TipoConteudoQR } from "@/lib/qr/types"
import { cn } from "@/lib/utils"

interface TypeSelectorProps {
  ativo: TipoConteudoQR | null
  visiveis: readonly TipoConteudoQR[]
  onChange: (tipo: TipoConteudoQR) => void
}

function placement(index: number, total: number): CSSProperties {
  return {
    "--c3": index % 3,
    "--l3": Math.floor(index / 3),
    "--n3": Math.ceil(total / 3),
    "--c5": index % 5,
    "--l5": Math.floor(index / 5),
    "--n5": Math.ceil(total / 5),
  } as CSSProperties
}

export function TypeSelector({ ativo, visiveis, onChange }: TypeSelectorProps) {
  const { t } = useLanguage()
  const tipos = CONTENT_TYPES.filter((tipo) => visiveis.includes(tipo))
  const index = ativo ? tipos.indexOf(ativo) : -1

  return (
    <div
      role="radiogroup"
      aria-label={t({ pt: "Tipo de conteúdo", en: "Content type", es: "Tipo de contenido" })}
      style={placement(Math.max(0, index), tipos.length)}
      className="relative grid auto-rows-fr grid-cols-[repeat(var(--colunas),minmax(0,1fr))] gap-(--vao) [--coluna:var(--c3)] [--colunas:3] [--linha-ativa:var(--l3)] [--linhas:var(--n3)] [--vao:0.5rem] sm:max-xl:[--coluna:var(--c5)] sm:max-xl:[--colunas:5] sm:max-xl:[--linha-ativa:var(--l5)] sm:max-xl:[--linhas:var(--n5)]"
    >
      {index >= 0 ? (
        <span
          aria-hidden
          className="pointer-events-none absolute top-0 left-0 z-10 h-[calc((100%-(var(--linhas)-1)*var(--vao))/var(--linhas))] w-[calc((100%-(var(--colunas)-1)*var(--vao))/var(--colunas))] translate-x-[calc(var(--coluna)*(100%+var(--vao)))] translate-y-[calc(var(--linha-ativa)*(100%+var(--vao)))] overflow-hidden rounded-2xl bg-palco transition-[translate] duration-250 ease-[cubic-bezier(0.4,0,0.2,1)]"
        >
          <Discs className="z-0 size-66" />
        </span>
      ) : null}
      {tipos.map((tipo) => {
        const Icon = TYPE_ICONS[tipo]
        const active = tipo === ativo
        return (
          <label
            key={tipo}
            title={t(CONTENT_TYPE_META[tipo].description)}
            className={cn(
              "linha-dupla group relative flex min-h-18 min-w-0 cursor-pointer select-none rounded-2xl bg-background transition-colors duration-150 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
              active ? "text-[#18181b]" : "text-foreground hover:text-tinta hover:[--linha-fora:var(--linha-forte)]",
            )}
          >
            <input type="radio" name="tipo" value={tipo} checked={active} onChange={() => onChange(tipo)} className="sr-only" />
            <span className="relative z-20 flex min-w-0 flex-1 flex-col items-center justify-center gap-2 px-1 py-2.5 transition-[scale] max-[359px]:px-0.5 duration-150 group-active:scale-95">
              <Icon aria-hidden className="size-[1.375rem]" />
              <span className={cn("max-w-full truncate text-center text-xs leading-4 max-[359px]:text-[11px] max-[359px]:tracking-[-0.03em] xl:tracking-[-0.02em]", active ? "font-bold" : "font-medium")}>{t(CONTENT_TYPE_META[tipo].short)}</span>
            </span>
          </label>
        )
      })}
    </div>
  )
}
