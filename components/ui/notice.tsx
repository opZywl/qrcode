import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { CircleCheck, CircleX, Info, TriangleAlert } from "lucide-react"

import { cn } from "@/lib/utils"

const noticeVariants = cva("flex items-start gap-2.5 rounded-xl border border-border bg-surface p-3.5 text-sm leading-relaxed text-foreground [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0", {
  variants: {
    variant: {
      info: "[&>svg]:text-muted-foreground",
      success: "[&>svg]:text-tinta",
      warning: "[&>svg]:text-aviso",
      error: "[&>svg]:text-erro",
    },
  },
  defaultVariants: { variant: "info" },
})

const ICONS = { info: Info, success: CircleCheck, warning: TriangleAlert, error: CircleX } as const

function Notice({ className, variant = "info", children, ...props }: React.ComponentProps<"div"> & VariantProps<typeof noticeVariants>) {
  const Icon = ICONS[variant ?? "info"]
  return (
    <div className={cn(noticeVariants({ variant }), className)} {...props}>
      <Icon aria-hidden />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}

export { Notice }
