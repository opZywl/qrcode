"use client"

import type { TipoConteudoQR } from "@/lib/qr/types"
import { ContactFields } from "./content/contact-fields"
import { EventFields } from "./content/event-fields"
import type { ContentFieldsProps } from "./content/fields"
import { GeoFields } from "./content/geo-fields"
import { AppStoreFields, MediaFields, MeetingFields } from "./content/link-fields"
import { EmailFields, PhoneFields, SmsFields, WhatsAppFields } from "./content/message-fields"
import { CouponFields, MenuFields } from "./content/offer-fields"
import { PixFields } from "./content/pix-fields"
import { UrlFields } from "./content/url-fields"
import { WifiFields } from "./content/wifi-fields"

export interface ContentFormProps extends ContentFieldsProps {
  tipo: TipoConteudoQR
  siteUrl: string
  onTipoChange: (tipo: TipoConteudoQR) => void
}

export function ContentForm({ tipo, siteUrl, onTipoChange, ...form }: ContentFormProps) {
  switch (tipo) {
    case "url":
      return <UrlFields {...form} />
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
