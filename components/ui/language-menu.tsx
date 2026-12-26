"use client"

import { useLanguage } from "@/components/language-provider"
import { LanguageButton } from "@/components/ui/language-button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { LANGUAGES, isAppLanguage, type AppLanguage } from "@/lib/i18n"

const NAMES: Record<AppLanguage, string> = { pt: "Português", en: "English", es: "Español" }

export function LanguageMenu() {
  const { language, setLanguage } = useLanguage()

  return (
    <DropdownMenu defaultOpen>
      <DropdownMenuTrigger asChild>
        <LanguageButton />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuRadioGroup
          value={language}
          onValueChange={(value) => {
            if (isAppLanguage(value)) {
              setLanguage(value)
            }
          }}
        >
          {LANGUAGES.map((code) => (
            <DropdownMenuRadioItem key={code} value={code} lang={code}>
              <span aria-hidden className="w-6 font-mono text-xs text-muted-foreground">
                {code.toUpperCase()}
              </span>
              {NAMES[code]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
