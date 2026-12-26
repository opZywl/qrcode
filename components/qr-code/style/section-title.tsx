import type { ReactNode } from "react"

export function SectionTitle({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h3 id={id} className="flex min-h-5 items-center gap-2 text-[13px] font-semibold text-foreground">
      {children}
    </h3>
  )
}
