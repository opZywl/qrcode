import type { ReactNode } from "react"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

interface FieldProps {
  id: string
  label: ReactNode
  hint?: ReactNode
  error?: ReactNode
  required?: boolean
  className?: string
  children: ReactNode
}

export function hintId(id: string) {
  return `${id}-ajuda`
}

export function Field({ id, label, hint, error, required, className, children }: FieldProps) {
  return (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor={id} className="block leading-snug">
        {label}
        {required ? (
          <span aria-hidden className="ml-0.5 text-erro">
            *
          </span>
        ) : null}
      </Label>
      {children}
      {error || hint ? (
        <p id={hintId(id)} className={cn("text-xs leading-relaxed", error ? "text-erro" : "text-muted-foreground")}>
          {error ?? hint}
        </p>
      ) : null}
    </div>
  )
}
