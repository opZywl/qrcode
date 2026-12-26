"use client"

import { createElement, useEffect } from "react"
import { useToast } from "@/hooks/use-toast"
import { createPart, usePart } from "@/lib/part"

export const toasterPart = createPart(() => import("./toaster-view").then((module) => module.ToasterView))

export function Toaster() {
  const View = usePart(toasterPart)
  const { toasts } = useToast()
  const temAviso = toasts.length > 0

  useEffect(() => {
    if (temAviso) {
      toasterPart.prepare().catch(() => undefined)
    }
  }, [temAviso])

  return View ? createElement(View) : null
}
