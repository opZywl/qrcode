"use client"

import { useState } from "react"
import { useLanguage } from "@/components/language-provider"
import { TYPE_ICONS } from "@/components/qr-code/type-icons"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import type { TranslationValue } from "@/lib/i18n"
import { CONTENT_TYPE_META } from "@/lib/qr/labels"
import { CONTENT_TYPES, DEFAULT_VISIBLE_TYPES, type TipoConteudoQR } from "@/lib/qr/types"
import { cn } from "@/lib/utils"

interface DialogSettingsProps {
  aberto: boolean
  onAbertoChange: (aberto: boolean) => void
  tiposVisiveis: readonly TipoConteudoQR[]
  onTiposVisiveisChange: (tipos: readonly TipoConteudoQR[]) => void
}

interface TypesFormProps {
  initial: readonly TipoConteudoQR[]
  onSave: (tipos: readonly TipoConteudoQR[]) => void
  onCancel: () => void
}

const GROUPS: readonly { id: string; title: TranslationValue; items: readonly TipoConteudoQR[] }[] = [
  {
    id: "tipos-basicos",
    title: { pt: "Básicos", en: "Basic", es: "Básicos" },
    items: CONTENT_TYPES.filter((tipo) => !CONTENT_TYPE_META[tipo].advanced),
  },
  {
    id: "tipos-avancados",
    title: { pt: "Avançados", en: "Advanced", es: "Avanzados" },
    items: CONTENT_TYPES.filter((tipo) => CONTENT_TYPE_META[tipo].advanced),
  },
]

function inOrder(tipos: readonly TipoConteudoQR[]): TipoConteudoQR[] {
  return CONTENT_TYPES.filter((tipo) => tipos.includes(tipo))
}

function TypesForm({ initial, onSave, onCancel }: TypesFormProps) {
  const { t } = useLanguage()
  const [selected, setSelected] = useState<TipoConteudoQR[]>(() => inOrder(initial.length > 0 ? initial : DEFAULT_VISIBLE_TYPES))
  const [keptLast, setKeptLast] = useState(false)
  const isDefault = selected.join() === inOrder(DEFAULT_VISIBLE_TYPES).join()

  const choose = (tipos: readonly TipoConteudoQR[]) => {
    setKeptLast(false)
    setSelected(inOrder(tipos))
  }

  const toggle = (tipo: TipoConteudoQR) => {
    if (!selected.includes(tipo)) {
      choose([...selected, tipo])
    } else if (selected.length === 1) {
      setKeptLast(true)
    } else {
      choose(selected.filter((item) => item !== tipo))
    }
  }

  return (
    <>
      <DialogBody className="space-y-5">
        <div className="flex flex-wrap gap-2">
          <Button type="button" disabled={selected.length === CONTENT_TYPES.length} onClick={() => choose(CONTENT_TYPES)}>
            {t({ pt: "Marcar todos", en: "Select all", es: "Marcar todos" })}
          </Button>
          <Button type="button" disabled={isDefault} onClick={() => choose(DEFAULT_VISIBLE_TYPES)}>
            {t({ pt: "Voltar ao padrão", en: "Back to default", es: "Volver al estado inicial" })}
          </Button>
        </div>

        {GROUPS.map((group) => (
          <section key={group.id} aria-labelledby={group.id} className="space-y-2">
            <h3 id={group.id} className="text-sm font-medium text-muted-foreground">
              {t(group.title)}
            </h3>
            <ul className="grid gap-1.5 sm:grid-cols-2">
              {group.items.map((tipo) => {
                const TypeIcon = TYPE_ICONS[tipo]
                const meta = CONTENT_TYPE_META[tipo]
                const checked = selected.includes(tipo)
                const id = `mostrar-${tipo}`
                return (
                  <li key={tipo}>
                    <label
                      htmlFor={id}
                      className={cn(
                        "flex min-h-15 cursor-pointer select-none items-center gap-3 rounded-xl border py-2 pr-3.5 pl-2 transition-colors hover:border-linha-forte",
                        checked ? "border-border text-foreground" : "border-border text-muted-foreground",
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "linha-dupla flex size-10 shrink-0 items-center justify-center rounded-xl",
                          checked && "text-tinta",
                        )}
                      >
                        <TypeIcon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span id={`${id}-nome`} className="block text-sm font-medium leading-tight">
                          {t(meta.name)}
                        </span>
                        <span id={`${id}-descricao`} className="block text-xs text-muted-foreground">
                          {t(meta.description)}
                        </span>
                      </span>
                      <Checkbox
                        id={id}
                        checked={checked}
                        onCheckedChange={() => toggle(tipo)}
                        aria-labelledby={`${id}-nome`}
                        aria-describedby={`${id}-descricao`}
                      />
                    </label>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </DialogBody>

      <DialogFooter className="sm:items-center">
        <p role="status" className={cn("order-last text-sm sm:order-none sm:mr-auto", keptLast ? "text-aviso" : "text-muted-foreground")}>
          {keptLast
            ? t({ pt: "Deixe pelo menos um tipo marcado.", en: "Keep at least one type selected.", es: "Deja al menos un tipo marcado." })
            : selected.length === 1
              ? t({ pt: "1 tipo marcado", en: "1 type selected", es: "1 tipo marcado" })
              : t({
                  pt: `${selected.length} tipos marcados`,
                  en: `${selected.length} types selected`,
                  es: `${selected.length} tipos marcados`,
                })}
        </p>
        <Button type="button" className="h-11 sm:h-10" onClick={onCancel}>
          {t({ pt: "Cancelar", en: "Cancel", es: "Cancelar" })}
        </Button>
        <Button type="button" variant="primary" className="h-11 sm:h-10" onClick={() => onSave(selected)}>
          {t({ pt: "Salvar", en: "Save", es: "Guardar" })}
        </Button>
      </DialogFooter>
    </>
  )
}

export function DialogSettings({ aberto, onAbertoChange, tiposVisiveis, onTiposVisiveisChange }: DialogSettingsProps) {
  const { t } = useLanguage()

  return (
    <Dialog open={aberto} onOpenChange={onAbertoChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {t({ pt: "TIPOS.", en: "TYPES.", es: "TIPOS." })}
          </DialogTitle>
          <DialogDescription>
            {t({
              pt: "Escolha quais tipos aparecem na tela principal.",
              en: "Choose which types show up on the main screen.",
              es: "Elige qué tipos aparecen en la pantalla principal.",
            })}
          </DialogDescription>
        </DialogHeader>
        <TypesForm
          initial={tiposVisiveis}
          onCancel={() => onAbertoChange(false)}
          onSave={(tipos) => {
            onTiposVisiveisChange(tipos)
            onAbertoChange(false)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}
