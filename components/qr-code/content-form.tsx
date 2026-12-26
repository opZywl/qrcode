"use client"

import { PartSlot } from "@/components/ui/part-slot"
import { createPart } from "@/lib/part"
import type { TipoConteudoQR } from "@/lib/qr/types"
import type { OtherFieldsProps } from "./content/other-fields"
import { UrlFields } from "./content/url-fields"

export const otherFieldsPart = createPart(() => import("./content/other-fields").then((module) => module.OtherFields))

export interface ContentFormProps extends Omit<OtherFieldsProps, "tipo"> {
  tipo: TipoConteudoQR
}

export function ContentForm({ tipo, siteUrl, onTipoChange, ...form }: ContentFormProps) {
  return tipo === "url" ? <UrlFields {...form} /> : <PartSlot part={otherFieldsPart} props={{ tipo, siteUrl, onTipoChange, ...form }} />
}
