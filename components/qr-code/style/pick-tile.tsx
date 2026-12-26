import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

interface PickTileProps {
  active: boolean
  label: string
  onClick: () => void
  className?: string
  children: ReactNode
}

export function PickTile({ active, label, onClick, className, children }: PickTileProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "foco group flex min-w-0 flex-col items-center gap-1.5 rounded-xl border p-1.5 pb-1 transition-colors duration-150",
        active ? "border-tinta text-tinta" : "border-border text-muted-foreground hover:border-linha-forte hover:text-foreground",
        className,
      )}
    >
      <span className="flex w-full flex-1 items-center justify-center transition-[scale] duration-150 group-active:scale-95">{children}</span>
      <span className="max-w-[calc(100%+0.5rem)] truncate text-[11px] leading-4 font-medium max-[359px]:leading-3.5 max-[359px]:text-balance max-[359px]:whitespace-normal">{label}</span>
    </button>
  )
}
