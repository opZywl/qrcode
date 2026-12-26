"use client"

import type { TipoConteudoQR } from "@/lib/qr/types"
import { ContactFields } from "./contact-fields"
import { EventFields } from "./event-fields"
import type { ContentFieldsProps } from "./fields"
import { GeoFields } from "./geo-fields"
import { AppStoreFields, MediaFields, MeetingFields } from "./link-fields"
import { EmailFields, PhoneFields, SmsFields, WhatsAppFields } from "./message-fields"
import { CouponFields, MenuFields } from "./offer-fields"
import { PixFields } from "./pix-fields"
import { WifiFields } from "./wifi-fields"

export type OtherType = Exclude<TipoConteudoQR, "url">

export interface OtherFieldsProps extends ContentFieldsProps {
  tipo: OtherType
  siteUrl: string
  onTipoChange: (tipo: TipoConteudoQR) => void
}

export function OtherFields({ tipo, siteUrl, onTipoChange, ...form }: OtherFieldsProps) {
  switch (tipo) {
    case "wifi":
      return <WifiFields {...form} />
    case "vcard":
      return <ContactFields {...form} />
    case "vevent":
      return <EventFields {...form} />
    case "email":
      return <EmailFields {...form} />
    case "sms":
      return <SmsFields {...form} />
    case "geo":
      return <GeoFields {...form} />
    case "whatsapp":
    case "whatsappGroup":
      return <WhatsAppFields {...form} tipo={tipo} onTipoChange={onTipoChange} />
    case "phone":
      return <PhoneFields {...form} />
    case "pix":
      return <PixFields {...form} />
    case "appstore":
      return <AppStoreFields {...form} siteUrl={siteUrl} />
    case "spotify":
      return <MediaFields {...form} />
    case "zoom":
      return <MeetingFields {...form} />
    case "menu":
      return <MenuFields {...form} />
    case "cupom":
      return <CouponFields {...form} />
  }
}
