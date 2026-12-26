import * as React from "react"

import { fieldClassName } from "@/components/ui/input"
import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea className={cn(fieldClassName, "flex min-h-20 px-3.5 py-2.5", className)} {...props} />
}

export { Textarea }
