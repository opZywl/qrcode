"use client"

import { useLanguage } from "@/components/language-provider"
import type { TranslationValue } from "@/lib/i18n"
import { COUPON_TYPES, type CupomTipo } from "@/lib/qr/types"
import { ChoiceField } from "./choice-fields"
import { FieldPair, FieldStack, TextAreaField, TextField, type ContentFieldsProps } from "./fields"

const COUPON_LABELS: Record<CupomTipo, TranslationValue> = {
  desconto: { pt: "Desconto", en: "Discount", es: "Descuento" },
  frete: { pt: "Frete grátis", en: "Free shipping", es: "Envío gratis" },
  produto: { pt: "Produto grátis", en: "Free product", es: "Producto gratis" },
}

export function MenuFields(form: ContentFieldsProps) {
  const { t } = useLanguage()
  return (
    <FieldStack>
      <TextField
        form={form}
        field="menuNome"
        required
        label={t({ pt: "Nome do restaurante", en: "Restaurant name", es: "Nombre del restaurante" })}
        placeholder={t({ pt: "Nome do estabelecimento", en: "Business name", es: "Nombre del establecimiento" })}
      />
      <TextField
        form={form}
        field="menuCategoria"
        label={t({ pt: "Categoria", en: "Category", es: "Categoría" })}
        placeholder={t({ pt: "Ex.: Pratos principais, Bebidas", en: "E.g. Main dishes, Drinks", es: "P. ej.: Platos principales, Bebidas" })}
      />
      <TextAreaField
        form={form}
        field="menuDescricao"
        label={t({ pt: "Descrição", en: "Description", es: "Descripción" })}
        placeholder={t({
          pt: "Descrição do restaurante ou categoria",
          en: "Restaurant or category description",
          es: "Descripción del restaurante o categoría",
        })}
      />
      <TextAreaField
        form={form}
        field="menuItens"
        label={t({ pt: "Itens do menu", en: "Menu items", es: "Platos del menú" })}
        placeholder={t({ pt: "Um item por linha", en: "One item per line", es: "Un plato por línea" })}
        className="min-h-25"
      />
      <TextField
        form={form}
        field="menuPreco"
        label={t({ pt: "Informações de preço", en: "Price information", es: "Información de precios" })}
        placeholder={t({ pt: "Ex.: A partir de R$ 25,00", en: "E.g. From $10", es: "P. ej.: Desde 10 €" })}
      />
    </FieldStack>
  )
}

export function CouponFields(form: ContentFieldsProps) {
  const { t } = useLanguage()
  return (
    <FieldStack>
      <TextField
        form={form}
        field="cupomCodigo"
        required
        label={t({ pt: "Código do cupom", en: "Coupon code", es: "Código del cupón" })}
        placeholder="DESCONTO20"
        autoComplete="off"
        spellCheck={false}
      />
      <FieldPair>
        <ChoiceField
          form={form}
          field="cupomTipo"
          label={t({ pt: "Tipo de desconto", en: "Discount type", es: "Tipo de descuento" })}
          options={COUPON_TYPES.map((value) => ({ value, label: t(COUPON_LABELS[value]) }))}
        />
        <TextField
          form={form}
          field="cupomValor"
          label={t({ pt: "Valor do desconto", en: "Discount amount", es: "Valor del descuento" })}
          placeholder={t({ pt: "20% ou R$ 50,00", en: "20% or $50", es: "20% o 50 €" })}
        />
      </FieldPair>
      <TextAreaField
        form={form}
        field="cupomDescricao"
        label={t({ pt: "Descrição", en: "Description", es: "Descripción" })}
        placeholder={t({ pt: "Descrição da promoção", en: "Promotion description", es: "Descripción de la promoción" })}
      />
      <TextField form={form} field="cupomValidade" label={t({ pt: "Validade", en: "Valid until", es: "Válido hasta" })} type="date" />
    </FieldStack>
  )
}
