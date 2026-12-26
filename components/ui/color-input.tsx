"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import { normalizeHex } from "@/lib/qr/color"

interface ColorInputProps {
  id: string
  codeLabel: string
  value: string
  onValueChange: (value: string) => void
  describedBy?: string
}

export function ColorInput({ id, codeLabel, value, onValueChange, describedBy }: ColorInputProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const invalid = draft !== null && normalizeHex(draft) === null

  return (
    <div
      className={cn(
        "flex h-11 items-center rounded-xl border border-input bg-surface pl-1.5 transition-colors focus-within:border-tinta hover:border-linha-forte sm:h-10",
        invalid && "border-erro focus-within:border-erro",
      )}
    >
      <input
        id={id}
        type="color"
        value={value.toLowerCase()}
        aria-describedby={describedBy}
        onChange={(event) => {
          setDraft(null)
          onValueChange(event.target.value)
        }}
        className="foco h-7 w-9 shrink-0 cursor-pointer appearance-none rounded-lg border-0 bg-transparent p-0 [&::-moz-color-swatch]:rounded-lg [&::-moz-color-swatch]:border [&::-moz-color-swatch]:border-foreground/20 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-lg [&::-webkit-color-swatch]:border [&::-webkit-color-swatch]:border-foreground/20"
      />
      <input
        type="text"
        aria-label={codeLabel}
        aria-invalid={invalid || undefined}
        value={draft ?? value.toUpperCase()}
        maxLength={7}
        spellCheck={false}
        autoComplete="off"
        onChange={(event) => {
          const color = normalizeHex(event.target.value)
          setDraft(event.target.value)
          if (color) {
            onValueChange(color)
          }
        }}
        onBlur={() => setDraft(null)}
        className="h-full w-full min-w-0 bg-transparent px-2.5 font-mono text-base text-foreground uppercase outline-hidden md:text-sm"
      />
    </div>
  )
}
