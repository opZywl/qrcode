"use client"

import { useLanguage } from "@/components/language-provider"
import { FieldPair, FieldStack, TextField, type ContentFieldsProps } from "./fields"
import { PhoneHint } from "./phone-hint"

export function ContactFields(form: ContentFieldsProps) {
  const { t } = useLanguage()
  const { vcardTelefone } = form.valores
  return (
    <FieldStack>
      <FieldPair>
        <TextField
          form={form}
          field="vcardNome"
          label={t({ pt: "Nome", en: "First name", es: "Nombre" })}
          placeholder={t({ pt: "Nome", en: "First name", es: "Nombre" })}
          autoComplete="given-name"
        />
        <TextField
          form={form}
          field="vcardSobrenome"
          label={t({ pt: "Sobrenome", en: "Last name", es: "Apellido" })}
          placeholder={t({ pt: "Sobrenome", en: "Last name", es: "Apellido" })}
          autoComplete="family-name"
        />
      </FieldPair>
      <FieldPair>
        <TextField
          form={form}
          field="vcardOrganizacao"
          label={t({ pt: "Organização", en: "Organization", es: "Organización" })}
          placeholder={t({ pt: "Nome da empresa", en: "Company name", es: "Nombre de la empresa" })}
          autoComplete="organization"
        />
        <TextField
          form={form}
          field="vcardTitulo"
          label={t({ pt: "Cargo", en: "Job title", es: "Cargo" })}
          placeholder={t({ pt: "Cargo ou função", en: "Role or position", es: "Cargo o función" })}
          autoComplete="organization-title"
        />
      </FieldPair>
      <TextField
        form={form}
        field="vcardTelefone"
        label={t({ pt: "Telefone", en: "Phone", es: "Teléfono" })}
        hint={vcardTelefone.trim() ? <PhoneHint value={vcardTelefone} /> : undefined}
        placeholder={t({ pt: "(11) 98888-7777", en: "+1 555 123 4567", es: "+34 612 345 678" })}
        type="tel"
        autoComplete="tel"
      />
      <TextField
        form={form}
        field="vcardEmail"
        label={t({ pt: "Email", en: "Email", es: "Correo" })}
        placeholder={t({ pt: "email@exemplo.com", en: "email@example.com", es: "correo@ejemplo.com" })}
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
      />
      <TextField
        form={form}
        field="vcardWebsite"
        label={t({ pt: "Site", en: "Website", es: "Sitio web" })}
        placeholder={t({ pt: "https://exemplo.com", en: "https://example.com", es: "https://ejemplo.com" })}
        inputMode="url"
        autoComplete="url"
        autoCapitalize="none"
        spellCheck={false}
      />
      <TextField
        form={form}
        field="vcardEndereco"
        label={t({ pt: "Endereço", en: "Address", es: "Dirección" })}
        placeholder={t({ pt: "Rua, número", en: "Street, number", es: "Calle, número" })}
        autoComplete="street-address"
      />
      <FieldPair>
        <TextField
          form={form}
          field="vcardCidade"
          label={t({ pt: "Cidade", en: "City", es: "Ciudad" })}
          placeholder={t({ pt: "Cidade", en: "City", es: "Ciudad" })}
          autoComplete="address-level2"
        />
        <TextField
          form={form}
          field="vcardEstado"
          label={t({ pt: "Estado", en: "State", es: "Estado o provincia" })}
          placeholder={t({ pt: "Estado", en: "State", es: "Provincia" })}
          autoComplete="address-level1"
        />
        <TextField
          form={form}
          field="vcardCep"
          label={t({ pt: "CEP", en: "ZIP code", es: "Código postal" })}
          placeholder="00000-000"
          autoComplete="postal-code"
        />
        <TextField
          form={form}
          field="vcardPais"
          label={t({ pt: "País", en: "Country", es: "País" })}
          placeholder={t({ pt: "Brasil", en: "Brazil", es: "Brasil" })}
          autoComplete="country-name"
        />
      </FieldPair>
    </FieldStack>
  )
}
