import * as React from "react"

import { cn } from "@/lib/utils"

export const fieldClassName =
  "w-full rounded-xl border border-input bg-surface text-base text-foreground outline-hidden transition-colors placeholder:text-muted-foreground hover:border-linha-forte focus-visible:border-tinta disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-erro md:text-sm"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      className={cn(
        fieldClassName,
        "flex h-11 px-3.5 py-2 file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground sm:h-10",
        className,
      )}
      {...props}
    />
  )
}

export { Input }
