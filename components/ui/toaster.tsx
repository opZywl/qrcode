"use client"

import { createElement, useEffect } from "react"
import { useToast } from "@/hooks/use-toast"
import { createPart, usePart } from "@/lib/part"

export const toasterPart = createPart(() => import("./toaster-view").then((module) => module.ToasterView))

export function Toaster() {
  const View = usePart(toasterPart)
  const { toasts } = useToast()
  const ultimo = toasts[0]?.id

  useEffect(() => {
    if (ultimo) {
      toasterPart.prepare().catch(() => undefined)
    }
  }, [ultimo])

  return View ? createElement(View) : null
}
