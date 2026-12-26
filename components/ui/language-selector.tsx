"use client"

import { useLanguage } from "@/components/language-provider"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { LANGUAGES, isAppLanguage, type AppLanguage } from "@/lib/i18n"

const NAMES: Record<AppLanguage, string> = { pt: "Português", en: "English", es: "Español" }

export function LanguageSelector({ className }: { className?: string }) {
  const { language, setLanguage, t } = useLanguage()
  const label = t({ pt: "Idioma: português", en: "Language: English", es: "Idioma: español" })

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" size="icon" className={className} aria-label={label} title={label}>
          <span aria-hidden className="text-[13px] leading-none font-bold">
            {language.toUpperCase()}
          </span>
        </Button>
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
