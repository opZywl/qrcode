"use client"

import { useState, type ComponentProps } from "react"
import { Input } from "@/components/ui/input"

interface NumberInputProps extends Omit<ComponentProps<typeof Input>, "value" | "onChange" | "type" | "min" | "max"> {
  value: number
  min: number
  max: number
  onValueChange: (value: number) => void
}

export function NumberInput({ value, min, max, onValueChange, onBlur, ...props }: NumberInputProps) {
  const [draft, setDraft] = useState<string | null>(null)

  return (
    <Input
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      step={1}
      value={draft ?? String(value)}
      onChange={(event) => {
        const text = event.target.value
        const number = Number(text)
        setDraft(text)
        if (text.trim() && Number.isInteger(number) && number >= min && number <= max) {
          onValueChange(number)
        }
      }}
      onBlur={(event) => {
        const number = Math.round(Number(draft))
        if (draft?.trim() && Number.isFinite(number)) {
          onValueChange(Math.min(max, Math.max(min, number)))
        }
        setDraft(null)
        onBlur?.(event)
      }}
      {...props}
    />
  )
}
